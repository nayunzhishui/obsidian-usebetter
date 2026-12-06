// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { App, FileSystemAdapter, TFile } from "obsidian";
import * as http from "node:http";
import * as https from "node:https";
import { spawn } from "node:child_process";
import { categoryToLabel, extractContextAroundThread, sanitizeReplyMarkdown } from "./parser";
import { AnnotationThread, ApiProfile, CollabAnnotationsSettings } from "./types";

interface BuiltinReplyResult {
  replyMarkdown: string;
  profileName: string;
}

export function resolveActiveProfile(
  settings: CollabAnnotationsSettings,
  preferredProfileId?: string
): ApiProfile | null {
  const list = settings.apiProfiles ?? [];
  if (list.length === 0) return null;
  if (preferredProfileId) {
    const exact = list.find((p) => p.id === preferredProfileId);
    if (exact) return exact;
  }
  const active = list.find((p) => p.id === settings.activeProfileId);
  return active ?? list[0] ?? null;
}

function normalizeChatCompletionsUrl(rawBaseUrl: string): string {
  const trimmed = rawBaseUrl.trim();
  if (!trimmed) {
    throw new Error("请先在模型预设中填写 OpenAI 兼容接口地址（Base URL）。");
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("接口地址格式无效，请填写完整 URL（例如 https://api.example.com/v1）。");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("接口地址必须以 http:// 或 https:// 开头。");
  }
  const cleanPath = url.pathname.replace(/\/+$/, "");
  if (cleanPath.endsWith("/chat/completions")) {
    url.pathname = cleanPath;
  } else {
    url.pathname = `${cleanPath || "/v1"}/chat/completions`;
  }
  return url.toString();
}

function httpPostJson(
  urlStr: string,
  headers: Record<string, string>,
  bodyStr: string,
  timeoutMs: number
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const reqFn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const finish = (err?: Error, res?: { status: number; text: string }) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (err) reject(err);
      else if (res) resolve(res);
    };

    const req = reqFn(
      url,
      {
        method: "POST",
        headers: {
          ...headers,
          "Content-Length": Buffer.byteLength(bodyStr),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let total = 0;
        res.on("data", (chunk: Buffer) => {
          total += chunk.length;
          if (total > 8 * 1024 * 1024) {
            req.destroy();
            res.destroy();
            finish(new Error("模型接口响应超过 8 MB，已中止接收。"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => {
          finish(undefined, {
            status: res.statusCode ?? 0,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
        res.on("error", () => finish(new Error("读取接口响应时连接中断。")));
      }
    );

    req.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "ECONNREFUSED") {
        finish(new Error("连接被拒绝，请检查本地或远程接口地址与端口。"));
      } else if (err.code === "ENOTFOUND") {
        finish(new Error("找不到接口域名，请检查网络与地址拼写。"));
      } else {
        finish(new Error(`网络请求失败：${err.message}`));
      }
    });

    timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`请求超过 ${Math.round(timeoutMs / 1000)} 秒超时，可在模型预设中调大超时时间。`));
    }, timeoutMs);

    req.end(bodyStr);
  });
}

function parseCommandArgs(raw: string): string[] {
  const args: string[] = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    args.push(m[1] ?? m[2] ?? m[3]);
  }
  return args;
}

function getVaultBasePath(app: App): string {
  const adapter = app.vault.adapter;
  if (adapter instanceof FileSystemAdapter) {
    return adapter.getBasePath();
  }
  return process.cwd();
}

