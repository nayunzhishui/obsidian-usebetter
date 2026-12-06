// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, normalizePath, TFile } from "obsidian";
import { formatApa7, formatShortAuthors, makeCitekey } from "./citation-formatter";
import { formatJournalRankBadges, normalizeJournalKey, resolveJournalRank } from "./journal-ranks";
import { RawImportedEntry } from "./metadata-fetcher";
import {
  CollectionNode,
  EMPTY_LIBRARY_DB,
  JournalRankInfo,
  LibraryDatabase,
  LiteratureItem,
  READING_STATUS_LABELS,
  ScholarLibrarySettings,
} from "./types";

type StoreListener = () => void;

export class ScholarLibraryStore {
  private readonly app: App;
  private readonly pluginDir: string;
  private readonly getSettings: () => ScholarLibrarySettings;
  private db: LibraryDatabase = structuredClone(EMPTY_LIBRARY_DB);
  private listeners: Set<StoreListener> = new Set();
  private saveTimer: number | null = null;

  constructor(app: App, pluginDir: string, getSettings: () => ScholarLibrarySettings) {
    this.app = app;
    this.pluginDir = pluginDir;
    this.getSettings = getSettings;
  }

  onChange(cb: StoreListener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.error("[scholar-library] listener error:", err);
      }
    }
  }

  private get dbPath(): string {
    return normalizePath(`${this.pluginDir}/library-db.json`);
  }

  async load(): Promise<void> {
    try {
      const adapter = this.app.vault.adapter;
      if (await adapter.exists(this.dbPath)) {
        const raw = await adapter.read(this.dbPath);
        const parsed = JSON.parse(raw) as Partial<LibraryDatabase>;
        this.db = {
          version: parsed.version ?? 1,
          items: Array.isArray(parsed.items) ? parsed.items : [],
          collections:
            Array.isArray(parsed.collections) && parsed.collections.length > 0
              ? parsed.collections
              : structuredClone(EMPTY_LIBRARY_DB.collections),
          journalRankCache: parsed.journalRankCache ?? {},
          customJournalRanks: parsed.customJournalRanks ?? {},
          bilingualPageCache: parsed.bilingualPageCache ?? {},
          aiBreakdownCache: parsed.aiBreakdownCache ?? {},
        };
      }
    } catch (err) {
      console.warn("[scholar-library] failed loading library-db.json, using empty db:", err);
      this.db = structuredClone(EMPTY_LIBRARY_DB);
    }
  }

  scheduleSave(): void {
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.saveNow();
    }, 350);
  }

  async saveNow(): Promise<void> {
    try {
      await this.app.vault.adapter.write(this.dbPath, JSON.stringify(this.db, null, 2));
    } catch (err) {
      console.error("[scholar-library] failed saving library-db.json:", err);
    }
  }

  getDatabase(): LibraryDatabase {
    return this.db;
  }

  getAllItems(): LiteratureItem[] {
    return this.db.items;
  }

  getCollections(): CollectionNode[] {
    return this.db.collections;
  }

  getItemById(id: string): LiteratureItem | undefined {
    return this.db.items.find((i) => i.id === id);
  }

  getItemByCitekey(citekey: string): LiteratureItem | undefined {
    return this.db.items.find((i) => i.citekey.toLowerCase() === citekey.toLowerCase());
  }

  findItemByPdfPath(pdfPath: string): LiteratureItem | undefined {
    const norm = pdfPath.replace(/\\/g, "/");
    const base = norm.split("/").pop() ?? norm;
    return (
      this.db.items.find((i) => i.pdfPath?.replace(/\\/g, "/") === norm) ??
      this.db.items.find((i) => i.pdfPath?.replace(/\\/g, "/").endsWith(`/${base}`))
    );
  }

  findItemByNotePath(notePath: string): LiteratureItem | undefined {
    const norm = notePath.replace(/\\/g, "/");
    return this.db.items.find((i) => i.notePath?.replace(/\\/g, "/") === norm);
  }

  addCollection(name: string, parentId: string | null = null, color = "#2563eb"): CollectionNode {
    const clean = name.trim();
    const existing = this.db.collections.find(
      (c) => c.name === clean && c.parentId === parentId
    );
    if (existing) return existing;
    const node: CollectionNode = {
      id: `col-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      parentId,
      color,
    };
    this.db.collections.push(node);
    this.emit();
    this.scheduleSave();
    return node;
  }

  deleteCollection(colId: string): void {
    this.db.collections = this.db.collections.filter((c) => c.id !== colId && c.parentId !== colId);
    for (const item of this.db.items) {
      item.collections = item.collections.filter((id) => id !== colId);
    }
    this.emit();
    this.scheduleSave();
  }

  mergeCollections(incoming: CollectionNode[]): void {
    for (const col of incoming) {
      if (!this.db.collections.some((c) => c.id === col.id || c.name === col.name)) {
        this.db.collections.push(col);
      }
    }
    this.emit();
    this.scheduleSave();
  }

  async addOrUpdateImportedEntry(
    raw: RawImportedEntry,
    extraCollectionId?: string
  ): Promise<{ item: LiteratureItem; created: boolean }> {
    const now = new Date().toISOString();
    const cleanDoi = raw.doi?.trim().toLowerCase();
    const cleanTitle = raw.title.trim().toLowerCase();

    const existing = this.db.items.find(
      (it) =>
        (cleanDoi && it.doi?.toLowerCase() === cleanDoi) ||
        (raw.arxivId && it.arxivId === raw.arxivId) ||
        (raw.zoteroKey && it.zoteroKey === raw.zoteroKey) ||
        it.title.trim().toLowerCase() === cleanTitle
    );

    const collectionIds: string[] = [];
    if (extraCollectionId) collectionIds.push(extraCollectionId);
    if (raw.collectionNames) {
      for (const name of raw.collectionNames) {
        const col = this.addCollection(name);
        if (!collectionIds.includes(col.id)) collectionIds.push(col.id);
      }
    }

    if (existing) {
      if (!existing.abstract && raw.abstract) existing.abstract = raw.abstract;
      if (!existing.journal && raw.journal) existing.journal = raw.journal;
      if (!existing.doi && raw.doi) existing.doi = raw.doi;
      if (!existing.pdfPath && raw.pdfPath) existing.pdfPath = raw.pdfPath;
      for (const cid of collectionIds) {
        if (!existing.collections.includes(cid)) existing.collections.push(cid);
      }
      if (raw.tags) {
        for (const tg of raw.tags) {
          if (!existing.tags.includes(tg)) existing.tags.push(tg);
        }
      }
      existing.dateModified = now;
      if (!existing.journalRank && existing.journal) {
        existing.journalRank = await this.lookupRankForJournal(existing.journal);
      }
      this.emit();
      this.scheduleSave();
      return { item: existing, created: false };
    }

    const existingKeys = new Set(this.db.items.map((x) => x.citekey));
    const citekey =
      raw.citekey && !existingKeys.has(raw.citekey)
        ? raw.citekey.replace(/_/g, "-")
        : makeCitekey(raw.authors, raw.year, raw.title, existingKeys);

    const rank = raw.journal ? await this.lookupRankForJournal(raw.journal) : undefined;

    const item: LiteratureItem = {
      id: `lit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      citekey,
      itemType: raw.itemType,
      title: raw.title.trim(),
      titleZh: raw.titleZh,
      authors: raw.authors,
      year: raw.year.trim(),
      journal: raw.journal.trim(),
      volume: raw.volume,
      issue: raw.issue,
      pages: raw.pages,
      doi: raw.doi,
      arxivId: raw.arxivId,
      pmid: raw.pmid,
      isbn: raw.isbn,
      url: raw.url,
      abstract: raw.abstract,
      keywords: raw.keywords ?? [],
      collections: collectionIds,
      tags: raw.tags ?? [],
      status: "unread",
      rating: 0,
      starred: false,
      pdfPath: raw.pdfPath,
      readingProgress: 0,
      lastPage: 1,
      totalPages: 0,
      readingSeconds: 0,
      journalRank: rank,
      zoteroKey: raw.zoteroKey,
      dateAdded: now,
      dateModified: now,
    };

    this.db.items.unshift(item);

    const settings = this.getSettings();
    if (settings.autoCreateNoteOnImport) {
      await this.ensureLiteratureNote(item);
    }

    this.emit();
    this.scheduleSave();
    return { item, created: true };
  }

  updateItem(id: string, patch: Partial<LiteratureItem>): LiteratureItem | null {
    const item = this.getItemById(id);
    if (!item) return null;
    Object.assign(item, patch, { dateModified: new Date().toISOString() });
    this.emit();
    this.scheduleSave();
    return item;
  }

  deleteItems(ids: string[]): void {
    const set = new Set(ids);
    this.db.items = this.db.items.filter((i) => !set.has(i.id));
    this.emit();
    this.scheduleSave();
  }

  recordPdfReadingTick(pdfPath: string, currentPage: number, totalPages: number, addSeconds: number): void {
    const item = this.findItemByPdfPath(pdfPath);
    if (!item) return;
    item.lastPage = Math.max(1, currentPage);
    if (totalPages > 0) {
      item.totalPages = totalPages;
      item.readingProgress = Math.min(100, Math.round((currentPage / totalPages) * 100));
    }
    item.readingSeconds = (item.readingSeconds || 0) + addSeconds;
    if (item.status === "unread" && currentPage >= 1) {
      item.status = "reading";
    }
    item.dateModified = new Date().toISOString();
    this.scheduleSave();
    this.emit();
  }

  async lookupRankForJournal(
    journalName: string,
    forceRefresh = false
  ): Promise<JournalRankInfo | undefined> {
    const settings = this.getSettings();
    const res = await resolveJournalRank(journalName, {
      customMap: this.db.customJournalRanks,
      cache: this.db.journalRankCache,
      easyScholarSecretKey: settings.easyScholarSecretKey,
      enableOpenAlexFallback: settings.enableOpenAlexFallback,
      forceRefresh,
    });
    if (res) {
      this.scheduleSave();
    }
    return res;
  }

  importCustomRanks(map: Record<string, JournalRankInfo>): number {
    let count = 0;
    for (const [k, v] of Object.entries(map)) {
      this.db.customJournalRanks[k] = v;
      this.db.journalRankCache[k] = v;
      count++;
    }
    // Re-apply immediately to existing items
    for (const item of this.db.items) {
      const key = normalizeJournalKey(item.journal);
      if (key && this.db.customJournalRanks[key]) {
        item.journalRank = this.db.customJournalRanks[key];
      }
    }
    this.emit();
    this.scheduleSave();
    return count;
  }

  getBilingualCache(pdfPath: string, page: number) {
    return this.db.bilingualPageCache[`${pdfPath}#p${page}`];
  }

  setBilingualCache(pdfPath: string, page: number, paragraphs: Array<{ en: string; zh: string }>): void {
    this.db.bilingualPageCache[`${pdfPath}#p${page}`] = {
      updatedAt: new Date().toISOString(),
      paragraphs,
    };
    this.scheduleSave();
  }

  getAiBreakdownCache(key: string) {
    return this.db.aiBreakdownCache[key];
  }

  setAiBreakdownCache(key: string, markdown: string): void {
    this.db.aiBreakdownCache[key] = {
      updatedAt: new Date().toISOString(),
      markdown,
    };
    this.scheduleSave();
  }

  /**
   * Auto-rename & archive an existing vault PDF file using zero-underscore naming.
   */
  async archivePdfIfEnabled(item: LiteratureItem): Promise<string | undefined> {
    const settings = this.getSettings();
    if (!item.pdfPath || !settings.autoRenamePdf) return item.pdfPath;
    const file = this.app.vault.getAbstractFileByPath(item.pdfPath);
    if (!(file instanceof TFile)) return item.pdfPath;

    const folder = (settings.pdfArchiveFolder.trim() || "文献精读库/PDF原文")
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "")
      .replace(/_/g, "-");
    const firstAuthor = (item.authors[0]?.family || "Anon").replace(/[\\/:*?"<>|_]/g, "");
    const year = item.year || "nd";
    const shortTitle = item.title
      .replace(/[\\/:*?"<>|_]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 42);
    const targetPath = normalizePath(`${folder}/${year}-${firstAuthor}-${shortTitle}.pdf`);
    if (targetPath === file.path) return file.path;

    await this.ensureParentFolder(targetPath);
    if (!this.app.vault.getAbstractFileByPath(targetPath)) {
      await this.app.fileManager.renameFile(file, targetPath);
      item.pdfPath = targetPath;
      this.scheduleSave();
      this.emit();
      return targetPath;
    }
    return file.path;
  }

  /**
   * Create (or open existing) Markdown Literature Note aligned with the user's custom template
   * (e.g. 模板与规范/模板 论文精读证据卡.md) and vault YAML contract.
   */
  async ensureLiteratureNote(item: LiteratureItem): Promise<TFile> {
    if (item.notePath) {
      const existing = this.app.vault.getAbstractFileByPath(item.notePath);
      if (existing instanceof TFile) return existing;
    }

    const settings = this.getSettings();
    const folder = (settings.notesFolder.trim() || "文献精读库")
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "")
      .replace(/_/g, "-");
    const safeAuthor = formatShortAuthors(item.authors)
      .replace(/[\\/:*?"<>|_&]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 20);
    const safeTitle = (item.titleZh || item.title)
      .replace(/[\\/:*?"<>|_]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 42);
    const noteName = `${safeAuthor || "文献"} ${item.year || "nd"} ${safeTitle}`.replace(/_/g, "-").trim();
    const targetPath = normalizePath(`${folder}/${noteName}.md`);

    const existingTarget = this.app.vault.getAbstractFileByPath(targetPath);
    if (existingTarget instanceof TFile) {
      item.notePath = existingTarget.path;
      this.emit();
      this.scheduleSave();
      return existingTarget;
    }

    await this.ensureParentFolder(targetPath);
    const content = await this.buildLiteratureNoteContent(item);
    const created = await this.app.vault.create(targetPath, content);
    item.notePath = created.path;
    if (item.status === "unread") item.status = "reading";
    this.emit();
    this.scheduleSave();
    return created;
  }

  private async buildLiteratureNoteContent(item: LiteratureItem): Promise<string> {
    const settings = this.getSettings();
    const dateStr = new Date().toISOString().slice(0, 10);
    const apa = formatApa7(item);
    const rankStr =
      formatJournalRankBadges(item.journalRank)
        .map((b) => b.label)
        .join(" / ") || "未标注";
    const pdfLink = item.pdfPath ? `[[${item.pdfPath}|打开原 PDF]]` : "（未绑定本地 PDF）";

    // Check if user configured an existing template file in the vault
    const tplPath = settings.noteTemplatePath.trim();
    if (tplPath) {
      const tplFile = this.app.vault.getAbstractFileByPath(normalizePath(tplPath));
      if (tplFile instanceof TFile) {
        let raw = await this.app.vault.read(tplFile);
        raw = raw
          .replace(/^英文名:.*$/m, `英文名: ${item.title.replace(/["\r\n]/g, "")}`)
          .replace(/^aliases:.*$/m, `aliases: ["${item.citekey}", "${item.title.slice(0, 40).replace(/["\r\n]/g, "")}"]`)
          .replace(
            /^来源教材:.*$/m,
            `来源教材: "${(item.journal || "文献").replace(/["\r\n]/g, "")} (${item.year || "n.d."}) ${item.doi ? `DOI:${item.doi}` : ""}"`
          )
          .replace(/^更新:.*$/m, `更新: ${dateStr}`)
          .replace(/^# 模板.*$/m, `# ${item.titleZh || item.title}`)
          .replace(
            /^- \*\*完整引文与 DOI\*\*：.*$/m,
            `- **完整引文与 DOI**：${apa}\n- **期刊分区与指标**：${rankStr} ｜ **CiteKey**：\`@${item.citekey}\` ｜ **PDF 原文**：${pdfLink}`
          );
        if (item.abstract) {
          raw = raw.replace(
            /(## 一、文献元数据与研究问题[\s\S]*?\n\n)/,
            `$1> [!abstract]- 论文摘要\n> ${item.abstract.replace(/\r?\n/g, " ")}\n${item.abstractZh ? `>\n> **中文译文**：${item.abstractZh.replace(/\r?\n/g, " ")}\n` : ""}\n`
          );
        }
        return raw;
      }
    }

    // Universal built-in template
    const lines: string[] = [];
    if (settings.useVaultContractFrontmatter) {
      lines.push(
        "---",
        "类型: 心理方法",
        "模块: M10项目实践",
        `英文名: ${item.title.replace(/["\r\n]/g, "")}`,
        `aliases: ["${item.citekey}"]`,
        "讲义: 完整",
        `掌握度: ${READING_STATUS_LABELS[item.status]}`,
        "优先级: P2副修",
        "作者: Antigravity",
        `更新: ${dateStr}`,
        `citekey: ${item.citekey}`,
        `doi: "${item.doi ?? ""}"`,
        `year: "${item.year}"`,
        `journal: "${item.journal.replace(/["\r\n]/g, "")}"`,
        "---",
        ""
      );
    } else {
      lines.push(
        "---",
        `citekey: ${item.citekey}`,
        `title: "${item.title.replace(/["\r\n]/g, "")}"`,
        `authors: "${formatShortAuthors(item.authors)}"`,
        `year: "${item.year}"`,
        `journal: "${item.journal.replace(/["\r\n]/g, "")}"`,
        `doi: "${item.doi ?? ""}"`,
        `rank: "${rankStr}"`,
        `status: ${item.status}`,
        "---",
        ""
      );
    }

    lines.push(
      `> **作者**: Antigravity | **时间**: ${dateStr} | **来源**: Google DeepMind Agent`,
      "",
      `# ${item.titleZh || item.title}`,
      "",
      `- **完整引文**：${apa}`,
      `- **期刊分区**：${rankStr} ｜ **CiteKey**：\`@${item.citekey}\` ｜ **PDF 原文**：${pdfLink}`,
      ""
    );

    if (item.abstract) {
      lines.push("> [!abstract]- 摘要（原文与译文）");
      lines.push(`> ${item.abstract.replace(/\r?\n/g, " ")}`);
      if (item.abstractZh) {
        lines.push(">", `> **中文译文**：${item.abstractZh.replace(/\r?\n/g, " ")}`);
      }
      lines.push("");
    }

    lines.push(
      "## 核心研究问题与方法审计",
      "",
      "- **样本与设计**：",
      "- **统计模型与估计器**：",
      "- **核心效应量与置信区间**：",
      "- **局限与证据边界**：",
      "",
      "## 精读笔记与批注",
      ""
    );

    return lines.join("\n");
  }

  async appendBreakdownToNote(item: LiteratureItem, breakdownMd: string): Promise<TFile> {
    const noteFile = await this.ensureLiteratureNote(item);
    await this.app.vault.process(noteFile, (data) => {
      const section = `\n\n## AI 结构化精读拆解\n\n${breakdownMd.trim()}\n`;
      if (data.includes("## 关联")) {
        return data.replace("## 关联", `${section.trimStart()}\n## 关联`);
      }
      return `${data.trimEnd()}${section}`;
    });
    return noteFile;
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

  destroy(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
      void this.saveNow();
    }
    this.listeners.clear();
  }
}
