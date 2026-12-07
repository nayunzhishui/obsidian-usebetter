// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import {
  buildExternalAgentPrompt,
  executePromptWithProfile,
  resolveActiveProfile,
  streamBuiltinAgentReply,
} from "./agent-runner";
import { AnnotationIndexManager } from "./index-manager";
import {
  captureActiveMarkdownSelection,
  createMarkdownHighlightExtension,
  jumpToMarkdownThread,
  MarkdownSelectionController,
  PendingMarkdownSelection,
  processReadingViewElement,
  resolveMarkdownSelectionLine,
} from "./markdown-bridge";
import {
  AdoptReplyModal,
  ConfirmDeleteModal,
  ExportAnnotationsModal,
} from "./modals";
import {
  adoptReplyIntoContent,
  appendPdfAnnotationToCompanion,
  appendReplyToThread,
  deleteReplyFromContent,
  deleteThreadFromContent,
  editReplyInContent,
  exportThreadsToMarkdown,
  generateThreadId,
  getPdfCompanionPath,
  insertMarkdownAnnotation,
  updateThreadCategoryInContent,
  updateThreadStatusInContent,
} from "./parser";
import {
  captureActivePdfTextSelection,
  jumpToPdfThread,
  PdfAnnotationController,
  PendingPdfSelection,
} from "./pdf-bridge";
import { AnchoredChatPopover, PopoverAnchorRect, PopoverHost } from "./popover-chat";
import { CollabAnnotationsSettingTab } from "./settings-tab";
import {
  COLLAB_ANNOTATIONS_VIEW_TYPE,
  CollabAnnotationsSidebarView,
} from "./sidebar-view";
import {
  AnnotationThread,
  ApiProfile,
  CollabAnnotationsPublicApi,
  CollabAnnotationsSettings,
  DEFAULT_SETTINGS,
  ExternalAnnotationRequest,
  LiveStreamState,
  SavedReplyTrace,
  ThreadCategory,
  ThreadStatus,
} from "./types";

const MAX_SAVED_TRACES = 200;

export default class CollabAnnotationsPlugin extends Plugin {
  settings: CollabAnnotationsSettings = { ...DEFAULT_SETTINGS };
  indexManager!: AnnotationIndexManager;
  api!: CollabAnnotationsPublicApi;

  private mdController!: MarkdownSelectionController;
  private pdfController!: PdfAnnotationController;
  private attachedDocs: Set<Document> = new Set();
  private statusBarItem: HTMLElement | null = null;

  // Real-time streaming session & in-memory reasoning/tool trace cache (never pollutes .md files)
  private liveStreams: Map<string, LiveStreamState> = new Map();
  private replyTraces: Map<string, SavedReplyTrace> = new Map();
  private streamListeners: Set<(threadId: string) => void> = new Set();
  private activePopover: AnchoredChatPopover | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.indexManager = new AnnotationIndexManager(this.app, () => this.settings);

    // Expose backward-compatible cross-plugin public API for scholar-library & other plugins
    this.api = {
      version: "2.1.0",
      getApiProfiles: () => this.settings.apiProfiles.map((p) => ({ ...p })),
      getActiveApiProfile: () => {
        const p = resolveActiveProfile(this.settings);
        return p ? { ...p } : null;
      },
      runPromptWithProfile: async (profileId, systemPrompt, userText, imageDataUrl) => {
        const profile = resolveActiveProfile(this.settings, profileId);
        if (!profile) {
          throw new Error("未在协作批注插件中配置任何模型预设。");
        }
        return executePromptWithProfile(this.app, profile, systemPrompt, userText, imageDataUrl);
      },
      openExternalAnnotation: (req) => this.openExternalAnnotationFlow(req),
      getThreadsForFile: (filePath) => this.indexManager.getThreadsForFile(filePath),
      getThreadsForPdf: (pdfPath) => this.indexManager.getThreadsForPdf(pdfPath),
      openSettingsTab: () => this.openPluginSettings(),
    };

    // 1. Register Right Sidebar View
    this.registerView(
      COLLAB_ANNOTATIONS_VIEW_TYPE,
      (leaf) =>
        new CollabAnnotationsSidebarView(leaf, {
          getSettings: () => this.settings,
          getIndexManager: () => this.indexManager,
          getLiveStream: (threadId) => this.liveStreams.get(threadId),
          getReplyTrace: (threadId, replyIndex) =>
            this.replyTraces.get(`${threadId}::${replyIndex}`),
          onStreamChange: (listener) => this.onStreamChange(listener),
          onToggleInstantMode: (next) => this.setAutoInstantReply(next),
          isPdfBoxMode: () => this.pdfController.isBoxSelectMode(),
          onTogglePdfBoxMode: () => this.togglePdfBoxMode(),
          onSyncInboxNow: () => this.rebuildAndSyncInbox(),
          onOpenExportModal: (cur) => this.openExportModal(cur),
          onJumpToThread: (thread) => this.jumpToThread(thread),
          onOpenThreadPopover: (thread) => this.openThreadPopover(thread.id),
          onReplyThread: (thread, text, opts) => this.handleUserFollowUp(thread, text, opts),
          onEditReply: (thread, replyIdx, newBody) => this.editReply(thread, replyIdx, newBody),
          onDeleteReply: (thread, replyIdx) => this.confirmDeleteReply(thread, replyIdx),
          onAdoptReply: (thread, replyBody) => this.openAdoptReplyModal(thread, replyBody),
          onTriggerAgentReply: (thread, opts) =>
            this.triggerBuiltinAgentReply(thread, opts?.profileId, undefined, opts?.allowWebTool),
          onEscalateToCli: (thread) => this.escalateThreadToCli(thread),
          onChangeStatus: (thread, nextStatus) => this.changeThreadStatus(thread, nextStatus),
          onChangeCategory: (thread, nextCategory) => this.changeThreadCategory(thread, nextCategory),
          onDeleteThread: (thread) => this.confirmDeleteThread(thread),
          onOpenSettings: () => this.openPluginSettings(),
        })
    );

