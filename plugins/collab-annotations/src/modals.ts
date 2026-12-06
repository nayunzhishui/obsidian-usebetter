// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, Modal } from "obsidian";
import { categoryToLabel, statusToLabel } from "./parser";
import {
  ALL_CATEGORIES,
  AnnotationThread,
  CollabAnnotationsSettings,
  ThreadCategory,
  ThreadStatus,
} from "./types";

export interface NewAnnotationModalOptions {
  title: string;
  sourceLabel: string;
  initialQuote: string;
  defaultCategory?: ThreadCategory;
  cropPreviewDataUrl?: string;
  settings: CollabAnnotationsSettings;
  onSubmit: (result: {
    quote: string;
    comment: string;
    category: ThreadCategory;
    triggerAgent: boolean;
    profileId?: string;
  }) => Promise<void> | void;
}

export class NewAnnotationModal extends Modal {
  private readonly opts: NewAnnotationModalOptions;

  constructor(app: App, opts: NewAnnotationModalOptions) {
    super(app);
    this.opts = opts;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");

    const header = contentEl.createDiv({ cls: "ca-modal-header" });
    header.createEl("h3", { cls: "ca-modal-title", text: this.opts.title });
    header.createDiv({ cls: "ca-modal-meta", text: this.opts.sourceLabel });

    // Category selector chips
    let selectedCategory: ThreadCategory =
      this.opts.defaultCategory ?? this.opts.settings.defaultCategory ?? "question";
    const catRow = contentEl.createDiv({ cls: "ca-modal-cat-row" });
    catRow.createSpan({ cls: "ca-modal-label", text: "分类" });
    const catButtons: Map<ThreadCategory, HTMLButtonElement> = new Map();
    for (const cat of ALL_CATEGORIES) {
      const btn = catRow.createEl("button", {
        cls: `ca-cat-chip ca-cat-chip-${cat} ${selectedCategory === cat ? "is-active" : ""}`,
        text: categoryToLabel(cat),
        attr: { type: "button" },
      });
      btn.addEventListener("click", () => {
        selectedCategory = cat;
        catButtons.forEach((b, k) => b.classList.toggle("is-active", k === cat));
      });
      catButtons.set(cat, btn);
    }

    if (this.opts.cropPreviewDataUrl) {
      const imgWrap = contentEl.createDiv({ cls: "ca-modal-image-preview" });
      const img = imgWrap.createEl("img", {
        attr: { src: this.opts.cropPreviewDataUrl, alt: "PDF 框选截图预览" },
      });
      img.addClass("ca-modal-crop-img");
    }

    let currentQuote = this.opts.initialQuote;
    let quoteInput: HTMLTextAreaElement | null = null;

    if (this.opts.initialQuote || this.opts.cropPreviewDataUrl) {
      const quoteSection = contentEl.createDiv({ cls: "ca-modal-quote-section" });
      const quotePreviewRow = quoteSection.createDiv({ cls: "ca-modal-quote-bar" });
      quotePreviewRow.createSpan({
        cls: "ca-modal-quote-badge",
        text: this.opts.cropPreviewDataUrl ? "框选区文字" : "选中原文",
      });
      const editToggle = quotePreviewRow.createEl("button", {
        cls: "ca-modal-inline-toggle",
        text: "微调选文",
        attr: { type: "button" },
      });

      const quoteDisplay = quoteSection.createDiv({
        cls: "ca-modal-quote-preview",
        text: this.opts.initialQuote || "（纯图像框选，无识别文字）",
      });

      quoteInput = quoteSection.createEl("textarea", {
        cls: "ca-modal-quote-input is-hidden",
        attr: { rows: "2", placeholder: "可微调引用的选文内容…" },
      });
      quoteInput.value = this.opts.initialQuote;

      editToggle.addEventListener("click", () => {
        const hiddenNow = quoteInput!.classList.toggle("is-hidden");
        quoteDisplay.classList.toggle("is-hidden", !hiddenNow);
        editToggle.textContent = hiddenNow ? "微调选文" : "完成编辑";
        if (!hiddenNow) {
          quoteInput!.focus();
        } else {
          currentQuote = quoteInput!.value.trim();
          quoteDisplay.setText(currentQuote || "（纯图像框选，无识别文字）");
        }
      });
    }

    const labelRow = contentEl.createDiv({ cls: "ca-modal-label-row" });
    labelRow.createSpan({ cls: "ca-modal-label", text: "批注 / 提问" });
    labelRow.createSpan({ cls: "ca-modal-shortcut", text: "Ctrl + Enter 保存" });

    const commentInput = contentEl.createEl("textarea", {
      cls: "ca-modal-comment-input",
      attr: {
        rows: "4",
        placeholder: "写下你的疑问、勘误、灵感或待查证内容（支持 Markdown 与 $LaTeX$）…",
      },
    });

    let triggerAgentCheckbox: HTMLInputElement | null = null;
    let profileSelect: HTMLSelectElement | null = null;
    const profiles = this.opts.settings.apiProfiles ?? [];
    if (profiles.length > 0) {
      const agentRow = contentEl.createDiv({ cls: "ca-modal-agent-row" });
      const toggleLabel = agentRow.createEl("label", { cls: "ca-modal-checkbox-row" });
      triggerAgentCheckbox = toggleLabel.createEl("input", { attr: { type: "checkbox" } });
      toggleLabel.createSpan({ text: "保存后立即调用内置 Agent 回复" });

      profileSelect = agentRow.createEl("select", { cls: "ca-modal-profile-select" });
      for (const p of profiles) {
        const opt = profileSelect.createEl("option", { value: p.id, text: p.name });
        if (p.id === this.opts.settings.activeProfileId) {
          opt.selected = true;
        }
      }
    }

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const submitBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "保存批注",
      attr: { type: "button" },
    });

    const doSubmit = async () => {
      const comment = commentInput.value.trim();
      const quote = (quoteInput ? quoteInput.value : currentQuote).trim();
      if (!comment) {
        commentInput.focus();
        commentInput.addClass("ca-input-shake");
        window.setTimeout(() => commentInput.removeClass("ca-input-shake"), 350);
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "保存中…";
      try {
        await this.opts.onSubmit({
          quote,
          comment,
          category: selectedCategory,
          triggerAgent: !!triggerAgentCheckbox?.checked,
          profileId: profileSelect?.value || undefined,
        });
        this.close();
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = "保存批注";
        console.error("[collab-annotations] submit modal error:", err);
      }
    };

    cancelBtn.addEventListener("click", () => this.close());
    submitBtn.addEventListener("click", () => void doSubmit());
    commentInput.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        void doSubmit();
      }
    });

    window.setTimeout(() => commentInput.focus(), 30);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class AdoptReplyModal extends Modal {
  private readonly thread: AnnotationThread;
  private readonly initialText: string;
  private readonly onConfirm: (opts: {
    text: string;
    mode: "replace-quote" | "insert-below";
    markResolved: boolean;
  }) => Promise<void>;

  constructor(
    app: App,
    thread: AnnotationThread,
    initialText: string,
    onConfirm: (opts: {
      text: string;
      mode: "replace-quote" | "insert-below";
      markResolved: boolean;
    }) => Promise<void>
  ) {
    super(app);
    this.thread = thread;
    this.initialText = initialText;
    this.onConfirm = onConfirm;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");

    contentEl.createEl("h3", { cls: "ca-modal-title", text: "采纳建议并写回正文" });
    contentEl.createDiv({
      cls: "ca-modal-meta",
      text: `${this.thread.filePath} · 〔${this.thread.id}〕`,
    });

    const hasQuote = !!this.thread.quote.trim();
    let mode: "replace-quote" | "insert-below" = hasQuote ? "replace-quote" : "insert-below";

    const modeRow = contentEl.createDiv({ cls: "ca-modal-mode-row" });
    const replaceBtn = modeRow.createEl("button", {
      cls: `ca-chip ${mode === "replace-quote" ? "is-active" : ""}`,
      text: "替换选中原文",
      attr: { type: "button" },
    });
    replaceBtn.disabled = !hasQuote;
    const insertBtn = modeRow.createEl("button", {
      cls: `ca-chip ${mode === "insert-below" ? "is-active" : ""}`,
      text: "插入到段落下方",
      attr: { type: "button" },
    });

    replaceBtn.addEventListener("click", () => {
      mode = "replace-quote";
      replaceBtn.classList.add("is-active");
      insertBtn.classList.remove("is-active");
    });
    insertBtn.addEventListener("click", () => {
      mode = "insert-below";
      insertBtn.classList.add("is-active");
      replaceBtn.classList.remove("is-active");
    });

    if (hasQuote) {
      const diffBefore = contentEl.createDiv({ cls: "ca-diff-box ca-diff-before" });
      diffBefore.createDiv({ cls: "ca-diff-label", text: "原选文（将被替换或保留于上方）" });
      diffBefore.createDiv({ cls: "ca-diff-text", text: this.thread.quote });
    }

    contentEl.createDiv({
      cls: "ca-modal-label",
      text: "写回正文的最终文本（可在写回前精简或微调）",
    });
    const textArea = contentEl.createEl("textarea", {
      cls: "ca-modal-comment-input",
      attr: { rows: "5" },
    });
    textArea.value = this.initialText;

    const resolveRow = contentEl.createEl("label", { cls: "ca-modal-checkbox-row" });
    const resolveCheck = resolveRow.createEl("input", { attr: { type: "checkbox" } });
    resolveCheck.checked = true;
    resolveRow.createSpan({ text: "写回后自动将此批注标记为「已解决」（原位保留折叠记录）" });

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "确认写回正文",
      attr: { type: "button" },
    });

    cancelBtn.addEventListener("click", () => this.close());
    applyBtn.addEventListener("click", async () => {
      const text = textArea.value.trim();
      if (!text) return;
      applyBtn.disabled = true;
      try {
        await this.onConfirm({ text, mode, markResolved: resolveCheck.checked });
        this.close();
      } finally {
        applyBtn.disabled = false;
      }
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class ExportAnnotationsModal extends Modal {
  private readonly defaultPath: string;
  private readonly hasCurrentDoc: boolean;
  private readonly onExport: (opts: {
    scope: "current" | "all";
    status: "all" | ThreadStatus;
    category: "all" | ThreadCategory;
    outputPath: string;
    title: string;
  }) => Promise<void>;

  constructor(
    app: App,
    defaultPath: string,
    hasCurrentDoc: boolean,
    onExport: (opts: {
      scope: "current" | "all";
      status: "all" | ThreadStatus;
      category: "all" | ThreadCategory;
      outputPath: string;
      title: string;
    }) => Promise<void>
  ) {
    super(app);
    this.defaultPath = defaultPath;
    this.hasCurrentDoc = hasCurrentDoc;
    this.onExport = onExport;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");

    contentEl.createEl("h3", { cls: "ca-modal-title", text: "导出批注汇总报告" });

    contentEl.createDiv({ cls: "ca-modal-label", text: "导出范围" });
    const scopeSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    if (this.hasCurrentDoc) {
      scopeSel.createEl("option", { value: "current", text: "仅当前文档 / 当前 PDF" });
    }
    scopeSel.createEl("option", { value: "all", text: "整个知识库全部批注" });

    contentEl.createDiv({ cls: "ca-modal-label", text: "状态筛选" });
    const statusSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    statusSel.createEl("option", { value: "all", text: "全部状态" });
    (["open", "replied", "resolved"] as ThreadStatus[]).forEach((st) => {
      statusSel.createEl("option", { value: st, text: statusToLabel(st) });
    });

    contentEl.createDiv({ cls: "ca-modal-label", text: "分类筛选" });
    const catSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    catSel.createEl("option", { value: "all", text: "全部分类" });
    ALL_CATEGORIES.forEach((c) => {
      catSel.createEl("option", { value: c, text: categoryToLabel(c) });
    });

    contentEl.createDiv({ cls: "ca-modal-label", text: "报告标题" });
    const titleInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: "批注汇总与问答复盘报告" },
    });

    contentEl.createDiv({ cls: "ca-modal-label", text: "输出路径（库内相对路径，禁止下划线）" });
    const pathInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: this.defaultPath || "视图/批注汇总报告.md" },
    });

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const exportBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "生成并打开报告",
      attr: { type: "button" },
    });

    cancelBtn.addEventListener("click", () => this.close());
    exportBtn.addEventListener("click", async () => {
      const outputPath = pathInput.value.trim().replace(/_/g, "-");
      if (!outputPath) return;
      exportBtn.disabled = true;
      try {
        await this.onExport({
          scope: (scopeSel.value as "current" | "all") || "all",
          status: (statusSel.value as "all" | ThreadStatus) || "all",
          category: (catSel.value as "all" | ThreadCategory) || "all",
          outputPath: outputPath.endsWith(".md") ? outputPath : `${outputPath}.md`,
          title: titleInput.value.trim() || "批注汇总与问答复盘报告",
        });
        this.close();
      } finally {
        exportBtn.disabled = false;
      }
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class ConfirmDeleteModal extends Modal {
  private readonly message: string;
  private readonly titleText: string;
  private readonly onConfirm: () => Promise<void> | void;

  constructor(
    app: App,
    message: string,
    onConfirm: () => Promise<void> | void,
    titleText: string = "确认删除"
  ) {
    super(app);
    this.message = message;
    this.onConfirm = onConfirm;
    this.titleText = titleText;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");
    contentEl.createEl("h3", { cls: "ca-modal-title", text: this.titleText });
    contentEl.createEl("p", { cls: "ca-modal-confirm-text", text: this.message });

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const delBtn = footer.createEl("button", {
      cls: "mod-warning",
      text: "确认删除",
      attr: { type: "button" },
    });

    cancelBtn.addEventListener("click", () => this.close());
    delBtn.addEventListener("click", async () => {
      delBtn.disabled = true;
      try {
        await this.onConfirm();
      } finally {
        this.close();
      }
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
