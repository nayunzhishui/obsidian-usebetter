// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, TAbstractFile, TFile } from "obsidian";
import {
  categoryToLabel,
  formatDateOnly,
  formatTimestamp,
  parseThreadsFromMarkdown,
  statusToLabel,
} from "./parser";
import { AnnotationThread, CollabAnnotationsSettings } from "./types";

type ChangeListener = () => void;

export class AnnotationIndexManager {
  private readonly app: App;
  private readonly getSettings: () => CollabAnnotationsSettings;
  private threadsByFile: Map<string, AnnotationThread[]> = new Map();
  private listeners: Set<ChangeListener> = new Set();
  private inboxTimer: number | null = null;
  private writingInbox = false;
  private disposed = false;

  constructor(app: App, getSettings: () => CollabAnnotationsSettings) {
    this.app = app;
    this.getSettings = getSettings;
  }

  onChange(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emitChange(): void {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.error("[collab-annotations] listener error:", err);
      }
    }
  }

  async rebuildAll(): Promise<void> {
    const settings = this.getSettings();
    const inboxNorm = this.normalizePath(settings.inboxFilePath);
    const nextMap = new Map<string, AnnotationThread[]>();

    const files = this.app.vault.getMarkdownFiles();
    for (const file of files) {
      if (this.normalizePath(file.path) === inboxNorm) continue;
      try {
        const content = await this.app.vault.cachedRead(file);
        if (!content.includes("[!comment]")) continue;
        const parsed = parseThreadsFromMarkdown(content, file.path);
        if (parsed.length > 0) {
          nextMap.set(file.path, parsed);
        }
      } catch (err) {
        console.warn("[collab-annotations] failed scanning file:", file.path, err);
      }
    }

    this.threadsByFile = nextMap;
    this.emitChange();
    this.scheduleInboxSync();
  }

  async refreshFile(file: TFile): Promise<AnnotationThread[]> {
    const settings = this.getSettings();
    if (this.normalizePath(file.path) === this.normalizePath(settings.inboxFilePath)) {
      return [];
    }
    if (file.extension.toLowerCase() !== "md") {
      return [];
    }
    try {
      const content = await this.app.vault.read(file);
      const parsed = content.includes("[!comment]") ? parseThreadsFromMarkdown(content, file.path) : [];
      if (parsed.length > 0) {
        this.threadsByFile.set(file.path, parsed);
      } else {
        this.threadsByFile.delete(file.path);
      }
      this.emitChange();
      this.scheduleInboxSync();
      return parsed;
    } catch (err) {
      console.warn("[collab-annotations] failed reading file:", file.path, err);
      return [];
    }
  }

  handleDelete(file: TAbstractFile): void {
    if (this.threadsByFile.delete(file.path)) {
      this.emitChange();
      this.scheduleInboxSync();
    }
  }

  handleRename(file: TAbstractFile, oldPath: string): void {
    const existing = this.threadsByFile.get(oldPath);
    if (existing) {
      this.threadsByFile.delete(oldPath);
      if (file instanceof TFile && file.extension.toLowerCase() === "md") {
        void this.refreshFile(file);
      } else {
        this.emitChange();
        this.scheduleInboxSync();
      }
    }
  }

  getThreadsForFile(filePath: string): AnnotationThread[] {
    return this.threadsByFile.get(filePath) ?? [];
  }

  getThreadsForPdf(pdfPath: string): AnnotationThread[] {
    const targetNorm = this.normalizePath(pdfPath);
    const targetName = targetNorm.split("/").pop() ?? targetNorm;
    const out: AnnotationThread[] = [];

    for (const threads of this.threadsByFile.values()) {
      for (const t of threads) {
        if (t.targetKind !== "pdf" || !t.pdfAnchor) continue;
        const anchorNorm = this.normalizePath(t.pdfAnchor.pdfPath);
        if (anchorNorm === targetNorm || anchorNorm === targetName || anchorNorm.endsWith(`/${targetName}`)) {
          out.push(t);
        }
      }
    }
    out.sort((a, b) => (a.pdfAnchor?.page ?? 0) - (b.pdfAnchor?.page ?? 0) || a.startLine - b.startLine);
    return out;
  }

  getAllThreads(): AnnotationThread[] {
    const all: AnnotationThread[] = [];
    for (const list of this.threadsByFile.values()) {
      all.push(...list);
    }
    const rank = { open: 0, replied: 1, resolved: 2 };
    all.sort((a, b) => {
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      const fDiff = a.filePath.localeCompare(b.filePath, "zh-CN");
      if (fDiff !== 0) return fDiff;
      return a.startLine - b.startLine;
    });
    return all;
  }

  findThreadById(threadId: string): AnnotationThread | undefined {
    for (const list of this.threadsByFile.values()) {
      const found = list.find((t) => t.id === threadId);
      if (found) return found;
    }
    return undefined;
  }

  scheduleInboxSync(): void {
    const settings = this.getSettings();
    if (!settings.enableInboxFile || !settings.inboxFilePath.trim()) return;
    if (this.inboxTimer !== null) {
      window.clearTimeout(this.inboxTimer);
    }
    this.inboxTimer = window.setTimeout(() => {
      this.inboxTimer = null;
      void this.syncInboxFileNow();
    }, 600);
  }

  async syncInboxFileNow(): Promise<void> {
    if (this.disposed || this.writingInbox) return;
    const settings = this.getSettings();
    if (!settings.enableInboxFile) return;

    const inboxPath = this.normalizePath(settings.inboxFilePath);
    if (!inboxPath) return;

    const markdown = this.renderInboxMarkdown(settings.useVaultContractFrontmatter);

    this.writingInbox = true;
    try {
      const existing = this.app.vault.getAbstractFileByPath(inboxPath);
      if (existing instanceof TFile) {
        const oldText = await this.app.vault.read(existing);
        if (this.stripVolatileTimestamp(oldText) === this.stripVolatileTimestamp(markdown)) {
          return;
        }
        await this.app.vault.modify(existing, markdown);
      } else {
        await this.ensureParentFolder(inboxPath);
        await this.app.vault.create(inboxPath, markdown);
      }
    } catch (err) {
      console.error("[collab-annotations] failed writing inbox file:", inboxPath, err);
    } finally {
      this.writingInbox = false;
    }
  }

  private stripVolatileTimestamp(text: string): string {
    return text
      .replace(/^更新: .*$/m, "")
      .replace(/^> \*\*最后同步\*\*：.*$/m, "")
      .trim();
  }

  private renderInboxMarkdown(useVaultContractFrontmatter: boolean): string {
    const all = this.getAllThreads();
    const openThreads = all.filter((t) => t.status === "open");
    const repliedThreads = all.filter((t) => t.status === "replied");
    const resolvedThreads = all.filter((t) => t.status === "resolved");

    const dateStr = formatDateOnly();
    const nowStr = formatTimestamp();
    const lines: string[] = [];

    if (useVaultContractFrontmatter) {
      lines.push(
        "---",
        "类型: 规范契约",
        "模块: 全局治理",
        "英文名: Collaborative Annotations Pending Inbox",
        'aliases: ["批注待办索引", "协作批注收件箱"]',
        "讲义: 导读",
        "掌握度: 知边界",
        "优先级: P1主修",
        "作者: Antigravity",
        `更新: ${dateStr}`,
        "---",
        ""
      );
    }

    lines.push(
      `> **作者**: Antigravity | **时间**: ${dateStr} | **来源**: Google DeepMind Agent`,
      "",
      "# 批注待办索引",
      "",
      `> **最后同步**：${nowStr} ｜ **待回复**：${openThreads.length} 条 ｜ **已回复待确认**：${repliedThreads.length} 条 ｜ **已解决**：${resolvedThreads.length} 条`,
      "",
      "> [!tip] 给外部 Agent 与协作者的快速指引",
      "> 1. 读取下方每条待回复批注对应的源文件（如含 PDF 截图请一并查看截图与原书页码）；",
      "> 2. 完整回复规范见 [[批注与智能体协作协议]]；",
      "> 3. 直接在原文件的对应 `> [!comment]` 块末尾按 `- **Agent (YYYY-MM-DD HH:mm)**：回复内容` 格式追加回复，并将块首状态由 `待回复` 改为 `已回复`。",
      "",
      `## 待回复批注（${openThreads.length}）`,
      ""
    );

    if (openThreads.length === 0) {
      lines.push("当前没有待回复的批注。", "");
    } else {
      const grouped = this.groupByFile(openThreads);
      for (const [filePath, list] of grouped) {
        const stem = filePath.replace(/\.md$/i, "");
        lines.push(`### [[${stem}]]（${list.length}）`, "");
        for (const t of list) {
          lines.push(...this.formatInboxItem(t));
        }
        lines.push("");
      }
    }

    if (repliedThreads.length > 0) {
      lines.push(`## 已回复待确认（${repliedThreads.length}）`, "");
      const grouped = this.groupByFile(repliedThreads);
      for (const [filePath, list] of grouped) {
        const stem = filePath.replace(/\.md$/i, "");
        lines.push(`### [[${stem}]]（${list.length}）`, "");
        for (const t of list) {
          lines.push(...this.formatInboxItem(t));
        }
        lines.push("");
      }
    }

    return `${lines.join("\n").trimEnd()}\n`;
  }

  private formatInboxItem(t: AnnotationThread): string[] {
    const out: string[] = [];
    const kindTag =
      t.targetKind === "pdf" && t.pdfAnchor ? `PDF 第 ${t.pdfAnchor.page} 页` : `第 ${t.startLine + 1} 行`;
    const lastReply = t.replies[t.replies.length - 1];
    const summaryQ = lastReply ? lastReply.body.replace(/\s+/g, " ").slice(0, 140) : "（无正文）";
    const statusText = statusToLabel(t.status);
    const catText = categoryToLabel(t.category);

    out.push(`- **〔${t.id}〕**（${statusText} · ${catText} · ${kindTag} · 发起人：${t.creator}）`);
    if (t.pdfAnchor) {
      out.push(`  - PDF 定位：[[${t.pdfAnchor.rawLink}|打开第 ${t.pdfAnchor.page} 页定位]]`);
    }
    if (t.sourceTag) {
      out.push(`  - 来源：${t.sourceTag}`);
    }
    if (t.imagePath) {
      out.push(`  - 框选截图：[[${t.imagePath}|查看截图]]`);
    }
    if (t.quote) {
      const safeQuote = t.quote.replace(/\$/g, "\\$").slice(0, 120);
      out.push(`  - 选文：${safeQuote}`);
    }
    const safeSummary = summaryQ.replace(/\$/g, "\\$");
    out.push(`  - 最新留言（${lastReply?.author ?? t.creator}）：${safeSummary}`);
    return out;
  }

  private groupByFile(threads: AnnotationThread[]): Map<string, AnnotationThread[]> {
    const map = new Map<string, AnnotationThread[]>();
    for (const t of threads) {
      const list = map.get(t.filePath) ?? [];
      list.push(t);
      map.set(t.filePath, list);
    }
    return map;
  }

  private async ensureParentFolder(filePath: string): Promise<void> {
    const idx = filePath.lastIndexOf("/");
    if (idx <= 0) return;
    const folder = filePath.slice(0, idx);
    const parts = folder.split("/");
    let cur = "";
    for (const p of parts) {
      cur = cur ? `${cur}/${p}` : p;
      if (!this.app.vault.getAbstractFileByPath(cur)) {
        await this.app.vault.createFolder(cur);
      }
    }
  }

  private normalizePath(p: string): string {
    return p.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  }

  destroy(): void {
    this.disposed = true;
    if (this.inboxTimer !== null) {
      window.clearTimeout(this.inboxTimer);
      this.inboxTimer = null;
    }
    this.listeners.clear();
  }
}