    // 2. Initialize Markdown & PDF bridges
    this.mdController = new MarkdownSelectionController(this.app, {
      getSettings: () => this.settings,
      findThreadById: (id) => this.indexManager.findThreadById(id),
      onTriggerNewAnnotation: (sel) => void this.openNewMarkdownAnnotationFlow(sel),
      onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
      onOpenThreadInPopover: (threadId, rect, doc) => this.openThreadPopover(threadId, rect, doc),
      onQuickAgentReply: (filePath, threadId) => void this.triggerAgentReplyById(filePath, threadId),
      onQuickToggleResolve: (filePath, threadId) => void this.toggleResolveById(filePath, threadId),
    });

    this.pdfController = new PdfAnnotationController(this.app, this.indexManager, {
      getSettings: () => this.settings,
      onTriggerNewPdfAnnotation: (sel) => this.openNewPdfAnnotationFlow(sel),
      onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
      onBoxModeChanged: (active) => {
        this.updateStatusBar(active);
        this.forEachSidebar((v) => v.notifyPdfBoxModeChanged(active));
      },
    });

    // 3. Register CM6 dynamic highlighter
    this.registerEditorExtension(
      createMarkdownHighlightExtension((threadId) => {
        const found = this.indexManager.findThreadById(threadId);
        if (found) {
          void this.revealAndFocusThread(found.filePath, found.id);
        }
      })
    );

    // 4. Register Reading View post-processor
    this.registerMarkdownPostProcessor((el, ctx) => {
      processReadingViewElement(el, ctx, {
        getSettings: () => this.settings,
        findThreadById: (id) => this.indexManager.findThreadById(id),
        onTriggerNewAnnotation: (sel) => void this.openNewMarkdownAnnotationFlow(sel),
        onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
        onOpenThreadInPopover: (threadId, rect, doc) => this.openThreadPopover(threadId, rect, doc),
        onQuickAgentReply: (filePath, threadId) => void this.triggerAgentReplyById(filePath, threadId),
        onQuickToggleResolve: (filePath, threadId) => void this.toggleResolveById(filePath, threadId),
      });
    });

    // 5. Ribbon Icon & Status Bar Toggle
    this.addRibbonIcon("message-square-text", "打开协作批注面板", () => {
      void this.activateSidebarView();
    });

    this.statusBarItem = this.addStatusBarItem();
    this.statusBarItem.addClass("ca-statusbar-item");
    this.registerDomEvent(this.statusBarItem, "click", () => this.togglePdfBoxMode());
    this.updateStatusBar(false);

    // 6. Commands
    this.addCommand({
      id: "add-annotation-from-selection",
      name: "为当前选中文字发起即时批注对话（Markdown / PDF）",
      callback: () => void this.triggerAnnotationFromCurrentSelection(),
    });

    this.addCommand({
      id: "toggle-instant-reply-mode",
      name: "切换即时伴聊 / 静默批注模式",
      callback: async () => {
        const next = !this.settings.autoInstantReply;
        await this.setAutoInstantReply(next);
        new Notice(next ? "已开启即时伴聊：划词批注后自动流式回复。" : "已切为静默批注：仅手动触发或输入 @AI 时回复。");
      },
    });

    this.addCommand({
      id: "toggle-pdf-box-select-mode",
      name: "切换 PDF 矩形框选截图批注模式",
      callback: () => this.togglePdfBoxMode(),
    });

    this.addCommand({
      id: "open-collab-annotations-sidebar",
      name: "打开协作批注侧边栏",
      callback: () => void this.activateSidebarView(),
    });

