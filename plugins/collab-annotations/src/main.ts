// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import {
  buildExternalAgentPrompt,
  executePromptWithProfile,
  resolveActiveProfile,
  runBuiltinAgentReply,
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
  NewAnnotationModal,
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
  ThreadCategory,
  ThreadStatus,
} from "./types";

export default class CollabAnnotationsPlugin extends Plugin {
  settings: CollabAnnotationsSettings = { ...DEFAULT_SETTINGS };
  indexManager!: AnnotationIndexManager;
  api!: CollabAnnotationsPublicApi;
  private mdController!: MarkdownSelectionController;
  private pdfController!: PdfAnnotationController;
  private attachedDocs: Set<Document> = new Set();
  private statusBarItem: HTMLElement | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.indexManager = new AnnotationIndexManager(this.app, () => this.settings);

    // Expose clean public cross-plugin API for scholar-library & other plugins
    this.api = {
      version: "2.0.0",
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
          isPdfBoxMode: () => this.pdfController.isBoxSelectMode(),
          onTogglePdfBoxMode: () => this.togglePdfBoxMode(),
          onSyncInboxNow: () => this.rebuildAndSyncInbox(),
          onOpenExportModal: (cur) => this.openExportModal(cur),
          onJumpToThread: (thread) => this.jumpToThread(thread),
          onReplyThread: (thread, text, nextStatus) => this.replyToThread(thread, text, nextStatus),
          onEditReply: (thread, replyIdx, newBody) => this.editReply(thread, replyIdx, newBody),
          onDeleteReply: (thread, replyIdx) => this.confirmDeleteReply(thread, replyIdx),
          onAdoptReply: (thread, replyBody) => this.openAdoptReplyModal(thread, replyBody),
          onTriggerAgentReply: (thread, profileId) =>
            this.triggerBuiltinAgentReply(thread, profileId),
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
      name: "为当前选中文字添加原位协作批注（Markdown / PDF）",
      callback: () => void this.triggerAnnotationFromCurrentSelection(),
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
              void this.openNewMarkdownAnnotationFlow({
                file,
                quote: selected,
                mode: "source",
                knownLine: targetLine,
                anchorRect: { left: 100, top: 100, right: 160, bottom: 120 },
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
        name: saved.agentMode === "openai-api" ? (saved.apiModel || "默认 API 模型") : `本地 ${saved.cliCommand || "CLI"}`,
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
    }
  }

  async saveSettings(): Promise<void> {
    const toPersist: CollabAnnotationsSettings = {
      ...this.settings,
      apiProfiles: this.settings.apiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : "",
      })),
    };
    await this.saveData(toPersist);
    this.forEachSidebar((v) => v.notifySettingsChanged());
  }

  async rebuildAndSyncInbox(): Promise<void> {
    await this.indexManager.rebuildAll();
    await this.indexManager.syncInboxFileNow();
    this.pdfController.syncAllPdfOverlays();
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
   * translated text, abstracts, or AI summaries.
   */
  private async openExternalAnnotationFlow(req: ExternalAnnotationRequest): Promise<void> {
    const modal = new NewAnnotationModal(this.app, {
      title: "新建文献 / 译文批注",
      sourceLabel: req.sourceLabel,
      initialQuote: req.quote,
      defaultCategory: req.defaultCategory,
      settings: this.settings,
      onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
        const threadId = generateThreadId();
        let targetPath = req.targetFilePath?.trim();

        if (!targetPath && req.pdfPath) {
          targetPath = getPdfCompanionPath(req.pdfPath, this.settings);
        }
        if (!targetPath) {
          new Notice("未指定目标笔记路径，无法写入批注。");
          return;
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
          return;
        }

        if (targetFile instanceof TFile) {
          await this.indexManager.refreshFile(targetFile);
        }
        this.pdfController.syncAllPdfOverlays();
        new Notice(`已写入批注至 ${targetPath}`);

        await this.revealAndFocusThread(targetPath, threadId);
        if (triggerAgent) {
          void this.triggerAgentReplyById(targetPath, threadId, profileId, req.extraContext);
        }
      },
    });
    modal.open();
  }

  private async openNewMarkdownAnnotationFlow(sel: PendingMarkdownSelection): Promise<void> {
    try {
      const targetLine = await resolveMarkdownSelectionLine(this.app, sel);
      const modal = new NewAnnotationModal(this.app, {
        title: "新建 Markdown 批注",
        sourceLabel: `${sel.file.basename} · 第 ${targetLine + 1} 行`,
        initialQuote: sel.quote,
        defaultCategory: sel.defaultCategory,
        settings: this.settings,
        onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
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
          new Notice("已原位写入折叠批注 Callout。");

          if (createdId) {
            await this.revealAndFocusThread(sel.file.path, createdId);
            if (triggerAgent) {
              void this.triggerAgentReplyById(sel.file.path, createdId, profileId);
            }
          }
        },
      });
      modal.open();
    } catch (err) {
      console.error("[collab-annotations] openNewMarkdownAnnotationFlow failed:", err);
      new Notice(`打开批注弹窗失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private openNewPdfAnnotationFlow(sel: PendingPdfSelection): void {
    const isRect = !!sel.rect;
    const modal = new NewAnnotationModal(this.app, {
      title: isRect ? "新建 PDF 框选批注" : "新建 PDF 划词批注",
      sourceLabel: `${sel.pdfFile.path} · 第 ${sel.page} 页`,
      initialQuote: sel.quote,
      cropPreviewDataUrl: sel.cropPreviewDataUrl,
      settings: this.settings,
      onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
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
        new Notice(`已将 PDF 批注写入伴随笔记：${companionPath}`);

        await this.revealAndFocusThread(companionPath, threadId);
        if (triggerAgent) {
          void this.triggerAgentReplyById(companionPath, threadId, profileId, sel.pageContext);
        }
      },
    });
    modal.open();
  }

  private openAdoptReplyModal(thread: AnnotationThread, replyBody: string): void {
    const modal = new AdoptReplyModal(this.app, thread, replyBody, async ({ text, mode, markResolved }) => {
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
    });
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
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteThreadFromContent(data, file.path, thread.id).content;
        });
        await this.indexManager.refreshFile(file);
        this.pdfController.syncAllPdfOverlays();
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
    extraContext?: string
  ): Promise<void> {
    const thread =
      this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ??
      this.indexManager.findThreadById(threadId);
    if (!thread) {
      new Notice("未定位到目标批注线程，请刷新后重试。");
      return;
    }
    await this.triggerBuiltinAgentReply(thread, profileId, extraContext);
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
    extraContext?: string
  ): Promise<void> {
    if (this.settings.apiProfiles.length === 0) {
      new Notice("尚未配置内置模型预设，已为你打开设置；也可使用顶部「发Agent」交给外部 Agent。");
      this.openPluginSettings();
      return;
    }

    this.forEachSidebar((v) => v.setAgentBusy(thread.id, true));
    new Notice(`正在请求 ${this.settings.agentDisplayName} 回复批注〔${thread.id}〕…`);

    try {
      const res = await runBuiltinAgentReply(
        this.app,
        this.settings,
        thread,
        profileId,
        extraContext
      );
      await this.replyToThread(
        thread,
        res.replyMarkdown,
        "replied",
        this.settings.agentDisplayName || "Agent"
      );
      new Notice(`${this.settings.agentDisplayName}（${res.profileName}）已将回复写入原位 Callout。`);
    } catch (err) {
      new Notice(`Agent 回复失败：${err instanceof Error ? err.message : String(err)}`, 7000);
    } finally {
      this.forEachSidebar((v) => v.setAgentBusy(thread.id, false));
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
