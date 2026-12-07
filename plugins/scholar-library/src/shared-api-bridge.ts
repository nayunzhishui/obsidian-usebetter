// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, FileSystemAdapter, Notice } from "obsidian";
import * as http from "node:http";
import * as https from "node:https";
import { spawn } from "node:child_process";
import {
  GlossaryEntry,
  LiteratureItem,
  ScholarApiProfile,
  ScholarLibrarySettings,
} from "./types";

interface CollabExternalAnnotationRequest {
  targetFilePath?: string;
  pdfPath?: string;
  pdfPage?: number;
  quote: string;
  sourceLabel: string;
  sourceTag?: string;
  extraContext?: string;
  defaultCategory?: "question" | "correction" | "idea" | "evidence" | "rewrite";
  anchorRect?: { left: number; top: number; right: number; bottom: number };
}

interface CollabPublicApiLike {
  version: string;
  getApiProfiles: () => ScholarApiProfile[];
  getActiveApiProfile: () => ScholarApiProfile | null;
  runPromptWithProfile: (
    profileId: string | undefined,
    systemPrompt: string,
    userText: string,
    imageDataUrl?: string | null
  ) => Promise<string>;
  openExternalAnnotation: (req: CollabExternalAnnotationRequest) => Promise<void>;
  openSettingsTab: () => void;
}

export class SharedApiAndAnnotationBridge {
  private readonly app: App;
  private readonly getSettings: () => ScholarLibrarySettings;
  private translationCache: Map<string, string> = new Map();

  constructor(app: App, getSettings: () => ScholarLibrarySettings) {
    this.app = app;
    this.getSettings = getSettings;
  }

  getCollabApi(): CollabPublicApiLike | null {
    const plugins = (this.app as unknown as {
      plugins?: { plugins?: Record<string, { api?: CollabPublicApiLike }> };
    }).plugins?.plugins;
    return plugins?.["collab-annotations"]?.api ?? null;
  }

  getAvailableProfiles(): Array<{ profile: ScholarApiProfile; source: "shared" | "local" }> {
    const settings = this.getSettings();
    const out: Array<{ profile: ScholarApiProfile; source: "shared" | "local" }> = [];
    if (settings.useSharedCollabApi) {
      const collab = this.getCollabApi();
      if (collab) {
        for (const p of collab.getApiProfiles()) {
          out.push({ profile: p, source: "shared" });
        }
      }
    }
    for (const p of settings.localApiProfiles) {
      out.push({ profile: p, source: "local" });
    }
    return out;
  }

  async runPrompt(
    systemPrompt: string,
    userText: string,
    preferredProfileId?: string
  ): Promise<string> {
    const settings = this.getSettings();
    const all = this.getAvailableProfiles();
    if (all.length === 0) {
      throw new Error(
        "尚未配置模型 API 预设。请在「协作批注与智能体回复」或本插件设置中添加 OpenAI 兼容 API / 本地 CLI。"
      );
    }

    const picked =
      (preferredProfileId ? all.find((x) => x.profile.id === preferredProfileId) : undefined) ??
      (settings.useSharedCollabApi
        ? all.find((x) => x.source === "shared" && x.profile.id === this.getCollabApi()?.getActiveApiProfile()?.id)
        : undefined) ??
      all.find((x) => x.profile.id === settings.activeLocalProfileId) ??
      all[0];

    if (picked.source === "shared") {
      const collab = this.getCollabApi();
      if (collab) {
        return collab.runPromptWithProfile(picked.profile.id, systemPrompt, userText, null);
      }
    }

    return this.executeLocalProfile(picked.profile, systemPrompt, userText);
  }

  async translateAcademicText(
    text: string,
    nearbyContext: string = "",
    preferredProfileId?: string
  ): Promise<string> {
    const clean = text.trim();
    if (!clean) throw new Error("没有选中的可翻译文字。");
    const settings = this.getSettings();
    const cacheKey = `${preferredProfileId ?? "default"}::${settings.targetLanguage}::${clean}`;
    const hit = this.translationCache.get(cacheKey);
    if (hit) return hit;

    const glossaryHint = formatGlossaryForPrompt(settings.glossary);
    const systemPrompt = [
      `你是严谨的学术文献翻译助手，请将选中的学术文本忠实、准确、通顺地翻译为${settings.targetLanguage || "简体中文"}。`,
      "要求：",
      "1. 保留数学公式（使用 Obsidian $...$ 语法）、统计符号（如 p, t, F, CI, β, ω）、人名年份与引文编号；",
      "2. 若为单个术语或短语：先给最符合上下文的专业译法，再用一句话解释其在学术语境中的含义；",
      "3. 若为完整句子或段落：直接输出准确流畅的学术译文，不加多余客套或开场白。",
      glossaryHint,
    ]
      .filter(Boolean)
      .join("\n");

    const userText = nearbyContext
      ? `【邻近上下文（仅用于消歧，不要逐句翻译）】\n${nearbyContext.slice(0, 900)}\n\n【待翻译内容】\n${clean}`
      : clean;

    const result = await this.runPrompt(systemPrompt, userText, preferredProfileId);
    this.translationCache.set(cacheKey, result);
    if (this.translationCache.size > 200) {
      const firstKey = this.translationCache.keys().next().value;
      if (firstKey) this.translationCache.delete(firstKey);
    }
    return result;
  }

