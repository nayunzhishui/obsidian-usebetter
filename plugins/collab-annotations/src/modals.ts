// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { App, Modal } from "obsidian";
import { categoryToLabel, statusToLabel } from "./parser";
import { ALL_CATEGORIES, AnnotationThread, ThreadCategory, ThreadStatus } from "./types";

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
      text: `${this.thread.filePath} · ${this.thread.id}`,
    });

    const hasQuote = !!this.thread.quote.trim();
    let mode: "replace-quote" | "insert-below" = hasQuote ? "replace-quote" : "insert-below";

    const modeRow = contentEl.createDiv({ cls: "ca-modal-seg" });
    const replaceBtn = modeRow.createEl("button", {
      cls: `ca-modal-seg-btn ${mode === "replace-quote" ? "is-active" : ""}`,
      text: "替换选中原文",
      attr: { type: "button" },
    });
    replaceBtn.disabled = !hasQuote;
    const insertBtn = modeRow.createEl("button", {
      cls: `ca-modal-seg-btn ${mode === "insert-below" ? "is-active" : ""}`,
      text: "插入段落下方",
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
      const diffBefore = contentEl.createDiv({ cls: "ca-diff-box" });
      diffBefore.createDiv({ cls: "ca-diff-label", text: "原选文" });
      diffBefore.createDiv({ cls: "ca-diff-text", text: this.thread.quote });
    }

    contentEl.createDiv({
      cls: "ca-modal-label",
      text: "写回正文的最终文本",
    });
    const textArea = contentEl.createEl("textarea", {
      cls: "ca-modal-textarea",
      attr: { rows: "5" },
    });
    textArea.value = this.initialText;

    const resolveRow = contentEl.createEl("label", { cls: "ca-modal-checkbox-row" });
    const resolveCheck = resolveRow.createEl("input", { attr: { type: "checkbox" } });
    resolveCheck.checked = true;
    resolveRow.createSpan({ text: "写回后将该批注标记为「已解决」" });

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "确认写回",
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

    const grid = contentEl.createDiv({ cls: "ca-modal-grid" });

    const scopeWrap = grid.createDiv();
    scopeWrap.createDiv({ cls: "ca-modal-label", text: "导出范围" });
    const scopeSel = scopeWrap.createEl("select", { cls: "ca-modal-select" });
    if (this.hasCurrentDoc) {
      scopeSel.createEl("option", { value: "current", text: "仅当前文档" });
    }
    scopeSel.createEl("option", { value: "all", text: "全库全部批注" });

    const statusWrap = grid.createDiv();
    statusWrap.createDiv({ cls: "ca-modal-label", text: "状态筛选" });
    const statusSel = statusWrap.createEl("select", { cls: "ca-modal-select" });
    statusSel.createEl("option", { value: "all", text: "全部状态" });
    (["open", "replied", "resolved"] as ThreadStatus[]).forEach((st) => {
      statusSel.createEl("option", { value: st, text: statusToLabel(st) });
    });

    const catWrap = grid.createDiv();
    catWrap.createDiv({ cls: "ca-modal-label", text: "分类筛选" });
    const catSel = catWrap.createEl("select", { cls: "ca-modal-select" });
    catSel.createEl("option", { value: "all", text: "全部分类" });
    ALL_CATEGORIES.forEach((c) => {
      catSel.createEl("option", { value: c, text: categoryToLabel(c) });
    });

    contentEl.createDiv({ cls: "ca-modal-label", text: "报告标题" });
    const titleInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: "批注汇总与问答复盘报告" },
    });

    contentEl.createDiv({ cls: "ca-modal-label", text: "输出路径（库内相对路径）" });
    const pathInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: this.defaultPath || "视图/批注汇总报告.md" },
    });

    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const exportBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "生成并打开",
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
