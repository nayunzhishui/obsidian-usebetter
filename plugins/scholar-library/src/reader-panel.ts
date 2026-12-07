// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { ItemView, MarkdownRenderer, MarkdownView, Menu, Notice, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import { extractCitedKeysFromMarkdown, formatBibTeX, formatCitation } from "./citation-formatter";
import { formatJournalRankBadges } from "./journal-ranks";
import { ScholarLibraryStore } from "./library-store";
import { SharedApiAndAnnotationBridge } from "./shared-api-bridge";
import {
  CITATION_STYLE_LABELS,
  CitationStyle,
  LiteratureItem,
  ScholarLibrarySettings,
} from "./types";

export const SCHOLAR_READER_VIEW_TYPE = "scholar-reader-view";

export interface ReaderPanelActions {
  getSettings: () => ScholarLibrarySettings;
  getStore: () => ScholarLibraryStore;
  getBridge: () => SharedApiAndAnnotationBridge;
  onOpenLibrary: () => Promise<void>;
  onOpenSettings: () => void;
}

type ReaderTab = "bilingual" | "breakdown" | "bib";

interface ActivePdfContext {
  pdfFile: TFile;
  page: number;
  paragraphs: string[];
  item: LiteratureItem | null;
}

/**
 * Extract readable paragraphs from the currently visible page of an open Obsidian PDF leaf.
 */
export function extractActivePdfPageParagraphs(app: { workspace: WorkspaceLeaf["view"]["app"]["workspace"] }): ActivePdfContext | null {
  const leaves = app.workspace.getLeavesOfType("pdf");
  const active = app.workspace.getMostRecentLeaf();
  const targetLeaf =
    active && active.view.getViewType() === "pdf" ? active : leaves[0];
  if (!targetLeaf) return null;

  const pdfFile = (targetLeaf.view as unknown as { file?: TFile }).file;
  if (!(pdfFile instanceof TFile)) return null;

  const container = targetLeaf.view.containerEl;
  const pages = Array.from(container.querySelectorAll(".page[data-page-number]")) as HTMLElement[];
  if (pages.length === 0) {
    return { pdfFile, page: 1, paragraphs: [], item: null };
  }

  // Pick the page with greatest vertical overlap inside the viewport
  const cRect = container.getBoundingClientRect();
  let bestPage = pages[0];
  let bestOverlap = -1;
  for (const p of pages) {
    const r = p.getBoundingClientRect();
    const overlap = Math.max(0, Math.min(r.bottom, cRect.bottom) - Math.max(r.top, cRect.top));
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestPage = p;
    }
  }

  const pageNum = Math.max(1, parseInt(bestPage.getAttribute("data-page-number") ?? "1", 10) || 1);
  const textLayer = bestPage.querySelector(".textLayer");
  if (!textLayer) return { pdfFile, page: pageNum, paragraphs: [], item: null };

  const spans = Array.from(textLayer.querySelectorAll("span")) as HTMLElement[];
  const lines: Array<{ top: number; height: number; text: string }> = [];

  for (const sp of spans) {
    if (sp.childElementCount > 0) continue;
    const raw = (sp.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    const r = sp.getBoundingClientRect();
    if (r.height <= 0 || r.width <= 0) continue;
    const last = lines[lines.length - 1];
    if (last && Math.abs(r.top - last.top) <= Math.max(4, last.height * 0.45)) {
      last.text += ` ${raw}`;
    } else {
      lines.push({ top: r.top, height: r.height, text: raw });
    }
  }

  // Group lines into natural paragraphs by vertical gap
  const paragraphs: string[] = [];
  let curPara = "";
  let prevBottom = -1;
  let prevHeight = 14;

  for (const ln of lines) {
    const gap = prevBottom >= 0 ? ln.top - prevBottom : 0;
    const isNewPara = prevBottom >= 0 && gap > Math.max(8, prevHeight * 0.85);
    if (isNewPara && curPara.trim()) {
      paragraphs.push(cleanJoinedParagraph(curPara));
      curPara = ln.text;
    } else {
      curPara = curPara ? `${curPara} ${ln.text}` : ln.text;
    }
    prevBottom = ln.top + ln.height;
    prevHeight = ln.height;
  }
  if (curPara.trim()) {
    paragraphs.push(cleanJoinedParagraph(curPara));
  }

  return {
    pdfFile,
    page: pageNum,
    paragraphs: paragraphs.filter((p) => p.length >= 12),
    item: null,
  };
}

