// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import {
  AnnotationThread,
  CATEGORY_LABELS,
  CollabAnnotationsSettings,
  NewMarkdownAnnotationInput,
  NewPdfAnnotationInput,
  PdfSelectionAnchor,
  STATUS_LABELS,
  ThreadCategory,
  ThreadReply,
  ThreadStatus,
} from "./types";

const CALLOUT_HEADER_RE = /^([ \t]*)>[ \t]*\[!comment\]([-+]?)[ \t]*(.*)$/i;
const THREAD_ID_RE = /(?:〔|\[|ID\s*[：:]\s*|#)(ca-[a-z0-9-]+)(?:〕|\])?/i;
const REPLY_START_RE = /^-\s+\*\*([^*]+?)\s*(?:\(([^)]+)\))?\*\*\s*[：:]\s*(.*)$/;
const QUOTE_LINE_RE = /^\*\*选文\*\*\s*[：:]\s*(.*)$/;
const SOURCE_LINE_RE = /^\*\*来源\*\*\s*[：:]\s*(.*)$/;
const LOCATION_LINE_RE = /^\*\*定位\*\*\s*[：:]\s*\[\[([^\]\n]+)\]\]\s*$/;
const IMAGE_LINE_RE = /^\*\*截图\*\*\s*[：:]\s*!\[\[([^\]\n]+)\]\]\s*$/;
const LIST_ITEM_RE = /^([ \t]*)([-*+]|\d+[.)])([ \t]+)/;
const BLOCK_ID_RE = /^[ \t]*\^[A-Za-z0-9-]+[ \t]*$/;

export function generateThreadId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  const timePart = (Date.now() % 1679616).toString(36).padStart(4, "0").slice(-3);
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ca-${timePart}${suffix}`;
}

export function formatTimestamp(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function formatDateOnly(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseStatusToken(raw: string): ThreadStatus {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("已解决") || lower === "resolved" || lower === "done" || lower === "closed") {
    return "resolved";
  }
  if (lower.includes("已回复") || lower === "replied" || lower === "answered") {
    return "replied";
  }
  return "open";
}

export function parseCategoryToken(raw: string): ThreadCategory | null {
  const s = raw.trim().toLowerCase();
  if (s === "疑问" || s === "question" || s === "q") return "question";
  if (s === "勘误" || s === "correction" || s === "errata" || s === "bug") return "correction";
  if (s === "灵感" || s === "idea" || s === "insight") return "idea";
  if (s === "证据核查" || s === "证据" || s === "evidence" || s === "verify") return "evidence";
  if (s === "待改写" || s === "改写" || s === "rewrite" || s === "edit") return "rewrite";
  return null;
}

export function statusToLabel(status: ThreadStatus): string {
  return STATUS_LABELS[status];
}

export function categoryToLabel(category: ThreadCategory): string {
  return CATEGORY_LABELS[category];
}

export function formatQuoteForStorage(rawQuote: string): string {
  let clean = rawQuote
    .replace(/\r?\n+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!clean) return "";
  if (clean.length > 360) {
    clean = `${clean.slice(0, 357)}…`;
  }
  clean = clean
    .replace(/\\\(/g, () => "$")
    .replace(/\\\)/g, () => "$")
    .replace(/\\\[/g, () => "$$")
    .replace(/\\\]/g, () => "$$");
  const unescapedDollars = clean.match(/(?<!\\)\$/g);
  const hasOddDollars = (unescapedDollars?.length ?? 0) % 2 === 1;
  if (hasOddDollars) {
    const maxTickRun = Math.max(0, ...(clean.match(/`+/g) ?? []).map((s) => s.length));
    const fence = "`".repeat(maxTickRun + 1);
    const padded = clean.startsWith("`") || clean.endsWith("`") ? ` ${clean} ` : clean;
    return `${fence}${padded}${fence}`;
  }
  return clean;
}

