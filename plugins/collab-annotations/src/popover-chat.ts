// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { App, Component, MarkdownRenderer, Menu, Notice, setIcon } from "obsidian";
import { resolveActiveProfile } from "./agent-runner";
import { categoryToLabel, statusToLabel } from "./parser";
import {
  ALL_CATEGORIES,
  AnnotationThread,
  CollabAnnotationsSettings,
  LiveStreamState,
  LiveToolStep,
  SavedReplyTrace,
  ThreadCategory,
  ThreadStatus,
} from "./types";

export interface PopoverAnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PopoverCreatePayload {
  quote: string;
  comment: string;
  category: ThreadCategory;
  triggerAgent: boolean;
  profileId?: string;
  allowWebTool: boolean;
}

export interface PopoverHost {
  getSettings: () => CollabAnnotationsSettings;
  getThreadById: (threadId: string) => AnnotationThread | undefined;
  getLiveStream: (threadId: string) => LiveStreamState | undefined;
  getReplyTrace: (threadId: string, replyIndex: number) => SavedReplyTrace | undefined;
  onStreamChange: (listener: (threadId: string) => void) => () => void;
  onIndexChange: (listener: () => void) => () => void;
  onToggleInstantMode: (next: boolean) => Promise<void>;
  onFollowUp: (
    thread: AnnotationThread,
    text: string,
    opts: { triggerAgent: boolean; profileId?: string; allowWebTool: boolean }
  ) => Promise<void>;
  onTriggerAgent: (
    thread: AnnotationThread,
    opts: { profileId?: string; allowWebTool?: boolean }
  ) => Promise<void>;
  onChangeCategory: (thread: AnnotationThread, next: ThreadCategory) => Promise<void>;
  onChangeStatus: (thread: AnnotationThread, next: ThreadStatus) => Promise<void>;
  onAdoptReply: (thread: AnnotationThread, replyBody: string) => void;
  onOpenInSidebar: (filePath: string, threadId: string) => Promise<void>;
  onOpenSettings: () => void;
}

export interface PopoverOpenDraftOptions {
  mode: "draft";
  doc?: Document;
  sourceLabel: string;
  sourceTooltip?: string;
  initialQuote: string;
  defaultCategory?: ThreadCategory;
  cropPreviewDataUrl?: string;
  anchorRect?: PopoverAnchorRect;
  onCreate: (payload: PopoverCreatePayload) => Promise<{ threadId: string; filePath: string } | null>;
}

export interface PopoverOpenThreadOptions {
  mode: "thread";
  doc?: Document;
  threadId: string;
  anchorRect?: PopoverAnchorRect;
}

export type PopoverOpenOptions = PopoverOpenDraftOptions | PopoverOpenThreadOptions;

export function formatToolStepLabel(step: LiveToolStep): string {
  if (step.tool === "search_vault") return `检索知识库「${step.query || "相关笔记"}」`;
  if (step.tool === "read_note") return `阅读笔记「${step.query || "局部内容"}」`;
  return `联网检索「${step.query || "外部资料"}」`;
}

export function getToolStepIcon(tool: LiveToolStep["tool"]): string {
  if (tool === "search_vault") return "search";
  if (tool === "read_note") return "book-open";
  return "globe";
}

/**
 * Anchored inline conversational popover (Linear x Notion editorial aesthetic).
 * Replaces screen-blocking creation modals and supports immediate SSE streaming & multi-turn chat
 * right beside selected Markdown text, PDF highlights/crops, or scholar-library translations.
 */
export class AnchoredChatPopover {
  private readonly app: App;
  private readonly host: PopoverHost;
  private readonly doc: Document;
  private readonly win: Window;
  private readonly renderComp: Component;
  private readonly onClosed: () => void;

  private rootEl: HTMLElement | null = null;
  private headerMetaEl: HTMLElement | null = null;
  private catBtnEl: HTMLButtonElement | null = null;
  private headerRightEl: HTMLElement | null = null;
  private quoteSectionEl: HTMLElement | null = null;
  private scrollBodyEl: HTMLElement | null = null;
  private repliesContainerEl: HTMLElement | null = null;
  private streamContainerEl: HTMLElement | null = null;
  private composerInputEl: HTMLTextAreaElement | null = null;
  private instantToggleBtn: HTMLButtonElement | null = null;
  private webToggleBtn: HTMLButtonElement | null = null;
  private modelBtnEl: HTMLButtonElement | null = null;
  private sendBtnEl: HTMLButtonElement | null = null;