    this.addCommand({
      id: "export-collab-annotations-report",
      name: "导出批注汇总与问答复盘报告",
      callback: () => {
        const activeSidebar = this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE)[0]?.view;
        const cur =
          activeSidebar instanceof CollabAnnotationsSidebarView
            ? activeSidebar.getCurrentDocumentThreads()
            : null;
        this.openExportModal(cur);
      },
    });

    this.addCommand({
      id: "sync-collab-annotations-inbox",
      name: "重新扫描全库批注并同步待办索引",
      callback: async () => {
        await this.rebuildAndSyncInbox();
        new Notice("全库批注与待办索引已更新。");
      },
    });

    this.addCommand({
      id: "copy-external-agent-prompt",
      name: "复制待回复批注的外部 Agent 任务提示词",
      callback: async () => {
        const all = this.indexManager.getAllThreads();
        const openCount = all.filter((t) => t.status === "open").length;
        if (openCount === 0) {
          new Notice("全库当前没有待回复的批注。");
          return;
        }
        const prompt = buildExternalAgentPrompt(this.settings, all, "全库待办");
        await navigator.clipboard.writeText(prompt);
        new Notice(`已复制 ${openCount} 条待回复批注的外部 Agent 任务提示词。`);
      },
    });

    // 7. Editor right-click context menu
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, info) => {
        const selected = editor.getSelection().trim();
        const file = info.file;
        if (!selected || !(file instanceof TFile)) return;
        menu.addItem((item) => {
          item
            .setTitle("添加原位协作批注")
            .setIcon("message-square-plus")
            .onClick(() => {
              const toPos = editor.getCursor("to");
              const fromPos = editor.getCursor("from");
              const targetLine = toPos.ch === 0 && toPos.line > fromPos.line ? toPos.line - 1 : toPos.line;
              const anchorRect = this.captureDomSelectionRect();
              void this.openNewMarkdownAnnotationFlow({
                file,
                quote: selected,
                mode: "source",
                knownLine: targetLine,
                anchorRect: anchorRect ?? { left: 260, top: 180, right: 340, bottom: 204 },
              });
            });
        });
      })
    );

    // 8. Vault & Workspace Listeners
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof TFile && file.extension.toLowerCase() === "md") {
          void this.indexManager.refreshFile(file).then(() => {
            this.pdfController.scheduleOverlaySync(150);
          });
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof TFile && file.extension.toLowerCase() === "md") {
          void this.indexManager.refreshFile(file);
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        this.indexManager.handleDelete(file);
        this.pdfController.scheduleOverlaySync(150);
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        this.indexManager.handleRename(file, oldPath);
        this.pdfController.scheduleOverlaySync(150);
      })
    );

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.mdController.hideButton();
        this.mdController.hideHoverPopover();
        this.pdfController.hideButton();
        this.pdfController.observeOpenPdfLeaves();
        this.forEachSidebar((v) => v.notifyActiveLeafChanged());
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.scanWindows();
        this.pdfController.observeOpenPdfLeaves();
      })
    );
    this.registerEvent(
      this.app.workspace.on("window-open", (_win, windowObj) => {
        this.attachDocument(windowObj.document);
      })
    );

    // 9. Settings tab
    this.addSettingTab(new CollabAnnotationsSettingTab(this.app, this));

    // 10. Initial scan
    this.app.workspace.onLayoutReady(() => {
      this.attachDocument(document);
      this.scanWindows();
      void this.indexManager.rebuildAll().then(() => {
        this.pdfController.observeOpenPdfLeaves();
      });
    });
  }

  onunload(): void {
    this.activePopover?.close();
    this.activePopover = null;
    for (const s of this.liveStreams.values()) {
      s.abort();
    }
    this.liveStreams.clear();
    this.replyTraces.clear();
    this.streamListeners.clear();
    this.mdController?.destroy();
    this.pdfController?.destroy();
    this.indexManager?.destroy();
    this.attachedDocs.clear();
  }

  async loadSettings(): Promise<void> {
    const saved = (await this.loadData()) as Partial<CollabAnnotationsSettings> | null;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(saved ?? {}),
      apiProfiles: Array.isArray(saved?.apiProfiles) ? saved.apiProfiles.map((p) => ({ ...p })) : [],
    };

    // Seamless v1 -> v2 migration for legacy single-API settings
    if (this.settings.apiProfiles.length === 0 && saved?.agentMode && saved.agentMode !== "none") {
      const migrated: ApiProfile = {
        id: "prof-migrated-v1",
        name:
          saved.agentMode === "openai-api"
            ? saved.apiModel || "默认 API 模型"
            : `本地 ${saved.cliCommand || "CLI"}`,
        mode: saved.agentMode,
        baseUrl: saved.apiBaseUrl ?? "",
        apiKey: saved.rememberApiKey ? (saved.apiKey ?? "") : "",
        model: saved.apiModel ?? "",
        sendImages: saved.sendImagesToApi ?? true,
        cliCommand: saved.cliCommand ?? "claude",
        cliArgs: saved.cliArgs ?? "-p",
        timeoutSeconds: saved.agentTimeoutSeconds ?? 90,
      };
      this.settings.apiProfiles = [migrated];
      this.settings.activeProfileId = migrated.id;
    }

    if (!this.settings.rememberApiKey) {
      this.settings.apiProfiles.forEach((p) => {
        p.apiKey = "";
      });
      this.settings.webSearchApiKey = "";
    }
  }

  async saveSettings(): Promise<void> {
    const toPersist: CollabAnnotationsSettings = {
      ...this.settings,
      webSearchApiKey: this.settings.rememberApiKey ? this.settings.webSearchApiKey : "",
      apiProfiles: this.settings.apiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : "",
      })),
    };
    await this.saveData(toPersist);
    this.forEachSidebar((v) => v.notifySettingsChanged());
  }

  async setAutoInstantReply(next: boolean): Promise<void> {
    this.settings.autoInstantReply = next;
    await this.saveSettings();
  }

  async rebuildAndSyncInbox(): Promise<void> {
    await this.indexManager.rebuildAll();
    await this.indexManager.syncInboxFileNow();
    this.pdfController.syncAllPdfOverlays();
  }

  private onStreamChange(listener: (threadId: string) => void): () => void {
    this.streamListeners.add(listener);
    return () => this.streamListeners.delete(listener);
  }

  private emitStreamChange(threadId: string): void {
    for (const fn of this.streamListeners) {
      try {
        fn(threadId);
      } catch {
        // ignore listener failure
      }
    }
  }

  private recordReplyTrace(threadId: string, replyIndex: number, trace: SavedReplyTrace): void {
    if (!trace.reasoning && trace.toolSteps.length === 0) return;
    if (this.replyTraces.size >= MAX_SAVED_TRACES) {
      const oldest = this.replyTraces.keys().next().value;
      if (oldest) this.replyTraces.delete(oldest);
    }
    this.replyTraces.set(`${threadId}::${replyIndex}`, trace);
  }

  private createPopoverHost(): PopoverHost {
    return {
      getSettings: () => this.settings,
      getThreadById: (id) => this.indexManager.findThreadById(id),
      getLiveStream: (id) => this.liveStreams.get(id),
      getReplyTrace: (id, idx) => this.replyTraces.get(`${id}::${idx}`),
      onStreamChange: (fn) => this.onStreamChange(fn),
      onIndexChange: (fn) => this.indexManager.onChange(fn),
      onToggleInstantMode: (next) => this.setAutoInstantReply(next),
      onFollowUp: (thread, text, opts) => this.handleUserFollowUp(thread, text, opts),
      onTriggerAgent: (thread, opts) =>
        this.triggerBuiltinAgentReply(thread, opts.profileId, undefined, opts.allowWebTool),
      onChangeCategory: (thread, cat) => this.changeThreadCategory(thread, cat),
      onChangeStatus: (thread, status) => this.changeThreadStatus(thread, status),
      onAdoptReply: (thread, body) => this.openAdoptReplyModal(thread, body),
      onOpenInSidebar: (filePath, threadId) => this.revealAndFocusThread(filePath, threadId),
      onOpenSettings: () => this.openPluginSettings(),
    };
  }

  private closeActivePopover(): void {
    if (this.activePopover) {
      const prev = this.activePopover;
      this.activePopover = null;
      prev.close();
    }
  }

  private openThreadPopover(threadId: string, anchorRect?: PopoverAnchorRect, doc?: Document): void {
    if (this.activePopover?.getActiveThreadId() === threadId) {
      return;
    }
    this.closeActivePopover();
    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "thread",
        doc: doc ?? (typeof activeDocument !== "undefined" ? activeDocument : document),
        threadId,
        anchorRect,
      },
      () => {
        this.activePopover = null;
      }
    );
  }

  private resolveAgentIntent(
    text: string,
    defaultTrigger: boolean,
    preferredProfileId?: string
  ): { shouldRun: boolean; profileId?: string; explicit: boolean } {
    const hasCliMention = /(?:^|[^\w.])(?:@cli|\/cli)(?=$|[^\w])/i.test(text);
    const hasAiMention = /(?:^|[^\w.])(?:@ai|@agent|\/ai)(?=$|[^\w])/i.test(text);

    if (hasCliMention) {
      const cli = this.settings.apiProfiles.find((p) => p.mode === "local-cli");
      return { shouldRun: true, profileId: cli?.id ?? preferredProfileId, explicit: true };
    }
    if (hasAiMention) {
      return { shouldRun: true, profileId: preferredProfileId, explicit: true };
    }
    return { shouldRun: defaultTrigger, profileId: preferredProfileId, explicit: false };
  }

  private captureDomSelectionRect(): PopoverAnchorRect | undefined {
    const doc = typeof activeDocument !== "undefined" ? activeDocument : document;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0) return undefined;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return undefined;
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }

  private attachDocument(doc: Document): void {
    if (this.attachedDocs.has(doc)) return;
    this.attachedDocs.add(doc);
    this.mdController.attachToDocument(doc);
    this.pdfController.attachToDocument(doc);
  }

  private scanWindows(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const doc = leaf.view.containerEl.ownerDocument;
      if (doc) this.attachDocument(doc);
    });
  }

  private updateStatusBar(boxActive: boolean): void {
    if (!this.statusBarItem) return;
    this.statusBarItem.setText(boxActive ? "批注 · PDF框选开" : "批注 · PDF框选关");
    this.statusBarItem.toggleClass("is-active", boxActive);
    this.statusBarItem.title = "点击切换 PDF 矩形框选截图批注模式（平时也可按 Alt+拖拽）";
  }

  private togglePdfBoxMode(): void {
    const next = this.pdfController.toggleBoxSelectMode();
    new Notice(
      next
        ? "已开启 PDF 矩形框选模式：在 PDF 页面左键拖拽即可框选公式或图表（按 Esc 退出）。"
        : "已关闭 PDF 矩形框选模式。"
    );
  }

  private async triggerAnnotationFromCurrentSelection(): Promise<void> {
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;
    const mdSel = captureActiveMarkdownSelection(this.app, activeDoc);
    if (mdSel) {
      await this.openNewMarkdownAnnotationFlow(mdSel);
      return;
    }
    const pdfSel = captureActivePdfTextSelection(this.app, activeDoc);
    if (pdfSel) {
      this.openNewPdfAnnotationFlow(pdfSel);
      return;
    }
    new Notice("请先在 Markdown 笔记（阅读或编辑视图）或 PDF 中选中文字，或按 Alt+拖拽框选 PDF 区域。");
  }

  /**
   * Cross-plugin entry point invoked by scholar-library (or other panels) when annotating
   * translated text, abstracts, or AI summaries. Opens the anchored instant chat popover!
   */
  private async openExternalAnnotationFlow(req: ExternalAnnotationRequest): Promise<void> {
    this.closeActivePopover();
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;

    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "draft",
        doc: activeDoc,
        sourceLabel: req.sourceLabel,
        initialQuote: req.quote,
        defaultCategory: req.defaultCategory,
        anchorRect: req.anchorRect,
        onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
          const threadId = generateThreadId();
          let targetPath = req.targetFilePath?.trim();

          if (!targetPath && req.pdfPath) {
            targetPath = getPdfCompanionPath(req.pdfPath, this.settings);
          }
          if (!targetPath) {
            new Notice("未指定目标笔记路径，无法写入批注。");
            return null;
          }

          let targetFile = this.app.vault.getAbstractFileByPath(targetPath);

          if (req.pdfPath) {
            if (targetFile instanceof TFile) {
              await this.app.vault.process(targetFile, (data) => {
                return appendPdfAnnotationToCompanion(
                  data,
                  {
                    pdfPath: req.pdfPath!,
                    page: req.pdfPage ?? 1,
                    quote,
                    comment,
                    category,
                    sourceTag: req.sourceTag || "文献译文",
                  },
                  undefined,
                  this.settings,
                  undefined,
                  threadId
                ).content;
              });
            } else {
              await this.ensureParentFolder(targetPath);
              const res = appendPdfAnnotationToCompanion(
                "",
                {
                  pdfPath: req.pdfPath,
                  page: req.pdfPage ?? 1,
                  quote,
                  comment,
                  category,
                  sourceTag: req.sourceTag || "文献译文",
                },
                undefined,
                this.settings,
                undefined,
                threadId
              );
              targetFile = await this.app.vault.create(targetPath, res.content);
            }
          } else if (targetFile instanceof TFile) {
            await this.app.vault.process(targetFile, (data) => {
              const lineCount = data.replace(/\r\n/g, "\n").split("\n").length;
              return insertMarkdownAnnotation(
                data,
                {
                  filePath: targetPath!,
                  targetLine: Math.max(0, lineCount - 1),
                  quote,
                  comment,
                  category,
                  sourceTag: req.sourceTag || "外部面板",
                },
                this.settings,
                undefined,
                threadId
              ).content;
            });
          } else {
            new Notice(`找不到目标文件：${targetPath}`);
            return null;
          }

          if (targetFile instanceof TFile) {
            await this.indexManager.refreshFile(targetFile);
          }
          this.pdfController.syncAllPdfOverlays();

          const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
          if (intent.shouldRun) {
            void this.maybeTriggerAgentById(
              targetPath,
              threadId,
              intent.profileId,
              req.extraContext,
              allowWebTool,
              intent.explicit
            );
          }
          return { threadId, filePath: targetPath };
        },
      },
      () => {
        this.activePopover = null;
      }
    );
  }

  private async openNewMarkdownAnnotationFlow(sel: PendingMarkdownSelection): Promise<void> {
    try {
      const targetLine = await resolveMarkdownSelectionLine(this.app, sel);
      this.closeActivePopover();
      const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;

      this.activePopover = new AnchoredChatPopover(
        this.app,
        this.createPopoverHost(),
        {
          mode: "draft",
          doc: activeDoc,
          sourceLabel: `第 ${targetLine + 1} 行`,
          sourceTooltip: `${sel.file.path} · 第 ${targetLine + 1} 行`,
          initialQuote: sel.quote,
          defaultCategory: sel.defaultCategory,
          anchorRect: sel.anchorRect,
          onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
            let createdId = "";
            await this.app.vault.process(sel.file, (data) => {
              const res = insertMarkdownAnnotation(
                data,
                {
                  filePath: sel.file.path,
                  targetLine,
                  quote,
                  comment,
                  category,
                },
                this.settings
              );
              createdId = res.threadId;
              return res.content;
            });

            await this.indexManager.refreshFile(sel.file);
            if (!createdId) return null;

            const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
            if (intent.shouldRun) {
              void this.maybeTriggerAgentById(
                sel.file.path,
                createdId,
                intent.profileId,
                undefined,
                allowWebTool,
                intent.explicit
              );
            }
            return { threadId: createdId, filePath: sel.file.path };
          },
        },
        () => {
          this.activePopover = null;
        }
      );
    } catch (err) {
      console.error("[collab-annotations] openNewMarkdownAnnotationFlow failed:", err);
      new Notice(`打开批注浮窗失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private openNewPdfAnnotationFlow(sel: PendingPdfSelection): void {
    this.closeActivePopover();
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;

    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "draft",
        doc: activeDoc,
        sourceLabel: `PDF · p.${sel.page}`,
        sourceTooltip: `${sel.pdfFile.path} · 第 ${sel.page} 页`,
        initialQuote: sel.quote,
        cropPreviewDataUrl: sel.cropPreviewDataUrl,
        anchorRect: sel.anchorRect,
        onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
          const threadId = generateThreadId();
          let savedImagePath: string | undefined;

          if (sel.cropImageBuffer) {
            savedImagePath = await this.savePdfCropImage(
              sel.pdfFile,
              sel.page,
              threadId,
              sel.cropImageBuffer
            );
          }

          const companionPath = getPdfCompanionPath(sel.pdfFile.path, this.settings);
          let companionFile = this.app.vault.getAbstractFileByPath(companionPath);

          if (companionFile instanceof TFile) {
            await this.app.vault.process(companionFile, (data) => {
              return appendPdfAnnotationToCompanion(
                data,
                {
                  pdfPath: sel.pdfFile.path,
                  page: sel.page,
                  quote,
                  comment,
                  category,
                  selection: sel.selection,
                  rect: sel.rect,
                },
                savedImagePath,
                this.settings,
                undefined,
                threadId
              ).content;
            });
          } else {
            await this.ensureParentFolder(companionPath);
            const res = appendPdfAnnotationToCompanion(
              "",
              {
                pdfPath: sel.pdfFile.path,
                page: sel.page,
                quote,
                comment,
                category,
                selection: sel.selection,
                rect: sel.rect,
              },
              savedImagePath,
              this.settings,
              undefined,
              threadId
            );
            companionFile = await this.app.vault.create(companionPath, res.content);
          }

          if (companionFile instanceof TFile) {
            await this.indexManager.refreshFile(companionFile);
          }
          this.pdfController.syncAllPdfOverlays();

          const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
          if (intent.shouldRun) {
            void this.maybeTriggerAgentById(
              companionPath,
              threadId,
              intent.profileId,
              sel.pageContext,
              allowWebTool,
              intent.explicit
            );
          }
          return { threadId, filePath: companionPath };
        },
      },
      () => {
        this.activePopover = null;
      }
    );
  }

  private async handleUserFollowUp(
    thread: AnnotationThread,
    replyText: string,
    opts?: { triggerAgent?: boolean; profileId?: string; allowWebTool?: boolean }
  ): Promise<void> {
    const curAuthor = (this.settings.authorName || "我").trim();
    const nextStatus: ThreadStatus =
      thread.status === "replied" && curAuthor === thread.creator ? "open" : "replied";
    await this.replyToThread(thread, replyText, nextStatus);

    const intent = this.resolveAgentIntent(
      replyText,
      opts?.triggerAgent ?? this.settings.autoInstantReply,
      opts?.profileId
    );
    if (intent.shouldRun) {
      await this.maybeTriggerAgentById(
        thread.filePath,
        thread.id,
        intent.profileId,
        undefined,
        opts?.allowWebTool,
        intent.explicit
      );
    }
  }

  private async maybeTriggerAgentById(
    filePath: string,
    threadId: string,
    profileId?: string,
    extraContext?: string,
    allowWebTool?: boolean,
    explicitRequest = false
  ): Promise<void> {
    if (this.settings.apiProfiles.length === 0) {
      if (explicitRequest) {
        new Notice("尚未配置内置模型预设，已为你打开设置；也可复制提示词交给外部 Agent。");
        this.openPluginSettings();
      }
      return;
    }
    await this.triggerAgentReplyById(filePath, threadId, profileId, extraContext, allowWebTool);
  }

  private async escalateThreadToCli(thread: AnnotationThread): Promise<void> {
    const cli = this.settings.apiProfiles.find((p) => p.mode === "local-cli");
    if (!cli) {
      new Notice("尚未配置本地 CLI 预设（如 claude / codex），请先在插件设置中添加。");
      this.openPluginSettings();
      return;
    }
    await this.triggerBuiltinAgentReply(thread, cli.id);
  }

  private openAdoptReplyModal(thread: AnnotationThread, replyBody: string): void {
    const modal = new AdoptReplyModal(
      this.app,
      thread,
      replyBody,
      async ({ text, mode, markResolved }) => {
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof TFile)) {
          new Notice(`找不到文件：${thread.filePath}`);
          return;
        }
        let result: { adopted: boolean; reason?: string } = { adopted: false };
        await this.app.vault.process(file, (data) => {
          const res = adoptReplyIntoContent(data, file.path, thread.id, text, mode, markResolved);
          result = { adopted: res.adopted, reason: res.reason };
          return res.content;
        });
        if (result.adopted) {
          await this.indexManager.refreshFile(file);
          new Notice(mode === "replace-quote" ? "已替换原文选区并更新笔记。" : "已将建议插入正文段落下方。");
        } else {
          new Notice(result.reason ?? "采纳写回失败。", 6000);
        }
      }
    );
    modal.open();
  }

  private openExportModal(currentDocThreads: AnnotationThread[] | null): void {
    const modal = new ExportAnnotationsModal(
      this.app,
      this.settings.exportDefaultPath || "视图/批注汇总报告.md",
      !!currentDocThreads,
      async ({ scope, status, category, outputPath, title }) => {
        const baseList =
          scope === "current" && currentDocThreads
            ? currentDocThreads
            : this.indexManager.getAllThreads();
        const filtered = baseList.filter((t) => {
          if (status !== "all" && t.status !== status) return false;
          if (category !== "all" && t.category !== category) return false;
          return true;
        });

        const md = exportThreadsToMarkdown(
          filtered,
          title,
          this.settings.useVaultContractFrontmatter
        );
        const existing = this.app.vault.getAbstractFileByPath(outputPath);
        let outFile: TFile;
        if (existing instanceof TFile) {
          await this.app.vault.modify(existing, md);
          outFile = existing;
        } else {
          await this.ensureParentFolder(outputPath);
          outFile = await this.app.vault.create(outputPath, md);
        }
        await this.app.workspace.getLeaf(false).openFile(outFile);
        new Notice(`已导出 ${filtered.length} 条批注至 ${outputPath}`);
      }
    );
    modal.open();
  }

  private async savePdfCropImage(
    pdfFile: TFile,
    page: number,
    threadId: string,
    buffer: ArrayBuffer
  ): Promise<string> {
    const folder = (this.settings.attachmentFolder.trim() || "批注附件")
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "")
      .replace(/_/g, "-");
    const safeStem = pdfFile.basename.replace(/[\\/:*?"<>|_]/g, "-").trim() || "PDF";
    const shortId = threadId.replace(/^ca-/, "").replace(/_/g, "-");
    const filePath = `${folder}/${safeStem} p${page}-${shortId}.png`;
    await this.ensureParentFolder(filePath);

    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (existing instanceof TFile) {
      await this.app.vault.modifyBinary(existing, buffer);
    } else {
      await this.app.vault.createBinary(filePath, buffer);
    }
    return filePath;
  }

  private async ensureParentFolder(filePath: string): Promise<void> {
    const idx = filePath.lastIndexOf("/");
    if (idx <= 0) return;
    const parts = filePath.slice(0, idx).split("/");
    let cur = "";
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(cur)) {
        await this.app.vault.createFolder(cur);
      }
    }
  }

  private async replyToThread(
    thread: AnnotationThread,
    replyText: string,
    nextStatus: ThreadStatus,
    authorOverride?: string
  ): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof TFile)) {
      new Notice(`找不到批注所在文件：${thread.filePath}`);
      return;
    }
    const author = (authorOverride ?? this.settings.authorName).trim() || "我";
    let updated = false;
    await this.app.vault.process(file, (data) => {
      const res = appendReplyToThread(data, file.path, thread.id, author, replyText, nextStatus);
      updated = res.updated;
      return res.content;
    });
    if (updated) {
      await this.indexManager.refreshFile(file);
      this.pdfController.syncAllPdfOverlays();
    } else {
      new Notice(`未找到编号为 ${thread.id} 的批注块，可能已被手动修改。`);
    }
  }

  private async editReply(thread: AnnotationThread, replyIndex: number, newBody: string): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof TFile)) return;
    let updated = false;
    await this.app.vault.process(file, (data) => {
      const res = editReplyInContent(data, file.path, thread.id, replyIndex, newBody);
      updated = res.updated;
      return res.content;
    });
    if (updated) {
      await this.indexManager.refreshFile(file);
      new Notice("已更新该条回复。");
    }
  }

  private confirmDeleteReply(thread: AnnotationThread, replyIndex: number): void {
    if (thread.replies.length <= 1) {
      this.confirmDeleteThread(thread);
      return;
    }
    const reply = thread.replies[replyIndex];
    const modal = new ConfirmDeleteModal(
      this.app,
      `确定删除「${reply?.author ?? ""}」的这条回复吗？`,
      async () => {
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteReplyFromContent(data, file.path, thread.id, replyIndex).content;
        });
        await this.indexManager.refreshFile(file);
        new Notice("已删除该条回复。");
      },
      "确认删除单条回复"
    );
    modal.open();
  }

  private async changeThreadStatus(thread: AnnotationThread, nextStatus: ThreadStatus): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof TFile)) return;
    await this.app.vault.process(file, (data) => {
      return updateThreadStatusInContent(data, file.path, thread.id, nextStatus).content;
    });
    await this.indexManager.refreshFile(file);
    this.pdfController.syncAllPdfOverlays();
  }

  private async changeThreadCategory(thread: AnnotationThread, nextCategory: ThreadCategory): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof TFile)) return;
    await this.app.vault.process(file, (data) => {
      return updateThreadCategoryInContent(data, file.path, thread.id, nextCategory).content;
    });
    await this.indexManager.refreshFile(file);
    this.pdfController.syncAllPdfOverlays();
  }

  private confirmDeleteThread(thread: AnnotationThread): void {
    const modal = new ConfirmDeleteModal(
      this.app,
      `确定彻底删除批注〔${thread.id}〕及其全部 ${thread.replies.length} 条对话吗？此操作将从文件 ${thread.filePath} 中移除该 Callout。`,
      async () => {
        const existingStream = this.liveStreams.get(thread.id);
        if (existingStream) {
          existingStream.abort();
          this.liveStreams.delete(thread.id);
        }
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteThreadFromContent(data, file.path, thread.id).content;
        });
        await this.indexManager.refreshFile(file);
        this.pdfController.syncAllPdfOverlays();
        if (this.activePopover?.getActiveThreadId() === thread.id) {
          this.closeActivePopover();
        }
        new Notice("已删除批注线程。");
      },
      "确认删除批注线程"
    );
    modal.open();
  }

  private async triggerAgentReplyById(
    filePath: string,
    threadId: string,
    profileId?: string,
    extraContext?: string,
    allowWebTool?: boolean
  ): Promise<void> {
    const thread =
      this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ??
      this.indexManager.findThreadById(threadId);
    if (!thread) {
      new Notice("未定位到目标批注线程，请刷新后重试。");
      return;
    }
    await this.triggerBuiltinAgentReply(thread, profileId, extraContext, allowWebTool);
  }

  private async toggleResolveById(filePath: string, threadId: string): Promise<void> {
    const thread =
      this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ??
      this.indexManager.findThreadById(threadId);
    if (!thread) return;
    const next: ThreadStatus = thread.status === "resolved" ? "open" : "resolved";
    await this.changeThreadStatus(thread, next);
  }

  private async triggerBuiltinAgentReply(
    thread: AnnotationThread,
    profileId?: string,
    extraContext?: string,
    allowWebTool?: boolean
  ): Promise<void> {
    if (this.settings.apiProfiles.length === 0) {
      new Notice("尚未配置内置模型预设，已为你打开设置；也可复制提示词交给外部 Agent。");
      this.openPluginSettings();
      return;
    }

    // Abort any prior in-flight stream on the same thread before starting a new turn
    const prev = this.liveStreams.get(thread.id);
    if (prev && (prev.status === "thinking" || prev.status === "streaming")) {
      prev.abort();
    }

    try {
      const res = await streamBuiltinAgentReply(this.app, this.settings, thread, {
        profileId,
        extraContext,
        allowVaultTool: this.settings.enableVaultSearchTool,
        allowWebTool: allowWebTool ?? this.settings.enableWebSearchTool,
        onUpdate: (liveState) => {
          this.liveStreams.set(thread.id, liveState);
          this.emitStreamChange(thread.id);
        },
      });

      const finalText = res.finalMarkdown.trim();
      if (finalText) {
        const latestThread = this.indexManager.findThreadById(thread.id) ?? thread;
        const nextReplyIdx = latestThread.replies.length;
        this.recordReplyTrace(thread.id, nextReplyIdx, {
          profileName: res.state.profileName,
          durationSec: res.state.durationSec ?? 0,
          reasoning: res.state.reasoning,
          toolSteps: res.state.toolSteps,
          sources: res.state.sources,
        });

        await this.replyToThread(
          latestThread,
          finalText,
          "replied",
          this.settings.agentDisplayName || "Agent"
        );
      }

      this.liveStreams.delete(thread.id);
      this.emitStreamChange(thread.id);
    } catch (err) {
      // Keep error state visible inline in Popover / Sidebar so user can click Retry
      const cur = this.liveStreams.get(thread.id);
      if (!cur || cur.status !== "error") {
        this.liveStreams.set(thread.id, {
          threadId: thread.id,
          profileName: resolveActiveProfile(this.settings, profileId)?.name ?? "Agent",
          status: "error",
          startedAt: Date.now(),
          toolSteps: [],
          reasoning: "",
          content: "",
          sources: [],
          error: err instanceof Error ? err.message : String(err),
          abort: () => {},
        });
      }
      this.emitStreamChange(thread.id);
    }
  }

  private async jumpToThread(thread: AnnotationThread): Promise<void> {
    if (thread.targetKind === "pdf" && thread.pdfAnchor) {
      await jumpToPdfThread(this.app, thread, () => this.pdfController.syncAllPdfOverlays());
    } else {
      await jumpToMarkdownThread(this.app, thread);
    }
  }

  private async activateSidebarView(): Promise<CollabAnnotationsSidebarView | null> {
    const existing = this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE);
    let leaf: WorkspaceLeaf | null = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: COLLAB_ANNOTATIONS_VIEW_TYPE, active: true });
      }
    }
    if (leaf) {
      this.app.workspace.revealLeaf(leaf);
      return leaf.view instanceof CollabAnnotationsSidebarView ? leaf.view : null;
    }
    return null;
  }

  private async revealAndFocusThread(filePath: string, threadId: string): Promise<void> {
    const view = await this.activateSidebarView();
    view?.focusThread(filePath, threadId);
  }

  private forEachSidebar(fn: (view: CollabAnnotationsSidebarView) => void): void {
    for (const leaf of this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE)) {
      if (leaf.view instanceof CollabAnnotationsSidebarView) {
        fn(leaf.view);
      }
    }
  }

  private openPluginSettings(): void {
    const settingApi = (this.app as unknown as {
      setting?: { open: () => void; openTabById: (id: string) => void };
    }).setting;
    settingApi?.open();
    settingApi?.openTabById(this.manifest.id);
  }
}