export function unwrapStoredQuote(storedQuote: string): string {
  const trimmed = storedQuote.trim();
  const m = trimmed.match(/^(`+)(.+)\1$/);
  if (m) {
    return m[2].trim();
  }
  return trimmed;
}

export function sanitizeReplyMarkdown(body: string): string {
  const normalized = body.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const lines = normalized.split("\n");
  let inFence = false;
  const out: string[] = [];

  for (const line of lines) {
    if (/^[ \t]*```/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }
    const parts = line.split(/(`+[^`]*`+)/g);
    const fixedParts = parts.map((part, idx) => {
      if (idx % 2 === 1) return part;
      let seg = part;
      seg = seg.replace(/\\\[/g, () => "$$").replace(/\\\]/g, () => "$$");
      seg = seg.replace(/\\\(/g, () => "$").replace(/\\\)/g, () => "$");
      return seg;
    });
    out.push(fixedParts.join(""));
  }

  return out.join("\n").trim();
}

export function parsePdfLink(rawLink: string): PdfSelectionAnchor | undefined {
  const targetOnly = rawLink.split("|", 1)[0].trim();
  const hashIdx = targetOnly.indexOf("#");
  const filePart = hashIdx >= 0 ? targetOnly.slice(0, hashIdx).trim() : targetOnly;
  const fragment = hashIdx >= 0 ? targetOnly.slice(hashIdx + 1).trim() : "";

  if (!filePart.toLowerCase().endsWith(".pdf")) {
    return undefined;
  }

  const params = new URLSearchParams(fragment);
  const pageRaw = params.get("page");
  const page = pageRaw ? Math.max(1, parseInt(pageRaw, 10) || 1) : 1;
  const selection = params.get("selection") ?? undefined;

  let rect: [number, number, number, number] | undefined;
  const rectRaw = params.get("rect");
  if (rectRaw) {
    const nums = rectRaw.split(",").map((n) => Number(n.trim()));
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      rect = [nums[0], nums[1], nums[2], nums[3]];
    }
  }

  let normRect: [number, number, number, number] | undefined;
  const normRaw = params.get("norm");
  if (normRaw) {
    const nums = normRaw.split(",").map((n) => Number(n.trim()));
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      normRect = [nums[0], nums[1], nums[2], nums[3]];
    }
  }

  return {
    pdfPath: filePart,
    page,
    selection,
    rect,
    normRect,
    rawLink: targetOnly,
  };
}

export function buildCalloutHeader(
  indent: string,
  foldMarker: "-" | "+" | "",
  status: ThreadStatus,
  creator: string,
  id: string,
  category: ThreadCategory = "question"
): string {
  const cleanCreator = creator.replace(/[·\r\n]/g, " ").trim() || "我";
  return `${indent}> [!comment]${foldMarker} 批注 · ${statusToLabel(status)} · ${categoryToLabel(category)} · ${cleanCreator} · 〔${id}〕`;
}

export function formatReplyLines(indent: string, author: string, timestamp: string, body: string): string[] {
  const cleanAuthor = author.replace(/[\*\r\n()（）]/g, " ").trim() || "匿名";
  const cleanBody = body.replace(/\r\n/g, "\n").trim();
  const bodyLines = cleanBody.split("\n");
  const first = bodyLines[0] ?? "";
  const out: string[] = [`${indent}> - **${cleanAuthor} (${timestamp})**：${first}`];
  for (let i = 1; i < bodyLines.length; i++) {
    const ln = bodyLines[i];
    out.push(ln.length > 0 ? `${indent}>   ${ln}` : `${indent}>`);
  }
  return out;
}

export function parseThreadsFromMarkdown(content: string, filePath: string): AnnotationThread[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const threads: AnnotationThread[] = [];
  let inCodeFence = false;
  let fenceMarker = "";

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    const fenceMatch = line.match(/^[ \t]*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!inCodeFence) {
        inCodeFence = true;
        fenceMarker = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceMarker) {
        inCodeFence = false;
        fenceMarker = "";
      }
      i++;
      continue;
    }
    if (inCodeFence) {
      i++;
      continue;
    }

    const headerMatch = line.match(CALLOUT_HEADER_RE);
    if (!headerMatch) {
      i++;
      continue;
    }

    const indent = headerMatch[1];
    const foldMarker = (headerMatch[2] as "-" | "+" | "") || "";
    const titleRest = headerMatch[3].trim();

    const startLine = i;
    const prefixPrefix = `${indent}>`;
    let endLine = i;
    const innerLines: { lineNum: number; text: string }[] = [];

    let j = i + 1;
    while (j < lines.length) {
      const cur = lines[j];
      if (!cur.startsWith(prefixPrefix)) {
        break;
      }
      if (CALLOUT_HEADER_RE.test(cur)) {
        break;
      }
      let stripped = cur.slice(prefixPrefix.length);
      if (stripped.startsWith(" ")) {
        stripped = stripped.slice(1);
      } else if (stripped.startsWith("\t")) {
        stripped = stripped.slice(1);
      }
      innerLines.push({ lineNum: j, text: stripped });
      endLine = j;
      j++;
    }

    const idMatch = titleRest.match(THREAD_ID_RE);
    const id = idMatch ? idMatch[1].toLowerCase() : `ca-line-${startLine + 1}`;
    const status = parseStatusToken(titleRest);

    let category: ThreadCategory = "question";
    let creator = "";
    const segments = titleRest
      .replace(THREAD_ID_RE, "")
      .split("·")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s !== "批注");
    for (const seg of segments) {
      const lower = seg.toLowerCase();
      if (
        lower === "待回复" ||
        lower === "已回复" ||
        lower === "已解决" ||
        lower === "open" ||
        lower === "replied" ||
        lower === "resolved"
      ) {
        continue;
      }
      const cat = parseCategoryToken(seg);
      if (cat) {
        category = cat;
        continue;
      }
      if (!creator) {
        creator = seg;
      }
    }

    let quote = "";
    let sourceTag: string | undefined;
    let imagePath: string | undefined;
    let pdfAnchor: PdfSelectionAnchor | undefined;
    const replies: ThreadReply[] = [];
    let currentReply: { author: string; timestamp: string; lines: string[]; startLine: number; endLine: number } | null =
      null;

    const flushReply = () => {
      if (!currentReply) return;
      while (currentReply.lines.length > 1 && currentReply.lines[currentReply.lines.length - 1].trim() === "") {
        currentReply.lines.pop();
      }
      replies.push({
        author: currentReply.author,
        timestamp: currentReply.timestamp,
        body: currentReply.lines.join("\n").trim(),
        startLine: currentReply.startLine,
        endLine: currentReply.endLine,
      });
      currentReply = null;
    };

    for (const item of innerLines) {
      const txt = item.text;
      if (!currentReply) {
        const locMatch = txt.match(LOCATION_LINE_RE);
        if (locMatch) {
          const parsed = parsePdfLink(locMatch[1]);
          if (parsed) {
            pdfAnchor = parsed;
            continue;
          }
        }
        const imgMatch = txt.match(IMAGE_LINE_RE);
        if (imgMatch) {
          imagePath = imgMatch[1].split("|", 1)[0].trim();
          continue;
        }
        const srcMatch = txt.match(SOURCE_LINE_RE);
        if (srcMatch) {
          sourceTag = srcMatch[1].trim();
          continue;
        }
        const qMatch = txt.match(QUOTE_LINE_RE);
        if (qMatch) {
          quote = unwrapStoredQuote(qMatch[1]);
          continue;
        }
      }

      const rMatch = txt.match(REPLY_START_RE);
      if (rMatch) {
        flushReply();
        currentReply = {
          author: rMatch[1].trim(),
          timestamp: (rMatch[2] ?? "").trim(),
          lines: [rMatch[3] ?? ""],
          startLine: item.lineNum,
          endLine: item.lineNum,
        };
        continue;
      }

      if (currentReply) {
        const dedented = txt.startsWith("  ") ? txt.slice(2) : txt.startsWith("\t") ? txt.slice(1) : txt;
        currentReply.lines.push(dedented);
        currentReply.endLine = item.lineNum;
      }
    }
    flushReply();

    if (!creator && replies.length > 0) {
      creator = replies[0].author;
    }

    threads.push({
      id,
      status,
      category,
      creator: creator || "我",
      filePath,
      targetKind: pdfAnchor ? "pdf" : "markdown",
      quote,
      sourceTag,
      imagePath,
      pdfAnchor,
      indent,
      foldMarker,
      startLine,
      endLine,
      replies,
    });

    i = endLine + 1;
  }

  return threads;
}

export function findMarkdownInsertionPoint(
  lines: string[],
  rawTargetLine: number
): { insertAfterLine: number; indent: string; isListItem: boolean } {
  const maxIdx = Math.max(0, lines.length - 1);
  let lineIdx = Math.max(0, Math.min(rawTargetLine, maxIdx));

  if (lines[0]?.trim() === "---") {
    let fmEnd = -1;
    for (let k = 1; k < lines.length; k++) {
      if (lines[k].trim() === "---") {
        fmEnd = k;
        break;
      }
    }
    if (fmEnd > 0 && lineIdx <= fmEnd) {
      lineIdx = Math.min(fmEnd, maxIdx);
      return { insertAfterLine: lineIdx, indent: "", isListItem: false };
    }
  }

  let inFence = false;
  let fenceChar = "";
  let inDisplayMath = false;
  for (let k = 0; k <= lineIdx; k++) {
    const ln = lines[k];
    const fm = ln.match(/^[ \t]*(`{3,}|~{3,})/);
    if (fm) {
      if (!inFence) {
        inFence = true;
        fenceChar = fm[1][0];
      } else if (fm[1][0] === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }
    if (!inFence && /^[ \t]*\$\$[ \t]*$/.test(ln)) {
      inDisplayMath = !inDisplayMath;
    }
  }
  if (inFence) {
    while (lineIdx + 1 < lines.length) {
      lineIdx++;
      const fm = lines[lineIdx].match(/^[ \t]*(`{3,}|~{3,})/);
      if (fm && fm[1][0] === fenceChar) break;
    }
    if (lineIdx + 1 < lines.length && BLOCK_ID_RE.test(lines[lineIdx + 1])) {
      lineIdx++;
    }
    return { insertAfterLine: lineIdx, indent: "", isListItem: false };
  }
  if (inDisplayMath) {
    while (lineIdx + 1 < lines.length) {
      lineIdx++;
      if (/^[ \t]*\$\$[ \t]*$/.test(lines[lineIdx])) break;
    }
    if (lineIdx + 1 < lines.length && BLOCK_ID_RE.test(lines[lineIdx + 1])) {
      lineIdx++;
    }
    return { insertAfterLine: lineIdx, indent: "", isListItem: false };
  }

  const curLine = lines[lineIdx] ?? "";

  if (/^[ \t]*\|/.test(curLine)) {
    while (lineIdx + 1 < lines.length && /^[ \t]*\|/.test(lines[lineIdx + 1])) {
      lineIdx++;
    }
    if (lineIdx + 1 < lines.length && BLOCK_ID_RE.test(lines[lineIdx + 1])) {
      lineIdx++;
    }
    return { insertAfterLine: lineIdx, indent: "", isListItem: false };
  }

  if (/^[ \t]*>/.test(curLine)) {
    const quoteIndent = curLine.match(/^([ \t]*)>/)?.[1] ?? "";
    while (lineIdx + 1 < lines.length && lines[lineIdx + 1].startsWith(`${quoteIndent}>`)) {
      lineIdx++;
    }
    return { insertAfterLine: lineIdx, indent: quoteIndent, isListItem: quoteIndent.length > 0 };
  }

  const listMatch = curLine.match(LIST_ITEM_RE);
  if (listMatch) {
    const leading = listMatch[1];
    const marker = listMatch[2];
    const spaces = listMatch[3];
    const contentIndent = leading + " ".repeat(marker.length + spaces.length);

    while (lineIdx + 1 < lines.length) {
      const next = lines[lineIdx + 1];
      if (next.trim() === "") break;
      if (LIST_ITEM_RE.test(next)) break;
      if (CALLOUT_HEADER_RE.test(next)) {
        const nextIndent = next.match(/^([ \t]*)>/)?.[1] ?? "";
        if (nextIndent.length >= leading.length) {
          lineIdx++;
          while (
            lineIdx + 1 < lines.length &&
            lines[lineIdx + 1].startsWith(`${nextIndent}>`) &&
            !CALLOUT_HEADER_RE.test(lines[lineIdx + 1])
          ) {
            lineIdx++;
          }
          continue;
        }
        break;
      }
      if (BLOCK_ID_RE.test(next)) {
        lineIdx++;
        break;
      }
      if (next.startsWith(contentIndent) && !next.trimStart().startsWith(">")) {
        lineIdx++;
        continue;
      }
      break;
    }

    return { insertAfterLine: lineIdx, indent: contentIndent, isListItem: true };
  }

  if (/^[ \t]*#{1,6}[ \t]+/.test(curLine)) {
    return { insertAfterLine: lineIdx, indent: "", isListItem: false };
  }

  while (lineIdx + 1 < lines.length) {
    const next = lines[lineIdx + 1];
    if (
      next.trim() === "" ||
      /^[ \t]*(?:#{1,6}\s|>|```|~~~|\$\$|\|)/.test(next) ||
      LIST_ITEM_RE.test(next)
    ) {
      break;
    }
    lineIdx++;
  }
  if (lineIdx + 1 < lines.length && BLOCK_ID_RE.test(lines[lineIdx + 1])) {
    lineIdx++;
  }

  return { insertAfterLine: lineIdx, indent: "", isListItem: false };
}

function tryWrapHighlightSafely(line: string, quote: string): string {
  const cleanQuote = quote.trim();
  if (!cleanQuote || cleanQuote.length < 2) return line;
  const idx = line.indexOf(cleanQuote);
  if (idx < 0) return line;
  if (
    line.slice(Math.max(0, idx - 2), idx) === "==" &&
    line.slice(idx + cleanQuote.length, idx + cleanQuote.length + 2) === "=="
  ) {
    return line;
  }
  const quoteDollars = (cleanQuote.match(/(?<!\\)\$/g) ?? []).length;
  if (quoteDollars % 2 === 1) return line;
  if (/[<>]|\[{2}|\]{2}/.test(cleanQuote)) return line;
  const beforeDollars = (line.slice(0, idx).match(/(?<!\\)\$/g) ?? []).length;
  if (beforeDollars % 2 === 1) return line;
  const beforeOpenLink = line.lastIndexOf("[[", idx);
  const beforeCloseLink = line.lastIndexOf("]]", idx);
  if (beforeOpenLink > beforeCloseLink) return line;

  return `${line.slice(0, idx)}==${cleanQuote}==${line.slice(idx + cleanQuote.length)}`;
}

export function insertMarkdownAnnotation(
  content: string,
  input: NewMarkdownAnnotationInput,
  settings: Pick<CollabAnnotationsSettings, "authorName" | "defaultCollapsed" | "wrapMarkdownHighlight" | "defaultCategory">,
  timestamp: string = formatTimestamp(),
  forcedId?: string
): { content: string; threadId: string; insertedLine: number } {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const threadId = forcedId ?? generateThreadId();
  const author = (input.author ?? settings.authorName).trim() || "我";
  const category: ThreadCategory = input.category ?? settings.defaultCategory ?? "question";
  const foldMarker: "-" | "+" = settings.defaultCollapsed ? "-" : "+";

  const clampedTarget = Math.max(0, Math.min(input.targetLine, Math.max(0, lines.length - 1)));
  if (input.wrapHighlight ?? settings.wrapMarkdownHighlight) {
    lines[clampedTarget] = tryWrapHighlightSafely(lines[clampedTarget], input.quote);
  }

  const { insertAfterLine, indent, isListItem } = findMarkdownInsertionPoint(lines, clampedTarget);

  const calloutLines: string[] = [
    buildCalloutHeader(indent, foldMarker, "open", author, threadId, category),
  ];

  if (input.sourceTag?.trim()) {
    calloutLines.push(`${indent}> **来源**：${input.sourceTag.trim()}`);
  }

  const storedQuote = formatQuoteForStorage(input.quote);
  if (storedQuote) {
    calloutLines.push(`${indent}> **选文**：${storedQuote}`);
  }

  const commentText = input.comment.trim() || "（待补充问题）";
  calloutLines.push(...formatReplyLines(indent, author, timestamp, commentText));

  const toInsert: string[] = [];
  if (!isListItem) {
    if (lines[insertAfterLine]?.trim() !== "") {
      toInsert.push("");
    }
    toInsert.push(...calloutLines);
    const nextLine = lines[insertAfterLine + 1];
    if (nextLine !== undefined && nextLine.trim() !== "") {
      toInsert.push("");
    }
  } else {
    toInsert.push(...calloutLines);
  }

  lines.splice(insertAfterLine + 1, 0, ...toInsert);
  const insertedLine = insertAfterLine + 1 + (toInsert[0] === "" ? 1 : 0);
  return {
    content: lines.join("\n"),
    threadId,
    insertedLine,
  };
}

export function appendReplyToThread(
  content: string,
  filePath: string,
  threadId: string,
  author: string,
  replyBody: string,
  nextStatus: ThreadStatus | null = null,
  timestamp: string = formatTimestamp()
): { content: string; updated: boolean } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, updated: false };
  }

  const lines = normalized.split("\n");
  const finalStatus = nextStatus ?? target.status;

  lines[target.startLine] = buildCalloutHeader(
    target.indent,
    target.foldMarker,
    finalStatus,
    target.creator,
    target.id,
    target.category
  );

  const newReplyLines = formatReplyLines(target.indent, author, timestamp, replyBody);
  lines.splice(target.endLine + 1, 0, ...newReplyLines);

  return { content: lines.join("\n"), updated: true };
}

