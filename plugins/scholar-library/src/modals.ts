// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, FuzzySuggestModal, Modal, Notice, TFile } from "obsidian";
import { formatShortAuthors } from "./citation-formatter";
import { ScholarLibraryStore } from "./library-store";
import {
  extractDoiFromPdfBytes,
  fetchByArxivId,
  fetchByDoi,
  fetchByPmid,
  fetchZoteroLocalApi,
  parseBibTeX,
  parseCslJson,
  parseRisOrEnw,
  RawImportedEntry,
  searchOpenAlexByQuery,
} from "./metadata-fetcher";
import {
  LiteratureItem,
  READING_STATUS_LABELS,
  ReadingStatus,
  ScholarLibrarySettings,
} from "./types";

type ImportTab = "identifier" | "paste" | "zotero" | "scan-pdf";

export class ImportLiteratureModal extends Modal {
  private readonly store: ScholarLibraryStore;
  private readonly settings: ScholarLibrarySettings;
  private readonly defaultCollectionId?: string;
  private activeTab: ImportTab = "identifier";

  constructor(
    app: App,
    store: ScholarLibraryStore,
    settings: ScholarLibrarySettings,
    initialTab: ImportTab = "identifier",
    defaultCollectionId?: string
  ) {
    super(app);
    this.store = store;
    this.settings = settings;
    this.activeTab = initialTab;
    this.defaultCollectionId = defaultCollectionId;
  }

