// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { ItemView, MarkdownRenderer, MarkdownView, Notice, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import { buildExternalAgentPrompt } from "./agent-runner";
import { AnnotationIndexManager } from "./index-manager";
import { categoryToLabel, statusToLabel } from "./parser";
import {
  ALL_CATEGORIES,
  AnnotationThread,
  CollabAnnotationsSettings,
  ThreadCategory,
  ThreadStatus,
} from "./types";

export const COLLAB_ANNOTATIONS_VIEW_TYPE = "collab-annotations-view";

export interface SidebarViewActions {
  getSettings: () => CollabAnnotationsSettings;
  getIndexManager: () => AnnotationIndexManager;
  isPdfBoxMode: () => boolean;
  onTogglePdfBoxMode: () => void;
  onSyncInboxNow: () => Promise<void>;
  onOpenExportModal: (currentDocThreads: AnnotationThread[] | null) => void;
  onJumpToThread: (thread: AnnotationThread) => Promise<void>;
  onReplyThread: (thread: AnnotationThread, replyText: string, nextStatus: ThreadStatus) => Promise<void>;
  onEditReply: (thread: AnnotationThread, replyIndex: number, newBody: string) => Promise<void>;
  onDeleteReply: (thread: AnnotationThread, replyIndex: number) => void;
  onAdoptReply: (thread: AnnotationThread, replyBody: string) => void;
  onTriggerAgentReply: (thread: AnnotationThread, profileId?: string) => Promise<void>;
  onChangeStatus: (thread: AnnotationThread, nextStatus: ThreadStatus) => Promise<void>;
  onChangeCategory: (thread: AnnotationThread, nextCategory: ThreadCategory) => Promise<void>;
  onDeleteThread: (thread: AnnotationThread) => void;
  onOpenSettings: () => void;
}

type ActiveTab = "current" | "inbox";
type StatusFilter = "all" | ThreadStatus;
type CategoryFilter = "all" | ThreadCategory;
type KindFilter = "all" | "markdown" | "pdf";

export class CollabAnnotationsSidebarView extends ItemView {
  private readonly actions: SidebarViewActions;
  private activeTab: ActiveTab = "current";
  private statusFilter: StatusFilter = "all";
  private categoryFilter: CategoryFilter = "all";
  private kindFilter: KindFilter = "all";
  private searchQuery = "";
  private focusedThreadId: string | null = null;
  private editingReplyKey: string | null = null;
  private selectedProfileByThread: Map<string, string> = new Map();
  private busyAgentThreads: Set<string> = new Set();
  private activeDocPath: string | null = null;
  private activeDocIsPdf = false;
  private unsubscribeIndex: (() => void) | null = null;
  private listContainer: HTMLElement | null = null;
  private headerCountCurrent: HTMLElement | null = null;
  private headerCountInbox: HTMLElement | null = null;
  private boxModeBtn: HTMLButtonElement | null = null;

  constructor(leaf: WorkspaceLeaf, actions: SidebarViewActions) {
    super(leaf);
    this.actions = actions;
  }

  getViewType(): string {
    return COLLAB_ANNOTATIONS_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "协作批注";
  }

  getIcon(): string {
    return "message-square-text";
  }

  async onOpen(): Promise<void> {
    this.updateActiveDocumentContext();
    this.buildShell();
    this.renderThreadList();

    this.unsubscribeIndex = this.actions.getIndexManager().onChange(() => {
      this.renderThreadList();
    });
  }

  async onClose(): Promise<void> {
    this.unsubscribeIndex?.();
    this.unsubscribeIndex = null;
    this.contentEl.empty();
  }

  notifyActiveLeafChanged(): void {
    this.updateActiveDocumentContext();
    this.renderThreadList();
  }

  notifySettingsChanged(): void {
    this.renderThreadList();
  }

  notifyPdfBoxModeChanged(active: boolean): void {
    if (this.boxModeBtn) {
      this.boxModeBtn.classList.toggle("is-active", active);
      const label = this.boxModeBtn.querySelector(".ca-tool-label");
      if (label) {
        label.textContent = active ? "框选:开" : "框选";
      }
    }
  }

  setAgentBusy(threadId: string, busy: boolean): void {
    if (busy) this.busyAgentThreads.add(threadId);
    else this.busyAgentThreads.delete(threadId);
    this.renderThreadList();
  }

