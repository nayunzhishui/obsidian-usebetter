// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

export type ThreadStatus = "open" | "replied" | "resolved";

export type ThreadCategory = "question" | "correction" | "idea" | "evidence" | "rewrite";

export type ThreadTargetKind = "markdown" | "pdf";

export type BuiltinAgentMode = "none" | "openai-api" | "local-cli";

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
  /** Optional external source tag such as "文献译文" or "论文摘要" */
  sourceTag?: string;
  imagePath?: string;
  pdfAnchor?: PdfSelectionAnchor;
  indent: string;
  foldMarker: "-" | "+" | "";
  startLine: number;
  endLine: number;
  replies: ThreadReply[];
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
  /** Target markdown note or PDF companion path; if omitted and pdfPath provided, uses PDF companion note */
  targetFilePath?: string;
  /** Optional PDF path & page when annotating from a PDF translation/abstract panel */
  pdfPath?: string;
  pdfPage?: number;
  /** Selected quote inside the external panel (translation / abstract / AI summary) */
  quote: string;
  /** Descriptive source label shown in modal & callout metadata (e.g. "PDF 双语译文 · p.4") */
  sourceLabel: string;
  /** Short tag saved inside callout (`> **来源**：...`) */
  sourceTag?: string;
  /** Optional surrounding context passed to built-in Agent if triggered immediately */
  extraContext?: string;
  /** Optional default category */
  defaultCategory?: ThreadCategory;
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
  pdfCompanionSuffix: string;
  pdfCompanionFolder: string;
  attachmentFolder: string;
  enableInboxFile: boolean;
  inboxFilePath: string;
  exportDefaultPath: string;
  useVaultContractFrontmatter: boolean;
  /** Multi-model API profiles shared across collab-annotations and scholar-library */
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
  "你是嵌入在 Obsidian 知识库中的专业学术与工程审阅助手，负责直接回复用户在 Markdown 笔记、PDF 教材或文献译文中的批注提问。",
  "请严格遵守以下要求：",
  "1. 实事求是、直奔主题，严禁客套、夸奖或迎合，证据不足时明确说明边界。",
  "2. 所有数学公式必须严格使用 Obsidian 语法：行内用 $...$，独立公式块前后换行用 $$...$$；严禁使用 \\(...\\) 或 \\[...\\]，每行行内 $ 必须成对闭合。",
  "3. 结合提供的原文上下文（以及 PDF 截图，如有）精准作答，尽量给出直觉解释、关键推导步骤或修改建议，控制篇幅紧凑清晰。",
  "4. 不要重复输出外层 Callout 头或 `- **Agent (...)**:` 前缀，直接输出回复正文即可。",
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