  onOpen(): void {
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal");

    contentEl.createEl("h3", { cls: "sl-modal-title", text: "导入文献到文献库" });

    const tabs = contentEl.createDiv({ cls: "sl-modal-tabs" });
    const tabDefs: Array<[ImportTab, string]> = [
      ["identifier", "DOI / arXiv / 搜索"],
      ["paste", "粘贴 BibTeX / RIS / 知网"],
      ["zotero", "同步 Zotero"],
      ["scan-pdf", "扫描本地 PDF"],
    ];
    for (const [id, label] of tabDefs) {
      const btn = tabs.createEl("button", {
        cls: `sl-modal-tab ${this.activeTab === id ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" },
      });
      btn.addEventListener("click", () => {
        this.activeTab = id;
        this.render();
      });
    }

    const body = contentEl.createDiv({ cls: "sl-modal-body" });
    if (this.activeTab === "identifier") this.renderIdentifierTab(body);
    else if (this.activeTab === "paste") this.renderPasteTab(body);
    else if (this.activeTab === "zotero") this.renderZoteroTab(body);
    else this.renderScanPdfTab(body);
  }

  private renderIdentifierTab(container: HTMLElement): void {
    container.createDiv({
      cls: "sl-hint",
      text: "输入 DOI（如 10.1037/bul0000380）、arXiv 编号（如 2305.18290）、PubMed PMID，或直接输入论文标题搜索 OpenAlex。",
    });

    const row = container.createDiv({ cls: "sl-input-row" });
    const input = row.createEl("input", {
      cls: "sl-input",
      attr: { type: "text", placeholder: "输入 DOI / arXiv / PMID / 论文标题…" },
    });
    const goBtn = row.createEl("button", {
      cls: "mod-cta",
      text: "抓取 / 搜索",
      attr: { type: "button" },
    });

    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const resultsEl = container.createDiv({ cls: "sl-search-results" });

    const runLookup = async () => {
      const q = input.value.trim();
      if (!q) return;
      goBtn.disabled = true;
      resultsEl.empty();
      statusEl.setText("正在联网检索元数据与期刊分区…");

      try {
        if (/^10\.\d{4,9}\//i.test(q) || /doi\.org\/10\./i.test(q)) {
          const entry = await fetchByDoi(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new Notice(created ? `已入库：${item.title}` : `已更新已有文献：${item.title}`);
          this.close();
          return;
        }
        if (/arxiv/i.test(q) || /^\d{4}\.\d{4,5}(v\d+)?$/i.test(q)) {
          const entry = await fetchByArxivId(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new Notice(created ? `已入库 arXiv 文献：${item.title}` : `已更新已有文献：${item.title}`);
          this.close();
          return;
        }
        if (/^(?:pmid[:\s]*)?\d{6,9}$/i.test(q)) {
          const entry = await fetchByPmid(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new Notice(created ? `已入库 PubMed 文献：${item.title}` : `已更新已有文献：${item.title}`);
          this.close();
          return;
        }

        // Title search via OpenAlex
        const hits = await searchOpenAlexByQuery(q, 8);
        if (hits.length === 0) {
          statusEl.setText("未搜索到匹配文献，请尝试提供完整 DOI 或英文标题。");
          return;
        }
        statusEl.setText(`找到 ${hits.length} 条结果，点击右侧按钮直接入库：`);
        for (const hit of hits) {
          const card = resultsEl.createDiv({ cls: "sl-hit-card" });
          const info = card.createDiv({ cls: "sl-hit-info" });
          info.createDiv({ cls: "sl-hit-title", text: hit.title });
          info.createDiv({
            cls: "sl-hit-meta",
            text: `${formatShortAuthors(hit.authors)} · ${hit.year || "n.d."} · ${hit.journal || "未知期刊"}${hit.doi ? ` · DOI:${hit.doi}` : ""}`,
          });
          const addBtn = card.createEl("button", {
            cls: "sl-btn sl-btn-primary",
            text: "入库",
            attr: { type: "button" },
          });
          addBtn.addEventListener("click", async () => {
            addBtn.disabled = true;
            addBtn.textContent = "处理中…";
            const { created } = await this.store.addOrUpdateImportedEntry(hit, this.defaultCollectionId);
            addBtn.textContent = created ? "已入库" : "已存在";
          });
        }
      } catch (err) {
        statusEl.setText(`失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        goBtn.disabled = false;
      }
    };

    goBtn.addEventListener("click", () => void runLookup());
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        void runLookup();
      }
    });
    window.setTimeout(() => input.focus(), 30);
  }

  private renderPasteTab(container: HTMLElement): void {
    container.createDiv({
      cls: "sl-hint",
      text: "自动识别 BibTeX（@article...）、RIS（TY - JOUR...）、知网/EndNote（%T ...）与 Zotero CSL-JSON 格式，支持一次粘贴多篇文献批量导入。",
    });
    const ta = container.createEl("textarea", {
      cls: "sl-textarea",
      attr: {
        rows: "10",
        placeholder: "直接粘贴 BibTeX / RIS / 知网 .enw / CSL-JSON 文本…",
      },
    });
    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const footer = container.createDiv({ cls: "sl-modal-footer" });
    const importBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "解析并批量入库",
      attr: { type: "button" },
    });

    importBtn.addEventListener("click", async () => {
      const raw = ta.value.trim();
      if (!raw) return;
      importBtn.disabled = true;
      statusEl.setText("正在解析文献条目并匹配期刊分区…");
      try {
        let entries: RawImportedEntry[] = [];
        if (raw.startsWith("[") || raw.startsWith("{")) {
          entries = parseCslJson(raw);
        } else if (/@[a-zA-Z]+\s*[{(]/.test(raw)) {
          entries = parseBibTeX(raw);
        } else {
          entries = parseRisOrEnw(raw);
        }
        if (entries.length === 0) {
          statusEl.setText("未能解析出有效文献，请检查粘贴格式是否为 BibTeX / RIS / .enw / CSL-JSON。");
          return;
        }
        let added = 0;
        let updated = 0;
        for (const e of entries) {
          const res = await this.store.addOrUpdateImportedEntry(e, this.defaultCollectionId);
          if (res.created) added++;
          else updated++;
        }
        new Notice(`导入完成：新增 ${added} 篇，合并更新 ${updated} 篇。`);
        this.close();
      } catch (err) {
        statusEl.setText(`解析出错：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        importBtn.disabled = false;
      }
    });
  }

  private renderZoteroTab(container: HTMLElement): void {
    // 1. Live Zotero 7 Local API
    const sec1 = container.createDiv({ cls: "sl-box-section" });
    sec1.createEl("h4", { text: "方式一：直连本地 Zotero 7 Local API（推荐）" });
    sec1.createDiv({
      cls: "sl-hint",
      text: `当前配置地址：${this.settings.zoteroLocalApiUrl}（需启动 Zotero 7 并在 Zotero 设置 → 高级 中开启本地通信）。`,
    });
    const apiStatus = sec1.createDiv({ cls: "sl-status-msg" });
    const syncApiBtn = sec1.createEl("button", {
      cls: "mod-cta",
      text: "一键同步 Zotero 收藏夹与文献",
      attr: { type: "button" },
    });
    syncApiBtn.addEventListener("click", async () => {
      syncApiBtn.disabled = true;
      apiStatus.setText("正在连接本地 Zotero 7 接口…");
      try {
        const { collections, entries } = await fetchZoteroLocalApi(this.settings.zoteroLocalApiUrl);
        this.store.mergeCollections(collections);
        let added = 0;
        let updated = 0;
        for (const e of entries) {
          const res = await this.store.addOrUpdateImportedEntry(e);
          if (res.created) added++;
          else updated++;
        }
        new Notice(`Zotero 同步成功：分类 ${collections.length} 个，新增 ${added} 篇，更新 ${updated} 篇。`);
        this.close();
      } catch (err) {
        apiStatus.setText(err instanceof Error ? err.message : String(err));
      } finally {
        syncApiBtn.disabled = false;
      }
    });

    // 2. Import .bib / .json file from Vault
    const sec2 = container.createDiv({ cls: "sl-box-section" });
    sec2.createEl("h4", { text: "方式二：从库内 Better BibTeX (.bib) 或 CSL-JSON (.json) 文件导入" });
    const bibFiles = this.app.vault
      .getFiles()
      .filter((f) => ["bib", "ris", "enw", "json"].includes(f.extension.toLowerCase()));
    const sel = sec2.createEl("select", { cls: "sl-select" });
    if (bibFiles.length === 0) {
      sel.createEl("option", { value: "", text: "（当前库内未发现 .bib / .ris / .enw / .json 题录文件）" });
    } else {
      for (const f of bibFiles) {
        sel.createEl("option", { value: f.path, text: f.path });
      }
    }
    const fileStatus = sec2.createDiv({ cls: "sl-status-msg" });
    const importFileBtn = sec2.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "导入选中题录文件",
      attr: { type: "button" },
    });
    importFileBtn.disabled = bibFiles.length === 0;
    importFileBtn.addEventListener("click", async () => {
      const f = this.app.vault.getAbstractFileByPath(sel.value);
      if (!(f instanceof TFile)) return;
      importFileBtn.disabled = true;
      fileStatus.setText("正在读取并导入…");
      try {
        const raw = await this.app.vault.read(f);
        const ext = f.extension.toLowerCase();
        const entries =
          ext === "json"
            ? parseCslJson(raw)
            : ext === "bib"
              ? parseBibTeX(raw)
              : parseRisOrEnw(raw);
        let added = 0;
        for (const e of entries) {
          const r = await this.store.addOrUpdateImportedEntry(e, this.defaultCollectionId);
          if (r.created) added++;
        }
        new Notice(`已从 ${f.name} 导入 ${entries.length} 篇（新增 ${added} 篇）。`);
        this.close();
      } catch (err) {
        fileStatus.setText(`导入失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        importFileBtn.disabled = false;
      }
    });
  }

  private renderScanPdfTab(container: HTMLElement): void {
    container.createDiv({
      cls: "sl-hint",
      text: "扫描知识库内指定文件夹（留空则扫描全库）的 PDF 文件，自动读取前 128KB 提取 DOI 并联网补全作者/期刊/分区；无 DOI 的书籍或讲义按文件名直接建档。",
    });
    const folderInput = container.createEl("input", {
      cls: "sl-input",
      attr: { type: "text", placeholder: "输入库内目录路径（例如 12 原始教材与讲义，留空扫全库）" },
    });

    const onlineCheckRow = container.createEl("label", { cls: "sl-checkbox-row" });
    const onlineCheck = onlineCheckRow.createEl("input", { attr: { type: "checkbox" } });
    onlineCheck.checked = true;
    onlineCheckRow.createSpan({ text: "提取到 DOI 时自动联网补全元数据（Crossref / OpenAlex）" });

    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const footer = container.createDiv({ cls: "sl-modal-footer" });
    const scanBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "开始扫描并入库",
      attr: { type: "button" },
    });

    scanBtn.addEventListener("click", async () => {
      const prefix = folderInput.value.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
      const pdfs = this.app.vault
        .getFiles()
        .filter((f) => f.extension.toLowerCase() === "pdf")
        .filter((f) => !prefix || f.path.startsWith(`${prefix}/`) || f.path === prefix);

      if (pdfs.length === 0) {
        statusEl.setText("该目录下未找到 PDF 文件。");
        return;
      }

      scanBtn.disabled = true;
      let added = 0;
      let enriched = 0;

      for (let i = 0; i < pdfs.length; i++) {
        const pdf = pdfs[i];
        statusEl.setText(`正在处理 (${i + 1}/${pdfs.length})：${pdf.name}`);

        if (this.store.findItemByPdfPath(pdf.path)) {
          continue;
        }

        let entry: RawImportedEntry | null = null;
        if (onlineCheck.checked) {
          try {
            const buf = await this.app.vault.readBinary(pdf);
            const doi = extractDoiFromPdfBytes(buf);
            if (doi) {
              entry = await fetchByDoi(doi);
              entry.pdfPath = pdf.path;
              enriched++;
            }
          } catch {
            // fallback to filename
          }
        }

        if (!entry) {
          const yearMatch = pdf.basename.match(/\b(19\d{2}|20\d{2})\b/);
          entry = {
            title: pdf.basename,
            itemType: "journalArticle",
            authors: [],
            year: yearMatch?.[1] ?? "",
            journal: "",
            pdfPath: pdf.path,
          };
        }

        const res = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
        if (res.created) {
          added++;
          if (this.settings.autoRenamePdf) {
            await this.store.archivePdfIfEnabled(res.item);
          }
        }
      }

      new Notice(`PDF 扫描完成：新增 ${added} 篇（其中 ${enriched} 篇通过 DOI 自动补全元数据）。`);
      this.close();
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class InsertCitationModal extends FuzzySuggestModal<LiteratureItem> {
  private readonly items: LiteratureItem[];
  private readonly onPick: (item: LiteratureItem) => void;

  constructor(app: App, items: LiteratureItem[], onPick: (item: LiteratureItem) => void) {
    super(app);
    this.items = items;
    this.onPick = onPick;
    this.setPlaceholder("搜索文献标题、作者、年份、期刊或 CiteKey 插入引用…");
  }

  getItems(): LiteratureItem[] {
    return this.items;
  }

  getItemText(item: LiteratureItem): string {
    return `${item.title} ${item.titleZh ?? ""} ${formatShortAuthors(item.authors)} ${item.year} ${item.journal} @${item.citekey}`;
  }

  onChooseItem(item: LiteratureItem): void {
    this.onPick(item);
  }
}

export class ReadingStatsModal extends Modal {
  private readonly items: LiteratureItem[];

  constructor(app: App, items: LiteratureItem[]) {
    super(app);
    this.items = items;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal sl-stats-modal");

    contentEl.createEl("h3", { cls: "sl-modal-title", text: "文献库阅读统计看板" });

    const total = this.items.length;
    const totalMinutes = Math.round(
      this.items.reduce((acc, i) => acc + (i.readingSeconds || 0), 0) / 60
    );
    const deepCount = this.items.filter((i) => i.status === "deep" || i.status === "synthesized").length;
    const topRankCount = this.items.filter(
      (i) =>
        i.journalRank?.casTop ||
        i.journalRank?.casMajor?.includes("1区") ||
        i.journalRank?.cssci ||
        i.journalRank?.ccf === "CCF-A"
    ).length;

    const kpiGrid = contentEl.createDiv({ cls: "sl-kpi-grid" });
    const kpis: Array<[string, string]> = [
      ["总文献数", `${total} 篇`],
      ["已精读 / 入卡", `${deepCount} 篇`],
      ["高分区 / 核心", `${topRankCount} 篇`],
      ["累计精读时长", `${totalMinutes} 分钟`],
    ];
    for (const [label, val] of kpis) {
      const box = kpiGrid.createDiv({ cls: "sl-kpi-card" });
      box.createDiv({ cls: "sl-kpi-val", text: val });
      box.createDiv({ cls: "sl-kpi-label", text: label });
    }

    // Status distribution bar
    contentEl.createEl("h4", { text: "阅读状态分布" });
    const statusOrder: ReadingStatus[] = ["unread", "skimming", "reading", "deep", "synthesized"];
    const bars = contentEl.createDiv({ cls: "sl-stat-bars" });
    for (const st of statusOrder) {
      const cnt = this.items.filter((i) => i.status === st).length;
      const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
      const row = bars.createDiv({ cls: "sl-stat-row" });
      row.createSpan({ cls: "sl-stat-name", text: READING_STATUS_LABELS[st] });
      const track = row.createDiv({ cls: "sl-stat-track" });
      const fill = track.createDiv({ cls: `sl-stat-fill sl-st-${st}` });
      fill.style.width = `${pct}%`;
      row.createSpan({ cls: "sl-stat-num", text: `${cnt} (${pct}%)` });
    }

    // Year distribution (top 8 recent years)
    const yearMap = new Map<string, number>();
    for (const it of this.items) {
      const y = it.year || "未知";
      yearMap.set(y, (yearMap.get(y) ?? 0) + 1);
    }
    const sortedYears = Array.from(yearMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 8);

    if (sortedYears.length > 0) {
      contentEl.createEl("h4", { text: "发表年份分布（近 8 个年份）" });
      const maxY = Math.max(...sortedYears.map((x) => x[1]), 1);
      const yBars = contentEl.createDiv({ cls: "sl-stat-bars" });
      for (const [yr, cnt] of sortedYears) {
        const row = yBars.createDiv({ cls: "sl-stat-row" });
        row.createSpan({ cls: "sl-stat-name", text: yr });
        const track = row.createDiv({ cls: "sl-stat-track" });
        const fill = track.createDiv({ cls: "sl-stat-fill sl-st-year" });
        fill.style.width = `${Math.round((cnt / maxY) * 100)}%`;
        row.createSpan({ cls: "sl-stat-num", text: `${cnt} 篇` });
      }
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class SimpleTextPromptModal extends Modal {
  private readonly titleText: string;
  private readonly placeholder: string;
  private readonly multiline: boolean;
  private readonly onSubmit: (val: string) => Promise<void> | void;

  constructor(
    app: App,
    titleText: string,
    placeholder: string,
    onSubmit: (val: string) => Promise<void> | void,
    multiline = false
  ) {
    super(app);
    this.titleText = titleText;
    this.placeholder = placeholder;
    this.multiline = multiline;
    this.onSubmit = onSubmit;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal");
    contentEl.createEl("h3", { cls: "sl-modal-title", text: this.titleText });

    const field = this.multiline
      ? contentEl.createEl("textarea", {
          cls: "sl-textarea",
          attr: { rows: "8", placeholder: this.placeholder },
        })
      : contentEl.createEl("input", {
          cls: "sl-input",
          attr: { type: "text", placeholder: this.placeholder },
        });

    const footer = contentEl.createDiv({ cls: "sl-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "取消", attr: { type: "button" } });
    const okBtn = footer.createEl("button", { cls: "mod-cta", text: "确定", attr: { type: "button" } });

    const submit = async () => {
      const val = field.value.trim();
      if (!val) return;
      okBtn.disabled = true;
      try {
        await this.onSubmit(val);
        this.close();
      } finally {
        okBtn.disabled = false;
      }
    };

    cancelBtn.addEventListener("click", () => this.close());
    okBtn.addEventListener("click", () => void submit());
    if (!this.multiline) {
      field.addEventListener("keydown", (ev: Event) => {
        if ((ev as KeyboardEvent).key === "Enter") {
          ev.preventDefault();
          void submit();
        }
      });
    }
    window.setTimeout(() => field.focus(), 30);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
