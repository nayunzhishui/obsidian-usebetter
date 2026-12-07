// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { ItemView, Menu, Notice, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import { formatBibTeX, formatCitation, formatShortAuthors } from "./citation-formatter";
import { formatJournalRankBadges } from "./journal-ranks";
import { ScholarLibraryStore } from "./library-store";
import { fetchOpenAlexRelatedPapers } from "./metadata-fetcher";
import { ImportLiteratureModal, ReadingStatsModal, SimpleTextPromptModal } from "./modals";
import { SharedApiAndAnnotationBridge } from "./shared-api-bridge";
import {
  CITATION_STYLE_LABELS,
  CitationStyle,
  LiteratureItem,
  READING_STATUS_LABELS,
  ReadingStatus,
  ScholarLibrarySettings,
  TableColumnKey,
} from "./types";

export const SCHOLAR_LIBRARY_VIEW_TYPE = "scholar-library-view";

export interface LibraryViewActions {
  getSettings: () => ScholarLibrarySettings;
  saveSettings: () => Promise<void>;
  getStore: () => ScholarLibraryStore;
  getBridge: () => SharedApiAndAnnotationBridge;
  onOpenReaderPanel: (item?: LiteratureItem) => Promise<void>;
  onOpenPdfForItem: (item: LiteratureItem) => Promise<void>;
  onOpenNoteForItem: (item: LiteratureItem) => Promise<void>;
}

type LeftFilterMode =
  | { type: "all" }
  | { type: "starred" }
  | { type: "top-rank" }
  | { type: "status"; status: ReadingStatus }
  | { type: "collection"; id: string }
  | { type: "tag"; tag: string };

type SortKey = "dateAdded" | "year" | "title" | "authors" | "journal" | "rating" | "progress";

const ALL_COLUMN_DEFS: Array<{ key: TableColumnKey; label: string }> = [
  { key: "title", label: "标题" },
  { key: "authors", label: "作者" },
  { key: "year", label: "年份" },
  { key: "journal", label: "期刊/会议" },
  { key: "rank", label: "分区与 IF" },
  { key: "status", label: "状态" },
  { key: "progress", label: "进度" },
  { key: "rating", label: "星级" },
  { key: "citekey", label: "CiteKey" },
];

export class ScholarLibraryView extends ItemView {
  private readonly actions: LibraryViewActions;
  private filterMode: LeftFilterMode = { type: "all" };
  private searchQuery = "";
  private sortKey: SortKey = "dateAdded";
  private sortAsc = false;
  private selectedId: string | null = null;
  private checkedIds: Set<string> = new Set();
  private inspectorTab: "info" | "cite" | "network" = "info";
  private unsubscribe: (() => void) | null = null;
  private leftEl!: HTMLElement;
  private tableHostEl!: HTMLElement;
  private batchBarEl!: HTMLElement;
  private inspectorEl!: HTMLElement;
  private countLabelEl!: HTMLElement;

  constructor(leaf: WorkspaceLeaf, actions: LibraryViewActions) {
    super(leaf);
    this.actions = actions;
  }

  getViewType(): string {
    return SCHOLAR_LIBRARY_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "文献管理台";
  }

  getIcon(): string {
    return "library";
  }

  async onOpen(): Promise<void> {
    this.buildLayout();
    this.renderAll();
    this.unsubscribe = this.actions.getStore().onChange(() => this.renderAll());
  }

  async onClose(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.contentEl.empty();
  }

