// Author: Antigravity | Date: 2026-12-07 | Tool created by Antigravity

import { App, TFile } from "obsidian";
import * as http from "node:http";
import * as https from "node:https";
import { CollabAnnotationsSettings } from "./types";

export interface VaultSearchHit {
  path: string;
  basename: string;
  score: number;
  line: number;
  snippet: string;
}

export interface WebSearchHit {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

/**
 * Tokenize mixed Chinese & English query into informative search terms (words + CJK bigrams).
 */
export function tokenizeSearchQuery(query: string): string[] {
  const clean = query.toLowerCase().trim();
  if (!clean) return [];
  const terms = new Set<string>();

  // Latin / numeric words (>= 2 chars)
  for (const m of clean.matchAll(/[a-z0-9][a-z0-9._+-]{1,}/g)) {
    terms.add(m[0]);
  }

  // Chinese runs -> exact short phrases + bigrams
  for (const m of clean.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
    const run = m[0];
    if (run.length <= 6) terms.add(run);
    for (let i = 0; i + 2 <= run.length; i++) {
      terms.add(run.slice(i, i + 2));
    }
  }

  return Array.from(terms).slice(0, 24);
}

/**
 * Fast token-thrifty Vault Search tool:
 * Stage 1 scores filenames, aliases, and headings via metadataCache (zero disk I/O);
 * Stage 2 reads top candidate files and extracts exact matching line snippets.
 */
export async function searchVaultNotes(
  app: App,
  query: string,
  limit = 5,
  excludePath = ""
): Promise<VaultSearchHit[]> {
  const terms = tokenizeSearchQuery(query);
  if (terms.length === 0) return [];

  const files = app.vault.getMarkdownFiles();
  const candidates: Array<{ file: TFile; metaScore: number }> = [];

  for (const file of files) {
    if (excludePath && file.path === excludePath) continue;
    const baseLower = file.basename.toLowerCase();
    const pathLower = file.path.toLowerCase();
    const cache = app.metadataCache.getFileCache(file);
    const aliases = Array.isArray(cache?.frontmatter?.aliases)
      ? (cache!.frontmatter!.aliases as unknown[]).map((a) => String(a).toLowerCase()).join(" ")
      : "";
    const headings = (cache?.headings ?? []).map((h) => h.heading.toLowerCase()).join(" ");

    let score = 0;
    for (const t of terms) {
      if (baseLower.includes(t)) score += 6;
      else if (aliases.includes(t)) score += 5;
      else if (headings.includes(t)) score += 3;
      else if (pathLower.includes(t)) score += 1;
    }
    candidates.push({ file, metaScore: score });
  }

  candidates.sort((a, b) => b.metaScore - a.metaScore);

  // Inspect top 24 metadata hits + up to 24 additional files if metadata hits are sparse
  const topPool = candidates.slice(0, 28);
  if (topPool.filter((c) => c.metaScore > 0).length < limit) {
    // Also sample broader files sequentially up to 60 total for full-text coverage
    const extra = candidates.slice(28, 70);
    topPool.push(...extra);
  }

  const hits: VaultSearchHit[] = [];

  for (const cand of topPool) {
    try {
      const content = await app.vault.cachedRead(cand.file);
      const lower = content.toLowerCase();
      let bodyScore = cand.metaScore;
      let matchedTermCount = 0;
      let bestPos = -1;

      for (const t of terms) {
        const pos = lower.indexOf(t);
        if (pos >= 0) {
          matchedTermCount++;
          bodyScore += 2;
          if (bestPos < 0) bestPos = pos;
        }
      }

      if (bodyScore <= 0 || matchedTermCount === 0) continue;

      let lineNo = 1;
      let snippet = "";
      if (bestPos >= 0) {
        lineNo = content.slice(0, bestPos).split("\n").length;
        const start = Math.max(0, bestPos - 70);
        const end = Math.min(content.length, bestPos + 150);
        snippet = content.slice(start, end).replace(/\s+/g, " ").trim();
      } else {
        snippet = content.slice(0, 180).replace(/\s+/g, " ").trim();
      }

      hits.push({
        path: cand.file.path,
        basename: cand.file.basename,
        score: bodyScore + matchedTermCount * 2,
        line: lineNo,
        snippet,
      });
    } catch {
      // skip unreadable file
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, Math.max(1, Math.min(limit, 8)));
}

/**
 * Bounded slice reader for a specific vault Markdown note (caps at 80 lines to protect token budget).
 */
export async function readVaultNoteSlice(
  app: App,
  pathOrLink: string,
  startLine = 1,
  endLine = 60
): Promise<{ path: string; basename: string; text: string } | null> {
  const clean = pathOrLink.trim().replace(/^\[\[|\]\]$/g, "").split("|")[0].split("#")[0].trim();
  if (!clean) return null;

  const target =
    app.vault.getAbstractFileByPath(clean) ??
    app.vault.getAbstractFileByPath(`${clean}.md`) ??
    app.metadataCache.getFirstLinkpathDest(clean, "");
  if (!(target instanceof TFile)) return null;

  const raw = await app.vault.cachedRead(target);
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const lo = Math.max(1, Math.min(startLine, lines.length));
  const hi = Math.max(lo, Math.min(endLine, lo + 79, lines.length));
  const slice = lines
    .slice(lo - 1, hi)
    .map((ln, idx) => `${lo + idx}: ${ln}`)
    .join("\n");

  return {
    path: target.path,
    basename: target.basename,
    text: `【笔记：${target.path}（第 ${lo}-${hi} / ${lines.length} 行）】\n${slice}`,
  };
}

/**
 * Build rich local context around an annotation:
 * 1) Heading hierarchy breadcrumb;
 * 2) Surrounding ±radius lines;
 * 3) Auto-expanded short summaries of up to 3 [[wikilinks]] appearing near the annotated line.
 */
export async function buildEnrichedLocalContext(
  app: App,
  filePath: string,
  startLine: number,
  endLine: number,
  radius: number
): Promise<{ contextText: string; linkedSources: string[] }> {
  const file = app.vault.getAbstractFileByPath(filePath);
  if (!(file instanceof TFile)) {
    return { contextText: "", linkedSources: [] };
  }

  const raw = await app.vault.cachedRead(file);
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  // 1. Heading breadcrumb above startLine
  const headingStack: Array<{ level: number; text: string }> = [];
  for (let i = 0; i < Math.min(startLine, lines.length); i++) {
    const m = lines[i].match(/^(#{1,6})\s+(.+)$/);
    if (!m) continue;
    const lvl = m[1].length;
    while (headingStack.length > 0 && headingStack[headingStack.length - 1].level >= lvl) {
      headingStack.pop();
    }
    headingStack.push({ level: lvl, text: m[2].trim() });
  }
  const breadcrumb = headingStack.map((h) => h.text).join(" > ");

  // 2. Surrounding lines
  const lo = Math.max(0, startLine - radius);
  const hi = Math.min(lines.length - 1, endLine + Math.floor(radius / 2));
  const excerpt = lines
    .slice(lo, hi + 1)
    .map((ln, idx) => `${lo + idx + 1}: ${ln}`)
    .join("\n");

  // 3. Auto-follow up to 3 wikilinks near the annotated lines (±5 lines)
  const nearText = lines
    .slice(Math.max(0, startLine - 5), Math.min(lines.length, endLine + 3))
    .join("\n");
  const linkTargets = new Set<string>();
  for (const m of nearText.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)) {
    const target = m[1].trim();
    if (target && !target.toLowerCase().endsWith(".pdf") && !target.toLowerCase().endsWith(".png")) {
      linkTargets.add(target);
    }
    if (linkTargets.size >= 3) break;
  }

  const linkedExcerpts: string[] = [];
  const linkedSources: string[] = [];
  for (const targetName of linkTargets) {
    const dest = app.metadataCache.getFirstLinkpathDest(targetName, filePath);
    if (!(dest instanceof TFile) || dest.path === filePath || dest.extension.toLowerCase() !== "md") {
      continue;
    }
    try {
      const destRaw = await app.vault.cachedRead(dest);
      // Strip YAML frontmatter to get crisp intuition/summary intro
      const body = destRaw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
      const preview = body.slice(0, 380).replace(/\r?\n{2,}/g, "\n");
      if (preview) {
        linkedExcerpts.push(`- [[${dest.basename}]]：\n  ${preview.replace(/\n/g, "\n  ")}`);
        linkedSources.push(`[[${dest.basename}]]`);
      }
    } catch {
      // skip
    }
  }

  const parts: string[] = [];
  if (breadcrumb) parts.push(`【所属章节路径】${breadcrumb}`);
  parts.push(`【原文上下文片段】\n${excerpt.slice(0, 4200)}`);
  if (linkedExcerpts.length > 0) {
    parts.push(`【邻近双链关联卡片摘要】\n${linkedExcerpts.join("\n")}`);
  }

  return {
    contextText: parts.join("\n\n"),
    linkedSources,
  };
}

function httpRequestJson(
  urlStr: string,
  method: "GET" | "POST",
  headers: Record<string, string>,
  bodyStr?: string,
  timeoutMs = 12000
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const fn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    const done = (err?: Error, val?: { status: number; text: string }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else if (val) resolve(val);
    };

    const reqHeaders: Record<string, string> = {
      "User-Agent": "Obsidian-Collab-Annotations/2.1",
      ...headers,
    };
    if (bodyStr !== undefined) {
      reqHeaders["Content-Length"] = String(Buffer.byteLength(bodyStr));
    }

    const req = fn(url, { method, headers: reqHeaders }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (d: Buffer) => chunks.push(d));
      res.on("end", () =>
        done(undefined, { status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") })
      );
      res.on("error", (e) => done(e));
    });
    req.on("error", (e) => done(e));
    const timer = setTimeout(() => {
      req.destroy();
      done(new Error(`联网搜索超时（${url.hostname}）`));
    }, timeoutMs);
    req.end(bodyStr);
  });
}

/**
 * Unified Web Search tool supporting:
 * - Tavily API (1,000 free/mo, LLM-optimized JSON)
 * - Bocha AI Search API (strong Chinese & English web search)
 * - Free keyless composite fallback (Wikipedia + OpenAlex academic papers + DuckDuckGo Instant Answer)
 */
export async function executeWebSearch(
  query: string,
  settings: Pick<CollabAnnotationsSettings, "webSearchProvider" | "webSearchApiKey">
): Promise<WebSearchHit[]> {
  const q = query.trim();
  if (!q) return [];

  const provider = settings.webSearchProvider;
  const apiKey = settings.webSearchApiKey.trim();

  // 1. Tavily Search API
  if (provider === "tavily" && apiKey) {
    const payload = JSON.stringify({
      api_key: apiKey,
      query: q,
      search_depth: "basic",
      max_results: 5,
      include_answer: false,
    });
    const res = await httpRequestJson(
      "https://api.tavily.com/search",
      "POST",
      { "Content-Type": "application/json" },
      payload,
      12000
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text) as {
        results?: Array<{ title?: string; url?: string; content?: string }>;
      };
      return (json.results ?? []).slice(0, 5).map((r) => ({
        title: r.title ?? "Web Result",
        url: r.url ?? "",
        snippet: (r.content ?? "").slice(0, 320),
        source: "Tavily",
      }));
    }
  }