/**
 * Edit an existing single reply inside a Callout thread in-place.
 */
export function editReplyInContent(
  content: string,
  filePath: string,
  threadId: string,
  replyIndex: number,
  newBody: string
): { content: string; updated: boolean } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target || replyIndex < 0 || replyIndex >= target.replies.length) {
    return { content, updated: false };
  }

  const reply = target.replies[replyIndex];
  const lines = normalized.split("\n");
  const replacementLines = formatReplyLines(
    target.indent,
    reply.author,
    reply.timestamp || formatTimestamp(),
    sanitizeReplyMarkdown(newBody)
  );
  const removeCount = reply.endLine - reply.startLine + 1;
  lines.splice(reply.startLine, removeCount, ...replacementLines);

  return { content: lines.join("\n"), updated: true };
}

/**
 * Delete a single reply inside a Callout thread in-place.
 */
export function deleteReplyFromContent(
  content: string,
  filePath: string,
  threadId: string,
  replyIndex: number
): { content: string; deleted: boolean; remainingCount: number } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target || replyIndex < 0 || replyIndex >= target.replies.length) {
    return { content, deleted: false, remainingCount: target?.replies.length ?? 0 };
  }

  const reply = target.replies[replyIndex];
  const lines = normalized.split("\n");
  const removeCount = reply.endLine - reply.startLine + 1;
  lines.splice(reply.startLine, removeCount);

  return {
    content: lines.join("\n"),
    deleted: true,
    remainingCount: target.replies.length - 1,
  };
}

