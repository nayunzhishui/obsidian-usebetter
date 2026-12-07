// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import {
  ItemView,
  MarkdownRenderer,
  MarkdownView,
  Menu,
  Notice,
  setIcon,
  TFile,
  WorkspaceLeaf,
} from "obsidian";
import { buildExternalAgentPrompt, resolveActiveProfile } from "./agent-runner";
import { AnnotationIndexManager } from "./index-manager";
import { categoryToLabel, statusToLabel } from "./parser";
import { formatToolStepLabel, getToolStepIcon } from "./popover-chat";
import {
  ALL_CATEGORIES,
  AnnotationThread,
  CollabAnnotationsSettings,
  LiveStreamState,
  SavedReplyTrace,
  ThreadCategory,
  ThreadStatus,
} from "./types";

export const COLLAB_ANNOTATIONS_VIEW_TYPE = "collab-annotations-view";

export interface SidebarViewActions {
  getSettings: () => CollabAnnotationsSettings;
  getIndexManager: () => AnnotationIndexManager;
  getLiveStream: (threadId: string) => LiveStreamState | undefined;
  getReplyTrace: (threadId: string, replyIndex: number) => SavedReplyTrace | undefined;
  onStreamChange: (listener: (threadId: string) => void) => () => void;
  onToggleInstantMode: (next: boolean) => Promise<void>;
  isPdfBoxMode: () => boolean;
  onTogglePdfBoxMode: () => void;
  onSyncInboxNow: () => Promise<void>;
  onOpenExportModal: (currentDocThreads: AnnotationThread[] | null) => void;
  onJumpToThread: (thread: AnnotationThread) => Promise<void>;
  onOpenThreadPopover: (thread: AnnotationThread) => void;
  onReplyThread: (
    thread: AnnotationThread,
    replyText: string,
    opts?: { triggerAgent?: boolean; profileId?: string; allowWebTool?: boolean }
  ) => Promise<void>;
  onEditReply: (thread: AnnotationThread, replyIndex: number, newBody: string) => Promise<void>;
  onDeleteReply: (thread: AnnotationThread, replyIndex: number) => void;
  onAdoptReply: (thread: AnnotationThread, replyBody: string) => void;
  onTriggerAgentReply: (
    thread: AnnotationThread,
    opts?: { profileId?: string; allowWebTool?: boolean }
  ) => Promise<void>;
  onEscalateToCli: (thread: AnnotationThread) => Promise<void>;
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
  private searchOpen = false;
  private searchQuery = "";
  private focusedThreadId: string | null = null;
  private editingReplyKey: string | null = null;
  private selectedProfileByThread: Map<string, string> = new Map();
  private expandedTraceKeys: Set<string> = new Set();
  private liveReasoningExpanded: Map<string, boolean> = new Map();
  private lastStreamRenderByThread: Map<string, number> = new Map();

  private activeDocPath: string | null = null;
  private activeDocIsPdf = false;
  private unsubscribeIndex: (() => void) | null = null;
  private unsubscribeStream: (() => void) | null = null;