  private buildLayout(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-workbench-root");

    // Calm single-row Linear x Notion topbar
    const topBar = contentEl.createDiv({ cls: "sl-topbar" });

    const searchWrap = topBar.createDiv({ cls: "sl-search-wrap" });
    const searchIcon = searchWrap.createSpan({ cls: "sl-icon" });
    setIcon(searchIcon, "search");
    const searchInput = searchWrap.createEl("input", {
      cls: "sl-search-input",
      attr: { type: "search", placeholder: "搜索标题、作者、期刊、DOI 或标签…" },
    });
    searchInput.value = this.searchQuery;
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.trim().toLowerCase();
      this.renderCenterTable();
    });

    this.countLabelEl = topBar.createSpan({ cls: "sl-count-label", text: "0 篇" });

    const topRight = topBar.createDiv({ cls: "sl-topbar-actions" });

    const readerBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "打开伴读与双语翻译面板" },
    });
    setIcon(readerBtn, "languages");
    readerBtn.addEventListener("click", () => {
      const cur = this.selectedId ? this.actions.getStore().getItemById(this.selectedId) : undefined;
      void this.actions.onOpenReaderPanel(cur);
    });

    const colsBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "配置表格显示列" },
    });
    setIcon(colsBtn, "columns-3");
    colsBtn.addEventListener("click", (ev) => this.openColumnMenu(ev));

    const statsBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "阅读统计" },
    });
    setIcon(statsBtn, "bar-chart-3");
    statsBtn.addEventListener("click", () => {
      new ReadingStatsModal(this.app, this.actions.getStore().getAllItems()).open();
    });

    const moreBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "更多入库与同步操作" },
    });
    setIcon(moreBtn, "more-horizontal");
    moreBtn.addEventListener("click", (ev) => this.openTopMoreMenu(ev));

    const addBtn = this.makeBarBtn(topRight, "plus", "导入", "sl-btn-primary-mono");
    addBtn.addEventListener("click", () => {
      const colId = this.filterMode.type === "collection" ? this.filterMode.id : undefined;
      new ImportLiteratureModal(
        this.app,
        this.actions.getStore(),
        this.actions.getSettings(),
        "identifier",
        colId
      ).open();
    });

    // Three-pane body
    const body = contentEl.createDiv({ cls: "sl-three-pane" });
    this.leftEl = body.createDiv({ cls: "sl-pane-left" });

    const centerPane = body.createDiv({ cls: "sl-pane-center" });
    this.batchBarEl = centerPane.createDiv({ cls: "sl-batch-bar is-hidden" });
    this.tableHostEl = centerPane.createDiv({ cls: "sl-table-host" });

    this.inspectorEl = body.createDiv({ cls: "sl-pane-right" });
  }

  private makeBarBtn(parent: HTMLElement, icon: string, text: string, extraCls = ""): HTMLButtonElement {
    const btn = parent.createEl("button", {
      cls: `sl-bar-btn ${extraCls}`.trim(),
      attr: { type: "button" },
    });
    const ic = btn.createSpan({ cls: "sl-icon" });
    setIcon(ic, icon);
    btn.createSpan({ text });
    return btn;
  }

  private openTopMoreMenu(ev: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) => {
      item
        .setTitle("同步 Zotero 文献库…")
        .setIcon("refresh-ccw")
        .onClick(() => {
          new ImportLiteratureModal(
            this.app,
            this.actions.getStore(),
            this.actions.getSettings(),
            "zotero"
          ).open();
        });
    });
    menu.addItem((item) => {
      item
        .setTitle("扫描本地目录 PDF 入库…")
        .setIcon("folder-search")
        .onClick(() => {
          new ImportLiteratureModal(
            this.app,
            this.actions.getStore(),
            this.actions.getSettings(),
            "scan-pdf"
          ).open();
        });
    });
    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("批量刷新当前视图期刊分区与 IF")
        .setIcon("award")
        .onClick(() => void this.batchRefreshRanks(this.getFilteredItems()));
    });
    menu.showAtMouseEvent(ev);
  }

  private openColumnMenu(ev: MouseEvent): void {
    const menu = new Menu();
    const settings = this.actions.getSettings();
    for (const def of ALL_COLUMN_DEFS) {
      if (def.key === "title") continue;
      const visible = settings.visibleColumns.includes(def.key);
      menu.addItem((item) => {
        item
          .setTitle(def.label)
          .setChecked(visible)
          .onClick(async () => {
            if (visible) {
              settings.visibleColumns = settings.visibleColumns.filter((c) => c !== def.key);
            } else {
              settings.visibleColumns.push(def.key);
            }
            await this.actions.saveSettings();
            this.renderCenterTable();
          });
      });
    }
    menu.showAtMouseEvent(ev);
  }

  private renderAll(): void {
    this.renderLeftSidebar();
    this.renderCenterTable();
    this.renderInspector();
  }

  private renderLeftSidebar(): void {
    const store = this.actions.getStore();
    const items = store.getAllItems();
    const el = this.leftEl;
    el.empty();

    const navItem = (
      parent: HTMLElement,
      iconName: string,
      label: string,
      count: number,
      active: boolean,
      onClick: () => void,
      extra?: { color?: string; onDelete?: () => void }
    ) => {
      const row = parent.createDiv({ cls: `sl-nav-item ${active ? "is-active" : ""}` });
      const ic = row.createSpan({ cls: "sl-nav-icon" });
      if (extra?.color) ic.style.color = extra.color;
      setIcon(ic, iconName);
      row.createSpan({ cls: "sl-nav-label", text: label });
      row.createSpan({ cls: "sl-nav-count", text: String(count) });
      if (extra?.onDelete) {
        const del = row.createEl("button", {
          cls: "sl-nav-del",
          attr: { type: "button", title: "删除收藏夹" },
        });
        setIcon(del, "x");
        del.addEventListener("click", (ev) => {
          ev.stopPropagation();
          extra.onDelete!();
        });
      }
      row.addEventListener("click", () => {
        onClick();
        this.renderAll();
      });
    };

    const secSmart = el.createDiv({ cls: "sl-nav-section" });
    secSmart.createDiv({ cls: "sl-nav-heading", text: "文库视图" });
    navItem(secSmart, "layers", "全部文献", items.length, this.filterMode.type === "all", () => {
      this.filterMode = { type: "all" };
    });
    navItem(
      secSmart,
      "star",
      "星标收藏",
      items.filter((i) => i.starred).length,
      this.filterMode.type === "starred",
      () => {
        this.filterMode = { type: "starred" };
      }
    );
    navItem(
      secSmart,
      "award",
      "高分区 / 核心",
      items.filter((i) => this.isTopRankItem(i)).length,
      this.filterMode.type === "top-rank",
      () => {
        this.filterMode = { type: "top-rank" };
      }
    );

    const secStatus = el.createDiv({ cls: "sl-nav-section" });
    secStatus.createDiv({ cls: "sl-nav-heading", text: "阅读状态" });
    const statusOrder: ReadingStatus[] = ["unread", "skimming", "reading", "deep", "synthesized"];
    for (const st of statusOrder) {
      navItem(
        secStatus,
        "circle-dot",
        READING_STATUS_LABELS[st],
        items.filter((i) => i.status === st).length,
        this.filterMode.type === "status" && this.filterMode.status === st,
        () => {
          this.filterMode = { type: "status", status: st };
        }
      );
    }

    // Collections tree
    const secCols = el.createDiv({ cls: "sl-nav-section" });
    const colHead = secCols.createDiv({ cls: "sl-nav-heading-row" });
    colHead.createSpan({ cls: "sl-nav-heading", text: "收藏夹" });
    const addColBtn = colHead.createEl("button", {
      cls: "sl-tiny-icon-btn",
      attr: { type: "button", title: "新建收藏夹" },
    });
    setIcon(addColBtn, "folder-plus");
    addColBtn.addEventListener("click", () => {
      new SimpleTextPromptModal(this.app, "新建文献收藏夹", "输入收藏夹名称（如 因果推断 / 依恋与养育）", (name) => {
        store.addCollection(name);
      }).open();
    });

    for (const col of store.getCollections()) {
      const cnt = items.filter((i) => i.collections.includes(col.id)).length;
      navItem(
        secCols,
        "folder",
        col.name,
        cnt,
        this.filterMode.type === "collection" && this.filterMode.id === col.id,
        () => {
          this.filterMode = { type: "collection", id: col.id };
        },
        {
          color: col.color,
          onDelete: () => {
            store.deleteCollection(col.id);
            if (this.filterMode.type === "collection" && this.filterMode.id === col.id) {
              this.filterMode = { type: "all" };
            }
          },
        }
      );
    }

    // Tags cloud
    const tagCounts = new Map<string, number>();
    for (const it of items) {
      for (const tg of it.tags) {
        tagCounts.set(tg, (tagCounts.get(tg) ?? 0) + 1);
      }
    }
    if (tagCounts.size > 0) {
      const secTags = el.createDiv({ cls: "sl-nav-section" });
      secTags.createDiv({ cls: "sl-nav-heading", text: "标签" });
      const cloud = secTags.createDiv({ cls: "sl-tag-cloud" });
      for (const [tg, cnt] of Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 24)) {
        const chip = cloud.createEl("button", {
          cls: `sl-tag-chip ${this.filterMode.type === "tag" && this.filterMode.tag === tg ? "is-active" : ""}`,
          text: `#${tg} (${cnt})`,
          attr: { type: "button" },
        });
        chip.addEventListener("click", () => {
          this.filterMode =
            this.filterMode.type === "tag" && this.filterMode.tag === tg
              ? { type: "all" }
              : { type: "tag", tag: tg };
          this.renderAll();
        });
      }
    }
  }

  private isTopRankItem(i: LiteratureItem): boolean {
    const r = i.journalRank;
    if (!r) return false;
    return Boolean(
      r.casTop ||
        r.casMajor?.includes("1区") ||
        r.jcr === "Q1" ||
        r.cssci ||
        r.ccf === "CCF-A" ||
        r.ccf === "CCF-T1"
    );
  }

  private getFilteredItems(): LiteratureItem[] {
    const items = this.actions.getStore().getAllItems();
    const filtered = items.filter((it) => {
      const m = this.filterMode;
      if (m.type === "starred" && !it.starred) return false;
      if (m.type === "top-rank" && !this.isTopRankItem(it)) return false;
      if (m.type === "status" && it.status !== m.status) return false;
      if (m.type === "collection" && !it.collections.includes(m.id)) return false;
      if (m.type === "tag" && !it.tags.includes(m.tag)) return false;

      if (this.searchQuery) {
        const hay = [
          it.title,
          it.titleZh ?? "",
          formatShortAuthors(it.authors),
          it.year,
          it.journal,
          it.doi ?? "",
          it.citekey,
          it.tags.join(" "),
          it.keywords.join(" "),
          it.journalRank?.casMajor ?? "",
          it.journalRank?.ccf ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });

    const dir = this.sortAsc ? 1 : -1;
    filtered.sort((a, b) => {
      switch (this.sortKey) {
        case "year":
          return a.year.localeCompare(b.year) * dir;
        case "title":
          return a.title.localeCompare(b.title, "zh-CN") * dir;
        case "authors":
          return formatShortAuthors(a.authors).localeCompare(formatShortAuthors(b.authors), "zh-CN") * dir;
        case "journal":
          return a.journal.localeCompare(b.journal, "zh-CN") * dir;
        case "rating":
          return (a.rating - b.rating) * dir;
        case "progress":
          return (a.readingProgress - b.readingProgress) * dir;
        case "dateAdded":
        default:
          return a.dateAdded.localeCompare(b.dateAdded) * dir;
      }
    });

    return filtered;
  }

  private renderBatchBar(): void {
    const ids = Array.from(this.checkedIds);
    const bar = this.batchBarEl;
    bar.empty();
    if (ids.length === 0) {
      bar.addClass("is-hidden");
      return;
    }
    bar.removeClass("is-hidden");
    const store = this.actions.getStore();
    const selectedItems = ids
      .map((id) => store.getItemById(id))
      .filter((x): x is LiteratureItem => !!x);

    bar.createSpan({ cls: "sl-batch-count", text: `已选 ${selectedItems.length} 篇` });

    const colTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: "移入收藏夹 ▾",
      attr: { type: "button" },
    });
    colTrigger.addEventListener("click", (ev) => {
      const cols = store.getCollections();
      if (cols.length === 0) {
        new Notice("请先在左侧栏新建收藏夹。");
        return;
      }
      const menu = new Menu();
      for (const c of cols) {
        menu.addItem((mi) => {
          mi.setTitle(c.name).onClick(() => {
            for (const it of selectedItems) {
              if (!it.collections.includes(c.id)) {
                store.updateItem(it.id, { collections: [...it.collections, c.id] });
              }
            }
            new Notice(`已将 ${selectedItems.length} 篇文献加入「${c.name}」。`);
          });
        });
      }
      menu.showAtMouseEvent(ev);
    });

    const stTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: "阅读状态 ▾",
      attr: { type: "button" },
    });
    stTrigger.addEventListener("click", (ev) => {
      const menu = new Menu();
      (["unread", "skimming", "reading", "deep", "synthesized"] as ReadingStatus[]).forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(READING_STATUS_LABELS[st]).onClick(() => {
            for (const it of selectedItems) {
              store.updateItem(it.id, { status: st });
            }
            new Notice(`已更新 ${selectedItems.length} 篇文献阅读状态。`);
          });
        });
      });
      menu.showAtMouseEvent(ev);
    });

    const copyApaBtn = bar.createEl("button", { cls: "sl-btn", text: "复制 APA7", attr: { type: "button" } });
    copyApaBtn.addEventListener("click", async () => {
      const txt = selectedItems.map((i) => formatCitation(i, "apa7")).join("\n\n");
      await navigator.clipboard.writeText(txt);
      new Notice(`已复制 ${selectedItems.length} 条 APA 7th 参考文献。`);
    });

    const copyBibBtn = bar.createEl("button", { cls: "sl-btn", text: "复制 BibTeX", attr: { type: "button" } });
    copyBibBtn.addEventListener("click", async () => {
      const txt = selectedItems.map((i) => formatBibTeX(i)).join("\n\n");
      await navigator.clipboard.writeText(txt);
      new Notice(`已复制 ${selectedItems.length} 条 BibTeX。`);
    });

    const rankBtn = bar.createEl("button", { cls: "sl-btn", text: "刷分区", attr: { type: "button" } });
    rankBtn.addEventListener("click", () => void this.batchRefreshRanks(selectedItems));

    const delBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-danger",
      text: "删除",
      attr: { type: "button" },
    });
    delBtn.addEventListener("click", () => {
      store.deleteItems(ids);
      this.checkedIds.clear();
      if (this.selectedId && ids.includes(this.selectedId)) this.selectedId = null;
      new Notice(`已从文献库移除 ${ids.length} 条记录（不删除原 PDF 与笔记文件）。`);
    });

    const clearBtn = bar.createEl("button", { cls: "sl-btn", text: "取消选择", attr: { type: "button" } });
    clearBtn.addEventListener("click", () => {
      this.checkedIds.clear();
      this.renderCenterTable();
    });
  }

  private renderCenterTable(): void {
    const items = this.getFilteredItems();
    this.countLabelEl.setText(`${items.length} 篇`);
    this.renderBatchBar();

    const host = this.tableHostEl;
    host.empty();

    if (items.length === 0) {
      const empty = host.createDiv({ cls: "sl-empty" });
      const ic = empty.createDiv({ cls: "sl-empty-icon" });
      setIcon(ic, "book-open");
      empty.createDiv({ cls: "sl-empty-title", text: "当前视图暂无文献" });
      empty.createDiv({
        cls: "sl-empty-desc",
        text: "点击顶部「导入文献」输入 DOI / arXiv / BibTeX / 知网 .enw，或「同步 Zotero」/「扫描 PDF」快速建库。",
      });
      return;
    }

    const cols = this.actions.getSettings().visibleColumns;
    const table = host.createEl("table", { cls: "sl-table" });
    const thead = table.createEl("thead");
    const htr = thead.createEl("tr");

    // Master checkbox
    const chkTh = htr.createEl("th", { cls: "sl-col-check" });
    const masterChk = chkTh.createEl("input", { attr: { type: "checkbox" } });
    masterChk.checked = items.length > 0 && items.every((i) => this.checkedIds.has(i.id));
    masterChk.addEventListener("change", () => {
      if (masterChk.checked) items.forEach((i) => this.checkedIds.add(i.id));
      else this.checkedIds.clear();
      this.renderCenterTable();
    });

    htr.createEl("th", { cls: "sl-col-star", text: "★" });

    const sortableCols: Partial<Record<TableColumnKey, SortKey>> = {
      title: "title",
      authors: "authors",
      year: "year",
      journal: "journal",
      progress: "progress",
      rating: "rating",
    };

    for (const def of ALL_COLUMN_DEFS) {
      if (def.key !== "title" && !cols.includes(def.key)) continue;
      const th = htr.createEl("th", { cls: `sl-col-${def.key}` });
      const sortField = sortableCols[def.key];
      const arrow = sortField && this.sortKey === sortField ? (this.sortAsc ? " ↑" : " ↓") : "";
      th.setText(`${def.label}${arrow}`);
      if (sortField) {
        th.addClass("is-sortable");
        th.addEventListener("click", () => {
          if (this.sortKey === sortField) this.sortAsc = !this.sortAsc;
          else {
            this.sortKey = sortField;
            this.sortAsc = sortField === "title" || sortField === "authors";
          }
          this.renderCenterTable();
        });
      }
    }

    htr.createEl("th", { cls: "sl-col-actions", text: "快捷" });

    const tbody = table.createEl("tbody");
    const store = this.actions.getStore();

    for (const item of items) {
      const tr = tbody.createEl("tr", {
        cls: `sl-row ${this.selectedId === item.id ? "is-selected" : ""}`,
      });
      tr.addEventListener("click", () => {
        this.selectedId = item.id;
        this.renderCenterTable();
        this.renderInspector();
      });

      // Checkbox
      const tdChk = tr.createEl("td", { cls: "sl-col-check" });
      const chk = tdChk.createEl("input", { attr: { type: "checkbox" } });
      chk.checked = this.checkedIds.has(item.id);
      chk.addEventListener("click", (ev) => ev.stopPropagation());
      chk.addEventListener("change", () => {
        if (chk.checked) this.checkedIds.add(item.id);
        else this.checkedIds.delete(item.id);
        this.renderBatchBar();
      });

      // Star
      const tdStar = tr.createEl("td", { cls: "sl-col-star" });
      const starBtn = tdStar.createEl("button", {
        cls: `sl-star-btn ${item.starred ? "is-starred" : ""}`,
        text: item.starred ? "★" : "☆",
        attr: { type: "button" },
      });
      starBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        store.updateItem(item.id, { starred: !item.starred });
      });

      // Title
      const tdTitle = tr.createEl("td", { cls: "sl-col-title" });
      tdTitle.createDiv({ cls: "sl-title-main", text: item.title });
      if (item.titleZh) {
        tdTitle.createDiv({ cls: "sl-title-sub", text: item.titleZh });
      }

      if (cols.includes("authors")) {
        tr.createEl("td", { cls: "sl-col-authors", text: formatShortAuthors(item.authors) });
      }
      if (cols.includes("year")) {
        tr.createEl("td", { cls: "sl-col-year", text: item.year || "—" });
      }
      if (cols.includes("journal")) {
        tr.createEl("td", { cls: "sl-col-journal", text: item.journal || "—" });
      }
      if (cols.includes("rank")) {
        const tdRank = tr.createEl("td", { cls: "sl-col-rank" });
        const badges = formatJournalRankBadges(item.journalRank);
        if (badges.length === 0) {
          tdRank.createSpan({ cls: "sl-muted", text: "—" });
        } else {
          const wrap = tdRank.createDiv({ cls: "sl-rank-wrap" });
          for (const b of badges.slice(0, 3)) {
            wrap.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
          }
        }
      }
      if (cols.includes("status")) {
        const tdSt = tr.createEl("td", { cls: "sl-col-status" });
        tdSt.createSpan({
          cls: `sl-status-chip sl-st-${item.status}`,
          text: READING_STATUS_LABELS[item.status],
        });
      }
      if (cols.includes("progress")) {
        const tdProg = tr.createEl("td", { cls: "sl-col-progress" });
        const bar = tdProg.createDiv({ cls: "sl-mini-progress" });
        const fill = bar.createDiv({ cls: "sl-mini-progress-fill" });
        fill.style.width = `${item.readingProgress || 0}%`;
        tdProg.createSpan({ cls: "sl-prog-text", text: `${item.readingProgress || 0}%` });
      }
      if (cols.includes("rating")) {
        const tdRate = tr.createEl("td", { cls: "sl-col-rating" });
        const stars = tdRate.createDiv({ cls: "sl-rating-stars" });
        for (let r = 1; r <= 5; r++) {
          const s = stars.createSpan({
            cls: `sl-rate-star ${r <= item.rating ? "is-on" : ""}`,
            text: "★",
          });
          s.addEventListener("click", (ev) => {
            ev.stopPropagation();
            store.updateItem(item.id, { rating: item.rating === r ? 0 : r });
          });
        }
      }
      if (cols.includes("citekey")) {
        tr.createEl("td", { cls: "sl-col-citekey", text: `@${item.citekey}` });
      }

      // Quick action buttons
      const tdAct = tr.createEl("td", { cls: "sl-col-actions" });
      const actWrap = tdAct.createDiv({ cls: "sl-row-actions" });

      if (item.pdfPath) {
        const pdfBtn = actWrap.createEl("button", {
          cls: "sl-tiny-icon-btn",
          attr: { type: "button", title: `打开 PDF（第 ${item.lastPage || 1} 页）` },
        });
        setIcon(pdfBtn, "file-text");
        pdfBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void this.actions.onOpenPdfForItem(item);
        });
      }

      const noteBtn = actWrap.createEl("button", {
        cls: `sl-tiny-icon-btn ${item.notePath ? "is-linked" : ""}`,
        attr: { type: "button", title: item.notePath ? "打开论文精读卡" : "按模板生成论文精读证据卡" },
      });
      setIcon(noteBtn, "notebook-pen");
      noteBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void this.actions.onOpenNoteForItem(item);
      });
    }
  }

  private renderInspector(): void {
    const el = this.inspectorEl;
    el.empty();
    const store = this.actions.getStore();
    const item = this.selectedId ? store.getItemById(this.selectedId) : null;

    if (!item) {
      const placeholder = el.createDiv({ cls: "sl-inspector-empty" });
      placeholder.setText("在左侧列表中点击一篇文献，即可查看或编辑元数据、译文摘要、引文格式与引文网络。");
      return;
    }

    // Header
    const head = el.createDiv({ cls: "sl-insp-head" });
    head.createDiv({ cls: "sl-insp-title", text: item.title });
    const rankRow = head.createDiv({ cls: "sl-rank-wrap" });
    const badges = formatJournalRankBadges(item.journalRank);
    for (const b of badges) {
      rankRow.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
    }
    const refreshRankBtn = rankRow.createEl("button", {
      cls: "sl-inline-link",
      text: "刷新分区",
      attr: { type: "button" },
    });
    refreshRankBtn.addEventListener("click", async () => {
      if (!item.journal) {
        new Notice("请先填写期刊名称。");
        return;
      }
      refreshRankBtn.disabled = true;
      const rank = await store.lookupRankForJournal(item.journal, true);
      if (rank) {
        store.updateItem(item.id, { journalRank: rank });
        new Notice(`已更新期刊分区（来源：${rank.source}）。`);
      } else {
        new Notice("未查到该期刊分区，可在设置中配置 EasyScholar Key 或导入自定义分区表。");
      }
      refreshRankBtn.disabled = false;
    });

    const quickRow = el.createDiv({ cls: "sl-insp-quick" });
    const openPdfBtn = quickRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: item.pdfPath ? `打开 PDF (p.${item.lastPage || 1})` : "绑定本地 PDF",
      attr: { type: "button" },
    });
    openPdfBtn.addEventListener("click", () => {
      if (item.pdfPath) {
        void this.actions.onOpenPdfForItem(item);
      } else {
        this.openBindPdfPicker(item);
      }
    });

    const openNoteBtn = quickRow.createEl("button", {
      cls: "sl-btn",
      text: item.notePath ? "打开精读卡" : "生成精读卡",
      attr: { type: "button" },
    });
    openNoteBtn.addEventListener("click", () => void this.actions.onOpenNoteForItem(item));

    const openReadBtn = quickRow.createEl("button", {
      cls: "sl-btn",
      text: "伴读面板",
      attr: { type: "button" },
    });
    openReadBtn.addEventListener("click", () => void this.actions.onOpenReaderPanel(item));

    // Sub-tabs
    const subTabs = el.createDiv({ cls: "sl-subtabs" });
    const defs: Array<["info" | "cite" | "network", string]> = [
      ["info", "详情与摘要"],
      ["cite", "引文导出"],
      ["network", "引文网络"],
    ];
    for (const [k, label] of defs) {
      const b = subTabs.createEl("button", {
        cls: `sl-subtab ${this.inspectorTab === k ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" },
      });
      b.addEventListener("click", () => {
        this.inspectorTab = k;
        this.renderInspector();
      });
    }

    const body = el.createDiv({ cls: "sl-insp-body" });
    if (this.inspectorTab === "info") this.renderInspectorInfo(body, item);
    else if (this.inspectorTab === "cite") this.renderInspectorCite(body, item);
    else this.renderInspectorNetwork(body, item);
  }

  private renderInspectorInfo(body: HTMLElement, item: LiteratureItem): void {
    const store = this.actions.getStore();
    const field = (label: string, val: string, onBlur: (v: string) => void) => {
      const row = body.createDiv({ cls: "sl-field" });
      row.createSpan({ cls: "sl-field-label", text: label });
      const inp = row.createEl("input", { cls: "sl-field-input", attr: { type: "text", value: val } });
      inp.addEventListener("change", () => onBlur(inp.value.trim()));
    };

    field("中文题", item.titleZh ?? "", (v) => store.updateItem(item.id, { titleZh: v || undefined }));
    field("CiteKey", item.citekey, (v) => store.updateItem(item.id, { citekey: v.replace(/_/g, "-") || item.citekey }));
    field("年份", item.year, (v) => store.updateItem(item.id, { year: v }));
    field("期刊/会议", item.journal, (v) => store.updateItem(item.id, { journal: v }));
    field("DOI", item.doi ?? "", (v) => store.updateItem(item.id, { doi: v || undefined }));
    field("标签（逗号分隔）", item.tags.join(", "), (v) =>
      store.updateItem(item.id, {
        tags: v
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
      })
    );

    const stRow = body.createDiv({ cls: "sl-field" });
    stRow.createSpan({ cls: "sl-field-label", text: "阅读状态" });
    const stBtn = stRow.createEl("button", {
      cls: "sl-field-menu-btn",
      attr: { type: "button" },
    });
    stBtn.createSpan({ text: READING_STATUS_LABELS[item.status] });
    const stChev = stBtn.createSpan({ cls: "sl-chev" });
    setIcon(stChev, "chevron-down");
    stBtn.addEventListener("click", (ev) => {
      const menu = new Menu();
      (["unread", "skimming", "reading", "deep", "synthesized"] as ReadingStatus[]).forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(READING_STATUS_LABELS[st])
            .setChecked(st === item.status)
            .onClick(() => store.updateItem(item.id, { status: st }));
        });
      });
      menu.showAtMouseEvent(ev);
    });

    // Abstract + one-click translation + direct selection annotation!
    const absSection = body.createDiv({ cls: "sl-abs-section" });
    const absBar = absSection.createDiv({ cls: "sl-abs-bar" });
    absBar.createSpan({ cls: "sl-field-label", text: "摘要（划词可直接打批注）" });
    const transBtn = absBar.createEl("button", {
      cls: "sl-inline-link",
      text: item.abstractZh ? "重译摘要" : "AI 翻译摘要",
      attr: { type: "button" },
    });
    transBtn.addEventListener("click", async () => {
      if (!item.abstract?.trim()) {
        new Notice("该文献暂无原文摘要。");
        return;
      }
      transBtn.disabled = true;
      transBtn.textContent = "翻译中…";
      try {
        const zh = await this.actions.getBridge().translateAcademicText(item.abstract, item.title);
        store.updateItem(item.id, { abstractZh: zh });
      } catch (err) {
        new Notice(`摘要翻译失败：${err instanceof Error ? err.message : String(err)}`, 6000);
      } finally {
        transBtn.disabled = false;
        transBtn.textContent = "重译摘要";
      }
    });

    const absBox = absSection.createDiv({
      cls: "sl-annotatable-text",
      text: item.abstract || "（暂无摘要）",
    });
    this.attachSelectionAnnotateButton(absBox, item, "论文摘要原文");

    if (item.abstractZh) {
      absSection.createDiv({ cls: "sl-field-label", text: "摘要译文（划词可直接打批注）" });
      const zhBox = absSection.createDiv({
        cls: "sl-annotatable-text sl-zh-box",
        text: item.abstractZh,
      });
      this.attachSelectionAnnotateButton(zhBox, item, "论文摘要中文译文");
    }
  }

  /**
   * Enable direct text-selection annotation inside abstract/translation boxes -> bridges straight into collab-annotations!
   */
  private attachSelectionAnnotateButton(box: HTMLElement, item: LiteratureItem, sourceTag: string): void {
    box.addEventListener("mouseup", () => {
      const sel = box.ownerDocument.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const quote = sel.toString().trim();
      if (quote.length < 2) return;
      if (!box.contains(sel.anchorNode)) return;

      const r = sel.getRangeAt(0).getBoundingClientRect();
      const anchorRect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };

      const existing = box.parentElement?.querySelector(".sl-inline-annotate-pill");
      existing?.remove();

      const pill = box.parentElement?.createEl("button", {
        cls: "sl-inline-annotate-pill",
        text: "+ 就地批注对话",
        attr: { type: "button" },
      });
      if (!pill) return;
      pill.addEventListener("mousedown", (ev) => ev.preventDefault());
      pill.addEventListener("click", async () => {
        pill.remove();
        let targetNotePath = item.notePath;
        if (!targetNotePath && !item.pdfPath) {
          const noteFile = await this.actions.getStore().ensureLiteratureNote(item);
          targetNotePath = noteFile.path;
        }
        await this.actions.getBridge().triggerAnnotationFromReader({
          targetFilePath: targetNotePath,
          pdfPath: item.pdfPath,
          pdfPage: item.lastPage || 1,
          quote,
          sourceLabel: `${item.title.slice(0, 36)} · ${sourceTag}`,
          sourceTag,
          extraContext: item.abstract ?? item.title,
          anchorRect,
        });
      });
    });
  }

  private renderInspectorCite(body: HTMLElement, item: LiteratureItem): void {
    const styles: CitationStyle[] = ["apa7", "gbt7714", "ieee", "bibtex"];
    const keyRow = body.createDiv({ cls: "sl-cite-block" });
    keyRow.createDiv({ cls: "sl-field-label", text: "Markdown 行内引文键" });
    const kCode = keyRow.createEl("code", { cls: "sl-cite-code", text: `[@${item.citekey}]` });
    const kBtn = keyRow.createEl("button", { cls: "sl-btn", text: "复制", attr: { type: "button" } });
    kBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(kCode.textContent ?? "");
      new Notice("已复制行内引文键。");
    });

    for (const st of styles) {
      const blk = body.createDiv({ cls: "sl-cite-block" });
      const top = blk.createDiv({ cls: "sl-abs-bar" });
      top.createSpan({ cls: "sl-field-label", text: CITATION_STYLE_LABELS[st] });
      const copyBtn = top.createEl("button", { cls: "sl-inline-link", text: "复制", attr: { type: "button" } });
      const formatted = formatCitation(item, st);
      blk.createDiv({ cls: "sl-cite-preview", text: formatted });
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(formatted);
        new Notice(`已复制 ${CITATION_STYLE_LABELS[st]} 格式引文。`);
      });
    }
  }

  private renderInspectorNetwork(body: HTMLElement, item: LiteratureItem): void {
    const store = this.actions.getStore();
    const bar = body.createDiv({ cls: "sl-abs-bar" });
    bar.createSpan({ cls: "sl-field-label", text: "OpenAlex 免费引文网络" });
    const fetchBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "拉取参考文献与施引文献",
      attr: { type: "button" },
    });

    fetchBtn.addEventListener("click", async () => {
      fetchBtn.disabled = true;
      fetchBtn.textContent = "检索中…";
      try {
        const res = await fetchOpenAlexRelatedPapers({ doi: item.doi, title: item.title });
        store.updateItem(item.id, {
          references: res.references,
          citations: res.citations,
        });
        new Notice(`获取到 ${res.references.length} 篇参考文献、${res.citations.length} 篇施引文献。`);
      } catch (err) {
        new Notice(`引文网络查询失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        fetchBtn.disabled = false;
        fetchBtn.textContent = "刷新引文网络";
      }
    });

    const renderGroup = (title: string, list: LiteratureItem["citations"]) => {
      body.createEl("h5", { cls: "sl-net-heading", text: `${title}（${list?.length ?? 0}）` });
      if (!list || list.length === 0) {
        body.createDiv({ cls: "sl-muted", text: "暂无数据，点击上方按钮拉取。" });
        return;
      }
      for (const p of list) {
        const card = body.createDiv({ cls: "sl-net-card" });
        card.createDiv({ cls: "sl-net-title", text: p.title });
        card.createDiv({
          cls: "sl-net-meta",
          text: `${p.authors} (${p.year || "n.d."}) · ${p.journal || "—"} · 被引 ${p.citedByCount}`,
        });
        const inLib = store
          .getAllItems()
          .some(
            (x) =>
              (p.doi && x.doi?.toLowerCase() === p.doi.toLowerCase()) ||
              x.title.toLowerCase() === p.title.toLowerCase()
          );
        const addBtn = card.createEl("button", {
          cls: "sl-btn",
          text: inLib ? "已在库中" : "+ 加入待读",
          attr: { type: "button" },
        });
        addBtn.disabled = inLib;
        addBtn.addEventListener("click", async () => {
          addBtn.disabled = true;
          await store.addOrUpdateImportedEntry({
            title: p.title,
            itemType: "journalArticle",
            authors: p.authors.split(",").map((s) => ({ family: s.trim(), given: "" })),
            year: p.year,
            journal: p.journal,
            doi: p.doi || undefined,
          });
          addBtn.textContent = "已入库";
          new Notice(`已将相关文献加入文献库：${p.title.slice(0, 30)}`);
        });
      }
    };

    renderGroup("施引文献（谁引用了这篇）", item.citations);
    renderGroup("参考文献（本文引用了谁）", item.references);
  }

  private openBindPdfPicker(item: LiteratureItem): void {
    const pdfs = this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "pdf");
    if (pdfs.length === 0) {
      new Notice("当前知识库内没有 PDF 文件。");
      return;
    }
    const menu = new Menu();
    for (const pdf of pdfs.slice(0, 30)) {
      menu.addItem((mi) => {
        mi.setTitle(pdf.path).onClick(() => {
          this.actions.getStore().updateItem(item.id, { pdfPath: pdf.path });
          new Notice(`已绑定 PDF：${pdf.name}`);
        });
      });
    }
    menu.showAtPosition({ x: window.innerWidth - 360, y: 140 });
  }

  private async batchRefreshRanks(items: LiteratureItem[]): Promise<void> {
    const store = this.actions.getStore();
    let updated = 0;
    new Notice(`正在为 ${items.length} 篇文献刷新期刊分区与指标…`);
    for (const it of items) {
      if (!it.journal) continue;
      const rank = await store.lookupRankForJournal(it.journal, true);
      if (rank) {
        store.updateItem(it.id, { journalRank: rank });
        updated++;
      }
    }
    new Notice(`分区刷新完成：命中更新 ${updated} 篇文献。`);
  }
}