/**
 * Adopt an Agent or collaborator reply directly into the Markdown prose:
 * - "replace-quote": replaces the quoted phrase in the lines preceding the Callout;
 * - "insert-below": inserts the adopted text cleanly right above the Callout.
 */
export function adoptReplyIntoContent(
  content: string,
  filePath: string,
  threadId: string,
  adoptedText: string,
  mode: "replace-quote" | "insert-below",
  markResolved: boolean = true
): { content: string; adopted: boolean; reason?: string } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, adopted: false, reason: "未找到对应批注线程。" };
  }

  const cleanAdopted = sanitizeReplyMarkdown(adoptedText);
  if (!cleanAdopted) {
    return { content, adopted: false, reason: "采纳内容不能为空。" };
  }

  const lines = normalized.split("\n");
  let calloutStart = target.startLine;

  if (mode === "replace-quote") {
    const cleanQuote = unwrapStoredQuote(target.quote);
    if (!cleanQuote) {
      return { content, adopted: false, reason: "该批注无选文可替换，请改用「插入到段落下方」。" };
    }
    const minLine = Math.max(0, calloutStart - 16);
    let foundLine = -1;
    let foundCol = -1;
    for (let ln = calloutStart - 1; ln >= minLine; ln--) {
      // Try ==quote== first, then raw quote
      const wrapped = `==${cleanQuote}==`;
      let idx = lines[ln].indexOf(wrapped);
      if (idx >= 0) {
        lines[ln] =
          lines[ln].slice(0, idx) + cleanAdopted + lines[ln].slice(idx + wrapped.length);
        foundLine = ln;
        foundCol = idx;
        break;
      }
      idx = lines[ln].indexOf(cleanQuote);
      if (idx >= 0) {
        lines[ln] =
          lines[ln].slice(0, idx) + cleanAdopted + lines[ln].slice(idx + cleanQuote.length);
        foundLine = ln;
        foundCol = idx;
        break;
      }
    }
    if (foundLine < 0 || foundCol < 0) {
      return {
        content,
        adopted: false,
        reason: "在批注上方未精确匹配到原选文（原文可能已被手动改写），请改用「插入到段落下方」。",
      };
    }
  } else {
    // Insert adopted content right above the Callout matching its indentation
    const insertLines = cleanAdopted
      .split("\n")
      .map((l) => (l.length > 0 ? `${target.indent}${l}` : ""));
    const blockToInsert: string[] = [];
    if (!target.indent && calloutStart > 0 && lines[calloutStart - 1].trim() !== "") {
      blockToInsert.push("");
    }
    blockToInsert.push(...insertLines);
    if (!target.indent) {
      blockToInsert.push("");
    }
    lines.splice(calloutStart, 0, ...blockToInsert);
    calloutStart += blockToInsert.length;
  }

  if (markResolved) {
    lines[calloutStart] = buildCalloutHeader(
      target.indent,
      target.foldMarker,
      "resolved",
      target.creator,
      target.id,
      target.category
    );
  }

  return { content: lines.join("\n"), adopted: true };
}

