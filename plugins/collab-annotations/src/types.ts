// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

export type ThreadStatus = "open" | "replied" | "resolved";

export type ThreadCategory = "question" | "correction" | "idea" | "evidence" | "rewrite";

export type ThreadTargetKind = "markdown" | "pdf";

export type BuiltinAgentMode = "none" | "openai-api" | "local-cli";

export type WebSearchProvider = "free" | "tavily" | "bocha";

export interface ApiProfile {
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

export interface PdfSelectionAnchor {
  pdfPath: string;
  page: number;
  selection?: string;
  rect?: [number, number, number, number];
  normRect?: [number, number, number, number];
  rawLink: string;
}

export interface ThreadReply {
  author: string;
  timestamp: string;
  body: string;
  startLine: number;
  endLine: number;
}

export interface AnnotationThread {
  id: string;
  status: ThreadStatus;
  category: ThreadCategory;
  creator: string;
  filePath: string;
  targetKind: ThreadTargetKind;
  quote: string;
  sourceTag?: string;
  imagePath?: string;
  pdfAnchor?: PdfSelectionAnchor;
  indent: string;
  foldMarker: "-" | "+" | "";
  startLine: number;
  endLine: number;
  replies: ThreadReply[];
}

export interface LiveToolStep {
  id: string;
  tool: "search_vault" | "read_note" | "search_web";
  query: string;
  status: "running" | "done" | "error";
  summary?: string;
}

export interface LiveStreamState {
  threadId: string;
  profileName: string;
  status: "thinking" | "streaming" | "done" | "aborted" | "error";
  startedAt: number;
  durationSec?: number;
  toolSteps: LiveToolStep[];
  reasoning: string;
  content: string;
  sources: string[];
  error?: string;
  abort: () => void;
}

export interface SavedReplyTrace {
  profileName: string;
  durationSec: number;
  reasoning: string;
  toolSteps: LiveToolStep[];
  sources: string[];
}

export interface NewMarkdownAnnotationInput {
  filePath: string;
  targetLine: number;
  quote: string;
  comment: string;
  category?: ThreadCategory;
  sourceTag?: string;
  author?: string;
  wrapHighlight?: boolean;
}

export interface NewPdfAnnotationInput {
  pdfPath: string;
  page: number;
  quote: string;
  comment: string;
  category?: ThreadCategory;
  sourceTag?: string;
  selection?: string;
  rect?: [number, number, number, number];
  cropImageBuffer?: ArrayBuffer;
  pageContext?: string;
  author?: string;
}

export interface ExternalAnnotationRequest {
  targetFilePath?: string;
  pdfPath?: string;
  pdfPage?: number;
  quote: string;
  sourceLabel: string;
  sourceTag?: string;
  extraContext?: string;
  defaultCategory?: ThreadCategory;
  anchorRect?: { left: number; top: number; right: number; bottom: number };
}

export interface CollabAnnotationsPublicApi {
  version: string;
  getApiProfiles: () => ApiProfile[];
  getActiveApiProfile: () => ApiProfile | null;
  runPromptWithProfile: (
    profileId: string | undefined,
    systemPrompt: string,
    userText: string,
    imageDataUrl?: string | null
  ) => Promise<string>;
  openExternalAnnotation: (req: ExternalAnnotationRequest) => Promise<void>;
  getThreadsForFile: (filePath: string) => AnnotationThread[];
  getThreadsForPdf: (pdfPath: string) => AnnotationThread[];
  openSettingsTab: () => void;
}

export interface CollabAnnotationsSettings {
  authorName: string;
  agentDisplayName: string;
  defaultCollapsed: boolean;
  defaultCategory: ThreadCategory;
  wrapMarkdownHighlight: boolean;
  showFloatingButton: boolean;
  enableHoverPreview: boolean;
  enableReadingContextMenu: boolean;
  /** Instant live chat mode: automatically streams AI reply upon creating/following up a thread */
  autoInstantReply: boolean;
  /** Enable autonomous vault search & note reading tools */
  enableVaultSearchTool: boolean;
  /** Enable autonomous web search tool */
  enableWebSearchTool: boolean;
  /** Web search backend */
  webSearchProvider: WebSearchProvider;
  /** Optional API key for Tavily or Bocha web search */
  webSearchApiKey: string;
  /** Max autonomous tool-calling rounds per reply (1..5) to keep token cost low */
  maxToolRounds: number;
  /** Append a single compact reference tail line to persisted Callout replies */
  appendSourcesLine: boolean;
  pdfCompanionSuffix: string;
  pdfCompanionFolder: string;
  attachmentFolder: string;
  enableInboxFile: boolean;
  inboxFilePath: string;
  exportDefaultPath: string;
  useVaultContractFrontmatter: boolean;
  apiProfiles: ApiProfile[];
  activeProfileId: string;
  rememberApiKey: boolean;
  contextLinesRadius: number;
  agentSystemPrompt: string;
  pdfRectModifier: "alt" | "shift" | "ctrl";
  /** Legacy v1 fields retained for seamless automatic migration */
  agentMode?: BuiltinAgentMode;
  apiBaseUrl?: string;
  apiKey?: string;
  apiModel?: string;
  agentTimeoutSeconds?: number;
  sendImagesToApi?: boolean;
  cliCommand?: string;
  cliArgs?: string;
}

export const DEFAULT_AGENT_SYSTEM_PROMPT = [
  "你是嵌入在 Obsidian 知识库中的即时学术与工程审阅助手，直接回复用户在笔记、PDF 或文献译文中的划词提问。",
  "请严格遵守以下要求：",
  "1. 实事求是、直奔主题，严禁客套、夸奖或迎合；若上下文或检索结果不足以支撑结论，明确说明边界。",
  "2. 所有数学公式必须严格使用 Obsidian 语法：行内用 $...$，独立公式块前后换行用 $$...$$；严禁使用 \\(...\\) 或 \\[...\\]，每行行内 $ 必须成对闭合。",
  "3. 你拥有按需检索全库笔记（search_vault / read_note）与联网搜索（search_web）的工具：简单问题直接基于当前上下文秒答，不要滥用工具；涉及跨笔记前置概念、全库术语定义或需外部事实/最新论文核实时，主动调用工具查证后再作答。",
  "4. 不要重复输出外层 Callout 头或 `- **Agent (...)**:` 前缀，直接输出精炼清晰的回复正文即可。",
].join("\n");

export const DEFAULT_SETTINGS: CollabAnnotationsSettings = {
  authorName: "我",
  agentDisplayName: "Agent",
  defaultCollapsed: true,
  defaultCategory: "question",
  wrapMarkdownHighlight: false,
  showFloatingButton: true,
  enableHoverPreview: true,
  enableReadingContextMenu: true,
  autoInstantReply: true,
  enableVaultSearchTool: true,
  enableWebSearchTool: true,
  webSearchProvider: "free",
  webSearchApiKey: "",
  maxToolRounds: 3,
  appendSourcesLine: true,
  pdfCompanionSuffix: " 批注",
  pdfCompanionFolder: "",
  attachmentFolder: "批注附件",
  enableInboxFile: true,
  inboxFilePath: "视图/批注待办索引.md",
  exportDefaultPath: "视图/批注汇总报告.md",
  useVaultContractFrontmatter: true,
  apiProfiles: [],
  activeProfileId: "",
  rememberApiKey: false,
  contextLinesRadius: 25,
  agentSystemPrompt: DEFAULT_AGENT_SYSTEM_PROMPT,
  pdfRectModifier: "alt",
};

export const STATUS_LABELS: Record<ThreadStatus, string> = {
  open: "待回复",
  replied: "已回复",
  resolved: "已解决",
};

export const CATEGORY_LABELS: Record<ThreadCategory, string> = {
  question: "疑问",
  correction: "勘误",
  idea: "灵感",
  evidence: "证据核查",
  rewrite: "待改写",
};

export const ALL_CATEGORIES: ThreadCategory[] = [
  "question",
  "correction",
  "idea",
  "evidence",
  "rewrite",
];