  private listContainer: HTMLElement | null = null;
  private headerCountCurrent: HTMLElement | null = null;
  private headerCountInbox: HTMLElement | null = null;
  private instantBtnEl: HTMLButtonElement | null = null;
  private filterBtnEl: HTMLButtonElement | null = null;
  private pdfBoxIndicatorEl: HTMLElement | null = null;
  private searchBarWrap: HTMLElement | null = null;
  private searchInputEl: HTMLInputElement | null = null;
  private activeFilterStripEl: HTMLElement | null = null;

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
    this.unsubscribeStream = this.actions.onStreamChange((threadId) => {
      this.updateLiveStreamSlot(threadId);
    });
  }

  async onClose(): Promise<void> {
    this.unsubscribeIndex?.();
    this.unsubscribeIndex = null;
    this.unsubscribeStream?.();
    this.unsubscribeStream = null;
    this.contentEl.empty();
  }

  notifyActiveLeafChanged(): void {
    this.updateActiveDocumentContext();
    this.renderThreadList();
  }

  notifySettingsChanged(): void {
    this.syncHeaderChromeState();
    this.renderThreadList();
  }

  notifyPdfBoxModeChanged(active: boolean): void {
    if (this.pdfBoxIndicatorEl) {
      this.pdfBoxIndicatorEl.classList.toggle("is-hidden", !active);
    }
  }

  focusThread(_filePath: string, threadId: string): void {
    this.focusedThreadId = threadId;
    const curThreads = this.getCurrentDocumentThreads();
    const inCurrent = curThreads.some((t) => t.id === threadId);
    this.activeTab = inCurrent ? "current" : "inbox";
    if (!inCurrent) {
      this.statusFilter = "all";
      this.categoryFilter = "all";
      this.kindFilter = "all";
    }
    this.buildShell();
    this.renderThreadList();

    window.setTimeout(() => {
      const card = this.contentEl.querySelector(
        `.ca-thread-item[data-thread-id="${threadId}"]`
      ) as HTMLElement | null;
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.remove("ca-flash-target");
        void card.offsetWidth;
        card.classList.add("ca-flash-target");
        const input = card.querySelector("textarea.ca-composer-input") as HTMLTextAreaElement | null;
        input?.focus();
        window.setTimeout(() => card.classList.remove("ca-flash-target"), 1600);
      }
    }, 60);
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
    return this.activeDocIsPdf
      ? idx.getThreadsForPdf(this.activeDocPath)
      : idx.getThreadsForFile(this.activeDocPath);
  }

  private hasActiveFilters(): boolean {
    return (
      this.statusFilter !== "all" ||
      this.categoryFilter !== "all" ||
      (this.activeTab === "inbox" && this.kindFilter !== "all")
    );
  }

  private buildShell(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-sidebar");

    // 1. Calm single-row Linear x Notion header
    const header = contentEl.createDiv({ cls: "ca-header" });

    const tabs = header.createDiv({ cls: "ca-tabs" });

    const tabCurrent = tabs.createEl("button", {
      cls: `ca-tab ${this.activeTab === "current" ? "is-active" : ""}`,
      attr: { type: "button" },
    });
    tabCurrent.createSpan({ text: "本文" });
    this.headerCountCurrent = tabCurrent.createSpan({ cls: "ca-tab-count", text: "0" });
    tabCurrent.addEventListener("click", () => {
      if (this.activeTab === "current") return;
      this.activeTab = "current";
      this.buildShell();
      this.renderThreadList();
    });

    const tabInbox = tabs.createEl("button", {
      cls: `ca-tab ${this.activeTab === "inbox" ? "is-active" : ""}`,
      attr: { type: "button" },
    });
    tabInbox.createSpan({ text: "全库" });
    this.headerCountInbox = tabInbox.createSpan({ cls: "ca-tab-count", text: "0" });
    tabInbox.addEventListener("click", () => {
      if (this.activeTab === "inbox") return;
      this.activeTab = "inbox";
      this.buildShell();
      this.renderThreadList();
    });

    const headerActions = header.createDiv({ cls: "ca-header-actions" });

    // Subtle PDF box-select active pill (hidden unless PDF box mode is ON)
    this.pdfBoxIndicatorEl = headerActions.createEl("button", {
      cls: `ca-box-pill ${this.actions.isPdfBoxMode() ? "" : "is-hidden"}`,
      text: "框选中",
      attr: { type: "button", title: "点击退出 PDF 框选模式（或按 Esc）" },
    });
    this.pdfBoxIndicatorEl.addEventListener("click", () => this.actions.onTogglePdfBoxMode());

    // Instant Mode 1-click toggle
    this.instantBtnEl = headerActions.createEl("button", {
      cls: "ca-icon-ghost",
      attr: { type: "button" },
    });
    setIcon(this.instantBtnEl, "zap");
    this.instantBtnEl.addEventListener("click", async () => {
      const next = !this.actions.getSettings().autoInstantReply;
      await this.actions.onToggleInstantMode(next);
      this.syncHeaderChromeState();
      new Notice(next ? "即时伴聊已开启：批注后立即流式回复。" : "已切为静默批注模式。");
    });

    // Search toggle
    const searchToggleBtn = headerActions.createEl("button", {
      cls: `ca-icon-ghost ${this.searchOpen || this.searchQuery ? "is-active" : ""}`,
      attr: { type: "button", title: "搜索批注" },
    });
    setIcon(searchToggleBtn, "search");
    searchToggleBtn.addEventListener("click", () => {
      this.searchOpen = !this.searchOpen;
      if (!this.searchOpen && this.searchQuery) {
        this.searchQuery = "";
        if (this.searchInputEl) this.searchInputEl.value = "";
        this.renderThreadList();
      }
      this.searchBarWrap?.classList.toggle("is-hidden", !this.searchOpen);
      searchToggleBtn.classList.toggle("is-active", this.searchOpen);
      if (this.searchOpen) {
        window.setTimeout(() => this.searchInputEl?.focus(), 20);
      }
    });

    // Filter menu trigger (replaces 3 stacked chip rows!)
    this.filterBtnEl = headerActions.createEl("button", {
      cls: "ca-icon-ghost ca-filter-btn",
      attr: { type: "button", title: "筛选状态与分类" },
    });
    setIcon(this.filterBtnEl, "sliders-horizontal");
    this.filterBtnEl.addEventListener("click", (ev) => this.openFilterMenu(ev));

    // Overflow more-actions menu
    const moreBtn = headerActions.createEl("button", {
      cls: "ca-icon-ghost",
      attr: { type: "button", title: "更多操作" },
    });
    setIcon(moreBtn, "more-horizontal");
    moreBtn.addEventListener("click", (ev) => this.openMoreMenu(ev));

    // 2. Collapsible inline search bar (hidden by default)
    this.searchBarWrap = contentEl.createDiv({
      cls: `ca-search-drawer ${this.searchOpen || this.searchQuery ? "" : "is-hidden"}`,
    });
    const searchIc = this.searchBarWrap.createSpan({ cls: "ca-search-icon" });
    setIcon(searchIc, "search");
    this.searchInputEl = this.searchBarWrap.createEl("input", {
      cls: "ca-search-input",
      attr: { type: "search", placeholder: "搜索选文、笔记或对话…" },
    });
    this.searchInputEl.value = this.searchQuery;
    this.searchInputEl.addEventListener("input", () => {
      this.searchQuery = this.searchInputEl?.value.trim().toLowerCase() ?? "";
      this.renderThreadList();
    });

    // 3. Quiet active-filter summary strip (only visible when a filter is active)
    this.activeFilterStripEl = contentEl.createDiv({ cls: "ca-active-filters is-hidden" });

    // 4. Main editorial thread feed
    this.listContainer = contentEl.createDiv({ cls: "ca-thread-feed" });

    this.syncHeaderChromeState();
  }

  private syncHeaderChromeState(): void {
    const settings = this.actions.getSettings();
    if (this.instantBtnEl) {
      this.instantBtnEl.classList.toggle("is-accent-on", settings.autoInstantReply);
      this.instantBtnEl.title = settings.autoInstantReply
        ? "即时伴聊已开（划词/追问自动流式回复，点击切静默）"
        : "静默批注模式（点击开启即时伴聊）";
    }
    if (this.filterBtnEl) {
      this.filterBtnEl.classList.toggle("has-active-filter", this.hasActiveFilters());
    }
    if (this.pdfBoxIndicatorEl) {
      this.pdfBoxIndicatorEl.classList.toggle("is-hidden", !this.actions.isPdfBoxMode());
    }
    this.renderActiveFilterStrip();
  }

  private renderActiveFilterStrip(): void {
    const el = this.activeFilterStripEl;
    if (!el) return;
    el.empty();
    if (!this.hasActiveFilters()) {
      el.classList.add("is-hidden");
      return;
    }
    el.classList.remove("is-hidden");

    const labels: string[] = [];
    if (this.statusFilter !== "all") labels.push(statusToLabel(this.statusFilter));
    if (this.categoryFilter !== "all") labels.push(categoryToLabel(this.categoryFilter));
    if (this.activeTab === "inbox" && this.kindFilter !== "all") {
      labels.push(this.kindFilter === "pdf" ? "PDF" : "Markdown");
    }
    el.createSpan({ cls: "ca-active-filter-text", text: `筛选：${labels.join(" · ")}` });
    const clearBtn = el.createEl("button", {
      cls: "ca-inline-link-btn",
      text: "清除",
      attr: { type: "button" },
    });
    clearBtn.addEventListener("click", () => {
      this.statusFilter = "all";
      this.categoryFilter = "all";
      this.kindFilter = "all";
      this.syncHeaderChromeState();
      this.renderThreadList();
    });
  }

  private openFilterMenu(ev: MouseEvent): void {
    const menu = new Menu();

    const statuses: Array<[StatusFilter, string]> = [
      ["all", "全部状态"],
      ["open", "待回复"],
      ["replied", "已回复"],
      ["resolved", "已解决"],
    ];
    for (const [val, label] of statuses) {
      menu.addItem((item) => {
        item
          .setTitle(label)
          .setChecked(this.statusFilter === val)
          .onClick(() => {
            this.statusFilter = val;
            this.syncHeaderChromeState();
            this.renderThreadList();
          });
      });
    }

    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("全部分类")
        .setChecked(this.categoryFilter === "all")
        .onClick(() => {
          this.categoryFilter = "all";
          this.syncHeaderChromeState();
          this.renderThreadList();
        });
    });
    for (const cat of ALL_CATEGORIES) {
      menu.addItem((item) => {
        item
          .setTitle(categoryToLabel(cat))
          .setChecked(this.categoryFilter === cat)
          .onClick(() => {
            this.categoryFilter = cat;
            this.syncHeaderChromeState();
            this.renderThreadList();
          });
      });
    }

    if (this.activeTab === "inbox") {
      menu.addSeparator();
      const kinds: Array<[KindFilter, string]> = [
        ["all", "全部来源（Markdown + PDF）"],
        ["markdown", "仅 Markdown 笔记"],
        ["pdf", "仅 PDF 批注"],
      ];
      for (const [val, label] of kinds) {
        menu.addItem((item) => {
          item
            .setTitle(label)
            .setChecked(this.kindFilter === val)
            .onClick(() => {
              this.kindFilter = val;
              this.syncHeaderChromeState();
              this.renderThreadList();
            });
        });
      }
    }

    menu.showAtMouseEvent(ev);
  }

  private openMoreMenu(ev: MouseEvent): void {
    const menu = new Menu();
    const boxActive = this.actions.isPdfBoxMode();

    menu.addItem((item) => {
      item
        .setTitle(boxActive ? "关闭 PDF 框选截图模式" : "开启 PDF 框选截图模式")
        .setIcon("crop")
        .setChecked(boxActive)
        .onClick(() => this.actions.onTogglePdfBoxMode());
    });

    menu.addItem((item) => {
      item
        .setTitle("复制外部 Agent 任务提示词")
        .setIcon("bot")
        .onClick(async () => {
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
    });

    menu.addItem((item) => {
      item
        .setTitle("导出批注汇总报告…")
        .setIcon("file-output")
        .onClick(() => {
          this.actions.onOpenExportModal(this.activeDocPath ? this.getCurrentDocumentThreads() : null);
        });
    });

    menu.addItem((item) => {
      item
        .setTitle("重新扫描并同步待办索引")
        .setIcon("refresh-cw")
        .onClick(async () => {
          await this.actions.onSyncInboxNow();
          new Notice("全库批注与待办索引已刷新。");
        });
    });

    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("模型预设与插件设置…")
        .setIcon("settings")
        .onClick(() => this.actions.onOpenSettings());
    });

    menu.showAtMouseEvent(ev);
  }

  private renderThreadList(): void {
    const idx = this.actions.getIndexManager();
    const curThreads = this.getCurrentDocumentThreads();
    const allThreads = idx.getAllThreads();
    const openTotal = allThreads.filter((t) => t.status === "open").length;

    if (this.headerCountCurrent) {
      this.headerCountCurrent.textContent = curThreads.length > 0 ? String(curThreads.length) : "";
    }
    if (this.headerCountInbox) {
      this.headerCountInbox.textContent = openTotal > 0 ? String(openTotal) : "";
    }

    if (!this.listContainer) return;
    const container = this.listContainer;
    container.empty();

    if (this.activeTab === "current" && this.activeDocPath) {
      const docStrip = container.createDiv({ cls: "ca-doc-strip" });
      const shortName = this.activeDocPath.split("/").pop()?.replace(/\.md$/i, "") ?? this.activeDocPath;
      docStrip.createSpan({ cls: "ca-doc-strip-name", text: shortName, attr: { title: this.activeDocPath } });
      const settings = this.actions.getSettings();
      const activeProf = resolveActiveProfile(settings);
      docStrip.createSpan({
        cls: "ca-doc-strip-mode",
        text: settings.autoInstantReply
          ? activeProf
            ? `即时 · ${activeProf.name.slice(0, 12)}`
            : "即时（待配置模型）"
          : "静默批注",
      });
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
      const empty = container.createDiv({ cls: "ca-empty" });
      const emptyIc = empty.createDiv({ cls: "ca-empty-icon" });
      setIcon(emptyIc, "message-square-text");
      empty.createDiv({
        cls: "ca-empty-title",
        text: this.activeTab === "current" ? "当前文档暂无批注" : "暂无符合条件的批注",
      });
      if (this.activeTab === "current") {
        const sub = empty.createDiv({ cls: "ca-empty-sub" });
        sub.createDiv({ text: "在正文、PDF 或双语译文中划词，即可就地展开流式批注对话。" });
        sub.createDiv({ text: "在 PDF 页面按住 Alt 拖拽，可框选公式与图表。" });
      }
      return;
    }

    for (const thread of filtered) {
      this.renderThreadItem(container, thread);
    }
  }

  private renderThreadItem(container: HTMLElement, thread: AnnotationThread): void {
    const item = container.createDiv({
      cls: `ca-thread-item ca-state-${thread.status} ${
        this.focusedThreadId === thread.id ? "is-focused" : ""
      }`,
      attr: { "data-thread-id": thread.id },
    });

    // 1. Calm editorial header row (no raw <select>, no pill spam)
    const head = item.createDiv({ cls: "ca-item-head" });
    const headLeft = head.createDiv({ cls: "ca-item-head-left" });

    // Category trigger with 6px semantic dot -> opens native Menu
    const catBtn = headLeft.createEl("button", {
      cls: "ca-cat-trigger",
      attr: { type: "button", title: "点击切换批注分类" },
    });
    catBtn.createSpan({ cls: `ca-dot ca-dot-cat-${thread.category}` });
    catBtn.createSpan({ text: categoryToLabel(thread.category) });
    catBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const menu = new Menu();
      for (const c of ALL_CATEGORIES) {
        menu.addItem((mi) => {
          mi.setTitle(categoryToLabel(c))
            .setChecked(c === thread.category)
            .onClick(() => void this.actions.onChangeCategory(thread, c));
        });
      }
      menu.showAtMouseEvent(ev);
    });

    headLeft.createSpan({ cls: "ca-sep-dot", text: "·" });

    const statusBtn = headLeft.createEl("button", {
      cls: `ca-status-trigger is-${thread.status}`,
      text: statusToLabel(thread.status),
      attr: {
        type: "button",
        title: thread.status === "resolved" ? "点击重新打开" : "点击标记已解决",
      },
    });
    statusBtn.addEventListener("click", () => {
      const next: ThreadStatus = thread.status === "resolved" ? "open" : "resolved";
      void this.actions.onChangeStatus(thread, next);
    });

    const locText =
      thread.targetKind === "pdf" && thread.pdfAnchor
        ? `p.${thread.pdfAnchor.page}`
        : `L${thread.startLine + 1}`;
    const locBtn = headLeft.createEl("button", {
      cls: "ca-loc-btn",
      text: locText,
      attr: { type: "button", title: `定位至原文（${thread.id}）` },
    });
    locBtn.addEventListener("click", () => void this.actions.onJumpToThread(thread));

    const headRight = head.createDiv({ cls: "ca-item-head-actions" });

    const popBtn = headRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: { type: "button", title: "在浮窗中展开对话" },
    });
    setIcon(popBtn, "maximize-2");
    popBtn.addEventListener("click", () => this.actions.onOpenThreadPopover(thread));

    const moreThreadBtn = headRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: { type: "button", title: "更多线程操作" },
    });
    setIcon(moreThreadBtn, "more-horizontal");
    moreThreadBtn.addEventListener("click", (ev) => this.openThreadMoreMenu(ev, thread));

    // Filepath subtitle in All-Vault tab
    if (this.activeTab === "inbox") {
      const sourceName =
        thread.targetKind === "pdf" && thread.pdfAnchor ? thread.pdfAnchor.pdfPath : thread.filePath;
      const shortFile = sourceName.split("/").pop()?.replace(/\.md$/i, "") ?? sourceName;
      const fileRow = item.createDiv({
        cls: "ca-item-file",
        text: thread.sourceTag ? `${shortFile} · ${thread.sourceTag}` : shortFile,
        attr: { title: sourceName },
      });
      fileRow.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    } else if (thread.sourceTag) {
      item.createDiv({ cls: "ca-item-file", text: thread.sourceTag });
    }

    // 2. Quiet quote excerpt
    if (thread.quote) {
      const quoteEl = item.createDiv({ cls: "ca-item-quote" });
      quoteEl.setText(thread.quote);
      quoteEl.title = "点击定位原文";
      quoteEl.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }

    if (thread.imagePath) {
      const imgWrap = item.createDiv({ cls: "ca-item-image" });
      void MarkdownRenderer.render(this.app, `![[${thread.imagePath}]]`, imgWrap, thread.filePath, this);
    }

    // 3. Frameless conversation stream
    const repliesBox = item.createDiv({ cls: "ca-replies-flow" });
    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek|qwen|ollama/i.test(
        reply.author
      );
      const replyKey = `${thread.id}::${idx}`;
      const isEditing = this.editingReplyKey === replyKey;

      const msgRow = repliesBox.createDiv({
        cls: `ca-msg-row ${isAgent ? "is-agent" : "is-user"}`,
      });
      const meta = msgRow.createDiv({ cls: "ca-msg-meta" });
      meta.createSpan({ cls: "ca-msg-author", text: reply.author });

      if (reply.timestamp) {
        meta.createSpan({
          cls: "ca-msg-time",
          text: reply.timestamp.slice(5),
          attr: { title: reply.timestamp },
        });
      }

      const miniActs = meta.createDiv({ cls: "ca-msg-hover-actions" });
      if (thread.targetKind === "markdown") {
        const adoptBtn = miniActs.createEl("button", {
          cls: "ca-mini-text-btn",
          text: "采纳",
          attr: { type: "button", title: "将本条建议写回正文" },
        });
        adoptBtn.addEventListener("click", () => this.actions.onAdoptReply(thread, reply.body));
      }

      const editBtn = miniActs.createEl("button", {
        cls: "ca-mini-icon-btn",
        attr: { type: "button", title: "编辑" },
      });
      setIcon(editBtn, "pencil");
      editBtn.addEventListener("click", () => {
        this.editingReplyKey = isEditing ? null : replyKey;
        this.renderThreadList();
      });

      const delBtn = miniActs.createEl("button", {
        cls: "ca-mini-icon-btn is-danger",
        attr: { type: "button", title: "删除" },
      });
      setIcon(delBtn, "x");
      delBtn.addEventListener("click", () => this.actions.onDeleteReply(thread, idx));

      // Collapsible in-memory reasoning & tool trace for AI replies
      const trace = this.actions.getReplyTrace(thread.id, idx);
      if (trace && (trace.reasoning || trace.toolSteps.length > 0)) {
        const expanded = this.expandedTraceKeys.has(replyKey);
        this.renderSavedTrace(msgRow, trace, expanded, () => {
          if (this.expandedTraceKeys.has(replyKey)) this.expandedTraceKeys.delete(replyKey);
          else this.expandedTraceKeys.add(replyKey);
          this.renderThreadList();
        });
      }

      if (isEditing) {
        const editBox = msgRow.createDiv({ cls: "ca-edit-box" });
        const ta = editBox.createEl("textarea", {
          cls: "ca-composer-input",
          attr: { rows: "3" },
        });
        ta.value = reply.body;
        const editRow = editBox.createDiv({ cls: "ca-edit-actions" });
        const saveBtn = editRow.createEl("button", {
          cls: "ca-ghost-btn is-accent",
          text: "保存",
          attr: { type: "button" },
        });
        const cancelBtn = editRow.createEl("button", {
          cls: "ca-ghost-btn",
          text: "取消",
          attr: { type: "button" },
        });
        const commit = async () => {
          const val = ta.value.trim();
          if (!val) return;
          this.editingReplyKey = null;
          await this.actions.onEditReply(thread, idx, val);
        };
        saveBtn.addEventListener("click", () => void commit());
        cancelBtn.addEventListener("click", () => {
          this.editingReplyKey = null;
          this.renderThreadList();
        });
        ta.addEventListener("keydown", (ev) => {
          if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            void commit();
          } else if (ev.key === "Escape") {
            this.editingReplyKey = null;
            this.renderThreadList();
          }
        });
        window.setTimeout(() => ta.focus(), 16);
      } else {
        const bodyEl = msgRow.createDiv({ cls: "ca-msg-body" });
        void MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this);
      }
    });

    // 4. Dedicated live-streaming slot (updated independently without re-rendering whole list!)
    const liveSlot = item.createDiv({
      cls: "ca-card-live-slot",
      attr: { "data-live-thread-id": thread.id },
    });
    this.renderLiveSlotContent(liveSlot, thread);

    // 5. Sleek single-pill chat composer (Enter sends, Shift+Enter newline)
    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];
    const selectedProfileId =
      this.selectedProfileByThread.get(thread.id) ??
      resolveActiveProfile(settings)?.id;

    const composer = item.createDiv({ cls: "ca-composer-pill" });
    const textarea = composer.createEl("textarea", {
      cls: "ca-composer-input",
      attr: {
        rows: "1",
        placeholder: settings.autoInstantReply
          ? "追问或回复…（Enter 发送）"
          : "回复…（Enter 发送，@AI 唤起回复）",
      },
    });
    textarea.addEventListener("input", () => {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(108, Math.max(28, textarea.scrollHeight))}px`;
    });

    const composerBar = composer.createDiv({ cls: "ca-composer-bar" });
    const barLeft = composerBar.createDiv({ cls: "ca-composer-bar-left" });

    // Quiet model trigger (opens native Menu, zero <select>)
    const activeProf = resolveActiveProfile(settings, selectedProfileId);
    const modelBtn = barLeft.createEl("button", {
      cls: "ca-composer-model-btn",
      attr: { type: "button", title: "选择模型预设" },
    });
    modelBtn.createSpan({
      text: activeProf
        ? activeProf.name.length > 12
          ? `${activeProf.name.slice(0, 12)}…`
          : activeProf.name
        : "配置模型",
    });
    const chev = modelBtn.createSpan({ cls: "ca-pop-chev" });
    setIcon(chev, "chevron-down");
    modelBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openProfilePickerMenu(ev, thread);
    });

    const barRight = composerBar.createDiv({ cls: "ca-composer-bar-right" });

    // Manual trigger / retry AI icon button
    const askAiBtn = barRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: {
        type: "button",
        title: profiles.length > 0 ? "立即让 AI 回复此线程" : "配置模型预设",
      },
    });
    setIcon(askAiBtn, "sparkles");
    askAiBtn.addEventListener("click", () => {
      if (profiles.length === 0) {
        this.actions.onOpenSettings();
        return;
      }
      const chosen = this.selectedProfileByThread.get(thread.id) ?? activeProf?.id;
      void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
    });

    const sendBtn = barRight.createEl("button", {
      cls: "ca-send-mini-btn",
      attr: { type: "button", title: "发送（Enter）" },
    });
    setIcon(sendBtn, "arrow-up");

    const submitReply = async () => {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
      sendBtn.disabled = true;
      try {
        const chosen = this.selectedProfileByThread.get(thread.id) ?? activeProf?.id;
        textarea.value = "";
        textarea.style.height = "28px";
        await this.actions.onReplyThread(thread, text, {
          triggerAgent: this.actions.getSettings().autoInstantReply,
          profileId: chosen,
        });
      } finally {
        sendBtn.disabled = false;
      }
    };

    sendBtn.addEventListener("click", () => void submitReply());
    textarea.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        void submitReply();
      }
    });
  }

  private renderSavedTrace(
    parent: HTMLElement,
    trace: SavedReplyTrace,
    expanded: boolean,
    onToggle: () => void
  ): void {
    const parts: string[] = [];
    if (trace.toolSteps.length > 0) parts.push(`检索 ${trace.toolSteps.length} 次`);
    if (trace.durationSec > 0) parts.push(`思考 ${trace.durationSec.toFixed(1)}s`);
    const label = parts.join(" · ") || "思考过程";

    const wrap = parent.createDiv({ cls: "ca-trace-wrap" });
    const btn = wrap.createEl("button", { cls: "ca-trace-toggle", attr: { type: "button" } });
    const ic = btn.createSpan({ cls: "ca-trace-chev" });
    setIcon(ic, expanded ? "chevron-down" : "chevron-right");
    btn.createSpan({ text: label });
    btn.addEventListener("click", onToggle);

    if (expanded) {
      const detail = wrap.createDiv({ cls: "ca-trace-detail" });
      for (const step of trace.toolSteps) {
        const row = detail.createDiv({ cls: "ca-tool-step-row is-done" });
        const sIc = row.createSpan({ cls: "ca-tool-step-icon" });
        setIcon(sIc, getToolStepIcon(step.tool));
        row.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) row.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
      }
      if (trace.reasoning.trim()) {
        detail.createDiv({ cls: "ca-reasoning-text", text: trace.reasoning.trim() });
      }
    }
  }

  private updateLiveStreamSlot(threadId: string): void {
    const now = Date.now();
    const last = this.lastStreamRenderByThread.get(threadId) ?? 0;
    const live = this.actions.getLiveStream(threadId);
    if (live && (live.status === "thinking" || live.status === "streaming") && now - last < 70) {
      return;
    }
    this.lastStreamRenderByThread.set(threadId, now);

    const slot = this.contentEl.querySelector(
      `.ca-card-live-slot[data-live-thread-id="${threadId}"]`
    ) as HTMLElement | null;
    if (!slot) return;
    const thread = this.actions.getIndexManager().findThreadById(threadId);
    if (!thread) return;
    this.renderLiveSlotContent(slot, thread);
  }

  private renderLiveSlotContent(slot: HTMLElement, thread: AnnotationThread): void {
    const live = this.actions.getLiveStream(thread.id);
    slot.empty();
    if (!live) return;

    const box = slot.createDiv({ cls: `ca-msg-row is-agent is-live is-state-${live.status}` });
    const meta = box.createDiv({ cls: "ca-msg-meta" });
    const left = meta.createDiv({ cls: "ca-live-meta-left" });
    if (live.status === "thinking" || live.status === "streaming") {
      left.createSpan({ cls: "ca-pulse-dot" });
    }
    left.createSpan({ cls: "ca-msg-author", text: live.profileName || "Agent" });

    const sec = live.durationSec ? `${live.durationSec.toFixed(1)}s` : "";
    const statusTxt =
      live.status === "thinking"
        ? `思考中 ${sec}`
        : live.status === "streaming"
          ? `生成中 ${sec}`
          : live.status === "error"
            ? "请求失败"
            : live.status === "aborted"
              ? "已中止"
              : "";
    if (statusTxt) left.createSpan({ cls: "ca-msg-time", text: statusTxt });

    if (live.status === "thinking" || live.status === "streaming") {
      const stopBtn = meta.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "停止",
        attr: { type: "button" },
      });
      stopBtn.addEventListener("click", () => live.abort());
    }

    if (live.toolSteps.length > 0) {
      const list = box.createDiv({ cls: "ca-tool-steps-list" });
      for (const step of live.toolSteps) {
        const row = list.createDiv({ cls: `ca-tool-step-row is-${step.status}` });
        const ic = row.createSpan({ cls: "ca-tool-step-icon" });
        setIcon(ic, step.status === "running" ? "loader" : getToolStepIcon(step.tool));
        row.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) row.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
      }
    }

    if (live.reasoning.trim()) {
      const autoExp = live.status === "thinking" && !live.content.trim();
      const expanded = this.liveReasoningExpanded.get(thread.id) ?? autoExp;
      const rWrap = box.createDiv({ cls: "ca-trace-wrap" });
      const rBtn = rWrap.createEl("button", { cls: "ca-trace-toggle", attr: { type: "button" } });
      const rIc = rBtn.createSpan({ cls: "ca-trace-chev" });
      setIcon(rIc, expanded ? "chevron-down" : "chevron-right");
      rBtn.createSpan({
        text: live.status === "thinking" ? "思考过程" : `思考过程（${live.reasoning.length} 字）`,
      });
      rBtn.addEventListener("click", () => {
        this.liveReasoningExpanded.set(thread.id, !expanded);
        this.renderLiveSlotContent(slot, thread);
      });
      if (expanded) {
        rWrap.createDiv({ cls: "ca-reasoning-text", text: live.reasoning.trim() });
      }
    }

    if (live.content.trim()) {
      const bodyEl = box.createDiv({ cls: "ca-msg-body ca-streaming-body" });
      void MarkdownRenderer.render(this.app, live.content, bodyEl, thread.filePath, this);
    }

    if (live.status === "error" && live.error) {
      const errBox = box.createDiv({ cls: "ca-stream-error" });
      errBox.createDiv({ cls: "ca-stream-error-msg", text: live.error });
      const errActs = errBox.createDiv({ cls: "ca-stream-error-actions" });
      const retryBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "重试",
        attr: { type: "button" },
      });
      retryBtn.addEventListener("click", () => {
        const chosen = this.selectedProfileByThread.get(thread.id);
        void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
      });
      const cfgBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "检查设置",
        attr: { type: "button" },
      });
      cfgBtn.addEventListener("click", () => this.actions.onOpenSettings());
    }
  }

  private openProfilePickerMenu(ev: MouseEvent, thread: AnnotationThread): void {
    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];
    if (profiles.length === 0) {
      this.actions.onOpenSettings();
      return;
    }
    const currentId =
      this.selectedProfileByThread.get(thread.id) ?? resolveActiveProfile(settings)?.id;

    const menu = new Menu();
    for (const p of profiles) {
      menu.addItem((item) => {
        item
          .setTitle(`${p.name} · ${p.mode === "local-cli" ? "CLI" : "API"}`)
          .setChecked(p.id === currentId)
          .onClick(() => {
            this.selectedProfileByThread.set(thread.id, p.id);
            this.renderThreadList();
          });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("管理模型预设…")
        .setIcon("settings")
        .onClick(() => this.actions.onOpenSettings());
    });
    menu.showAtMouseEvent(ev);
  }

  private openThreadMoreMenu(ev: MouseEvent, thread: AnnotationThread): void {
    const menu = new Menu();
    const settings = this.actions.getSettings();
    const hasCli = settings.apiProfiles.some((p) => p.mode === "local-cli");

    menu.addItem((item) => {
      item
        .setTitle("定位至原文位置")
        .setIcon("crosshair")
        .onClick(() => void this.actions.onJumpToThread(thread));
    });

    menu.addItem((item) => {
      item
        .setTitle("在浮窗中继续对话")
        .setIcon("maximize-2")
        .onClick(() => this.actions.onOpenThreadPopover(thread));
    });

    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("调用内置 AI 回复")
        .setIcon("sparkles")
        .onClick(() => {
          const chosen = this.selectedProfileByThread.get(thread.id);
          void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
        });
    });

    if (hasCli) {
      menu.addItem((item) => {
        item
          .setTitle("升级至本地 CLI 深度分析")
          .setIcon("terminal")
          .onClick(() => void this.actions.onEscalateToCli(thread));
      });
    }

    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle(thread.status === "resolved" ? "重新打开线程" : "标记为已解决")
        .setIcon(thread.status === "resolved" ? "rotate-ccw" : "check")
        .onClick(() => {
          const next: ThreadStatus = thread.status === "resolved" ? "open" : "resolved";
          void this.actions.onChangeStatus(thread, next);
        });
    });

    menu.addItem((item) => {
      item
        .setTitle("删除此批注线程")
        .setIcon("trash-2")
        .onClick(() => this.actions.onDeleteThread(thread));
    });

    menu.showAtMouseEvent(ev);
  }
}