export function updateThreadStatusInContent(
  content: string,
  filePath: string,
  threadId: string,
  newStatus: ThreadStatus
): { content: string; updated: boolean } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, updated: false };
  }

  const lines = normalized.split("\n");
  lines[target.startLine] = buildCalloutHeader(
    target.indent,
    target.foldMarker,
    newStatus,
    target.creator,
    target.id,
    target.category
  );
  return { content: lines.join("\n"), updated: true };
}

export function updateThreadCategoryInContent(
  content: string,
  filePath: string,
  threadId: string,
  newCategory: ThreadCategory
): { content: string; updated: boolean } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, updated: false };
  }

  const lines = normalized.split("\n");
  lines[target.startLine] = buildCalloutHeader(
    target.indent,
    target.foldMarker,
    target.status,
    target.creator,
    target.id,
    newCategory
  );
  return { content: lines.join("\n"), updated: true };
}

export function deleteThreadFromContent(
  content: string,
  filePath: string,
  threadId: string
): { content: string; deleted: boolean } {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, deleted: false };
  }

  const lines = normalized.split("\n");
  const count = target.endLine - target.startLine + 1;
  lines.splice(target.startLine, count);

  if (
    target.startLine > 0 &&
    target.startLine < lines.length &&
    lines[target.startLine - 1].trim() === "" &&
    lines[target.startLine].trim() === ""
  ) {
    lines.splice(target.startLine, 1);
  }

  return { content: lines.join("\n"), deleted: true };
}