  // 2. Bocha (博查) Web Search API
  if (provider === "bocha" && apiKey) {
    const payload = JSON.stringify({
      query: q,
      summary: true,
      count: 5,
    });
    const res = await httpRequestJson(
      "https://api.bochaai.com/v1/web-search",
      "POST",
      {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      payload,
      12000
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text) as {
        data?: { webPages?: { value?: Array<{ name?: string; url?: string; snippet?: string; summary?: string }> } };
      };
      const items = json.data?.webPages?.value ?? [];
      return items.slice(0, 5).map((r) => ({
        title: r.name ?? "网页结果",
        url: r.url ?? "",
        snippet: (r.summary || r.snippet || "").slice(0, 320),
        source: "博查",
      }));
    }
  }

  // 3. Free keyless composite search: Wikipedia + OpenAlex Academic + DuckDuckGo Instant Answer
  const hits: WebSearchHit[] = [];
  const isCjk = /[\u4e00-\u9fff]/.test(q);
  const wikiHost = isCjk ? "zh.wikipedia.org" : "en.wikipedia.org";

  const tasks = await Promise.allSettled([
    // Wikipedia opensearch + extracts
    httpRequestJson(
      `https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        q
      )}&srlimit=3&utf8=1&format=json`,
      "GET",
      { Accept: "application/json" },
      undefined,
      8000
    ),
    // OpenAlex academic works
    httpRequestJson(
      `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=3`,
      "GET",
      { Accept: "application/json" },
      undefined,
      8000
    ),
    // DuckDuckGo Instant Answer JSON
    httpRequestJson(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`,
      "GET",
      { Accept: "application/json" },
      undefined,
      7000
    ),
  ]);

  // Parse Wikipedia
  if (tasks[0].status === "fulfilled" && tasks[0].value.status >= 200 && tasks[0].value.status < 300) {
    try {
      const wj = JSON.parse(tasks[0].value.text) as {
        query?: { search?: Array<{ title?: string; snippet?: string }> };
      };
      for (const s of (wj.query?.search ?? []).slice(0, 2)) {
        if (!s.title) continue;
        const cleanSnip = (s.snippet ?? "").replace(/<[^>]+>/g, "");
        hits.push({
          title: `${s.title} - Wikipedia`,
          url: `https://${wikiHost}/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`,
          snippet: cleanSnip.slice(0, 260),
          source: "Wikipedia",
        });
      }
    } catch {
      // ignore
    }
  }

  // Parse OpenAlex
  if (tasks[1].status === "fulfilled" && tasks[1].value.status >= 200 && tasks[1].value.status < 300) {
    try {
      const oj = JSON.parse(tasks[1].value.text) as {
        results?: Array<{
          display_name?: string;
          publication_year?: number;
          doi?: string;
          id?: string;
          cited_by_count?: number;
          primary_location?: { source?: { display_name?: string } };
        }>;
      };
      for (const w of (oj.results ?? []).slice(0, 3)) {
        if (!w.display_name) continue;
        const venue = w.primary_location?.source?.display_name ?? "";
        hits.push({
          title: `${w.display_name} (${w.publication_year ?? "n.d."})`,
          url: w.doi || w.id || "",
          snippet: `${venue ? `期刊/来源：${venue} · ` : ""}被引次数：${w.cited_by_count ?? 0}`,
          source: "OpenAlex",
        });
      }
    } catch {
      // ignore
    }
  }

  // Parse DuckDuckGo Instant Answer
  if (tasks[2].status === "fulfilled" && tasks[2].value.status >= 200 && tasks[2].value.status < 300) {
    try {
      const dj = JSON.parse(tasks[2].value.text) as {
        Heading?: string;
        AbstractText?: string;
        AbstractURL?: string;
      };
      if (dj.AbstractText && dj.AbstractURL) {
        hits.push({
          title: dj.Heading || q,
          url: dj.AbstractURL,
          snippet: dj.AbstractText.slice(0, 280),
          source: "DuckDuckGo",
        });
      }
    } catch {
      // ignore
    }
  }

  return hits.slice(0, 6);
}