  async translateBilingualParagraphs(
    paragraphs: string[],
    preferredProfileId?: string
  ): Promise<Array<{ en: string; zh: string }>> {
    const cleanList = paragraphs.map((p) => p.trim()).filter((p) => p.length > 0);
    if (cleanList.length === 0) return [];
    const settings = this.getSettings();
    const glossaryHint = formatGlossaryForPrompt(settings.glossary);

    const systemPrompt = [
      `你是学术论文双语对照翻译专家。输入是带编号 [P1]..[Pn] 的论文段落，请逐段翻译为${settings.targetLanguage || "简体中文"}。`,
      "严格按完全相同的编号 [P1] ... [Pn] 输出对应译文，每段一行或紧接该编号后，不要合并或遗漏任何编号，数学公式使用 $...$。",
      glossaryHint,
    ]
      .filter(Boolean)
      .join("\n");

    const numbered = cleanList.map((p, idx) => `[P${idx + 1}] ${p}`).join("\n\n");
    const rawOut = await this.runPrompt(systemPrompt, numbered, preferredProfileId);

    // Parse back [P1]..[Pn]
    const zhByIdx = new Map<number, string>();
    const re = /\[P(\d+)\]\s*([\s\S]*?)(?=\n\s*\[P\d+\]|$)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(rawOut)) !== null) {
      const num = parseInt(m[1], 10);
      if (num >= 1 && num <= cleanList.length) {
        zhByIdx.set(num - 1, m[2].trim());
      }
    }

    if (zhByIdx.size === 0) {
      // Fallback: split by blank lines
      const chunks = rawOut.split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
      return cleanList.map((en, i) => ({ en, zh: chunks[i] ?? rawOut }));
    }

    return cleanList.map((en, i) => ({
      en,
      zh: zhByIdx.get(i) ?? "（该段未返回译文，请重试）",
    }));
  }

  async generateEmpiricalBreakdown(
    item: LiteratureItem | null,
    pageTextExcerpt: string,
    preferredProfileId?: string
  ): Promise<string> {
    const systemPrompt = [
      "你是严谨的实证科研与方法学审稿助手。请基于提供的文献元信息、摘要与原文页文本，生成结构化的中文精读审计笔记。",
      "铁律：",
      "1. 严格基于已有原文与证据作答，未在提供文本中出现的数据直接注明「原文片段未提供」，严禁编造样本量、效应量或 p 值；",
      "2. 数学与统计公式必须使用 Obsidian `$...$` 或独立成行的 `$$...$$`，严禁 `\\(...\\)`；",
      "3. 按以下五个小标题输出：### 1. 研究问题与核心假设、### 2. 样本与研究设计、### 3. 测量工具与统计模型、### 4. 核心发现与效应量（注明证据强度）、### 5. 局限性与证据边界。",
    ].join("\n");

    const parts: string[] = [];
    if (item) {
      parts.push(
        `【标题】${item.title}`,
        `【期刊与年份】${item.journal || "未知"} (${item.year || "n.d."})`,
        item.doi ? `【DOI】${item.doi}` : "",
        item.abstract ? `【摘要】\n${item.abstract}` : ""
      );
    }
    if (pageTextExcerpt.trim()) {
      parts.push(`【当前 PDF 页面原文摘录】\n${pageTextExcerpt.slice(0, 6000)}`);
    }

    return this.runPrompt(systemPrompt, parts.filter(Boolean).join("\n\n"), preferredProfileId);
  }

  async triggerAnnotationFromReader(req: CollabExternalAnnotationRequest): Promise<void> {
    const collab = this.getCollabApi();
    if (!collab) {
      new Notice("未检测到启用的「协作批注与智能体回复（collab-annotations）」插件，请先在插件设置中启用。", 6000);
      return;
    }
    await collab.openExternalAnnotation(req);
  }

  private async executeLocalProfile(
    profile: ScholarApiProfile,
    systemPrompt: string,
    userText: string
  ): Promise<string> {
    const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1000;

    if (profile.mode === "openai-api") {
      const trimmed = profile.baseUrl.trim();
      if (!trimmed) throw new Error(`模型预设「${profile.name}」未填写 Base URL。`);
      const url = new URL(trimmed);
      const cleanPath = url.pathname.replace(/\/+$/, "");
      url.pathname = cleanPath.endsWith("/chat/completions")
        ? cleanPath
        : `${cleanPath || "/v1"}/chat/completions`;
      if (!profile.model.trim()) throw new Error(`模型预设「${profile.name}」未填写 Model ID。`);

      const bodyStr = JSON.stringify({
        model: profile.model.trim(),
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userText },
        ],
      });
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Content-Length": String(Buffer.byteLength(bodyStr)),
      };
      if (profile.apiKey.trim()) headers.Authorization = `Bearer ${profile.apiKey.trim()}`;

      const res = await new Promise<{ status: number; text: string }>((resolve, reject) => {
        const fn = url.protocol === "https:" ? https.request : http.request;
        let settled = false;
        const done = (err?: Error, val?: { status: number; text: string }) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (err) reject(err);
          else if (val) resolve(val);
        };
        const req = fn(url, { method: "POST", headers }, (resp) => {
          const chunks: Buffer[] = [];
          resp.on("data", (d: Buffer) => chunks.push(d));
          resp.on("end", () =>
            done(undefined, {
              status: resp.statusCode ?? 0,
              text: Buffer.concat(chunks).toString("utf8"),
            })
          );
          resp.on("error", (e) => done(e));
        });
        req.on("error", (e) => done(e));
        const timer = setTimeout(() => {
          req.destroy();
          done(new Error(`API 请求超过 ${Math.round(timeoutMs / 1000)} 秒超时。`));
        }, timeoutMs);
        req.end(bodyStr);
      });

      if (res.status < 200 || res.status >= 300) {
        throw new Error(`HTTP ${res.status}：${res.text.slice(0, 240)}`);
      }
      const parsed = JSON.parse(res.text) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      };
      const content = parsed.choices?.[0]?.message?.content;
      const text =
        typeof content === "string"
          ? content.trim()
          : Array.isArray(content)
            ? content
                .map((p) => (p && typeof p === "object" && "text" in p ? String((p as { text: unknown }).text) : ""))
                .join("\n")
                .trim()
            : "";
      if (!text) throw new Error("模型返回为空。");
      return text;
    }

    // Local CLI
    const cmd = profile.cliCommand.trim();
    if (!cmd) throw new Error(`预设「${profile.name}」未填写 CLI 命令。`);
    const args: string[] = [];
    const argRe = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let am: RegExpExecArray | null;
    while ((am = argRe.exec(profile.cliArgs)) !== null) {
      args.push(am[1] ?? am[2] ?? am[3]);
    }
    const cwd =
      this.app.vault.adapter instanceof FileSystemAdapter
        ? this.app.vault.adapter.getBasePath()
        : process.cwd();

    return new Promise<string>((resolve, reject) => {
      let settled = false;
      const child = spawn(cmd, args, {
        cwd,
        shell: process.platform === "win32",
        windowsHide: true,
      });
      const outChunks: Buffer[] = [];
      const errChunks: Buffer[] = [];
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill();
        reject(new Error(`本地 CLI 执行超时。`));
      }, timeoutMs);
      child.stdout?.on("data", (d: Buffer) => outChunks.push(d));
      child.stderr?.on("data", (d: Buffer) => errChunks.push(d));
      child.on("error", (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(e);
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const out = Buffer.concat(outChunks).toString("utf8").trim();
        const err = Buffer.concat(errChunks).toString("utf8").trim();
        if (code !== 0) reject(new Error(`CLI 退出码 ${code}：${(err || out).slice(0, 240)}`));
        else resolve(out);
      });
      child.stdin?.write(`${systemPrompt}\n\n---\n\n${userText}\n`, "utf8");
      child.stdin?.end();
    });
  }
}

function formatGlossaryForPrompt(glossary: GlossaryEntry[]): string {
  const valid = glossary.filter((g) => g.source.trim() && g.target.trim());
  if (valid.length === 0) return "";
  const pairs = valid.slice(0, 40).map((g) => `- ${g.source.trim()} => ${g.target.trim()}`);
  return `专业术语对照表（命中时必须采用以下译法）：\n${pairs.join("\n")}`;
}