export function getPdfCompanionPath(
  pdfPath: string,
  settings: Pick<CollabAnnotationsSettings, "pdfCompanionSuffix" | "pdfCompanionFolder">
): string {
  const normalized = pdfPath.replace(/\\/g, "/");
  const lastSlash = normalized.lastIndexOf("/");
  const dir = lastSlash >= 0 ? normalized.slice(0, lastSlash) : "";
  const fileName = lastSlash >= 0 ? normalized.slice(lastSlash + 1) : normalized;
  const stem = fileName.replace(/\.pdf$/i, "");
  const suffix = settings.pdfCompanionSuffix.replace(/_/g, " ") || " 批注";
  const companionName = `${stem}${suffix}.md`;

  const customFolder = settings.pdfCompanionFolder.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  if (customFolder) {
    return `${customFolder}/${companionName}`;
  }
  return dir ? `${dir}/${companionName}` : companionName;
}

export function buildPdfCompanionInitialContent(
  pdfPath: string,
  useVaultContractFrontmatter: boolean,
  dateStr: string = formatDateOnly()
): string {
  const normalized = pdfPath.replace(/\\/g, "/");
  const stem = normalized.split("/").pop()?.replace(/\.pdf$/i, "") ?? "PDF 文档";

  if (useVaultContractFrontmatter) {
    return [
      "---",
      "类型: 教材导读",
      "模块: 全局治理",
      `英文名: PDF Collaborative Annotations for ${stem.replace(/["\r\n]/g, "")}`,
      `aliases: ["${stem} 批注"]`,
      "讲义: 导读",
      "掌握度: 未开始",
      "优先级: P2副修",
      "作者: Antigravity",
      `更新: ${dateStr}`,
      "---",
      "",
      `> **作者**: Antigravity | **时间**: ${dateStr} | **来源**: Google DeepMind Agent`,
      "",
      `# ${stem} 批注`,
      "",
      `> [!info] 关联原书：[[${normalized}|${stem}.pdf]]`,
      "",
    ].join("\n");
  }

  return [
    `> **作者**: Antigravity | **时间**: ${dateStr} | **来源**: Google DeepMind Agent`,
    "",
    `# ${stem} 批注`,
    "",
    `> [!info] 关联原书：[[${normalized}|${stem}.pdf]]`,
    "",
  ].join("\n");
}