  private mode: "draft" | "thread";
  private draftOpts: PopoverOpenDraftOptions | null = null;
  private threadId: string | null = null;
  private selectedCategory: ThreadCategory;
  private currentQuote = "";
  private editingQuote = false;
  private selectedProfileId: string | undefined;
  private instantReplyOn: boolean;
  private allowWebTool: boolean;
  private isSubmitting = false;

  // Preserve user expand/collapse state for reasoning & saved traces across 55ms stream ticks
  private liveReasoningExpanded: boolean | null = null;
  private expandedTraceKeys: Set<string> = new Set();
  private lastRenderedReplySig = "";
  private lastStreamRenderAt = 0;
  private streamRenderTimer: number | null = null;

  private cleanups: Array<() => void> = [];

  constructor(app: App, host: PopoverHost, opts: PopoverOpenOptions, onClosed: () => void) {
    this.app = app;
    this.host = host;
    this.doc = opts.doc ?? document;
    this.win = this.doc.defaultView ?? window;
    this.onClosed = onClosed;
    this.renderComp = new Component();
    this.renderComp.load();

    const settings = host.getSettings();
    this.instantReplyOn = settings.autoInstantReply;
    this.allowWebTool = settings.enableWebSearchTool;
    this.selectedProfileId = resolveActiveProfile(settings)?.id;

    if (opts.mode === "draft") {
      this.mode = "draft";
      this.draftOpts = opts;
      this.currentQuote = opts.initialQuote ?? "";
      this.selectedCategory = opts.defaultCategory ?? settings.defaultCategory ?? "question";
    } else {
      this.mode = "thread";
      this.threadId = opts.threadId;
      const existing = host.getThreadById(opts.threadId);
      this.selectedCategory = existing?.category ?? settings.defaultCategory ?? "question";
      this.currentQuote = existing?.quote ?? "";
    }

    this.mount(opts.anchorRect);
  }

  getActiveThreadId(): string | null {
    return this.threadId;
  }

