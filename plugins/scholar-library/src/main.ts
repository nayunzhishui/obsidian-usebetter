// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { MarkdownView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import { ScholarLibraryStore } from "./library-store";
import { SCHOLAR_LIBRARY_VIEW_TYPE, ScholarLibraryView } from "./library-view";
import { ImportLiteratureModal, InsertCitationModal, ReadingStatsModal } from "./modals";
import {
  extractActivePdfPageParagraphs,
  SCHOLAR_READER_VIEW_TYPE,
  ScholarReaderPanelView,
  SelectionTranslateController,
} from "./reader-panel";
import { ScholarLibrarySettingTab } from "./settings-tab";
import { SharedApiAndAnnotationBridge } from "./shared-api-bridge";
import {
  DEFAULT_SCHOLAR_SETTINGS,
  LiteratureItem,
  ScholarLibrarySettings,
} from "./types";

export default class ScholarLibraryPlugin extends Plugin {
  settings: ScholarLibrarySettings = { ...DEFAULT_SCHOLAR_SETTINGS };
  store!: ScholarLibraryStore;
  bridge!: SharedApiAndAnnotationBridge;
  private translateController!: SelectionTranslateController;
  private attachedDocs: Set<Document> = new Set();
  private readingTimer: number | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    const pluginDir = this.manifest.dir ?? `.obsidian/plugins/${this.manifest.id}`;
    this.store = new ScholarLibraryStore(this.app, pluginDir, () => this.settings);
    await this.store.load();

    this.bridge = new SharedApiAndAnnotationBridge(this.app, () => this.settings);

    this.translateController = new SelectionTranslateController(
      () => this.settings,
      this.bridge,
      () => {
        const ctx = extractActivePdfPageParagraphs(this.app);
        return { pdfPath: ctx?.pdfFile.path, page: ctx?.page };
      }
    );

    // 1. Register Full-Tab 3-Pane Literature Workbench View
    this.registerView(
      SCHOLAR_LIBRARY_VIEW_TYPE,
      (leaf) =>
        new ScholarLibraryView(leaf, {
          getSettings: () => this.settings,
          saveSettings: () => this.saveSettings(),
          getStore: () => this.store,
          getBridge: () => this.bridge,
          onOpenReaderPanel: (item) => this.activateReaderPanel(item),
          onOpenPdfForItem: (item) => this.openPdfForItem(item),
          onOpenNoteForItem: (item) => this.openNoteForItem(item),
        })
    );

    // 2. Register Right Sidebar Bilingual Reader & Bibliography View
    this.registerView(
      SCHOLAR_READER_VIEW_TYPE,
      (leaf) =>
        new ScholarReaderPanelView(leaf, {
          getSettings: () => this.settings,
          getStore: () => this.store,
          getBridge: () => this.bridge,
          onOpenLibrary: () => this.activateLibraryWorkbench(),
          onOpenSettings: () => this.openPluginSettings(),
        })
    );

    // 3. Ribbon Icons
    this.addRibbonIcon("library", "打开文献管理台（类 Zotero 三栏工作台）", () => {
      void this.activateLibraryWorkbench();
    });
    this.addRibbonIcon("languages", "打开文献伴读与双语对照面板", () => {
      void this.activateReaderPanel();
    });

    // 4. Commands
    this.addCommand({
      id: "open-scholar-library-workbench",
      name: "打开文献管理台（三栏视图）",
      callback: () => void this.activateLibraryWorkbench(),
    });

    this.addCommand({
      id: "open-scholar-reader-panel",
      name: "打开文献伴读与双语对照面板",
      callback: () => void this.activateReaderPanel(),
    });

    this.addCommand({
      id: "import-literature-modal",
      name: "导入文献（DOI / arXiv / BibTeX / 知网 / Zotero / PDF）",
      callback: () => {
        new ImportLiteratureModal(this.app, this.store, this.settings, "identifier").open();
      },
    });

    this.addCommand({
      id: "insert-citation-key",
      name: "在光标处搜索插入文献引文 [@citekey]",
      editorCallback: (editor) => {
        const items = this.store.getAllItems();
        if (items.length === 0) {
          new Notice("文献库为空，请先导入文献。");
          return;
        }
        new InsertCitationModal(this.app, items, (picked) => {
          editor.replaceSelection(`[@${picked.citekey}]`);
        }).open();
      },
    });

    this.addCommand({
      id: "insert-literature-wikilink",
      name: "在光标处插入文献精读卡双链 [[...]]",
      editorCallback: (editor) => {
        const items = this.store.getAllItems();
        if (items.length === 0) {
          new Notice("文献库为空，请先导入文献。");
          return;
        }
        new InsertCitationModal(this.app, items, async (picked) => {
          const noteFile = await this.store.ensureLiteratureNote(picked);
          editor.replaceSelection(`[[${noteFile.basename}|${picked.titleZh || picked.title}]]`);
        }).open();
      },
    });

    this.addCommand({
      id: "translate-current-selection",
      name: "学术翻译当前选中文本（PDF / Markdown）",
      callback: () => {
        const doc = typeof activeDocument !== "undefined" ? activeDocument : document;
        const sel = doc.getSelection();
        const text = sel?.toString().replace(/\s+/g, " ").trim() ?? "";
        if (!text || !sel || sel.rangeCount === 0) {
          new Notice("请先在 PDF 或笔记中选中一段文字。");
          return;
        }
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        void this.translateController.openTranslatePopover(doc, rect, text, "");
      },
    });