async function readImageAsDataUrl(app: App, imagePath: string): Promise<string | null> {
  const clean = imagePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const file =
    app.vault.getAbstractFileByPath(clean) ??
    app.metadataCache.getFirstLinkpathDest(clean, "");
  if (!(file instanceof TFile)) return null;
  try {
    const buf = await app.vault.readBinary(file);
    const ext = file.extension.toLowerCase();
    const mime =
      ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "webp"
          ? "image/webp"
          : "image/png";
    const base64 = Buffer.from(buf).toString("base64");
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}

/**
 * Execute an arbitrary system+user prompt using a configured ApiProfile.
 * Exported and exposed via plugin.api so scholar-library can share API profiles seamlessly.
 */
export async function executePromptWithProfile(
  app: App,
  profile: ApiProfile,
  systemPrompt: string,
  userText: string,
  imageDataUrl?: string | null
): Promise<string> {
  const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1000;

  if (profile.mode === "openai-api") {
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) {
      throw new Error(`预设「${profile.name}」未填写模型 ID。`);
    }

    const userContent: unknown =
      imageDataUrl && profile.sendImages
        ? [
            { type: "text", text: userText },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ]
        : userText;

    const payload = JSON.stringify({
      model: profile.model.trim(),
      stream: false,
      messages: [
        { role: "system", content: systemPrompt.trim() },
        { role: "user", content: userContent },
      ],
    });

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (profile.apiKey.trim()) {
      headers.Authorization = `Bearer ${profile.apiKey.trim()}`;
    }

    const res = await httpPostJson(endpoint, headers, payload, timeoutMs);
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`HTTP ${res.status}：${res.text.slice(0, 260) || "接口调用失败"}`);
    }

    let parsed: { choices?: Array<{ message?: { content?: unknown } }> };
    try {
      parsed = JSON.parse(res.text);
    } catch {
      throw new Error("接口返回的不是合法 JSON，请检查 Base URL 是否正确。");
    }

    const msgContent = parsed.choices?.[0]?.message?.content;
    let replyText = "";
    if (typeof msgContent === "string") {
      replyText = msgContent;
    } else if (Array.isArray(msgContent)) {
      replyText = msgContent
        .filter((part): part is { type?: string; text?: string } => !!part && typeof part === "object")
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text ?? "")
        .join("\n");
    }

    const clean = sanitizeReplyMarkdown(replyText);
    if (!clean) {
      throw new Error("模型未返回有效文本回复，请检查模型配置。");
    }
    return clean;
  }

  const cmd = profile.cliCommand.trim();
  if (!cmd) {
    throw new Error(`预设「${profile.name}」未填写本地 CLI 命令。`);
  }
  const args = parseCommandArgs(profile.cliArgs);
  const fullStdin = `${systemPrompt.trim()}\n\n---\n\n${userText}\n`;
  const cwd = getVaultBasePath(app);

  const output = await runLocalCli(cmd, args, fullStdin, cwd, timeoutMs);
  const clean = sanitizeReplyMarkdown(output);
  if (!clean) {
    throw new Error("本地 CLI 命令返回空内容，请检查命令参数是否从 stdin 读取输入并输出到 stdout。");
  }
  return clean;
}

async function buildPromptPayload(
  app: App,
  settings: CollabAnnotationsSettings,
  profile: ApiProfile,
  thread: AnnotationThread,
  extraContext?: string
): Promise<{ userText: string; imageDataUrl: string | null }> {
  const file = app.vault.getAbstractFileByPath(thread.filePath);
  let docContext = extraContext?.trim() ?? "";

  if (!docContext && file instanceof TFile) {
    const full = await app.vault.cachedRead(file);
    docContext = extractContextAroundThread(full, thread, settings.contextLinesRadius);
  }

  const historyLines = thread.replies.map((r) => {
    const ts = r.timestamp ? ` (${r.timestamp})` : "";
    return `- ${r.author}${ts}：${r.body}`;
  });

  const sections: string[] = [
    `【来源文件】${thread.filePath}`,
    `【批注编号】${thread.id}`,
    `【批注分类】${categoryToLabel(thread.category)}`,
    `【批注类型】${thread.targetKind === "pdf" ? "PDF 文档批注" : "Markdown 笔记批注"}`,
  ];

  if (thread.sourceTag) {
    sections.push(`【批注来源】${thread.sourceTag}`);
  }
  if (thread.pdfAnchor) {
    sections.push(`【PDF 定位】${thread.pdfAnchor.pdfPath} 第 ${thread.pdfAnchor.page} 页`);
  }
  if (thread.imagePath) {
    sections.push(`【框选截图路径】${thread.imagePath}`);
  }
  if (thread.quote) {
    sections.push(`【选中原文】\n${thread.quote}`);
  }
  if (docContext) {
    sections.push(`【上下文片段】\n${docContext.slice(0, 5000)}`);
  }
  sections.push(`【已有批注对话】\n${historyLines.join("\n")}`);
  sections.push("请针对上述最新提问给出清晰、准确、基于证据的直接回复（仅输出回复正文）。");

  let imageDataUrl: string | null = null;
  if (thread.imagePath && profile.sendImages && profile.mode === "openai-api") {
    imageDataUrl = await readImageAsDataUrl(app, thread.imagePath);
  }

  return {
    userText: sections.join("\n\n"),
    imageDataUrl,
  };
}