  focusThread(_filePath: string, threadId: string): void {
    this.focusedThreadId = threadId;
    const curThreads = this.getCurrentDocumentThreads();
    const inCurrent = curThreads.some((t) => t.id === threadId);
    this.activeTab = inCurrent ? "current" : "inbox";
    if (!inCurrent) {
      this.statusFilter = "all";
      this.categoryFilter = "all";
    }
    this.buildShell();
    this.renderThreadList();

    window.setTimeout(() => {
      const card = this.contentEl.querySelector(`.ca-thread-card[data-thread-id="${threadId}"]`) as HTMLElement | null;
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.remove("ca-flash-target");
        void card.offsetWidth;
        card.classList.add("ca-flash-target");
        const input = card.querySelector("textarea.ca-reply-input") as HTMLTextAreaElement | null;
        input?.focus();
        window.setTimeout(() => card.classList.remove("ca-flash-target"), 1800);
      }
    }, 80);
  }

  private updateActiveDocumentContext(): void {
    const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (activeView?.file) {
      this.activeDocPath = activeView.file.path;
      this.activeDocIsPdf = false;
      return;
    }

    const activeLeaf = this.app.workspace.getMostRecentLeaf();
    if (activeLeaf && activeLeaf.view !== this) {
      const file = (activeLeaf.view as unknown as { file?: TFile }).file;
      if (file instanceof TFile) {
        this.activeDocPath = file.path;
        this.activeDocIsPdf = file.extension.toLowerCase() === "pdf";
        return;
      }
    }

    if (!this.activeDocPath) {
      const mdLeaf = this.app.workspace.getLeavesOfType("markdown")[0];
      const mdFile = (mdLeaf?.view as MarkdownView | undefined)?.file;
      if (mdFile instanceof TFile) {
        this.activeDocPath = mdFile.path;
        this.activeDocIsPdf = false;
        return;
      }
      const pdfLeaf = this.app.workspace.getLeavesOfType("pdf")[0];
      const pdfFile = (pdfLeaf?.view as unknown as { file?: TFile } | undefined)?.file;
      if (pdfFile instanceof TFile) {
        this.activeDocPath = pdfFile.path;
        this.activeDocIsPdf = true;
      }
    }
  }

  getCurrentDocumentThreads(): AnnotationThread[] {
    if (!this.activeDocPath) return [];
    const idx = this.actions.getIndexManager();
    if (this.activeDocIsPdf) {
      return idx.getThreadsForPdf(this.activeDocPath);
    }
    return idx.getThreadsForFile(this.activeDocPath);
  }

  private createToolButton(
    parent: HTMLElement,
    iconName: string,
    label: string,
    title: string,
    extraCls = ""
  ): HTMLButtonElement {
    const btn = parent.createEl("button", {
      cls: `ca-tool-btn ${extraCls}`.trim(),
      attr: { type: "button", title },
    });
    const iconEl = btn.createSpan({ cls: "ca-tool-icon" });
    setIcon(iconEl, iconName);
    btn.createSpan({ cls: "ca-tool-label", text: label });
    return btn;
  }

  private buildShell(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-sidebar");

    // 1. Segmented Control Tabs
    const topBar = contentEl.createDiv({ cls: "ca-sidebar-topbar" });
    const segmented = topBar.createDiv({ cls: "ca-segmented" });

    const tabCurrent = segmented.createEl("button", {
      cls: `ca-seg-btn ${this.activeTab === "current" ? "is-active" : ""}`,
      attr: { type: "button" },
    });
    tabCurrent.createSpan({ cls: "ca-seg-label", text: "当前文档" });
    this.headerCountCurrent = tabCurrent.createSpan({ cls: "ca-seg-badge", text: "0" });
    tabCurrent.addEventListener("click", () => {
      this.activeTab = "current";
      this.buildShell();
      this.renderThreadList();
    });

    const tabInbox = segmented.createEl("button", {
      cls: `ca-seg-btn ${this.activeTab === "inbox" ? "is-active" : ""}`,
      attr: { type: "button" },
    });
    tabInbox.createSpan({ cls: "ca-seg-label", text: "全库待办" });
    this.headerCountInbox = tabInbox.createSpan({ cls: "ca-seg-badge", text: "0" });
    tabInbox.addEventListener("click", () => {
      this.activeTab = "inbox";
      this.buildShell();
      this.renderThreadList();
    });

    // 2. Compact 4-action Toolbar
    const tools = contentEl.createDiv({ cls: "ca-toolbar ca-toolbar-4" });

    this.boxModeBtn = this.createToolButton(
      tools,
      "crop",
      this.actions.isPdfBoxMode() ? "框选:开" : "框选",
      "开启/关闭 PDF 矩形区域框选截图模式（平时也可按 Alt+拖拽）",
      this.actions.isPdfBoxMode() ? "is-active" : ""
    );
    this.boxModeBtn.addEventListener("click", () => this.actions.onTogglePdfBoxMode());

    const copyAgentBtn = this.createToolButton(
      tools,
      "bot",
      "发Agent",
      "复制待回复批注任务提示词，粘贴给 Antigravity / Claude Code / Codex"
    );
    copyAgentBtn.addEventListener("click", async () => {
      const threads =
        this.activeTab === "current"
          ? this.getCurrentDocumentThreads()
          : this.actions.getIndexManager().getAllThreads();
      const openCount = threads.filter((t) => t.status === "open").length;
      if (openCount === 0) {
        new Notice("当前视图没有待回复的批注。");
        return;
      }
      const label =
        this.activeTab === "current" && this.activeDocPath
          ? this.activeDocPath
          : "全库待办";
      const prompt = buildExternalAgentPrompt(this.actions.getSettings(), threads, label);
      await navigator.clipboard.writeText(prompt);
      new Notice(`已复制 ${openCount} 条待回复批注的外部 Agent 任务提示词。`);
    });

    const exportBtn = this.createToolButton(
      tools,
      "file-output",
      "导出",
      "将当前文档或全库批注按分类与状态汇总导出为 Markdown 复盘报告"
    );
    exportBtn.addEventListener("click", () => {
      this.actions.onOpenExportModal(this.activeDocPath ? this.getCurrentDocumentThreads() : null);
    });

    const syncBtn = this.createToolButton(
      tools,
      "refresh-cw",
      "同步",
      "重新扫描全库批注并刷新外部 Agent 待办索引文件"
    );
    syncBtn.addEventListener("click", async () => {
      await this.actions.onSyncInboxNow();
      new Notice("全库批注与待办索引已刷新。");
    });

    // 3. Status + Category Filters & Search
    const filterBar = contentEl.createDiv({ cls: "ca-filters" });
    const statuses: Array<[StatusFilter, string, string]> = [
      ["all", "全部", ""],
      ["open", "待回复", "dot-open"],
      ["replied", "已回复", "dot-replied"],
      ["resolved", "已解决", "dot-resolved"],
    ];
    const chipRow = filterBar.createDiv({ cls: "ca-chip-row" });
    for (const [val, label, dotCls] of statuses) {
      const chip = chipRow.createEl("button", {
        cls: `ca-chip ${this.statusFilter === val ? "is-active" : ""}`,
        attr: { type: "button" },
      });
      if (dotCls) chip.createSpan({ cls: `ca-chip-dot ${dotCls}` });
      chip.createSpan({ text: label });
      chip.addEventListener("click", () => {
        this.statusFilter = val;
        this.buildShell();
        this.renderThreadList();
      });
    }

    // Category filter row
    const catRow = filterBar.createDiv({ cls: "ca-chip-row" });
    const allCatChip = catRow.createEl("button", {
      cls: `ca-chip ${this.categoryFilter === "all" ? "is-active" : ""}`,
      text: "全部分类",
      attr: { type: "button" },
    });
    allCatChip.addEventListener("click", () => {
      this.categoryFilter = "all";
      this.buildShell();
      this.renderThreadList();
    });
    for (const cat of ALL_CATEGORIES) {
      const cChip = catRow.createEl("button", {
        cls: `ca-chip ca-cat-chip-${cat} ${this.categoryFilter === cat ? "is-active" : ""}`,
        text: categoryToLabel(cat),
        attr: { type: "button" },
      });
      cChip.addEventListener("click", () => {
        this.categoryFilter = cat;
        this.buildShell();
        this.renderThreadList();
      });
    }

    if (this.activeTab === "inbox") {
      const kindRow = filterBar.createDiv({ cls: "ca-chip-row" });
      const kinds: Array<[KindFilter, string]> = [
        ["all", "全部来源"],
        ["markdown", "Markdown"],
        ["pdf", "PDF"],
      ];
      for (const [val, label] of kinds) {
        const chip = kindRow.createEl("button", {
          cls: `ca-chip ca-chip-kind ${this.kindFilter === val ? "is-active" : ""}`,
          text: label,
          attr: { type: "button" },
        });
        chip.addEventListener("click", () => {
          this.kindFilter = val;
          this.buildShell();
          this.renderThreadList();
        });
      }
    }

    const searchWrap = filterBar.createDiv({ cls: "ca-search-wrap" });
    const searchIcon = searchWrap.createSpan({ cls: "ca-search-icon" });
    setIcon(searchIcon, "search");
    const searchInput = searchWrap.createEl("input", {
      cls: "ca-search-input",
      attr: { type: "search", placeholder: "搜索选文、笔记或回复…" },
    });
    searchInput.value = this.searchQuery;
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.trim().toLowerCase();
      this.renderThreadList();
    });

    this.listContainer = contentEl.createDiv({ cls: "ca-thread-list" });
  }

  private renderThreadList(): void {
    const idx = this.actions.getIndexManager();
    const curThreads = this.getCurrentDocumentThreads();
    const allThreads = idx.getAllThreads();
    const openTotal = allThreads.filter((t) => t.status === "open").length;

    if (this.headerCountCurrent) {
      this.headerCountCurrent.textContent = String(curThreads.length);
    }
    if (this.headerCountInbox) {
      this.headerCountInbox.textContent = String(openTotal);
    }

    if (!this.listContainer) return;
    const container = this.listContainer;
    container.empty();

    if (this.activeTab === "current") {
      const docBanner = container.createDiv({ cls: "ca-current-doc-banner" });
      const docIcon = docBanner.createSpan({ cls: "ca-doc-icon" });
      setIcon(docIcon, this.activeDocIsPdf ? "file-text" : "book-open");
      const docText = docBanner.createSpan({ cls: "ca-doc-name" });
      if (this.activeDocPath) {
        const shortName = this.activeDocPath.split("/").pop()?.replace(/\.md$/i, "") ?? this.activeDocPath;
        docText.setText(shortName);
        docBanner.title = this.activeDocPath;
      } else {
        docText.setText("未打开笔记或 PDF");
      }
    }

    const sourceList = this.activeTab === "current" ? curThreads : allThreads;
    const filtered = sourceList.filter((t) => {
      if (this.statusFilter !== "all" && t.status !== this.statusFilter) return false;
      if (this.categoryFilter !== "all" && t.category !== this.categoryFilter) return false;
      if (this.activeTab === "inbox" && this.kindFilter !== "all" && t.targetKind !== this.kindFilter) {
        return false;
      }
      if (this.searchQuery) {
        const hay = [
          t.filePath,
          t.pdfAnchor?.pdfPath ?? "",
          t.quote,
          t.sourceTag ?? "",
          t.creator,
          t.id,
          categoryToLabel(t.category),
          ...t.replies.map((r) => `${r.author} ${r.body}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      const empty = container.createDiv({ cls: "ca-empty-state" });
      const emptyIcon = empty.createDiv({ cls: "ca-empty-icon" });
      setIcon(emptyIcon, "message-square-dashed");
      empty.createDiv({
        cls: "ca-empty-title",
        text: this.activeTab === "current" ? "当前文档暂无批注" : "暂无符合条件的批注",
      });
      if (this.activeTab === "current") {
        const hints = empty.createDiv({ cls: "ca-empty-hints" });
        hints.createDiv({ text: "• 笔记：阅读/编辑视图划词点「批注」或右键" });
        hints.createDiv({ text: "• PDF：划词或 Alt+拖拽框选公式图表" });
        hints.createDiv({ text: "• 文献伴读：在双语译文/摘要中直接划词批注" });
      }
      return;
    }

    for (const thread of filtered) {
      this.renderThreadCard(container, thread);
    }
  }

  private renderThreadCard(container: HTMLElement, thread: AnnotationThread): void {
    const card = container.createDiv({
      cls: `ca-thread-card ca-card-status-${thread.status} ca-card-cat-${thread.category} ${
        this.focusedThreadId === thread.id ? "is-focused" : ""
      }`,
      attr: { "data-thread-id": thread.id },
    });

    // Header row
    const head = card.createDiv({ cls: "ca-card-head" });
    head.createSpan({
      cls: `ca-status-pill ca-pill-${thread.status}`,
      text: statusToLabel(thread.status),
    });

    // Clickable category pill to cycle or switch category cleanly
    const catSelect = head.createEl("select", {
      cls: `ca-cat-select ca-cat-pill-${thread.category}`,
      attr: { title: "点击切换批注分类" },
    });
    for (const c of ALL_CATEGORIES) {
      const opt = catSelect.createEl("option", { value: c, text: categoryToLabel(c) });
      if (c === thread.category) opt.selected = true;
    }
    catSelect.addEventListener("change", () => {
      void this.actions.onChangeCategory(thread, catSelect.value as ThreadCategory);
    });

    const locText =
      thread.targetKind === "pdf" && thread.pdfAnchor
        ? `PDF p.${thread.pdfAnchor.page}`
        : `L${thread.startLine + 1}`;
    head.createSpan({ cls: "ca-loc-tag", text: locText, attr: { title: `编号：${thread.id}` } });

    const jumpBtn = head.createEl("button", {
      cls: "ca-icon-link-btn",
      attr: { type: "button", title: "跳转到原文行或 PDF 精确位置" },
    });
    const jumpIcon = jumpBtn.createSpan({ cls: "ca-btn-icon" });
    setIcon(jumpIcon, "crosshair");
    jumpBtn.createSpan({ text: "定位" });
    jumpBtn.addEventListener("click", () => void this.actions.onJumpToThread(thread));

    if (this.activeTab === "inbox") {
      const sourceName =
        thread.targetKind === "pdf" && thread.pdfAnchor ? thread.pdfAnchor.pdfPath : thread.filePath;
      const shortFile = sourceName.split("/").pop()?.replace(/\.md$/i, "") ?? sourceName;
      const pathRow = card.createDiv({ cls: "ca-card-filepath", text: shortFile });
      pathRow.title = sourceName;
      pathRow.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }

    if (thread.sourceTag) {
      card.createDiv({ cls: "ca-source-tag", text: `来源：${thread.sourceTag}` });
    }

    if (thread.quote) {
      const quoteEl = card.createDiv({ cls: "ca-card-quote" });
      quoteEl.setText(thread.quote);
      quoteEl.title = "点击定位原文";
      quoteEl.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }

    if (thread.imagePath) {
      const imgWrap = card.createDiv({ cls: "ca-card-image" });
      void MarkdownRenderer.render(this.app, `![[${thread.imagePath}]]`, imgWrap, thread.filePath, this);
    }

    // Replies list (with per-reply inline edit, delete & adopt-into-prose!)
    const repliesBox = card.createDiv({ cls: "ca-replies" });
    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek/i.test(reply.author);
      const replyKey = `${thread.id}::${idx}`;
      const isEditing = this.editingReplyKey === replyKey;

      const item = repliesBox.createDiv({ cls: `ca-reply-item ${isAgent ? "is-agent-msg" : ""}` });
      const meta = item.createDiv({ cls: "ca-reply-meta" });
      meta.createSpan({
        cls: `ca-reply-author ${isAgent ? "is-agent" : ""}`,
        text: reply.author,
      });

      const metaRight = meta.createDiv({ cls: "ca-reply-meta-right" });
      if (reply.timestamp) {
        const compactTime = reply.timestamp.slice(5);
        metaRight.createSpan({ cls: "ca-reply-time", text: compactTime, attr: { title: reply.timestamp } });
      }

      // Hover micro-actions on each reply
      const miniActs = metaRight.createDiv({ cls: "ca-reply-mini-actions" });

      if (thread.targetKind === "markdown") {
        const adoptBtn = miniActs.createEl("button", {
          cls: "ca-mini-btn ca-mini-adopt",
          text: "采纳",
          attr: { type: "button", title: "将本条建议写回正文（替换选文或插入段落下方）" },
        });
        adoptBtn.addEventListener("click", () => this.actions.onAdoptReply(thread, reply.body));
      }

      const editBtn = miniActs.createEl("button", {
        cls: "ca-mini-btn",
        attr: { type: "button", title: "编辑本条回复" },
      });
      setIcon(editBtn, "pencil");
      editBtn.addEventListener("click", () => {
        this.editingReplyKey = isEditing ? null : replyKey;
        this.renderThreadList();
      });

      const delReplyBtn = miniActs.createEl("button", {
        cls: "ca-mini-btn ca-mini-danger",
        attr: { type: "button", title: "删除本条回复" },
      });
      setIcon(delReplyBtn, "x");
      delReplyBtn.addEventListener("click", () => this.actions.onDeleteReply(thread, idx));

      if (isEditing) {
        const editBox = item.createDiv({ cls: "ca-reply-edit-box" });
        const ta = editBox.createEl("textarea", {
          cls: "ca-reply-input",
          attr: { rows: "3" },
        });
        ta.value = reply.body;
        const editBtns = editBox.createDiv({ cls: "ca-reply-edit-actions" });
        const saveEditBtn = editBtns.createEl("button", {
          cls: "ca-btn ca-btn-primary",
          text: "保存",
          attr: { type: "button" },
        });
        const cancelEditBtn = editBtns.createEl("button", {
          cls: "ca-btn",
          text: "取消",
          attr: { type: "button" },
        });

        const commitEdit = async () => {
          const val = ta.value.trim();
          if (!val) return;
          saveEditBtn.disabled = true;
          this.editingReplyKey = null;
          await this.actions.onEditReply(thread, idx, val);
        };
        saveEditBtn.addEventListener("click", () => void commitEdit());
        cancelEditBtn.addEventListener("click", () => {
          this.editingReplyKey = null;
          this.renderThreadList();
        });
        ta.addEventListener("keydown", (ev) => {
          if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            void commitEdit();
          } else if (ev.key === "Escape") {
            this.editingReplyKey = null;
            this.renderThreadList();
          }
        });
        window.setTimeout(() => ta.focus(), 20);
      } else {
        const bodyEl = item.createDiv({ cls: "ca-reply-body" });
        void MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this);
      }
    });

    // Reply composer + multi-profile selector
    const composer = card.createDiv({ cls: "ca-composer" });
    const textarea = composer.createEl("textarea", {
      cls: "ca-reply-input",
      attr: {
        rows: "2",
        placeholder: `回复（Ctrl+Enter 发送）…`,
      },
    });

    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];

    let selectedProfileId =
      this.selectedProfileByThread.get(thread.id) ?? settings.activeProfileId ?? profiles[0]?.id;
    if (profiles.length > 1) {
      const profileRow = composer.createDiv({ cls: "ca-profile-row" });
      const sel = profileRow.createEl("select", {
        cls: "ca-profile-select",
        attr: { title: "选择本次调用的内置模型预设" },
      });
      for (const p of profiles) {
        const opt = sel.createEl("option", { value: p.id, text: `模型：${p.name}` });
        if (p.id === selectedProfileId) opt.selected = true;
      }
      sel.addEventListener("change", () => {
        selectedProfileId = sel.value;
        this.selectedProfileByThread.set(thread.id, sel.value);
      });
    }

    const btnRow = composer.createDiv({ cls: "ca-card-actions" });

    const sendBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-primary",
      text: "回复",
      attr: { type: "button", title: `以「${settings.authorName || "我"}」身份写入回复` },
    });

    const submitReply = async () => {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
      sendBtn.disabled = true;
      try {
        const curAuthor = (settings.authorName || "我").trim();
        const nextStatus: ThreadStatus =
          thread.status === "replied" && curAuthor === thread.creator ? "open" : "replied";
        await this.actions.onReplyThread(thread, text, nextStatus);
        textarea.value = "";
      } finally {
        sendBtn.disabled = false;
      }
    };

    sendBtn.addEventListener("click", () => void submitReply());
    textarea.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        void submitReply();
      }
    });

    const isBusy = this.busyAgentThreads.has(thread.id);
    const agentBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-agent",
      text: isBusy ? "思考中…" : "Agent",
      attr: {
        type: "button",
        title:
          profiles.length === 0
            ? "未配置内置模型预设，点击前往设置或使用顶部「发Agent」"
            : "调用选中的内置模型预设生成并原位写入回复",
      },
    });
    agentBtn.disabled = isBusy;
    agentBtn.addEventListener("click", () => {
      if (profiles.length === 0) {
        new Notice("尚未配置内置模型预设，已打开设置；也可直接点击顶部「发Agent」交给外部 Agent。");
        this.actions.onOpenSettings();
        return;
      }
      void this.actions.onTriggerAgentReply(thread, selectedProfileId);
    });

    const toggleResolveBtn = btnRow.createEl("button", {
      cls: "ca-btn",
      text: thread.status === "resolved" ? "重开" : "解决",
      attr: {
        type: "button",
        title:
          thread.status === "resolved"
            ? "重新打开并放回待办列表"
            : "标记为已解决（原位保留折叠 Callout）",
      },
    });
    toggleResolveBtn.addEventListener("click", () => {
      const next: ThreadStatus = thread.status === "resolved" ? "open" : "resolved";
      void this.actions.onChangeStatus(thread, next);
    });

    const delBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-icon-only ca-btn-danger",
      attr: { type: "button", title: "彻底删除此批注线程" },
    });
    setIcon(delBtn, "trash-2");
    delBtn.addEventListener("click", () => {
      this.actions.onDeleteThread(thread);
    });
  }
}
