// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { App, FileSystemAdapter, TFile } from "obsidian";
import * as http from "node:http";
import * as https from "node:https";
import { spawn } from "node:child_process";
import { categoryToLabel, sanitizeReplyMarkdown } from "./parser";
import {
  AnnotationThread,
  ApiProfile,
  CollabAnnotationsSettings,
  LiveStreamState,
  LiveToolStep,
} from "./types";
import {
  buildEnrichedLocalContext,
  executeWebSearch,
  readVaultNoteSlice,
  searchVaultNotes,
} from "./vault-web-tools";

interface StreamedCallResult {
  content: string;
  reasoning: string;
  toolCalls: Array<{ id: string; name: string; arguments: string }>;
  finishReason: string;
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
    throw new Error("接口地址格式无效，请填写完整 URL（例如 https://api.deepseek.com/v1）。");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("接口地址必须以 http:// 或 https:// 开头。");
  }
  const cleanPath = url.pathname.replace(/\/+$/, "");
  url.pathname = cleanPath.endsWith("/chat/completions")
    ? cleanPath
    : `${cleanPath || "/v1"}/chat/completions`;
  return url.toString();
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
    return `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Low-level SSE streaming request to an OpenAI-compatible /chat/completions endpoint.
 * Supports incremental reasoning_content, inline <think> tags, delta.content, tool_calls, and abort!
 */
function streamOpenAiChatTurn(
  endpoint: string,
  headers: Record<string, string>,
  payloadObj: Record<string, unknown>,
  timeoutMs: number,
  signal: AbortSignal,
  onChunk: (delta: { content?: string; reasoning?: string }) => void
): Promise<StreamedCallResult> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("ABORTED"));
      return;
    }

    const url = new URL(endpoint);
    const reqFn = url.protocol === "https:" ? https.request : http.request;
    const bodyStr = JSON.stringify(payloadObj);

    let settled = false;
    let contentAcc = "";
    let reasoningAcc = "";
    let finishReason = "";
    let insideThinkTag = false;
    const toolMap = new Map<number, { id: string; name: string; arguments: string }>();
    let sseBuffer = "";

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      if (err) {
        reject(err);
      } else {
        const toolCalls = Array.from(toolMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([, v]) => v)
          .filter((v) => v.name);
        resolve({
          content: contentAcc,
          reasoning: reasoningAcc,
          toolCalls,
          finishReason,
        });
      }
    };

    const routeTextChunk = (rawChunk: string) => {
      let remaining = rawChunk;
      while (remaining.length > 0) {
        if (!insideThinkTag) {
          const openIdx = remaining.indexOf("<think>");
          if (openIdx >= 0) {
            const before = remaining.slice(0, openIdx);
            if (before) {
              contentAcc += before;
              onChunk({ content: before });
            }
            insideThinkTag = true;
            remaining = remaining.slice(openIdx + 7);
          } else {
            contentAcc += remaining;
            onChunk({ content: remaining });
            remaining = "";
          }
        } else {
          const closeIdx = remaining.indexOf("</think>");
          if (closeIdx >= 0) {
            const inside = remaining.slice(0, closeIdx);
            if (inside) {
              reasoningAcc += inside;
              onChunk({ reasoning: inside });
            }
            insideThinkTag = false;
            remaining = remaining.slice(closeIdx + 8);
          } else {
            reasoningAcc += remaining;
            onChunk({ reasoning: remaining });
            remaining = "";
          }
        }
      }
    };

    const processSseLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) return;
      const dataPart = trimmed.slice(5).trim();
      if (dataPart === "[DONE]") return;

      let parsed: {
        choices?: Array<{
          finish_reason?: string | null;
          delta?: {
            content?: string | null;
            reasoning_content?: string | null;
            reasoning?: string | null;
            tool_calls?: Array<{
              index?: number;
              id?: string;
              function?: { name?: string; arguments?: string };
            }>;
          };
        }>;
      };
      try {
        parsed = JSON.parse(dataPart);
      } catch {
        return;
      }

      const choice = parsed.choices?.[0];
      if (!choice) return;
      if (choice.finish_reason) finishReason = choice.finish_reason;
      const delta = choice.delta;
      if (!delta) return;

      const reasonChunk = delta.reasoning_content ?? delta.reasoning;
      if (typeof reasonChunk === "string" && reasonChunk.length > 0) {
        reasoningAcc += reasonChunk;
        onChunk({ reasoning: reasonChunk });
      }

      if (typeof delta.content === "string" && delta.content.length > 0) {
        routeTextChunk(delta.content);
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index ?? 0;
          const existing = toolMap.get(idx) ?? {
            id: tc.id ?? `call_${idx}_${Date.now()}`,
            name: "",
            arguments: "",
          };
          if (tc.id) existing.id = tc.id;
          if (tc.function?.name) existing.name += tc.function.name;
          if (tc.function?.arguments) existing.arguments += tc.function.arguments;
          toolMap.set(idx, existing);
        }
      }
    };

    const req = reqFn(
      url,
      {
        method: "POST",
        headers: {
          ...headers,
          "Content-Length": String(Buffer.byteLength(bodyStr)),
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentType = String(res.headers["content-type"] ?? "").toLowerCase();

        if (status < 200 || status >= 300) {
          const errChunks: Buffer[] = [];
          res.on("data", (d: Buffer) => errChunks.push(d));
          res.on("end", () => {
            const msg = Buffer.concat(errChunks).toString("utf8").slice(0, 320);
            const err = new Error(`HTTP ${status}：${msg || "接口请求失败"}`);
            (err as Error & { status?: number; rawBody?: string }).status = status;
            (err as Error & { status?: number; rawBody?: string }).rawBody = msg;
            finish(err);
          });
          return;
        }

        // Handle providers that ignore stream:true and return plain application/json
        if (contentType.includes("application/json")) {
          const jsonChunks: Buffer[] = [];
          res.on("data", (d: Buffer) => jsonChunks.push(d));
          res.on("end", () => {
            try {
              const obj = JSON.parse(Buffer.concat(jsonChunks).toString("utf8")) as {
                choices?: Array<{
                  finish_reason?: string;
                  message?: {
                    content?: string;
                    reasoning_content?: string;
                    tool_calls?: Array<{ id: string; function?: { name?: string; arguments?: string } }>;
                  };
                }>;
              };
              const ch = obj.choices?.[0];
              if (ch?.finish_reason) finishReason = ch.finish_reason;
              if (ch?.message?.reasoning_content) {
                reasoningAcc += ch.message.reasoning_content;
                onChunk({ reasoning: ch.message.reasoning_content });
              }
              if (typeof ch?.message?.content === "string") {
                routeTextChunk(ch.message.content);
              }
              if (Array.isArray(ch?.message?.tool_calls)) {
                ch.message.tool_calls.forEach((tc, i) => {
                  toolMap.set(i, {
                    id: tc.id || `call_${i}`,
                    name: tc.function?.name ?? "",
                    arguments: tc.function?.arguments ?? "{}",
                  });
                });
              }
              finish();
            } catch {
              finish(new Error("接口返回 JSON 解析失败。"));
            }
          });
          return;
        }

        const decoder = new TextDecoder("utf-8");
        res.on("data", (chunk: Buffer) => {
          sseBuffer += decoder.decode(chunk, { stream: true });
          const lines = sseBuffer.split(/\r?\n/);
          sseBuffer = lines.pop() ?? "";
          for (const ln of lines) processSseLine(ln);
        });
        res.on("end", () => {
          sseBuffer += decoder.decode();
          if (sseBuffer.trim()) processSseLine(sseBuffer);
          finish();
        });
        res.on("error", () => finish(new Error("流式响应读取中断。")));
      }
    );

    const onAbort = () => {
      req.destroy();
      finish(new Error("ABORTED"));
    };
    signal.addEventListener("abort", onAbort, { once: true });

    req.on("error", (err: NodeJS.ErrnoException) => {
      if (signal.aborted) {
        finish(new Error("ABORTED"));
        return;
      }
      if (err.code === "ECONNREFUSED") {
        finish(new Error("连接被拒绝，请检查接口地址与端口。"));
      } else if (err.code === "ENOTFOUND") {
        finish(new Error("找不到接口域名，请检查网络或地址拼写。"));
      } else {
        finish(new Error(`网络错误：${err.message}`));
      }
    });

    const timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`请求超过 ${Math.round(timeoutMs / 1000)} 秒超时。`));
    }, timeoutMs);

    req.end(bodyStr);
  });
}

function buildToolDefinitions(allowVault: boolean, allowWeb: boolean): unknown[] {
  const tools: unknown[] = [];
  if (allowVault) {
    tools.push(
      {
        type: "function",
        function: {
          name: "search_vault",
          description:
            "按关键词检索本地 Obsidian 知识库，返回最相关笔记路径、行号与片段。用于查找跨笔记定义、前置概念或相关文献卡片。",
          parameters: {
            type: "object",
            properties: {
              query: { type: "string", description: "检索关键词（中英文皆可）" },
              limit: { type: "number", description: "返回条数，默认 5，最多 6" },
            },
            required: ["query"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "read_note",
          description:
            "读取指定知识库 Markdown 笔记的局部行区间（每次最多 80 行），用于精准核对定义、公式推导或原文证据。",
          parameters: {
            type: "object",
            properties: {
              path: { type: "string", description: "笔记路径或文件名（来自 search_vault 或双链）" },
              start_line: { type: "number", description: "起始行号（从 1 开始）" },
              end_line: { type: "number", description: "结束行号（建议跨度 <= 60 行）" },
            },
            required: ["path"],
          },
        },
      }
    );
  }
  if (allowWeb) {
    tools.push({
      type: "function",
      function: {
        name: "search_web",
        description:
          "联网检索公开学术文献（OpenAlex）、百科（Wikipedia）或实时网页信息。用于查证知识库外的新概念、论文结论或最新事实。",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "简洁精准的搜索词" },
          },
          required: ["query"],
        },
      },
    });
  }
  return tools;
}

/**
 * Execute a non-streaming prompt with a configured ApiProfile (used by scholar-library shared API).
 */
export async function executePromptWithProfile(
  app: App,
  profile: ApiProfile,
  systemPrompt: string,
  userText: string,
  imageDataUrl?: string | null
): Promise<string> {
  const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1000;
  const controller = new AbortController();

  if (profile.mode === "openai-api") {
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) throw new Error(`预设「${profile.name}」未填写模型 ID。`);

    const userContent: unknown =
      imageDataUrl && profile.sendImages
        ? [
            { type: "text", text: userText },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ]
        : userText;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json",
    };
    if (profile.apiKey.trim()) headers.Authorization = `Bearer ${profile.apiKey.trim()}`;

    const res = await streamOpenAiChatTurn(
      endpoint,
      headers,
      {
        model: profile.model.trim(),
        stream: true,
        messages: [
          { role: "system", content: systemPrompt.trim() },
          { role: "user", content: userContent },
        ],
      },
      timeoutMs,
      controller.signal,
      () => {}
    );
    const clean = sanitizeReplyMarkdown(res.content);
    if (!clean) throw new Error("模型未返回有效文本回复。");
    return clean;
  }

  const out = await streamLocalCli(
    profile.cliCommand.trim(),
    parseCommandArgs(profile.cliArgs),
    `${systemPrompt.trim()}\n\n---\n\n${userText}\n`,
    getVaultBasePath(app),
    timeoutMs,
    controller.signal,
    () => {}
  );
  const clean = sanitizeReplyMarkdown(out);
  if (!clean) throw new Error("本地 CLI 返回为空。");
  return clean;
}

function streamLocalCli(
  command: string,
  args: string[],
  stdinText: string,
  cwd: string,
  timeoutMs: number,
  signal: AbortSignal,
  onChunk: (text: string) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!command) {
      reject(new Error("未填写本地 CLI 命令。"));
      return;
    }
    if (signal.aborted) {
      reject(new Error("ABORTED"));
      return;
    }
    let settled = false;
    const child = spawn(command, args, {
      cwd,
      shell: process.platform === "win32",
      windowsHide: true,
      env: {
        ...process.env,
        NO_COLOR: "1",
        FORCE_COLOR: "0",
        PYTHONIOENCODING: "utf-8",
      },
    });

    let stdoutAcc = "";
    const stderrChunks: Buffer[] = [];

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      if (err) reject(err);
      else resolve(stdoutAcc.trim());
    };

    const onAbort = () => {
      child.kill();
      finish(new Error("ABORTED"));
    };
    signal.addEventListener("abort", onAbort, { once: true });

    const timer = setTimeout(() => {
      child.kill();
      finish(new Error(`本地 CLI 执行超过 ${Math.round(timeoutMs / 1000)} 秒超时。`));
    }, timeoutMs);

    const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "");
    const decoder = new TextDecoder("utf-8");
    child.stdout?.on("data", (d: Buffer) => {
      const txt = stripAnsi(decoder.decode(d, { stream: true }));
      if (txt) {
        stdoutAcc += txt;
        onChunk(txt);
      }
    });
    child.stderr?.on("data", (d: Buffer) => stderrChunks.push(d));
    child.on("error", (err) => finish(new Error(`启动本地 CLI 失败（${command}）：${err.message}`)));
    child.on("close", (code) => {
      const rem = stripAnsi(decoder.decode());
      if (rem) {
        stdoutAcc += rem;
        onChunk(rem);
      }
      if (signal.aborted) {
        finish(new Error("ABORTED"));
        return;
      }
      if (code !== 0) {
        const errOut = Buffer.concat(stderrChunks).toString("utf8").trim();
        finish(new Error(`本地 CLI 退出码 ${code}：${(errOut || stdoutAcc).slice(0, 280)}`));
        return;
      }
      finish();
    });

    try {
      child.stdin?.write(stdinText, "utf8");
      child.stdin?.end();
    } catch {
      // ignore closed stdin
    }
  });
}

export interface StreamReplyOptions {
  profileId?: string;
  extraContext?: string;
  allowVaultTool?: boolean;
  allowWebTool?: boolean;
  onUpdate: (state: LiveStreamState) => void;
}

/**
 * Full real-time streaming conversational Agent runner:
 * - Enriches local context (heading breadcrumb + surrounding lines + [[linked notes]] summaries)
 * - Runs autonomous OpenAI Tool Calling loop (search_vault / read_note / search_web, max N rounds)
 * - Gracefully falls back to pre-retrieval streaming if model rejects `tools`
 * - Streams reasoning & answer tokens live to UI with instant Abort support
 */
export async function streamBuiltinAgentReply(
  app: App,
  settings: CollabAnnotationsSettings,
  thread: AnnotationThread,
  opts: StreamReplyOptions
): Promise<{
  finalMarkdown: string;
  state: LiveStreamState;
}> {
  const profile = resolveActiveProfile(settings, opts.profileId);
  if (!profile) {
    throw new Error(
      "尚未配置模型预设。请打开插件设置添加 DeepSeek / Gemini / OpenAI 等兼容 API 或本地 CLI。"
    );
  }

  const controller = new AbortController();
  const startedAt = Date.now();
  const sourcesSet = new Set<string>();

  const state: LiveStreamState = {
    threadId: thread.id,
    profileName: profile.name,
    status: "thinking",
    startedAt,
    toolSteps: [],
    reasoning: "",
    content: "",
    sources: [],
    abort: () => controller.abort(),
  };

  let lastEmit = 0;
  const emit = (force = false) => {
    const now = Date.now();
    if (!force && now - lastEmit < 55) return;
    lastEmit = now;
    state.sources = Array.from(sourcesSet);
    state.durationSec = Number(((now - startedAt) / 1000).toFixed(1));
    opts.onUpdate({ ...state, toolSteps: state.toolSteps.map((s) => ({ ...s })) });
  };

  emit(true);

  // 1. Assemble enriched context + linked card summaries
  let docContext = opts.extraContext?.trim() ?? "";
  if (!docContext) {
    const enriched = await buildEnrichedLocalContext(
      app,
      thread.filePath,
      thread.startLine,
      thread.endLine,
      settings.contextLinesRadius
    );
    docContext = enriched.contextText;
    enriched.linkedSources.forEach((s) => sourcesSet.add(s));
  }

  const historyLines = thread.replies.map((r) => {
    const ts = r.timestamp ? ` (${r.timestamp})` : "";
    return `- ${r.author}${ts}：${r.body}`;
  });

  const sections: string[] = [
    `【来源文件】${thread.filePath}`,
    `【批注分类】${categoryToLabel(thread.category)}（${thread.targetKind === "pdf" ? "PDF" : "Markdown"}）`,
  ];
  if (thread.sourceTag) sections.push(`【批注来源】${thread.sourceTag}`);
  if (thread.pdfAnchor) {
    sections.push(`【PDF 定位】${thread.pdfAnchor.pdfPath} 第 ${thread.pdfAnchor.page} 页`);
  }
  if (thread.imagePath) sections.push(`【框选截图】${thread.imagePath}`);
  if (thread.quote) sections.push(`【选中原文】\n${thread.quote}`);
  if (docContext) sections.push(docContext);
  sections.push(`【当前对话记录】\n${historyLines.join("\n")}`);
  sections.push("请直接针对最新提问回复（不要重复 Callout 头部或作者前缀）。");

  const baseUserText = sections.join("\n\n");
  const timeoutMs = Math.max(15, profile.timeoutSeconds || 90) * 1000;

  try {
    // Path A: Local CLI streaming
    if (profile.mode === "local-cli") {
      const fullStdin = `${settings.agentSystemPrompt.trim()}\n\n---\n\n${baseUserText}\n`;
      const rawOut = await streamLocalCli(
        profile.cliCommand.trim(),
        parseCommandArgs(profile.cliArgs),
        fullStdin,
        getVaultBasePath(app),
        timeoutMs,
        controller.signal,
        (chunk) => {
          state.status = "streaming";
          state.content += chunk;
          emit(false);
        }
      );
      state.content = sanitizeReplyMarkdown(rawOut);
      state.status = "done";
      emit(true);
      return {
        finalMarkdown: attachSourcesTail(state.content, state.sources, settings.appendSourcesLine),
        state,
      };
    }

    // Path B: OpenAI-Compatible SSE Streaming + Autonomous Tool Calling
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) throw new Error(`预设「${profile.name}」未填写模型 ID。`);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json",
    };
    if (profile.apiKey.trim()) headers.Authorization = `Bearer ${profile.apiKey.trim()}`;

    let imageDataUrl: string | null = null;
    if (thread.imagePath && profile.sendImages) {
      imageDataUrl = await readImageAsDataUrl(app, thread.imagePath);
    }

    const userMessageContent: unknown = imageDataUrl
      ? [
          { type: "text", text: baseUserText },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ]
      : baseUserText;

    const allowVault = opts.allowVaultTool ?? settings.enableVaultSearchTool;
    const allowWeb = opts.allowWebTool ?? settings.enableWebSearchTool;
    const tools = buildToolDefinitions(allowVault, allowWeb);
    const maxRounds = Math.max(1, Math.min(settings.maxToolRounds || 3, 5));

    const messages: Array<Record<string, unknown>> = [
      { role: "system", content: settings.agentSystemPrompt.trim() },
      { role: "user", content: userMessageContent },
    ];

    let toolsSupported = tools.length > 0;
    let finalAnswerText = "";

    for (let round = 0; round <= maxRounds; round++) {
      const payload: Record<string, unknown> = {
        model: profile.model.trim(),
        stream: true,
        messages,
      };
      if (toolsSupported && round < maxRounds) {
        payload.tools = tools;
        payload.tool_choice = "auto";
      }

      let turnRes: StreamedCallResult;
      try {
        turnRes = await streamOpenAiChatTurn(
          endpoint,
          headers,
          payload,
          timeoutMs,
          controller.signal,
          (delta) => {
            if (delta.reasoning) {
              state.reasoning += delta.reasoning;
              if (state.status !== "streaming") state.status = "thinking";
              emit(false);
            }
            if (delta.content) {
              state.status = "streaming";
              state.content += delta.content;
              emit(false);
            }
          }
        );
      } catch (err) {
        const status = (err as Error & { status?: number; rawBody?: string }).status;
        const rawBody = (err as Error & { rawBody?: string }).rawBody ?? "";
        // Graceful fallback if provider/model does not support `tools` (e.g. deepseek-reasoner / local LLM)
        if (
          toolsSupported &&
          round === 0 &&
          (status === 400 || status === 422) &&
          /tool|function|unsupported|not support/i.test(rawBody)
        ) {
          toolsSupported = false;
          // Run 1 lightweight local pre-retrieval so user still gets Vault Search even without tool calling
          const latestQ = thread.replies[thread.replies.length - 1]?.body ?? thread.quote;
          if (allowVault && latestQ) {
            const step: LiveToolStep = {
              id: `step-pre-${Date.now()}`,
              tool: "search_vault",
              query: latestQ.slice(0, 40),
              status: "running",
            };
            state.toolSteps.push(step);
            emit(true);
            const preHits = await searchVaultNotes(app, `${thread.quote} ${latestQ}`, 3, thread.filePath);
            step.status = "done";
            step.summary = `命中 ${preHits.length} 篇`;
            preHits.forEach((h) => sourcesSet.add(`[[${h.basename}]]`));
            emit(true);
            if (preHits.length > 0) {
              messages.push({
                role: "system",
                content:
                  "【自动预检索到的知识库相关片段】\n" +
                  preHits.map((h) => `- [[${h.basename}]] (L${h.line}): ${h.snippet}`).join("\n"),
              });
            }
          }
          continue;
        }
        throw err;
      }

      if (turnRes.toolCalls.length === 0) {
        finalAnswerText = turnRes.content;
        break;
      }

      // Append assistant message with tool_calls
      messages.push({
        role: "assistant",
        content: turnRes.content || null,
        tool_calls: turnRes.toolCalls.map((tc) => ({
          id: tc.id,
          type: "function",
          function: { name: tc.name, arguments: tc.arguments || "{}" },
        })),
      });

      // Reset streamed visible content if model emitted brief preamble before tool call
      if (turnRes.content.trim().length < 40) {
        state.content = "";
      }

      // Execute tool calls cleanly and report live step status
      for (const tc of turnRes.toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = JSON.parse(tc.arguments || "{}");
        } catch {
          parsedArgs = {};
        }

        const toolName = tc.name as LiveToolStep["tool"];
        const queryLabel =
          toolName === "read_note"
            ? String(parsedArgs.path ?? "")
            : String(parsedArgs.query ?? "");

        const step: LiveToolStep = {
          id: tc.id,
          tool:
            toolName === "read_note" || toolName === "search_web" ? toolName : "search_vault",
          query: queryLabel.slice(0, 48),
          status: "running",
        };
        state.toolSteps.push(step);
        state.status = "thinking";
        emit(true);

        let toolOutput = "";
        try {
          if (tc.name === "search_vault") {
            const hits = await searchVaultNotes(
              app,
              String(parsedArgs.query ?? ""),
              Number(parsedArgs.limit ?? 5),
              thread.filePath
            );
            hits.forEach((h) => sourcesSet.add(`[[${h.basename}]]`));
            step.status = "done";
            step.summary = hits.length > 0 ? `命中 ${hits.length} 篇` : "无直接命中";
            toolOutput =
              hits.length === 0
                ? "未在本地知识库找到直接匹配结果。"
                : hits
                    .map((h) => `- 路径: ${h.path} (第 ${h.line} 行)\n  片段: ${h.snippet}`)
                    .join("\n");
          } else if (tc.name === "read_note") {
            const slice = await readVaultNoteSlice(
              app,
              String(parsedArgs.path ?? ""),
              Number(parsedArgs.start_line ?? 1),
              Number(parsedArgs.end_line ?? 60)
            );
            if (slice) {
              sourcesSet.add(`[[${slice.basename}]]`);
              step.status = "done";
              step.summary = `已读 ${slice.basename}`;
              toolOutput = slice.text;
            } else {
              step.status = "done";
              step.summary = "未找到文件";
              toolOutput = "找不到指定笔记路径。";
            }
          } else if (tc.name === "search_web") {
            const webHits = await executeWebSearch(String(parsedArgs.query ?? ""), settings);
            webHits.slice(0, 3).forEach((w) => {
              const safeUrl = w.url.trim().replace(/\s+/g, "%20");
              const safeTitle = w.title.replace(/[\[\]*\r\n]+/g, " ").trim().slice(0, 32) || "参考网页";
              if (safeUrl) sourcesSet.add(`[${safeTitle}](${safeUrl})`);
            });
            step.status = "done";
            step.summary = webHits.length > 0 ? `获取 ${webHits.length} 条结果` : "无结果";
            toolOutput =
              webHits.length === 0
                ? "联网检索未返回有效结果，请说明信息边界。"
                : webHits
                    .map((w) => `- [${w.source}] ${w.title}\n  URL: ${w.url}\n  摘要: ${w.snippet}`)
                    .join("\n");
          } else {
            step.status = "error";
            step.summary = "未知工具";
            toolOutput = `未知工具：${tc.name}`;
          }
        } catch (toolErr) {
          step.status = "error";
          step.summary = "调用失败";
          toolOutput = `工具调用失败：${toolErr instanceof Error ? toolErr.message : String(toolErr)}`;
        }

        emit(true);
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: toolOutput,
        });
      }
    }

    const cleanBody = sanitizeReplyMarkdown(finalAnswerText || state.content);
    if (!cleanBody) {
      throw new Error("模型未返回有效文本内容。");
    }

    state.content = cleanBody;
    state.status = "done";
    emit(true);

    return {
      finalMarkdown: attachSourcesTail(cleanBody, state.sources, settings.appendSourcesLine),
      state,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "ABORTED") {
      state.status = "aborted";
      emit(true);
      const partial = sanitizeReplyMarkdown(state.content);
      return {
        finalMarkdown: partial ? attachSourcesTail(`${partial}\n\n*（已手动中止生成）*`, state.sources, settings.appendSourcesLine) : "",
        state,
      };
    }
    state.status = "error";
    state.error = err instanceof Error ? err.message : String(err);
    emit(true);
    throw err;
  }
}

function attachSourcesTail(body: string, sources: string[], enabled: boolean): string {
  if (!enabled || sources.length === 0) return body;
  const unique = Array.from(new Set(sources)).slice(0, 5);
  return `${body}\n\n*参考来源：${unique.join(" · ")}*`;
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
    "请用一句话回复：流式连接正常，并附带公式 $v \\in \\mathbb{R}^2$。",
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
