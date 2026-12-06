// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

export type LiteratureItemType =
  | "journalArticle"
  | "conferencePaper"
  | "book"
  | "thesis"
  | "preprint"
  | "report";

export type ReadingStatus = "unread" | "skimming" | "reading" | "deep" | "synthesized";

export type CitationStyle = "apa7" | "gbt7714" | "ieee" | "bibtex";

export interface AuthorName {
  family: string;
  given: string;
}

export interface JournalRankInfo {
  casMajor?: string; // e.g. "中科院1区"
  casTop?: boolean;
  jcr?: string; // e.g. "Q1"
  impactFactor?: string; // e.g. "17.3"
  cssci?: boolean;
  pkuCore?: boolean;
  cscd?: boolean;
  ccf?: string; // e.g. "CCF-A"
  openAlexCitedness?: number;
  hIndex?: number;
  source: "builtin" | "custom" | "easyscholar" | "openalex";
  updatedAt: string;
}

export interface RelatedPaper {
  title: string;
  authors: string;
  year: string;
  journal: string;
  doi: string;
  citedByCount: number;
  openAlexId?: string;
}

export interface LiteratureItem {
  id: string;
  citekey: string;
  itemType: LiteratureItemType;
  title: string;
  titleZh?: string;
  authors: AuthorName[];
  year: string;
  journal: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  arxivId?: string;
  pmid?: string;
  isbn?: string;
  url?: string;
  abstract?: string;
  abstractZh?: string;
  keywords: string[];
  collections: string[];
  tags: string[];
  status: ReadingStatus;
  rating: number; // 0..5
  starred: boolean;
  pdfPath?: string;
  notePath?: string;
  readingProgress: number; // 0..100
  lastPage: number;
  totalPages: number;
  readingSeconds: number;
  journalRank?: JournalRankInfo;
  references?: RelatedPaper[];
  citations?: RelatedPaper[];
  zoteroKey?: string;
  dateAdded: string;
  dateModified: string;
}

export interface CollectionNode {
  id: string;
  name: string;
  parentId: string | null;
  color?: string;
}

export interface GlossaryEntry {
  source: string;
  target: string;
}

export interface ScholarApiProfile {
  id: string;
  name: string;
  mode: "openai-api" | "local-cli";
  baseUrl: string;
  apiKey: string;
  model: string;
  sendImages: boolean;
  cliCommand: string;
  cliArgs: string;
  timeoutSeconds: number;
}

export interface LibraryDatabase {
  version: number;
  items: LiteratureItem[];
  collections: CollectionNode[];
  journalRankCache: Record<string, JournalRankInfo>;
  customJournalRanks: Record<string, JournalRankInfo>;
  /** Cache of translated PDF pages: key = `${pdfPath}#p${page}` */
  bilingualPageCache: Record<
    string,
    {
      updatedAt: string;
      paragraphs: Array<{ en: string; zh: string }>;
    }
  >;
  /** Cache of AI structured breakdowns: key = itemId or pdfPath */
  aiBreakdownCache: Record<string, { updatedAt: string; markdown: string }>;
}

export type TableColumnKey =
  | "title"
  | "authors"
  | "year"
  | "journal"
  | "rank"
  | "status"
  | "progress"
  | "rating"
  | "citekey";

export interface ScholarLibrarySettings {
  /** Folder where generated Markdown literature notes are placed (zero underscores) */
  notesFolder: string;
  /** Folder where auto-archived PDFs are moved/copied */
  pdfArchiveFolder: string;
  /** Whether to auto-rename imported PDFs using zero-underscore pattern */
  autoRenamePdf: boolean;
  /** Optional custom Markdown template path (e.g. 模板与规范/模板 论文精读证据卡.md) */
  noteTemplatePath: string;
  /** Auto-create Markdown note immediately upon import (default false: on-demand / on-annotate) */
  autoCreateNoteOnImport: boolean;
  /** Emit vault-contract YAML frontmatter on generated literature notes */
  useVaultContractFrontmatter: boolean;
  /** EasyScholar API SecretKey for live CAS/JCR/IF/CSSCI/CCF lookup */
  easyScholarSecretKey: string;
  /** Enable free keyless OpenAlex fallback when journal not found in L1/L2 */
  enableOpenAlexFallback: boolean;
  /** Local Zotero 7 HTTP API base URL */
  zoteroLocalApiUrl: string;
  /** Translation trigger mode on selection */
  translationTrigger: "button" | "auto" | "manual";
  /** Target translation language */
  targetLanguage: string;
  /** Prefer shared API profiles from collab-annotations when installed */
  useSharedCollabApi: boolean;
  /** Independent API profiles (used when collab-annotations is absent or has no profiles) */
  localApiProfiles: ScholarApiProfile[];
  activeLocalProfileId: string;
  rememberApiKey: boolean;
  /** Academic glossary injected into translation prompts */
  glossary: GlossaryEntry[];
  /** Default citation style */
  defaultCitationStyle: CitationStyle;
  /** Visible columns in main table */
  visibleColumns: TableColumnKey[];
}

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  unread: "未读",
  skimming: "泛读",
  reading: "在读",
  deep: "精读",
  synthesized: "已入卡",
};

export const ITEM_TYPE_LABELS: Record<LiteratureItemType, string> = {
  journalArticle: "期刊论文",
  conferencePaper: "会议论文",
  book: "专著教材",
  thesis: "学位论文",
  preprint: "预印本",
  report: "技术报告",
};

export const CITATION_STYLE_LABELS: Record<CitationStyle, string> = {
  apa7: "APA 7th",
  gbt7714: "GB/T 7714",
  ieee: "IEEE",
  bibtex: "BibTeX",
};

export const DEFAULT_GLOSSARY: GlossaryEntry[] = [
  { source: "RI-CLPM", target: "随机截距交叉滞后面板模型（RI-CLPM）" },
  { source: "structural equation modeling", target: "结构方程模型（SEM）" },
  { source: "measurement invariance", target: "测量不变性" },
  { source: "effect size", target: "效应量" },
  { source: "confounder", target: "混杂变量" },
  { source: "collider", target: "碰撞节点（Collider）" },
];

export const DEFAULT_SCHOLAR_SETTINGS: ScholarLibrarySettings = {
  notesFolder: "文献精读库",
  pdfArchiveFolder: "文献精读库/PDF原文",
  autoRenamePdf: false,
  noteTemplatePath: "模板与规范/模板 论文精读证据卡.md",
  autoCreateNoteOnImport: false,
  useVaultContractFrontmatter: true,
  easyScholarSecretKey: "",
  enableOpenAlexFallback: true,
  zoteroLocalApiUrl: "http://127.0.0.1:23119",
  translationTrigger: "button",
  targetLanguage: "简体中文",
  useSharedCollabApi: true,
  localApiProfiles: [],
  activeLocalProfileId: "",
  rememberApiKey: false,
  glossary: [...DEFAULT_GLOSSARY],
  defaultCitationStyle: "apa7",
  visibleColumns: ["title", "authors", "year", "journal", "rank", "status", "progress", "rating"],
};

export const EMPTY_LIBRARY_DB: LibraryDatabase = {
  version: 1,
  items: [],
  collections: [
    { id: "col-inbox", name: "待精读队列", parentId: null, color: "#d97706" },
    { id: "col-core", name: "核心方法与综述", parentId: null, color: "#2563eb" },
  ],
  journalRankCache: {},
  customJournalRanks: {},
  bilingualPageCache: {},
  aiBreakdownCache: {},
};