export function appendPdfAnnotationToCompanion(
  existingContent: string,
  input: NewPdfAnnotationInput,
  imagePath: string | undefined,
  settings: Pick<CollabAnnotationsSettings, "authorName" | "defaultCollapsed" | "useVaultContractFrontmatter" | "defaultCategory">,
  timestamp: string = formatTimestamp(),
  forcedId?: string
): { content: string; threadId: string } {
  const threadId = forcedId ?? generateThreadId();
  const author = (input.author ?? settings.authorName).trim() || "我";
  const category: ThreadCategory = input.category ?? settings.defaultCategory ?? "question";
  const foldMarker: "-" | "+" = settings.defaultCollapsed ? "-" : "+";
  const pdfNorm = input.pdfPath.replace(/\\/g, "/");
  const stem = pdfNorm.split("/").pop()?.replace(/\.pdf$/i, "") ?? "PDF";

  let base = existingContent.replace(/\r\n/g, "\n").trimEnd();
  if (!base) {
    base = buildPdfCompanionInitialContent(pdfNorm, settings.useVaultContractFrontmatter).trimEnd();
  }

  let subpath = `page=${input.page}`;
  let displayLabel = `${stem} p.${input.page}`;
  if (input.selection) {
    subpath += `&selection=${input.selection}`;
  } else if (input.rect) {
    const rounded = input.rect.map((v) => Math.round(v * 10) / 10).join(",");
    subpath += `&rect=${rounded}`;
    displayLabel += " 区域";
  }

  const block: string[] = [
    buildCalloutHeader("", foldMarker, "open", author, threadId, category),
    `> **定位**：[[${pdfNorm}#${subpath}|${displayLabel}]]`,
  ];

  if (input.sourceTag?.trim()) {
    block.push(`> **来源**：${input.sourceTag.trim()}`);
  }

  if (imagePath) {
    block.push(`> **截图**：![[${imagePath.replace(/\\/g, "/")}]]`);
  }

  const storedQuote = formatQuoteForStorage(input.quote);
  if (storedQuote) {
    block.push(`> **选文**：${storedQuote}`);
  }

  const commentText = input.comment.trim() || "（待补充问题）";
  block.push(...formatReplyLines("", author, timestamp, commentText));

  return {
    content: `${base}\n\n${block.join("\n")}\n`,
    threadId,
  };
}

/**
 * Export filtered annotation threads into a clean, vault-contract-compliant Markdown review report.
 */