  private mount(anchorRect?: PopoverAnchorRect): void {
    const root = this.doc.createElement("div");
    root.className = "ca-chat-popover";
    root.setAttribute("role", "dialog");
    this.rootEl = root;

    // 1. Calm single-row draggable header
    const header = root.createDiv({ cls: "ca-pop-header" });
    const headerLeft = header.createDiv({ cls: "ca-pop-header-left" });

    this.catBtnEl = headerLeft.createEl("button", {
      cls: "ca-pop-cat-trigger clickable-icon",
      attr: { type: "button", title: "切换批注分类" },
    });
    this.catBtnEl.addEventListener("mousedown", (ev) => {
      ev.stopPropagation();
    });
    this.catBtnEl.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openCategoryMenu(ev);
    });

    this.headerMetaEl = headerLeft.createSpan({ cls: "ca-pop-meta" });
    this.headerRightEl = header.createDiv({ cls: "ca-pop-header-right" });
    this.setupDragHandle(header);

    // 2. Quiet quote strip + optional PDF crop thumbnail
    this.quoteSectionEl = root.createDiv({ cls: "ca-pop-quote-section" });

    // 3. Scrollable conversation stream (visible once thread exists)
    this.scrollBodyEl = root.createDiv({ cls: "ca-pop-body" });
    this.repliesContainerEl = this.scrollBodyEl.createDiv({ cls: "ca-pop-replies" });
    this.streamContainerEl = this.scrollBodyEl.createDiv({ cls: "ca-pop-live-slot" });

    // 4. Unified calm composer
    const composer = root.createDiv({ cls: "ca-pop-composer" });
    this.composerInputEl = composer.createEl("textarea", {
      cls: "ca-pop-textarea",
      attr: { rows: "2" },
    });
    this.composerInputEl.addEventListener("input", () => this.autoGrowTextarea());
    this.composerInputEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        void this.handleSubmit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });

    const toolbar = composer.createDiv({ cls: "ca-pop-toolbar" });
    const toolsLeft = toolbar.createDiv({ cls: "ca-pop-tools-left" });

    this.instantToggleBtn = toolsLeft.createEl("button", {
      cls: "ca-pop-micro-btn clickable-icon",
      attr: { type: "button" },
    });
    this.instantToggleBtn.addEventListener("click", () => {
      this.instantReplyOn = !this.instantReplyOn;
      void this.host.onToggleInstantMode(this.instantReplyOn);
      this.refreshComposerControls();
    });

    this.webToggleBtn = toolsLeft.createEl("button", {
      cls: "ca-pop-micro-btn clickable-icon",
      attr: { type: "button", title: "开关本轮自主联网检索" },
    });
    this.webToggleBtn.addEventListener("click", () => {
      this.allowWebTool = !this.allowWebTool;
      this.refreshComposerControls();
    });

    toolsLeft.createSpan({ cls: "ca-pop-divider" });

    this.modelBtnEl = toolsLeft.createEl("button", {
      cls: "ca-pop-model-trigger clickable-icon",
      attr: { type: "button", title: "切换模型或本地 CLI Agent" },
    });
    this.modelBtnEl.addEventListener("mousedown", (ev) => {
      ev.stopPropagation();
    });
    this.modelBtnEl.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openModelMenu(ev);
    });

    const toolsRight = toolbar.createDiv({ cls: "ca-pop-tools-right" });
    this.sendBtnEl = toolsRight.createEl("button", {
      cls: "ca-pop-send-btn clickable-icon",
      attr: { type: "button", title: "发送（Enter）" },
    });
    this.sendBtnEl.addEventListener("click", () => {
      const live = this.threadId ? this.host.getLiveStream(this.threadId) : undefined;
      if (live && (live.status === "thinking" || live.status === "streaming")) {
        live.abort();
        return;
      }
      void this.handleSubmit();
    });

    this.doc.body.appendChild(root);
    this.refreshHeader();
    this.refreshQuoteSection();
    this.refreshComposerControls();
    this.syncBody(true);
    this.positionNear(anchorRect);

    // Subscribe to live stream & index updates
    const unsubStream = this.host.onStreamChange((changedId) => {
      if (this.threadId && changedId === this.threadId) {
        this.scheduleStreamRender();
        this.refreshComposerControls();
      }
    });
    const unsubIndex = this.host.onIndexChange(() => {
      if (this.threadId) {
        this.refreshHeader();
        this.syncBody(false);
      }
    });
    this.cleanups.push(unsubStream, unsubIndex);

    // Global Esc & calm outside-click dismiss (disabled while actively streaming to prevent accidental loss)
    const onGlobalKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        this.close();
      }
    };
    const onGlobalMouseDown = (ev: MouseEvent) => {
      const target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      if (target.closest(".ca-chat-popover, .menu, .modal-container")) return;
      const live = this.threadId ? this.host.getLiveStream(this.threadId) : undefined;
      const isStreaming = live && (live.status === "thinking" || live.status === "streaming");
      const hasDraftText = (this.composerInputEl?.value.trim().length ?? 0) > 0;
      if (!isStreaming && !hasDraftText) {
        this.close();
      }
    };
    this.doc.addEventListener("keydown", onGlobalKeyDown, true);
    this.doc.addEventListener("mousedown", onGlobalMouseDown, true);
    this.cleanups.push(() => {
      this.doc.removeEventListener("keydown", onGlobalKeyDown, true);
      this.doc.removeEventListener("mousedown", onGlobalMouseDown, true);
    });

    this.win.setTimeout(() => this.composerInputEl?.focus(), 30);
  }

  private positionNear(anchorRect?: PopoverAnchorRect): void {
    const root = this.rootEl;
    if (!root) return;
    const vw = this.win.innerWidth;
    const vh = this.win.innerHeight;
    const width = Math.min(390, vw - 24);
    const estHeight = this.mode === "thread" ? 420 : 250;

    let left = Math.round((vw - width) / 2);
    let top = Math.round(Math.max(48, (vh - estHeight) / 3));

    if (anchorRect) {
      // Prefer placing just below the selected text, aligned left, clamped to viewport
      left = Math.max(12, Math.min(anchorRect.left, vw - width - 12));
      const belowTop = anchorRect.bottom + 10;
      if (belowTop + estHeight <= vh - 16) {
        top = belowTop;
      } else if (anchorRect.top - estHeight - 10 >= 16) {
        top = anchorRect.top - estHeight - 10;
      } else {
        // Place neatly to the right or left side without covering selection
        top = Math.max(16, Math.min(anchorRect.top, vh - estHeight - 16));
      }
    }

    root.style.left = `${left}px`;
    root.style.top = `${top}px`;
  }

  private setupDragHandle(handle: HTMLElement): void {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    const onDown = (ev: MouseEvent) => {
      if (ev.button !== 0) return;
      const target = ev.target instanceof Element ? ev.target : null;
      if (target?.closest("button")) return;
      if (!this.rootEl) return;
      dragging = true;
      const rect = this.rootEl.getBoundingClientRect();
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      this.rootEl.classList.add("is-dragging");
      ev.preventDefault();
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragging || !this.rootEl) return;
      const vw = this.win.innerWidth;
      const vh = this.win.innerHeight;
      const w = this.rootEl.offsetWidth || 380;
      const h = this.rootEl.offsetHeight || 240;
      const nx = Math.max(8, Math.min(vw - w - 8, ev.clientX - offsetX));
      const ny = Math.max(8, Math.min(vh - Math.min(h, 120) - 8, ev.clientY - offsetY));
      this.rootEl.style.left = `${nx}px`;
      this.rootEl.style.top = `${ny}px`;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      this.rootEl?.classList.remove("is-dragging");
    };

    handle.addEventListener("mousedown", onDown);
    this.doc.addEventListener("mousemove", onMove);
    this.doc.addEventListener("mouseup", onUp);
    this.cleanups.push(() => {
      handle.removeEventListener("mousedown", onDown);
      this.doc.removeEventListener("mousemove", onMove);
      this.doc.removeEventListener("mouseup", onUp);
    });
  }

  private refreshHeader(): void {
    const thread = this.threadId ? this.host.getThreadById(this.threadId) : undefined;
    if (thread) {
      this.selectedCategory = thread.category;
    }

    if (this.catBtnEl) {
      this.catBtnEl.empty();
      this.catBtnEl.createSpan({ cls: `ca-dot ca-dot-cat-${this.selectedCategory}` });
      this.catBtnEl.createSpan({ text: categoryToLabel(this.selectedCategory) });
      const chev = this.catBtnEl.createSpan({ cls: "ca-pop-chev" });
      setIcon(chev, "chevron-down");
    }

    if (this.headerMetaEl) {
      if (thread) {
        const loc =
          thread.targetKind === "pdf" && thread.pdfAnchor
            ? `p.${thread.pdfAnchor.page}`
            : `L${thread.startLine + 1}`;
        this.headerMetaEl.setText(loc);
        this.headerMetaEl.title = `${thread.filePath} · ${statusToLabel(thread.status)}`;
      } else if (this.draftOpts) {
        this.headerMetaEl.setText(this.draftOpts.sourceLabel);
        this.headerMetaEl.title = this.draftOpts.sourceTooltip ?? this.draftOpts.sourceLabel;
      }
    }

    if (this.headerRightEl) {
      this.headerRightEl.empty();

      if (thread) {
        const resolveBtn = this.headerRightEl.createEl("button", {
          cls: `ca-icon-ghost clickable-icon ${thread.status === "resolved" ? "is-active" : ""}`,
          attr: {
            type: "button",
            title: thread.status === "resolved" ? "重新打开" : "标记为已解决",
          },
        });
        setIcon(resolveBtn, thread.status === "resolved" ? "rotate-ccw" : "check");
        resolveBtn.addEventListener("click", () => {
          const next: ThreadStatus = thread.status === "resolved" ? "open" : "resolved";
          void this.host.onChangeStatus(thread, next);
        });

        const sidebarBtn = this.headerRightEl.createEl("button", {
          cls: "ca-icon-ghost clickable-icon",
          attr: { type: "button", title: "在右侧栏固定查看" },
        });
        setIcon(sidebarBtn, "panel-right");
        sidebarBtn.addEventListener("click", () => {
          void this.host.onOpenInSidebar(thread.filePath, thread.id);
          this.close();
        });
      }

      const closeBtn = this.headerRightEl.createEl("button", {
        cls: "ca-icon-ghost clickable-icon",
        attr: { type: "button", title: "关闭（Esc）" },
      });
      setIcon(closeBtn, "x");
      closeBtn.addEventListener("click", () => this.close());
    }
  }

  private refreshQuoteSection(): void {
    const sec = this.quoteSectionEl;
    if (!sec) return;
    sec.empty();

    const cropUrl = this.draftOpts?.cropPreviewDataUrl;
    const hasQuote = !!this.currentQuote.trim();
    if (!hasQuote && !cropUrl) {
      sec.classList.add("is-hidden");
      return;
    }
    sec.classList.remove("is-hidden");

    if (cropUrl) {
      const imgWrap = sec.createDiv({ cls: "ca-pop-crop-wrap" });
      imgWrap.createEl("img", {
        cls: "ca-pop-crop-img",
        attr: { src: cropUrl, alt: "PDF 框选区域" },
      });
    }

    if (this.editingQuote && this.mode === "draft") {
      const ta = sec.createEl("textarea", {
        cls: "ca-pop-quote-edit",
        attr: { rows: "2", placeholder: "微调选文内容…" },
      });
      ta.value = this.currentQuote;
      ta.addEventListener("blur", () => {
        this.currentQuote = ta.value.trim();
        this.editingQuote = false;
        this.refreshQuoteSection();
      });
      ta.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          ta.blur();
        }
      });
      this.win.setTimeout(() => ta.focus(), 10);
      return;
    }

    if (hasQuote) {
      const row = sec.createDiv({ cls: "ca-pop-quote-row" });
      const textEl = row.createDiv({
        cls: "ca-pop-quote-text",
        text: this.currentQuote,
      });
      textEl.title = this.currentQuote;

      if (this.mode === "draft") {
        const editBtn = row.createEl("button", {
          cls: "ca-icon-ghost clickable-icon ca-pop-quote-edit-btn",
          attr: { type: "button", title: "微调选文" },
        });
        setIcon(editBtn, "pencil");
        editBtn.addEventListener("click", () => {
          this.editingQuote = true;
          this.refreshQuoteSection();
        });
      }
    }
  }

  private refreshComposerControls(): void {
    const settings = this.host.getSettings();
    const profiles = settings.apiProfiles ?? [];
    const activeProfile = resolveActiveProfile(settings, this.selectedProfileId);
    if (activeProfile) this.selectedProfileId = activeProfile.id;

    const live = this.threadId ? this.host.getLiveStream(this.threadId) : undefined;
    const isStreaming = !!(live && (live.status === "thinking" || live.status === "streaming"));

    if (this.instantToggleBtn) {
      this.instantToggleBtn.empty();
      const ic = this.instantToggleBtn.createSpan({ cls: "ca-micro-icon" });
      setIcon(ic, "zap");
      this.instantToggleBtn.createSpan({ text: this.instantReplyOn ? "即时" : "静默" });
      this.instantToggleBtn.classList.toggle("is-active", this.instantReplyOn);
      this.instantToggleBtn.title = this.instantReplyOn
        ? "即时伴聊已开：发送后立刻流式回复（点击切回静默批注）"
        : "静默批注模式：仅写入笔记；输入 @AI 可单次触发回复";
    }

    if (this.webToggleBtn) {
      const webGlobalOn = settings.enableWebSearchTool;
      this.webToggleBtn.classList.toggle("is-hidden", !webGlobalOn);
      if (webGlobalOn) {
        this.webToggleBtn.empty();
        const ic = this.webToggleBtn.createSpan({ cls: "ca-micro-icon" });
        setIcon(ic, "globe");
        this.webToggleBtn.createSpan({ text: "联网" });
        this.webToggleBtn.classList.toggle("is-active", this.allowWebTool);
      }
    }

    if (this.modelBtnEl) {
      this.modelBtnEl.empty();
      if (activeProfile) {
        const shortName =
          activeProfile.name.length > 14 ? `${activeProfile.name.slice(0, 14)}…` : activeProfile.name;
        this.modelBtnEl.createSpan({ text: shortName });
        const ch = this.modelBtnEl.createSpan({ cls: "ca-pop-chev" });
        setIcon(ch, "chevron-down");
        this.modelBtnEl.classList.remove("is-unconfigured");
      } else {
        this.modelBtnEl.createSpan({ text: "配置模型" });
        this.modelBtnEl.classList.add("is-unconfigured");
      }
    }

    if (this.composerInputEl) {
      if (this.mode === "draft") {
        this.composerInputEl.placeholder =
          this.instantReplyOn && profiles.length > 0
            ? "写下疑问或想法，Enter 发送…"
            : "写下批注，Enter 保存（输入 @AI 可触发回复）…";
      } else {
        this.composerInputEl.placeholder =
          this.instantReplyOn && profiles.length > 0
            ? "继续追问…（@CLI 可交本地 Agent）"
            : "追加回复…（@AI 或 @CLI 可触发回复）";
      }
    }

    if (this.sendBtnEl) {
      this.sendBtnEl.empty();
      if (isStreaming) {
        setIcon(this.sendBtnEl, "square");
        this.sendBtnEl.classList.add("is-stop");
        this.sendBtnEl.title = "停止生成";
        this.sendBtnEl.disabled = false;
      } else {
        setIcon(this.sendBtnEl, "arrow-up");
        this.sendBtnEl.classList.remove("is-stop");
        this.sendBtnEl.title = "发送（Enter）";
        this.sendBtnEl.disabled = this.isSubmitting;
      }
    }
  }

  private openCategoryMenu(ev: MouseEvent): void {
    const menu = new Menu();
    for (const cat of ALL_CATEGORIES) {
      menu.addItem((item) => {
        item
          .setTitle(categoryToLabel(cat))
          .setChecked(cat === this.selectedCategory)
          .onClick(() => {
            this.selectedCategory = cat;
            this.refreshHeader();
            if (this.threadId) {
              const thread = this.host.getThreadById(this.threadId);
              if (thread) void this.host.onChangeCategory(thread, cat);
            }
          });
      });
    }
    const rect = this.catBtnEl?.getBoundingClientRect();
    if (rect) {
      menu.showAtPosition({ x: Math.round(rect.left), y: Math.round(rect.bottom + 4) });
    } else {
      menu.showAtMouseEvent(ev);
    }
  }

  private openModelMenu(ev: MouseEvent): void {
    const settings = this.host.getSettings();
    const profiles = settings.apiProfiles ?? [];
    if (profiles.length === 0) {
      this.host.onOpenSettings();
      return;
    }
    const menu = new Menu();
    for (const p of profiles) {
      menu.addItem((item) => {
        const tag = p.mode === "local-cli" ? "CLI" : "API";
        item
          .setTitle(`${p.name} · ${tag}`)
          .setChecked(p.id === this.selectedProfileId)
          .onClick(() => {
            this.selectedProfileId = p.id;
            this.refreshComposerControls();
          });
      });
    }

    const cliProfile = profiles.find((p) => p.mode === "local-cli");
    if (this.threadId && cliProfile) {
      menu.addSeparator();
      menu.addItem((item) => {
        item
          .setTitle(`升级至本地深度代理（${cliProfile.name}）`)
          .setIcon("terminal")
          .onClick(() => {
            const thread = this.host.getThreadById(this.threadId!);
            if (thread) {
              void this.host.onTriggerAgent(thread, {
                profileId: cliProfile.id,
                allowWebTool: this.allowWebTool,
              });
            }
          });
      });
    }

    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("管理模型预设与本地 Agent…")
        .setIcon("settings")
        .onClick(() => this.host.onOpenSettings());
    });
    const rect = this.modelBtnEl?.getBoundingClientRect();
    if (rect) {
      menu.showAtPosition({ x: Math.round(rect.left), y: Math.round(rect.bottom + 4) });
    } else {
      menu.showAtMouseEvent(ev);
    }
  }

  private autoGrowTextarea(): void {
    const ta = this.composerInputEl;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(116, Math.max(40, ta.scrollHeight))}px`;
  }

  private async handleSubmit(): Promise<void> {
    if (this.isSubmitting || !this.composerInputEl) return;
    const text = this.composerInputEl.value.trim();
    if (!text) {
      this.composerInputEl.focus();
      return;
    }

    this.isSubmitting = true;
    this.refreshComposerControls();

    try {
      if (this.mode === "draft" && this.draftOpts) {
        const created = await this.draftOpts.onCreate({
          quote: this.currentQuote.trim(),
          comment: text,
          category: this.selectedCategory,
          triggerAgent: this.instantReplyOn,
          profileId: this.selectedProfileId,
          allowWebTool: this.allowWebTool,
        });
        if (!created) return;

        this.composerInputEl.value = "";
        this.autoGrowTextarea();

        // Transition seamlessly in-place from draft -> live thread chat!
        this.mode = "thread";
        this.threadId = created.threadId;
        this.draftOpts = null;
        this.liveReasoningExpanded = null;
        this.refreshHeader();
        this.refreshQuoteSection();
        this.refreshComposerControls();
        this.syncBody(true);
        this.clampVerticalIntoViewport();
      } else if (this.threadId) {
        const thread = this.host.getThreadById(this.threadId);
        if (!thread) {
          new Notice("未找到对应批注线程。");
          return;
        }
        this.composerInputEl.value = "";
        this.autoGrowTextarea();
        this.liveReasoningExpanded = null;

        await this.host.onFollowUp(thread, text, {
          triggerAgent: this.instantReplyOn,
          profileId: this.selectedProfileId,
          allowWebTool: this.allowWebTool,
        });
        this.syncBody(true);
      }
    } finally {
      this.isSubmitting = false;
      this.refreshComposerControls();
      this.composerInputEl?.focus();
    }
  }

  private syncBody(forceReplies: boolean): void {
    const scrollEl = this.scrollBodyEl;
    if (!scrollEl) return;

    if (this.mode === "draft" || !this.threadId) {
      scrollEl.classList.add("is-hidden");
      return;
    }
    scrollEl.classList.remove("is-hidden");

    const thread = this.host.getThreadById(this.threadId);
    if (thread && this.repliesContainerEl) {
      const sig = `${thread.id}|${thread.status}|${thread.replies.map((r) => `${r.author}:${r.body}`).join("||")}`;
      if (forceReplies || sig !== this.lastRenderedReplySig) {
        this.lastRenderedReplySig = sig;
        this.renderPersistedReplies(thread);
      }
    }

    this.renderLiveStream(true);
  }

  private renderPersistedReplies(thread: AnnotationThread): void {
    const container = this.repliesContainerEl;
    if (!container) return;
    const wasNearBottom = this.isNearBottom();
    container.empty();

    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek|qwen|ollama/i.test(
        reply.author
      );
      const row = container.createDiv({
        cls: `ca-msg-row ${isAgent ? "is-agent" : "is-user"}`,
      });

      const meta = row.createDiv({ cls: "ca-msg-meta" });
      meta.createSpan({ cls: "ca-msg-author", text: reply.author });
      if (reply.timestamp) {
        meta.createSpan({ cls: "ca-msg-time", text: reply.timestamp.slice(5) });
      }

      const actions = meta.createDiv({ cls: "ca-msg-hover-actions" });
      if (thread.targetKind === "markdown" && isAgent) {
        const adoptBtn = actions.createEl("button", {
          cls: "ca-mini-text-btn",
          text: "采纳",
          attr: { type: "button", title: "将本条建议写回正文" },
        });
        adoptBtn.addEventListener("click", () => this.host.onAdoptReply(thread, reply.body));
      }
      const copyBtn = actions.createEl("button", {
        cls: "ca-mini-icon-btn",
        attr: { type: "button", title: "复制回复内容" },
      });
      setIcon(copyBtn, "copy");
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(reply.body);
        new Notice("已复制回复内容。");
      });

      // Optional collapsible in-memory reasoning & tool trace (not persisted into .md!)
      const trace = this.host.getReplyTrace(thread.id, idx);
      if (trace && (trace.reasoning || trace.toolSteps.length > 0)) {
        const key = `${thread.id}::${idx}`;
        const expanded = this.expandedTraceKeys.has(key);
        this.renderTraceDisclosure(row, trace, expanded, () => {
          if (this.expandedTraceKeys.has(key)) this.expandedTraceKeys.delete(key);
          else this.expandedTraceKeys.add(key);
          this.renderPersistedReplies(thread);
        });
      }

      const bodyEl = row.createDiv({ cls: "ca-msg-body" });
      void MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this.renderComp);
    });

    // If no model configured and user just created first message without AI reply, show a quiet 1-line hint
    const settings = this.host.getSettings();
    const live = this.host.getLiveStream(thread.id);
    if (!live && settings.apiProfiles.length === 0 && thread.replies.length === 1) {
      const hint = container.createDiv({ cls: "ca-pop-setup-hint" });
      hint.createSpan({ text: "批注已原位保存。如需即时流式对话，可 " });
      const link = hint.createEl("button", {
        cls: "ca-inline-link-btn",
        text: "配置模型预设",
        attr: { type: "button" },
      });
      link.addEventListener("click", () => this.host.onOpenSettings());
    }

    if (wasNearBottom) this.scrollToBottom();
  }

  private renderTraceDisclosure(
    parent: HTMLElement,
    trace: SavedReplyTrace,
    expanded: boolean,
    onToggle: () => void
  ): void {
    const parts: string[] = [];
    if (trace.toolSteps.length > 0) parts.push(`调用 ${trace.toolSteps.length} 次检索`);
    if (trace.durationSec > 0) parts.push(`思考 ${trace.durationSec.toFixed(1)}s`);
    const summaryLabel = parts.join(" · ") || "查看思考过程";

    const wrap = parent.createDiv({ cls: "ca-trace-wrap" });
    const toggle = wrap.createEl("button", {
      cls: "ca-trace-toggle",
      attr: { type: "button" },
    });
    const iconEl = toggle.createSpan({ cls: "ca-trace-chev" });
    setIcon(iconEl, expanded ? "chevron-down" : "chevron-right");
    toggle.createSpan({ text: summaryLabel });
    toggle.addEventListener("click", onToggle);

    if (expanded) {
      const detail = wrap.createDiv({ cls: "ca-trace-detail" });
      for (const step of trace.toolSteps) {
        const sRow = detail.createDiv({ cls: "ca-tool-step-row is-done" });
        const sIc = sRow.createSpan({ cls: "ca-tool-step-icon" });
        setIcon(sIc, getToolStepIcon(step.tool));
        sRow.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) {
          sRow.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
        }
      }
      if (trace.reasoning.trim()) {
        detail.createDiv({ cls: "ca-reasoning-text", text: trace.reasoning.trim() });
      }
    }
  }

  private scheduleStreamRender(): void {
    const now = Date.now();
    if (now - this.lastStreamRenderAt >= 70) {
      this.renderLiveStream(false);
      return;
    }
    if (this.streamRenderTimer !== null) return;
    this.streamRenderTimer = this.win.setTimeout(() => {
      this.streamRenderTimer = null;
      this.renderLiveStream(false);
    }, 70);
  }

  private renderLiveStream(forceScroll: boolean): void {
    const slot = this.streamContainerEl;
    if (!slot) return;
    const live = this.threadId ? this.host.getLiveStream(this.threadId) : undefined;
    if (!live) {
      slot.empty();
      return;
    }

    this.lastStreamRenderAt = Date.now();
    const shouldStick = forceScroll || this.isNearBottom();
    slot.empty();

    const box = slot.createDiv({ cls: `ca-msg-row is-agent is-live is-state-${live.status}` });
    const meta = box.createDiv({ cls: "ca-msg-meta" });

    const left = meta.createDiv({ cls: "ca-live-meta-left" });
    if (live.status === "thinking" || live.status === "streaming") {
      left.createSpan({ cls: "ca-pulse-dot" });
    }
    left.createSpan({ cls: "ca-msg-author", text: live.profileName || "Agent" });
    const secText = live.durationSec ? `${live.durationSec.toFixed(1)}s` : "";
    const statusLabel =
      live.status === "thinking"
        ? `思考中 ${secText}`
        : live.status === "streaming"
          ? `生成中 ${secText}`
          : live.status === "error"
            ? "请求失败"
            : live.status === "aborted"
              ? "已中止"
              : "";
    if (statusLabel) {
      left.createSpan({ cls: "ca-msg-time", text: statusLabel });
    }

    if (live.status === "thinking" || live.status === "streaming") {
      const stopBtn = meta.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "停止",
        attr: { type: "button" },
      });
      stopBtn.addEventListener("click", () => live.abort());
    }

    // Live tool steps
    if (live.toolSteps.length > 0) {
      const stepsBox = box.createDiv({ cls: "ca-tool-steps-list" });
      for (const step of live.toolSteps) {
        const sRow = stepsBox.createDiv({ cls: `ca-tool-step-row is-${step.status}` });
        const sIc = sRow.createSpan({ cls: "ca-tool-step-icon" });
        setIcon(sIc, step.status === "running" ? "loader" : getToolStepIcon(step.tool));
        sRow.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) {
          sRow.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
        }
      }
    }

    // Collapsible live reasoning drawer
    if (live.reasoning.trim()) {
      const autoExpanded = live.status === "thinking" && !live.content.trim();
      const expanded = this.liveReasoningExpanded ?? autoExpanded;
      const rWrap = box.createDiv({ cls: "ca-trace-wrap" });
      const rBtn = rWrap.createEl("button", {
        cls: "ca-trace-toggle",
        attr: { type: "button" },
      });
      const ic = rBtn.createSpan({ cls: "ca-trace-chev" });
      setIcon(ic, expanded ? "chevron-down" : "chevron-right");
      rBtn.createSpan({
        text: live.status === "thinking" ? "思考过程" : `思考过程（${live.reasoning.length} 字）`,
      });
      rBtn.addEventListener("click", () => {
        this.liveReasoningExpanded = !expanded;
        this.renderLiveStream(false);
      });
      if (expanded) {
        rWrap.createDiv({ cls: "ca-reasoning-text", text: live.reasoning.trim() });
      }
    }

    // Live streamed answer text
    if (live.content.trim()) {
      const thread = this.threadId ? this.host.getThreadById(this.threadId) : undefined;
      const bodyEl = box.createDiv({ cls: "ca-msg-body ca-streaming-body" });
      void MarkdownRenderer.render(
        this.app,
        live.content,
        bodyEl,
        thread?.filePath ?? "",
        this.renderComp
      );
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
        const thread = this.threadId ? this.host.getThreadById(this.threadId) : undefined;
        if (thread) {
          void this.host.onTriggerAgent(thread, {
            profileId: this.selectedProfileId,
            allowWebTool: this.allowWebTool,
          });
        }
      });
      const cfgBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "检查设置",
        attr: { type: "button" },
      });
      cfgBtn.addEventListener("click", () => this.host.onOpenSettings());
    }

    if (shouldStick) this.scrollToBottom();
  }

  private clampVerticalIntoViewport(): void {
    if (!this.rootEl) return;
    this.win.requestAnimationFrame(() => {
      if (!this.rootEl) return;
      const rect = this.rootEl.getBoundingClientRect();
      const vh = this.win.innerHeight;
      if (rect.bottom > vh - 12) {
        const nextTop = Math.max(12, vh - rect.height - 12);
        this.rootEl.style.top = `${nextTop}px`;
      }
    });
  }

  private isNearBottom(): boolean {
    const el = this.scrollBodyEl;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 64;
  }

  private scrollToBottom(): void {
    const el = this.scrollBodyEl;
    if (!el) return;
    this.win.requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }

  close(): void {
    if (this.streamRenderTimer !== null) {
      this.win.clearTimeout(this.streamRenderTimer);
      this.streamRenderTimer = null;
    }
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    this.renderComp.unload();
    this.rootEl?.remove();
    this.rootEl = null;
    this.onClosed();
  }
}