function cleanJoinedParagraph(raw: string): string {
  return raw
    .replace(/\u00ad/g, "")
    .replace(/([A-Za-z])-\s+([a-z])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

export class ScholarReaderPanelView extends ItemView {
  private readonly actions: ReaderPanelActions;
  private activeTab: ReaderTab = "bilingual";
  private selectedProfileId = "";
  private focusedItem: LiteratureItem | null = null;
  private busy = false;
  private bodyEl!: HTMLElement;
  private modelTriggerEl: HTMLButtonElement | null = null;
  private floatingAnnotBtn: HTMLElement | null = null;

  constructor(leaf: WorkspaceLeaf, actions: ReaderPanelActions) {
    super(leaf);
    this.actions = actions;
  }

  getViewType(): string {
    return SCHOLAR_READER_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "文献伴读";
  }

  getIcon(): string {
    return "languages";
  }

  async onOpen(): Promise<void> {
    this.buildShell();
    this.renderBody();
  }

  async onClose(): Promise<void> {
    this.floatingAnnotBtn?.remove();
    this.floatingAnnotBtn = null;
    this.contentEl.empty();
  }

  setFocusedItem(item: LiteratureItem | null): void {
    this.focusedItem = item;
    this.renderBody();
  }

  notifyWorkspaceChanged(): void {
    this.renderBody();
  }

  private buildShell(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-reader-sidebar");

    // Calm single-row Linear x Notion header (underline tabs + quiet model trigger + icons)
    const header = contentEl.createDiv({ cls: "sl-reader-header" });
    const tabsEl = header.createDiv({ cls: "sl-reader-tabs" });
    const tabs: Array<[ReaderTab, string]> = [
      ["bilingual", "双语"],
      ["breakdown", "精读"],
      ["bib", "引文"],
    ];
    for (const [k, label] of tabs) {
      const btn = tabsEl.createEl("button", {
        cls: `sl-reader-tab ${this.activeTab === k ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" },
      });
      btn.addEventListener("click", () => {
        if (this.activeTab === k) return;
        this.activeTab = k;
        this.buildShell();
        this.renderBody();
      });
    }

    const rightActs = header.createDiv({ cls: "sl-reader-header-right" });

    const profiles = this.actions.getBridge().getAvailableProfiles();
    if (!this.selectedProfileId && profiles[0]) {
      this.selectedProfileId = profiles[0].profile.id;
    }
    const activeEntry = profiles.find((e) => e.profile.id === this.selectedProfileId) ?? profiles[0];

    this.modelTriggerEl = rightActs.createEl("button", {
      cls: "sl-model-menu-btn",
      attr: { type: "button", title: "选择翻译与精读模型预设" },
    });
    this.modelTriggerEl.createSpan({
      text: activeEntry
        ? activeEntry.profile.name.length > 10
          ? `${activeEntry.profile.name.slice(0, 10)}…`
          : activeEntry.profile.name
        : "模型",
    });
    const chev = this.modelTriggerEl.createSpan({ cls: "sl-chev" });
    setIcon(chev, "chevron-down");
    this.modelTriggerEl.addEventListener("click", (ev) => this.openModelMenu(ev));

    const libBtn = rightActs.createEl("button", {
      cls: "sl-icon-ghost sl-icon-sm",
      attr: { type: "button", title: "打开文献管理台" },
    });
    setIcon(libBtn, "library");
    libBtn.addEventListener("click", () => void this.actions.onOpenLibrary());

    const cfgBtn = rightActs.createEl("button", {
      cls: "sl-icon-ghost sl-icon-sm",
      attr: { type: "button", title: "插件与共享模型设置" },
    });
    setIcon(cfgBtn, "settings");
    cfgBtn.addEventListener("click", () => this.actions.onOpenSettings());

    this.bodyEl = contentEl.createDiv({ cls: "sl-reader-body" });
  }

  private openModelMenu(ev: MouseEvent): void {
    const profiles = this.actions.getBridge().getAvailableProfiles();
    if (profiles.length === 0) {
      this.actions.onOpenSettings();
      return;
    }
    const menu = new Menu();
    for (const entry of profiles) {
      const tag = entry.source === "shared" ? "共享" : "本地";
      menu.addItem((item) => {
        item
          .setTitle(`${entry.profile.name} · ${tag}`)
          .setChecked(entry.profile.id === this.selectedProfileId)
          .onClick(() => {
            this.selectedProfileId = entry.profile.id;
            this.buildShell();
            this.renderBody();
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

  private renderBody(): void {
    if (!this.bodyEl) return;
    this.floatingAnnotBtn?.remove();
    this.floatingAnnotBtn = null;
    this.bodyEl.empty();

    if (this.activeTab === "bilingual") this.renderBilingualTab();
    else if (this.activeTab === "breakdown") this.renderBreakdownTab();
    else this.renderBibTab();
  }

  private resolveCurrentPdfAndItem(): { pdfCtx: ActivePdfContext | null; item: LiteratureItem | null } {
    const store = this.actions.getStore();
    const pdfCtx = extractActivePdfPageParagraphs(this.app);
    if (pdfCtx) {
      const matched = store.findItemByPdfPath(pdfCtx.pdfFile.path) ?? this.focusedItem;
      pdfCtx.item = matched ?? null;
      return { pdfCtx, item: matched ?? null };
    }
    const activeMd = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (activeMd?.file) {
      const matched = store.findItemByNotePath(activeMd.file.path);
      if (matched) return { pdfCtx: null, item: matched };
    }
    return { pdfCtx: null, item: this.focusedItem };
  }

  private renderBilingualTab(): void {
    const body = this.bodyEl;
    const { pdfCtx, item } = this.resolveCurrentPdfAndItem();
    const store = this.actions.getStore();

    if (!pdfCtx) {
      const empty = body.createDiv({ cls: "sl-reader-empty" });
      empty.createDiv({ text: "请先打开一篇 PDF 论文或教材。" });
      empty.createDiv({
        cls: "sl-empty-desc",
        text: "打开 PDF 后，点击「翻译当前页」即可获得逐段中英对照；在任意译文或英文段落中划选文字，可直接调用协作批注插件写入原位批注。",
      });
      return;
    }

    // Banner showing PDF name, page, and journal rank badges
    const banner = body.createDiv({ cls: "sl-reader-banner" });
    banner.createDiv({ cls: "sl-reader-file", text: `${pdfCtx.pdfFile.basename} · 第 ${pdfCtx.page} 页` });
    if (item?.journalRank) {
      const rRow = banner.createDiv({ cls: "sl-rank-wrap" });
      for (const b of formatJournalRankBadges(item.journalRank).slice(0, 3)) {
        rRow.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
      }
    }

    const actionsRow = body.createDiv({ cls: "sl-reader-actions" });
    const cached = store.getBilingualCache(pdfCtx.pdfFile.path, pdfCtx.page);

    const transPageBtn = actionsRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: this.busy ? "翻译中…" : cached ? `重新翻译第 ${pdfCtx.page} 页` : `翻译当前第 ${pdfCtx.page} 页`,
      attr: { type: "button" },
    });
    transPageBtn.disabled = this.busy;
    transPageBtn.addEventListener("click", async () => {
      const freshCtx = extractActivePdfPageParagraphs(this.app);
      if (!freshCtx || freshCtx.paragraphs.length === 0) {
        new Notice("当前 PDF 页面未检测到可提取文字层（若为纯扫描页，请使用 Alt+拖拽框选截图交由视觉模型）。", 6000);
        return;
      }
      this.busy = true;
      this.renderBody();
      try {
        const pairs = await this.actions
          .getBridge()
          .translateBilingualParagraphs(freshCtx.paragraphs.slice(0, 14), this.selectedProfileId || undefined);
        store.setBilingualCache(freshCtx.pdfFile.path, freshCtx.page, pairs);
        new Notice(`已完成第 ${freshCtx.page} 页共 ${pairs.length} 段双语对照翻译。`);
      } catch (err) {
        new Notice(`整页翻译失败：${err instanceof Error ? err.message : String(err)}`, 7000);
      } finally {
        this.busy = false;
        this.renderBody();
      }
    });

    const refreshBtn = actionsRow.createEl("button", {
      cls: "sl-btn",
      text: "刷新页码",
      attr: { type: "button" },
    });
    refreshBtn.addEventListener("click", () => this.renderBody());

    body.createDiv({
      cls: "sl-reader-tip",
      text: "提示：在下方任意中文译文或英文原段中划选文字，可直接弹出「批注」写入协作批注。",
    });

    const listEl = body.createDiv({ cls: "sl-bilingual-list" });
    if (cached && cached.paragraphs.length > 0) {
      cached.paragraphs.forEach((pair, idx) => {
        const card = listEl.createDiv({ cls: "sl-para-card" });
        const head = card.createDiv({ cls: "sl-para-head" });
        head.createSpan({ cls: "sl-para-num", text: `P${idx + 1} · p.${pdfCtx.page}` });
        const quickAnnot = head.createEl("button", {
          cls: "sl-para-annot-btn",
          text: "+ 批注",
          attr: { type: "button", title: "针对本段展开就地批注对话" },
        });
        quickAnnot.addEventListener("click", () => {
          const r = quickAnnot.getBoundingClientRect();
          void this.openAnnotateFromBilingual(
            pdfCtx.pdfFile.path,
            pdfCtx.page,
            item,
            pair.zh,
            pair.en,
            undefined,
            { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
          );
        });

        const zhDiv = card.createDiv({ cls: "sl-para-zh", text: pair.zh });
        const enDetails = card.createEl("details", { cls: "sl-para-en-details" });
        enDetails.open = true;
        enDetails.createEl("summary", { text: "英文原文" });
        const enDiv = enDetails.createDiv({ cls: "sl-para-en", text: pair.en });

        this.bindSelectionAnnotate(zhDiv, pdfCtx.pdfFile.path, pdfCtx.page, item, `PDF 双语译文 · p.${pdfCtx.page}`, pair.en);
        this.bindSelectionAnnotate(enDiv, pdfCtx.pdfFile.path, pdfCtx.page, item, `PDF 英文原段 · p.${pdfCtx.page}`, pair.zh);
      });
    } else if (pdfCtx.paragraphs.length > 0) {
      listEl.createDiv({
        cls: "sl-muted",
        text: `已识别第 ${pdfCtx.page} 页共 ${pdfCtx.paragraphs.length} 段文字，点击上方按钮即可生成中英双语对照。`,
      });
    } else {
      listEl.createDiv({
        cls: "sl-muted",
        text: "未在当前页检测到文本层，可滚动 PDF 后点「刷新页码」。",
      });
    }
  }

  private renderBreakdownTab(): void {
    const body = this.bodyEl;
    const { pdfCtx, item } = this.resolveCurrentPdfAndItem();
    const store = this.actions.getStore();
    const cacheKey = item?.id ?? pdfCtx?.pdfFile.path ?? "";

    if (!item && !pdfCtx) {
      body.createDiv({
        cls: "sl-reader-empty",
        text: "请先打开一篇 PDF 论文或在文献管理台中选中一篇文献。",
      });
      return;
    }

    const title = item?.title ?? pdfCtx?.pdfFile.basename ?? "当前论文";
    body.createDiv({ cls: "sl-reader-file", text: title });

    const cached = cacheKey ? store.getAiBreakdownCache(cacheKey) : undefined;
    const btnRow = body.createDiv({ cls: "sl-reader-actions" });

    const genBtn = btnRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: this.busy ? "分析中…" : cached ? "重新生成 AI 实证拆解" : "生成 AI 实证结构拆解",
      attr: { type: "button" },
    });
    genBtn.disabled = this.busy;
    genBtn.addEventListener("click", async () => {
      this.busy = true;
      this.renderBody();
      try {
        const excerpt = pdfCtx?.paragraphs.join("\n\n") ?? "";
        const md = await this.actions
          .getBridge()
          .generateEmpiricalBreakdown(item, excerpt, this.selectedProfileId || undefined);
        if (cacheKey) store.setAiBreakdownCache(cacheKey, md);
        new Notice("已完成结构化实证拆解。");
      } catch (err) {
        new Notice(`AI 拆解失败：${err instanceof Error ? err.message : String(err)}`, 7000);
      } finally {
        this.busy = false;
        this.renderBody();
      }
    });

    if (cached && item) {
      const writeBtn = btnRow.createEl("button", {
        cls: "sl-btn",
        text: "写入精读证据卡",
        attr: { type: "button" },
      });
      writeBtn.addEventListener("click", async () => {
        const file = await store.appendBreakdownToNote(item, cached.markdown);
        await this.app.workspace.getLeaf(false).openFile(file);
        new Notice(`已写入精读证据卡：${file.basename}`);
      });
    }

    if (cached) {
      body.createDiv({
        cls: "sl-reader-tip",
        text: "提示：在下方 AI 拆解内容中划选任意句子，可直接弹出「批注」核查证据。",
      });
      const outEl = body.createDiv({ cls: "sl-breakdown-render" });
      void MarkdownRenderer.render(
        this.app,
        cached.markdown,
        outEl,
        item?.notePath ?? pdfCtx?.pdfFile.path ?? "",
        this
      );
      this.bindSelectionAnnotate(
        outEl,
        pdfCtx?.pdfFile.path ?? item?.pdfPath,
        pdfCtx?.page ?? item?.lastPage ?? 1,
        item,
        "AI 精读拆解",
        cached.markdown.slice(0, 1500)
      );
    } else {
      body.createDiv({
        cls: "sl-muted",
        text: "点击上方按钮，按「研究问题 → 样本与设计 → 统计模型 → 核心效应量 → 证据边界」五维框架拆解当前论文。",
      });
    }
  }

  private renderBibTab(): void {
    const body = this.bodyEl;
    const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
    const store = this.actions.getStore();

    if (!mdView?.file) {
      body.createDiv({
        cls: "sl-reader-empty",
        text: "打开任意 Markdown 文稿（含 [@citekey] 引用）后，这里将自动生成实时参考文献列表。",
      });
      return;
    }

    const content = mdView.editor?.getValue?.() ?? "";
    const keys = extractCitedKeysFromMarkdown(content);
    const matchedItems: LiteratureItem[] = [];
    const missingKeys: string[] = [];

    for (const k of keys) {
      const found = store.getItemByCitekey(k);
      if (found) matchedItems.push(found);
      else missingKeys.push(k);
    }

    body.createDiv({ cls: "sl-reader-file", text: `文稿：${mdView.file.basename}（识别 ${keys.length} 处引文）` });

    let style: CitationStyle = this.actions.getSettings().defaultCitationStyle;
    const bar = body.createDiv({ cls: "sl-reader-actions" });
    const styleTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: `${CITATION_STYLE_LABELS[style]} ▾`,
      attr: { type: "button", title: "切换引文格式" },
    });

    const copyAllBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "复制全部",
      attr: { type: "button" },
    });

    const listEl = body.createDiv({ cls: "sl-bib-list" });
    const renderList = () => {
      listEl.empty();
      if (matchedItems.length === 0) {
        listEl.createDiv({
          cls: "sl-muted",
          text: "当前文稿尚未引用文献库条目。可使用命令「插入文献引文 [@citekey]」快速插引文。",
        });
      } else {
        matchedItems.forEach((it, idx) => {
          const row = listEl.createDiv({ cls: "sl-bib-item" });
          row.createDiv({ cls: "sl-bib-num", text: `[${idx + 1}] @${it.citekey}` });
          row.createDiv({ cls: "sl-bib-text", text: formatCitation(it, style) });
        });
      }
      if (missingKeys.length > 0) {
        listEl.createDiv({
          cls: "sl-bib-missing",
          text: `未在文献库匹配的 CiteKey：${missingKeys.map((k) => `@${k}`).join(", ")}`,
        });
      }
    };

    styleTrigger.addEventListener("click", (ev) => {
      const menu = new Menu();
      (["apa7", "gbt7714", "ieee", "bibtex"] as CitationStyle[]).forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(CITATION_STYLE_LABELS[st])
            .setChecked(st === style)
            .onClick(() => {
              style = st;
              styleTrigger.setText(`${CITATION_STYLE_LABELS[style]} ▾`);
              renderList();
            });
        });
      });
      menu.showAtMouseEvent(ev);
    });
    copyAllBtn.addEventListener("click", async () => {
      if (matchedItems.length === 0) return;
      const out =
        style === "bibtex"
          ? matchedItems.map((i) => formatBibTeX(i)).join("\n\n")
          : matchedItems.map((i, idx) => (style === "apa7" ? formatCitation(i, style) : `[${idx + 1}] ${formatCitation(i, style)}`)).join("\n\n");
      await navigator.clipboard.writeText(out);
      new Notice(`已复制 ${matchedItems.length} 条 ${CITATION_STYLE_LABELS[style]} 参考文献。`);
    });

    renderList();
  }

  private bindSelectionAnnotate(
    container: HTMLElement,
    pdfPath: string | undefined,
    page: number,
    item: LiteratureItem | null,
    sourceTag: string,
    extraContext: string
  ): void {
    container.addEventListener("mouseup", () => {
      const doc = container.ownerDocument;
      const sel = doc.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const quote = sel.toString().trim();
      if (quote.length < 2) return;
      if (!container.contains(sel.anchorNode)) return;

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      this.floatingAnnotBtn?.remove();

      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "sl-reader-annot-float";
      btn.textContent = "+ 批注对话";
      const capturedRect = {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      };
      btn.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      });
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        btn.remove();
        this.floatingAnnotBtn = null;
        void this.openAnnotateFromBilingual(
          pdfPath,
          page,
          item,
          quote,
          extraContext,
          sourceTag,
          capturedRect
        );
      });

      doc.body.appendChild(btn);
      const win = doc.defaultView ?? window;
      const w = btn.offsetWidth || 110;
      const h = btn.offsetHeight || 28;
      btn.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - w - 12))}px`;
      btn.style.top = `${Math.max(12, rect.top - h - 8)}px`;
      this.floatingAnnotBtn = btn;
    });
  }

  private async openAnnotateFromBilingual(
    pdfPath: string | undefined,
    page: number,
    item: LiteratureItem | null,
    quote: string,
    extraContext: string,
    sourceTag?: string,
    anchorRect?: { left: number; top: number; right: number; bottom: number }
  ): Promise<void> {
    let targetFilePath = item?.notePath;
    if (!targetFilePath && !pdfPath && item) {
      const f = await this.actions.getStore().ensureLiteratureNote(item);
      targetFilePath = f.path;
    }
    const label = `${item?.title?.slice(0, 32) ?? pdfPath?.split("/").pop() ?? "文献"} · ${sourceTag ?? `双语译文 p.${page}`}`;
    await this.actions.getBridge().triggerAnnotationFromReader({
      targetFilePath,
      pdfPath,
      pdfPage: page,
      quote,
      sourceLabel: label,
      sourceTag: sourceTag ?? `PDF 双语译文 · p.${page}`,
      extraContext,
      anchorRect,
    });
  }
}

/**
 * Floating bottom-of-selection academic translator ("译") for PDF & Markdown Reading View.
 * Positioned BELOW selection so it never collides with collab-annotations' "批注" pill ABOVE selection.
 */
export class SelectionTranslateController {
  private readonly getSettings: () => ScholarLibrarySettings;
  private readonly bridge: SharedApiAndAnnotationBridge;
  private readonly getActivePdfInfo: () => { pdfPath?: string; page?: number };
  private triggerEl: HTMLElement | null = null;
  private popoverEl: HTMLElement | null = null;
  private timer: number | null = null;
  private cleanups: Array<() => void> = [];

  constructor(
    getSettings: () => ScholarLibrarySettings,
    bridge: SharedApiAndAnnotationBridge,
    getActivePdfInfo: () => { pdfPath?: string; page?: number }
  ) {
    this.getSettings = getSettings;
    this.bridge = bridge;
    this.getActivePdfInfo = getActivePdfInfo;
  }

  attachToDocument(doc: Document): void {
    const onMouseUp = (ev: MouseEvent) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (targetEl?.closest(".sl-trans-trigger, .sl-trans-popover, .ca-floating-trigger, .ca-chat-popover")) return;
      if (!targetEl?.closest(".textLayer, .markdown-preview-view")) return;
      this.scheduleCheck(doc);
    };

    const onMouseDown = (ev: MouseEvent) => {
      const targetEl = ev.target instanceof Element ? ev.target : (ev.target as Node | null)?.parentElement ?? null;
      if (!targetEl?.closest(".sl-trans-trigger, .sl-trans-popover")) {
        this.closeAll();
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") this.closeAll();
    };

    const onScroll = (ev: Event) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".pdf-viewer-container, .markdown-preview-view")) {
        this.closeAll();
      }
    };

    doc.addEventListener("mouseup", onMouseUp, true);
    doc.addEventListener("mousedown", onMouseDown, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);

    this.cleanups.push(() => {
      doc.removeEventListener("mouseup", onMouseUp, true);
      doc.removeEventListener("mousedown", onMouseDown, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }

  private scheduleCheck(doc: Document): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.timer = null;
      const mode = this.getSettings().translationTrigger;
      if (mode === "manual") return;

      const sel = doc.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const text = sel.toString().replace(/\s+/g, " ").trim();
      if (text.length < 2 || text.length > 3500) return;

      const range = sel.getRangeAt(0);
      const startEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement;
      if (!startEl) return;

      const inPdf = !!startEl.closest(".textLayer");
      const inPreview = !!startEl.closest(".markdown-preview-view");
      if (!inPdf && !inPreview) return;
      if (startEl.closest('.callout[data-callout="comment"], .sl-trans-popover')) return;

      // For Markdown reading view, only show translate trigger if selection contains non-CJK letters (avoid clutter on pure Chinese notes)
      if (inPreview && !/[A-Za-z]{3,}/.test(text)) return;

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const context = (startEl.closest(".textLayer, p, li")?.textContent ?? "").slice(0, 700);
      if (mode === "auto") {
        void this.openTranslatePopover(doc, rect, text, context);
      } else {
        this.showTrigger(doc, rect, text, context);
      }
    }, 210);
  }

  private showTrigger(doc: Document, rect: DOMRect, text: string, context: string): void {
    this.closeAll();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "sl-trans-trigger";
    btn.textContent = "译";
    btn.title = "学术划词翻译（复用共享多模型 API 与术语词表）";
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      void this.openTranslatePopover(doc, rect, text, context);
    });

    doc.body.appendChild(btn);
    const w = btn.offsetWidth || 32;
    const h = btn.offsetHeight || 26;
    // Place BELOW selection to avoid collab-annotations button ABOVE selection
    btn.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - w - 12))}px`;
    btn.style.top = `${Math.min(win.innerHeight - h - 12, rect.bottom + 8)}px`;
    this.triggerEl = btn;
  }

  async openTranslatePopover(
    doc: Document,
    rect: DOMRect,
    text: string,
    context: string
  ): Promise<void> {
    this.closeAll();
    const win = doc.defaultView ?? window;
    const pop = doc.createElement("div");
    pop.className = "sl-trans-popover";

    const head = doc.createElement("div");
    head.className = "sl-trans-head";
    const title = doc.createElement("span");
    title.className = "sl-trans-title";
    title.textContent = "学术翻译";
    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sl-trans-close";
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => this.closeAll());
    head.append(title, closeBtn);

    const out = doc.createElement("div");
    out.className = "sl-trans-output";
    out.textContent = "正在翻译…";

    const foot = doc.createElement("div");
    foot.className = "sl-trans-foot";
    const copyBtn = doc.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "sl-btn";
    copyBtn.textContent = "复制译文";
    copyBtn.disabled = true;

    const annotBtn = doc.createElement("button");
    annotBtn.type = "button";
    annotBtn.className = "sl-btn sl-btn-primary";
    annotBtn.textContent = "+ 存入协作批注";
    annotBtn.disabled = true;

    foot.append(copyBtn, annotBtn);
    pop.append(head, out, foot);
    doc.body.appendChild(pop);

    const popW = pop.offsetWidth || 340;
    const popH = pop.offsetHeight || 150;
    pop.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - popW - 12))}px`;
    const below = rect.bottom + 10;
    pop.style.top = `${below + popH <= win.innerHeight - 12 ? below : Math.max(12, rect.top - popH - 10)}px`;
    this.popoverEl = pop;

    try {
      const translated = await this.bridge.translateAcademicText(text, context);
      if (this.popoverEl !== pop) return;
      out.textContent = translated;
      copyBtn.disabled = false;
      annotBtn.disabled = false;

      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(translated);
        copyBtn.textContent = "已复制";
      });

      annotBtn.addEventListener("click", async () => {
        const pdfInfo = this.getActivePdfInfo();
        this.closeAll();
        await this.bridge.triggerAnnotationFromReader({
          pdfPath: pdfInfo.pdfPath,
          pdfPage: pdfInfo.page ?? 1,
          quote: `${text}\n译文：${translated}`,
          sourceLabel: pdfInfo.pdfPath
            ? `${pdfInfo.pdfPath.split("/").pop()} · 划词译文 p.${pdfInfo.page ?? 1}`
            : "划词学术译文",
          sourceTag: "学术划词译文",
          extraContext: context,
          anchorRect: {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
          },
        });
      });
    } catch (err) {
      if (this.popoverEl !== pop) return;
      out.textContent = `翻译失败：${err instanceof Error ? err.message : String(err)}`;
      out.classList.add("is-error");
    }
  }

  closeAll(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.triggerEl?.remove();
    this.triggerEl = null;
    this.popoverEl?.remove();
    this.popoverEl = null;
  }

  destroy(): void {
    this.closeAll();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
  }
}