export function exportThreadsToMarkdown(
  threads: AnnotationThread[],
  title: string,
  useVaultContractFrontmatter: boolean,
  dateStr: string = formatDateOnly(),
  nowStr: string = formatTimestamp()
): string {
  const lines: string[] = [];
  if (useVaultContractFrontmatter) {
    lines.push(
      "---",
      "类型: 规范契约",
      "模块: 全局治理",
      "英文名: Exported Collaborative Annotations Digest",
      `aliases: ["${title.replace(/["\r\n]/g, "")}"]`,
      "讲义: 导读",
      "掌握度: 知边界",
      "优先级: P2副修",
      "作者: Antigravity",
      `更新: ${dateStr}`,
      "---",
      ""
    );
  }

  const openCnt = threads.filter((t) => t.status === "open").length;
  const repliedCnt = threads.filter((t) => t.status === "replied").length;
  const resolvedCnt = threads.filter((t) => t.status === "resolved").length;

  lines.push(
    `> **作者**: Antigravity | **时间**: ${dateStr} | **来源**: Google DeepMind Agent`,
    "",
    `# ${title}`,
    "",
    `> 导出时间：${nowStr} ｜ 共 **${threads.length}** 条（待回复 ${openCnt} · 已回复 ${repliedCnt} · 已解决 ${resolvedCnt}）`,
    ""
  );

  if (threads.length === 0) {
    lines.push("当前筛选条件下没有可导出的批注。", "");
    return lines.join("\n");
  }

  const grouped = new Map<string, AnnotationThread[]>();
  for (const t of threads) {
    const arr = grouped.get(t.filePath) ?? [];
    arr.push(t);
    grouped.set(t.filePath, arr);
  }

  for (const [filePath, list] of grouped) {
    const stem = filePath.replace(/\.md$/i, "");
    lines.push(`## [[${stem}]]（${list.length}）`, "");
    for (const t of list) {
      const loc =
        t.targetKind === "pdf" && t.pdfAnchor
          ? `[[${t.pdfAnchor.rawLink}|PDF p.${t.pdfAnchor.page}]]`
          : `第 ${t.startLine + 1} 行`;
      lines.push(
        `### 〔${t.id}〕 ${categoryToLabel(t.category)} · ${statusToLabel(t.status)} · ${loc}`,
        ""
      );
      if (t.sourceTag) {
        lines.push(`- **来源**：${t.sourceTag}`);
      }
      if (t.quote) {
        lines.push(`> ${formatQuoteForStorage(t.quote)}`, "");
      }
      if (t.imagePath) {
        lines.push(`![[${t.imagePath}]]`, "");
      }
      for (const r of t.replies) {
        const ts = r.timestamp ? ` (${r.timestamp})` : "";
        const bodyLines = r.body.split("\n");
        lines.push(`- **${r.author}${ts}**：${bodyLines[0] ?? ""}`);
        for (let i = 1; i < bodyLines.length; i++) {
          lines.push(`  ${bodyLines[i]}`);
        }
      }
      lines.push("");
    }
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function extractContextAroundThread(
  content: string,
  thread: AnnotationThread,
  radius: number = 25
): string {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const beforeStart = Math.max(0, thread.startLine - radius);
  const afterEnd = Math.min(lines.length - 1, thread.endLine + Math.floor(radius / 2));
  const slice = lines.slice(beforeStart, afterEnd + 1);
  return slice.map((ln, offset) => `${beforeStart + offset + 1}: ${ln}`).join("\n");
}

export function stripMarkdownForMatching(line: string): string {
  return line
    .replace(/^[ \t]*(?:[-*+]|\d+[.)]|#{1,6}|>+)[ \t]+/, "")
    .replace(/<[^>]+>/g, "")
    .replace(/!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, _target, alias) => alias ?? "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias ?? target)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|~~|==|`)/g, "")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export function locateSourceLineInRange(
  lines: string[],
  selectedText: string,
  lineStart: number,
  lineEnd: number
): number {
  const lo = Math.max(0, lineStart);
  const hi = Math.min(lines.length - 1, lineEnd);
  const cleanRaw = selectedText.replace(/\s+/g, "").toLowerCase();
  if (!cleanRaw) return lo;

  for (let i = lo; i <= hi; i++) {
    if (CALLOUT_HEADER_RE.test(lines[i])) continue;
    const rawCompact = lines[i].replace(/\s+/g, "").toLowerCase();
    if (rawCompact.includes(cleanRaw)) {
      return i;
    }
  }

  for (let i = lo; i <= hi; i++) {
    if (CALLOUT_HEADER_RE.test(lines[i])) continue;
    const stripped = stripMarkdownForMatching(lines[i]);
    if (stripped.includes(cleanRaw)) {
      return i;
    }
  }

  const sample = cleanRaw.slice(0, 60);
  const grams: string[] = [];
  for (let g = 0; g + 2 <= sample.length; g++) {
    grams.push(sample.slice(g, g + 2));
  }
  let bestLine = lo;
  let bestScore = -1;
  for (let i = lo; i <= hi; i++) {
    const ln = lines[i];
    if (!ln.trim() || CALLOUT_HEADER_RE.test(ln)) continue;
    const stripped = stripMarkdownForMatching(ln);
    let score = 0;
    for (const bg of grams) {
      if (stripped.includes(bg)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestLine = i;
    }
  }
  return bestLine;
}