    this.addCommand({
      id: "show-reading-stats",
      name: "查看文献库阅读统计看板",
      callback: () => {
        new ReadingStatsModal(this.app, this.store.getAllItems()).open();
      },
    });

    // 5. Workspace Listeners & Multi-window attach
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.translateController.closeAll();
        this.forEachReaderPanel((v) => v.notifyWorkspaceChanged());
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => this.scanWindows())
    );
    this.registerEvent(
      this.app.workspace.on("window-open", (_win, w) => this.attachDocument(w.document))
    );

    // 6. Settings Tab
    this.addSettingTab(new ScholarLibrarySettingTab(this.app, this));

    // 7. Background PDF Reading Progress & Duration Tracker (every 15s)
    this.app.workspace.onLayoutReady(() => {
      this.attachDocument(document);
      this.scanWindows();
      this.startReadingProgressTracker();
    });
  }

  onunload(): void {
    if (this.readingTimer !== null) {
      window.clearInterval(this.readingTimer);
      this.readingTimer = null;
    }
    this.translateController?.destroy();
    this.store?.destroy();
    this.attachedDocs.clear();
  }

  async loadSettings(): Promise<void> {
    const saved = (await this.loadData()) as Partial<ScholarLibrarySettings> | null;
    this.settings = {
      ...DEFAULT_SCHOLAR_SETTINGS,
      ...(saved ?? {}),
      glossary: Array.isArray(saved?.glossary) ? saved.glossary : [...DEFAULT_SCHOLAR_SETTINGS.glossary],
      localApiProfiles: Array.isArray(saved?.localApiProfiles)
        ? saved.localApiProfiles.map((p) => ({ ...p }))
        : [],
      visibleColumns: Array.isArray(saved?.visibleColumns)
        ? saved.visibleColumns
        : [...DEFAULT_SCHOLAR_SETTINGS.visibleColumns],
    };
    if (!this.settings.rememberApiKey) {
      this.settings.localApiProfiles.forEach((p) => {
        p.apiKey = "";
      });
    }
  }

  async saveSettings(): Promise<void> {
    const toSave: ScholarLibrarySettings = {
      ...this.settings,
      localApiProfiles: this.settings.localApiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : "",
      })),
    };
    await this.saveData(toSave);
  }

  private attachDocument(doc: Document): void {
    if (this.attachedDocs.has(doc)) return;
    this.attachedDocs.add(doc);
    this.translateController.attachToDocument(doc);
  }

  private scanWindows(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const doc = leaf.view.containerEl.ownerDocument;
      if (doc) this.attachDocument(doc);
    });
  }

  private startReadingProgressTracker(): void {
    this.readingTimer = window.setInterval(() => {
      if (document.hidden) return;
      const activeLeaf = this.app.workspace.getMostRecentLeaf();
      if (!activeLeaf || activeLeaf.view.getViewType() !== "pdf") return;
      const pdfFile = (activeLeaf.view as unknown as { file?: TFile }).file;
      if (!(pdfFile instanceof TFile)) return;

      const ctx = extractActivePdfPageParagraphs(this.app);
      const viewer = (activeLeaf.view as unknown as {
        viewer?: { child?: { pdfViewer?: { pagesCount?: number } } };
      }).viewer?.child?.pdfViewer;
      const totalPages = viewer?.pagesCount ?? 0;
      const curPage = ctx?.page ?? 1;
      this.store.recordPdfReadingTick(pdfFile.path, curPage, totalPages, 15);
    }, 15000);
  }

  private async activateLibraryWorkbench(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(SCHOLAR_LIBRARY_VIEW_TYPE);
    let leaf: WorkspaceLeaf | null = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: SCHOLAR_LIBRARY_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }

  private async activateReaderPanel(item?: LiteratureItem): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(SCHOLAR_READER_VIEW_TYPE);
    let leaf: WorkspaceLeaf | null = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: SCHOLAR_READER_VIEW_TYPE, active: true });
      }
    }
    if (leaf) {
      this.app.workspace.revealLeaf(leaf);
      if (leaf.view instanceof ScholarReaderPanelView && item) {
        leaf.view.setFocusedItem(item);
      }
    }
  }

  private async openPdfForItem(item: LiteratureItem): Promise<void> {
    if (!item.pdfPath) return;
    const link = item.lastPage > 1 ? `${item.pdfPath}#page=${item.lastPage}` : item.pdfPath;
    await this.app.workspace.openLinkText(link, "", true);
    void this.activateReaderPanel(item);
  }

  private async openNoteForItem(item: LiteratureItem): Promise<void> {
    const file = await this.store.ensureLiteratureNote(item);
    await this.app.workspace.getLeaf(false).openFile(file);
    new Notice(`已打开文献精读卡：${file.basename}`);
  }

  private forEachReaderPanel(fn: (v: ScholarReaderPanelView) => void): void {
    for (const leaf of this.app.workspace.getLeavesOfType(SCHOLAR_READER_VIEW_TYPE)) {
      if (leaf.view instanceof ScholarReaderPanelView) {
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