export async function runBuiltinAgentReply(
  app: App,
  settings: CollabAnnotationsSettings,
  thread: AnnotationThread,
  preferredProfileId?: string,
  extraContext?: string
): Promise<BuiltinReplyResult> {
  const profile = resolveActiveProfile(settings, preferredProfileId);
  if (!profile) {
    throw new Error(
      "尚未配置任何内置模型预设。请前往插件设置添加 OpenAI 兼容 API 或本地 CLI 预设，或使用外部 Agent 读取待办索引回复。"
    );
  }

  const { userText, imageDataUrl } = await buildPromptPayload(
    app,
    settings,
    profile,
    thread,
    extraContext
  );

  const replyMarkdown = await executePromptWithProfile(
    app,
    profile,
    settings.agentSystemPrompt,
    userText,
    imageDataUrl
  );

  return {
    replyMarkdown,
    profileName: profile.name,
  };
}

function runLocalCli(
  command: string,
  args: string[],
  stdinText: string,
  cwd: string,
  timeoutMs: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const child = spawn(command, args, {
      cwd,
      shell: process.platform === "win32",
      windowsHide: true,
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`本地 CLI 执行超过 ${Math.round(timeoutMs / 1000)} 秒超时。`));
    }, timeoutMs);

    child.stdout?.on("data", (d: Buffer) => stdoutChunks.push(d));
    child.stderr?.on("data", (d: Buffer) => stderrChunks.push(d));

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`启动本地 CLI 失败（${command}）：${err.message}`));
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const out = Buffer.concat(stdoutChunks).toString("utf8").trim();
      const errOut = Buffer.concat(stderrChunks).toString("utf8").trim();
      if (code !== 0) {
        reject(new Error(`本地 CLI 退出码 ${code}：${(errOut || out).slice(0, 300)}`));
        return;
      }
      resolve(out);
    });

    try {
      child.stdin?.write(stdinText, "utf8");
      child.stdin?.end();
    } catch {
      // ignore closed pipe
    }
  });
}

export async function testApiProfileConnection(
  app: App,
  profile: ApiProfile,
  systemPrompt: string
): Promise<string> {
  return executePromptWithProfile(
    app,
    profile,
    systemPrompt,
    "请用一句话回复：测试连接成功，并附带公式 $v \\in \\mathbb{R}^2$。",
    null
  );
}

export function buildExternalAgentPrompt(
  settings: CollabAnnotationsSettings,
  threads: AnnotationThread[],
  scopeLabel: string
): string {
  const openList = threads.filter((t) => t.status === "open");
  const inboxPath = settings.inboxFilePath || "视图/批注待办索引.md";
  const lines: string[] = [
    `请先阅读知识库中的《模板与规范/批注与智能体协作协议.md》与《${inboxPath}》。`,
    `当前需要你审阅并回复【${scopeLabel}】中的 ${openList.length} 条待回复批注：`,
    "",
  ];

  for (const t of openList.slice(0, 20)) {
    const loc =
      t.targetKind === "pdf" && t.pdfAnchor
        ? `${t.filePath}（关联 PDF：${t.pdfAnchor.pdfPath} 第 ${t.pdfAnchor.page} 页${t.imagePath ? `，含截图 ${t.imagePath}` : ""}）`
        : `${t.filePath} 第 ${t.startLine + 1} 行`;
    const latest = t.replies[t.replies.length - 1]?.body.replace(/\s+/g, " ").slice(0, 120) ?? "";
    lines.push(`- 〔${t.id}〕 [${categoryToLabel(t.category)}] ${loc} ｜ 问题：${latest}`);
  }

  lines.push(
    "",
    "要求：",
    "1. 结合对应原文（及 PDF 原页/框选截图）实事求是、严谨作答，数学公式仅使用 `$...$` 和独立成行的 `$$...$$`；",
    "2. 直接原位编辑对应 `.md` 文件中的该 `> [!comment]` 块，在末尾按缩进追加 `- **Agent (YYYY-MM-DD HH:mm)**：回复内容`；",
    "3. 将该块首行状态由 `待回复` 更新为 `已回复`。"
  );

  return lines.join("\n");
}
