/* Collab Annotations & Agent Replies v2.0.0 | Built by Antigravity */
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => CollabAnnotationsPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian8 = require("obsidian");

// src/agent-runner.ts
var import_obsidian = require("obsidian");
var http = __toESM(require("node:http"));
var https = __toESM(require("node:https"));
var import_node_child_process = require("node:child_process");

// src/types.ts
var DEFAULT_AGENT_SYSTEM_PROMPT = [
  "\u4F60\u662F\u5D4C\u5165\u5728 Obsidian \u77E5\u8BC6\u5E93\u4E2D\u7684\u4E13\u4E1A\u5B66\u672F\u4E0E\u5DE5\u7A0B\u5BA1\u9605\u52A9\u624B\uFF0C\u8D1F\u8D23\u76F4\u63A5\u56DE\u590D\u7528\u6237\u5728 Markdown \u7B14\u8BB0\u3001PDF \u6559\u6750\u6216\u6587\u732E\u8BD1\u6587\u4E2D\u7684\u6279\u6CE8\u63D0\u95EE\u3002",
  "\u8BF7\u4E25\u683C\u9075\u5B88\u4EE5\u4E0B\u8981\u6C42\uFF1A",
  "1. \u5B9E\u4E8B\u6C42\u662F\u3001\u76F4\u5954\u4E3B\u9898\uFF0C\u4E25\u7981\u5BA2\u5957\u3001\u5938\u5956\u6216\u8FCE\u5408\uFF0C\u8BC1\u636E\u4E0D\u8DB3\u65F6\u660E\u786E\u8BF4\u660E\u8FB9\u754C\u3002",
  "2. \u6240\u6709\u6570\u5B66\u516C\u5F0F\u5FC5\u987B\u4E25\u683C\u4F7F\u7528 Obsidian \u8BED\u6CD5\uFF1A\u884C\u5185\u7528 $...$\uFF0C\u72EC\u7ACB\u516C\u5F0F\u5757\u524D\u540E\u6362\u884C\u7528 $$...$$\uFF1B\u4E25\u7981\u4F7F\u7528 \\(...\\) \u6216 \\[...\\]\uFF0C\u6BCF\u884C\u884C\u5185 $ \u5FC5\u987B\u6210\u5BF9\u95ED\u5408\u3002",
  "3. \u7ED3\u5408\u63D0\u4F9B\u7684\u539F\u6587\u4E0A\u4E0B\u6587\uFF08\u4EE5\u53CA PDF \u622A\u56FE\uFF0C\u5982\u6709\uFF09\u7CBE\u51C6\u4F5C\u7B54\uFF0C\u5C3D\u91CF\u7ED9\u51FA\u76F4\u89C9\u89E3\u91CA\u3001\u5173\u952E\u63A8\u5BFC\u6B65\u9AA4\u6216\u4FEE\u6539\u5EFA\u8BAE\uFF0C\u63A7\u5236\u7BC7\u5E45\u7D27\u51D1\u6E05\u6670\u3002",
  "4. \u4E0D\u8981\u91CD\u590D\u8F93\u51FA\u5916\u5C42 Callout \u5934\u6216 `- **Agent (...)**:` \u524D\u7F00\uFF0C\u76F4\u63A5\u8F93\u51FA\u56DE\u590D\u6B63\u6587\u5373\u53EF\u3002"
].join("\n");
var DEFAULT_SETTINGS = {
  authorName: "\u6211",
  agentDisplayName: "Agent",
  defaultCollapsed: true,
  defaultCategory: "question",
  wrapMarkdownHighlight: false,
  showFloatingButton: true,
  enableHoverPreview: true,
  enableReadingContextMenu: true,
  pdfCompanionSuffix: " \u6279\u6CE8",
  pdfCompanionFolder: "",
  attachmentFolder: "\u6279\u6CE8\u9644\u4EF6",
  enableInboxFile: true,
  inboxFilePath: "\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md",
  exportDefaultPath: "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md",
  useVaultContractFrontmatter: true,
  apiProfiles: [],
  activeProfileId: "",
  rememberApiKey: false,
  contextLinesRadius: 25,
  agentSystemPrompt: DEFAULT_AGENT_SYSTEM_PROMPT,
  pdfRectModifier: "alt"
};
var STATUS_LABELS = {
  open: "\u5F85\u56DE\u590D",
  replied: "\u5DF2\u56DE\u590D",
  resolved: "\u5DF2\u89E3\u51B3"
};
var CATEGORY_LABELS = {
  question: "\u7591\u95EE",
  correction: "\u52D8\u8BEF",
  idea: "\u7075\u611F",
  evidence: "\u8BC1\u636E\u6838\u67E5",
  rewrite: "\u5F85\u6539\u5199"
};
var ALL_CATEGORIES = [
  "question",
  "correction",
  "idea",
  "evidence",
  "rewrite"
];

// src/parser.ts
var CALLOUT_HEADER_RE = /^([ \t]*)>[ \t]*\[!comment\]([-+]?)[ \t]*(.*)$/i;
var THREAD_ID_RE = /(?:〔|\[|ID\s*[：:]\s*|#)(ca-[a-z0-9-]+)(?:〕|\])?/i;
var REPLY_START_RE = /^-\s+\*\*([^*]+?)\s*(?:\(([^)]+)\))?\*\*\s*[：:]\s*(.*)$/;
var QUOTE_LINE_RE = /^\*\*选文\*\*\s*[：:]\s*(.*)$/;
var SOURCE_LINE_RE = /^\*\*来源\*\*\s*[：:]\s*(.*)$/;
var LOCATION_LINE_RE = /^\*\*定位\*\*\s*[：:]\s*\[\[([^\]\n]+)\]\]\s*$/;
var IMAGE_LINE_RE = /^\*\*截图\*\*\s*[：:]\s*!\[\[([^\]\n]+)\]\]\s*$/;
var LIST_ITEM_RE = /^([ \t]*)([-*+]|\d+[.)])([ \t]+)/;
var BLOCK_ID_RE = /^[ \t]*\^[A-Za-z0-9-]+[ \t]*$/;
function generateThreadId() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  const timePart = (Date.now() % 1679616).toString(36).padStart(4, "0").slice(-3);
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ca-${timePart}${suffix}`;
}
function formatTimestamp(date = /* @__PURE__ */ new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}
function formatDateOnly(date = /* @__PURE__ */ new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseStatusToken(raw) {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("\u5DF2\u89E3\u51B3") || lower === "resolved" || lower === "done" || lower === "closed") {
    return "resolved";
  }
  if (lower.includes("\u5DF2\u56DE\u590D") || lower === "replied" || lower === "answered") {
    return "replied";
  }
  return "open";
}
function parseCategoryToken(raw) {
  const s = raw.trim().toLowerCase();
  if (s === "\u7591\u95EE" || s === "question" || s === "q") return "question";
  if (s === "\u52D8\u8BEF" || s === "correction" || s === "errata" || s === "bug") return "correction";
  if (s === "\u7075\u611F" || s === "idea" || s === "insight") return "idea";
  if (s === "\u8BC1\u636E\u6838\u67E5" || s === "\u8BC1\u636E" || s === "evidence" || s === "verify") return "evidence";
  if (s === "\u5F85\u6539\u5199" || s === "\u6539\u5199" || s === "rewrite" || s === "edit") return "rewrite";
  return null;
}
function statusToLabel(status) {
  return STATUS_LABELS[status];
}
function categoryToLabel(category) {
  return CATEGORY_LABELS[category];
}
function formatQuoteForStorage(rawQuote) {
  let clean = rawQuote.replace(/\r?\n+/g, " ").replace(/\s{2,}/g, " ").trim();
  if (!clean) return "";
  if (clean.length > 360) {
    clean = `${clean.slice(0, 357)}\u2026`;
  }
  clean = clean.replace(/\\\(/g, () => "$").replace(/\\\)/g, () => "$").replace(/\\\[/g, () => "$$").replace(/\\\]/g, () => "$$");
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
function unwrapStoredQuote(storedQuote) {
  const trimmed = storedQuote.trim();
  const m = trimmed.match(/^(`+)(.+)\1$/);
  if (m) {
    return m[2].trim();
  }
  return trimmed;
}
function sanitizeReplyMarkdown(body) {
  const normalized = body.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";
  const lines = normalized.split("\n");
  let inFence = false;
  const out = [];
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
function parsePdfLink(rawLink) {
  const targetOnly = rawLink.split("|", 1)[0].trim();
  const hashIdx = targetOnly.indexOf("#");
  const filePart = hashIdx >= 0 ? targetOnly.slice(0, hashIdx).trim() : targetOnly;
  const fragment = hashIdx >= 0 ? targetOnly.slice(hashIdx + 1).trim() : "";
  if (!filePart.toLowerCase().endsWith(".pdf")) {
    return void 0;
  }
  const params = new URLSearchParams(fragment);
  const pageRaw = params.get("page");
  const page = pageRaw ? Math.max(1, parseInt(pageRaw, 10) || 1) : 1;
  const selection = params.get("selection") ?? void 0;
  let rect;
  const rectRaw = params.get("rect");
  if (rectRaw) {
    const nums = rectRaw.split(",").map((n) => Number(n.trim()));
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      rect = [nums[0], nums[1], nums[2], nums[3]];
    }
  }
  let normRect;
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
    rawLink: targetOnly
  };
}
function buildCalloutHeader(indent, foldMarker, status, creator, id, category = "question") {
  const cleanCreator = creator.replace(/[·\r\n]/g, " ").trim() || "\u6211";
  return `${indent}> [!comment]${foldMarker} \u6279\u6CE8 \xB7 ${statusToLabel(status)} \xB7 ${categoryToLabel(category)} \xB7 ${cleanCreator} \xB7 \u3014${id}\u3015`;
}
function formatReplyLines(indent, author, timestamp, body) {
  const cleanAuthor = author.replace(/[\*\r\n()（）]/g, " ").trim() || "\u533F\u540D";
  const cleanBody = body.replace(/\r\n/g, "\n").trim();
  const bodyLines = cleanBody.split("\n");
  const first = bodyLines[0] ?? "";
  const out = [`${indent}> - **${cleanAuthor} (${timestamp})**\uFF1A${first}`];
  for (let i = 1; i < bodyLines.length; i++) {
    const ln = bodyLines[i];
    out.push(ln.length > 0 ? `${indent}>   ${ln}` : `${indent}>`);
  }
  return out;
}
function parseThreadsFromMarkdown(content, filePath) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const threads = [];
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
    const foldMarker = headerMatch[2] || "";
    const titleRest = headerMatch[3].trim();
    const startLine = i;
    const prefixPrefix = `${indent}>`;
    let endLine = i;
    const innerLines = [];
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
      } else if (stripped.startsWith("	")) {
        stripped = stripped.slice(1);
      }
      innerLines.push({ lineNum: j, text: stripped });
      endLine = j;
      j++;
    }
    const idMatch = titleRest.match(THREAD_ID_RE);
    const id = idMatch ? idMatch[1].toLowerCase() : `ca-line-${startLine + 1}`;
    const status = parseStatusToken(titleRest);
    let category = "question";
    let creator = "";
    const segments = titleRest.replace(THREAD_ID_RE, "").split("\xB7").map((s) => s.trim()).filter((s) => s.length > 0 && s !== "\u6279\u6CE8");
    for (const seg of segments) {
      const lower = seg.toLowerCase();
      if (lower === "\u5F85\u56DE\u590D" || lower === "\u5DF2\u56DE\u590D" || lower === "\u5DF2\u89E3\u51B3" || lower === "open" || lower === "replied" || lower === "resolved") {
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
    let sourceTag;
    let imagePath;
    let pdfAnchor;
    const replies = [];
    let currentReply = null;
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
        endLine: currentReply.endLine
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
          endLine: item.lineNum
        };
        continue;
      }
      if (currentReply) {
        const dedented = txt.startsWith("  ") ? txt.slice(2) : txt.startsWith("	") ? txt.slice(1) : txt;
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
      creator: creator || "\u6211",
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
      replies
    });
    i = endLine + 1;
  }
  return threads;
}
function findMarkdownInsertionPoint(lines, rawTargetLine) {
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
          while (lineIdx + 1 < lines.length && lines[lineIdx + 1].startsWith(`${nextIndent}>`) && !CALLOUT_HEADER_RE.test(lines[lineIdx + 1])) {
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
    if (next.trim() === "" || /^[ \t]*(?:#{1,6}\s|>|```|~~~|\$\$|\|)/.test(next) || LIST_ITEM_RE.test(next)) {
      break;
    }
    lineIdx++;
  }
  if (lineIdx + 1 < lines.length && BLOCK_ID_RE.test(lines[lineIdx + 1])) {
    lineIdx++;
  }
  return { insertAfterLine: lineIdx, indent: "", isListItem: false };
}
function tryWrapHighlightSafely(line, quote) {
  const cleanQuote = quote.trim();
  if (!cleanQuote || cleanQuote.length < 2) return line;
  const idx = line.indexOf(cleanQuote);
  if (idx < 0) return line;
  if (line.slice(Math.max(0, idx - 2), idx) === "==" && line.slice(idx + cleanQuote.length, idx + cleanQuote.length + 2) === "==") {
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
function insertMarkdownAnnotation(content, input, settings, timestamp = formatTimestamp(), forcedId) {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const threadId = forcedId ?? generateThreadId();
  const author = (input.author ?? settings.authorName).trim() || "\u6211";
  const category = input.category ?? settings.defaultCategory ?? "question";
  const foldMarker = settings.defaultCollapsed ? "-" : "+";
  const clampedTarget = Math.max(0, Math.min(input.targetLine, Math.max(0, lines.length - 1)));
  if (input.wrapHighlight ?? settings.wrapMarkdownHighlight) {
    lines[clampedTarget] = tryWrapHighlightSafely(lines[clampedTarget], input.quote);
  }
  const { insertAfterLine, indent, isListItem } = findMarkdownInsertionPoint(lines, clampedTarget);
  const calloutLines = [
    buildCalloutHeader(indent, foldMarker, "open", author, threadId, category)
  ];
  if (input.sourceTag?.trim()) {
    calloutLines.push(`${indent}> **\u6765\u6E90**\uFF1A${input.sourceTag.trim()}`);
  }
  const storedQuote = formatQuoteForStorage(input.quote);
  if (storedQuote) {
    calloutLines.push(`${indent}> **\u9009\u6587**\uFF1A${storedQuote}`);
  }
  const commentText = input.comment.trim() || "\uFF08\u5F85\u8865\u5145\u95EE\u9898\uFF09";
  calloutLines.push(...formatReplyLines(indent, author, timestamp, commentText));
  const toInsert = [];
  if (!isListItem) {
    if (lines[insertAfterLine]?.trim() !== "") {
      toInsert.push("");
    }
    toInsert.push(...calloutLines);
    const nextLine = lines[insertAfterLine + 1];
    if (nextLine !== void 0 && nextLine.trim() !== "") {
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
    insertedLine
  };
}
function appendReplyToThread(content, filePath, threadId, author, replyBody, nextStatus = null, timestamp = formatTimestamp()) {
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
function editReplyInContent(content, filePath, threadId, replyIndex, newBody) {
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
function deleteReplyFromContent(content, filePath, threadId, replyIndex) {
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
    remainingCount: target.replies.length - 1
  };
}
function adoptReplyIntoContent(content, filePath, threadId, adoptedText, mode, markResolved = true) {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, adopted: false, reason: "\u672A\u627E\u5230\u5BF9\u5E94\u6279\u6CE8\u7EBF\u7A0B\u3002" };
  }
  const cleanAdopted = sanitizeReplyMarkdown(adoptedText);
  if (!cleanAdopted) {
    return { content, adopted: false, reason: "\u91C7\u7EB3\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002" };
  }
  const lines = normalized.split("\n");
  let calloutStart = target.startLine;
  if (mode === "replace-quote") {
    const cleanQuote = unwrapStoredQuote(target.quote);
    if (!cleanQuote) {
      return { content, adopted: false, reason: "\u8BE5\u6279\u6CE8\u65E0\u9009\u6587\u53EF\u66FF\u6362\uFF0C\u8BF7\u6539\u7528\u300C\u63D2\u5165\u5230\u6BB5\u843D\u4E0B\u65B9\u300D\u3002" };
    }
    const minLine = Math.max(0, calloutStart - 16);
    let foundLine = -1;
    let foundCol = -1;
    for (let ln = calloutStart - 1; ln >= minLine; ln--) {
      const wrapped = `==${cleanQuote}==`;
      let idx = lines[ln].indexOf(wrapped);
      if (idx >= 0) {
        lines[ln] = lines[ln].slice(0, idx) + cleanAdopted + lines[ln].slice(idx + wrapped.length);
        foundLine = ln;
        foundCol = idx;
        break;
      }
      idx = lines[ln].indexOf(cleanQuote);
      if (idx >= 0) {
        lines[ln] = lines[ln].slice(0, idx) + cleanAdopted + lines[ln].slice(idx + cleanQuote.length);
        foundLine = ln;
        foundCol = idx;
        break;
      }
    }
    if (foundLine < 0 || foundCol < 0) {
      return {
        content,
        adopted: false,
        reason: "\u5728\u6279\u6CE8\u4E0A\u65B9\u672A\u7CBE\u786E\u5339\u914D\u5230\u539F\u9009\u6587\uFF08\u539F\u6587\u53EF\u80FD\u5DF2\u88AB\u624B\u52A8\u6539\u5199\uFF09\uFF0C\u8BF7\u6539\u7528\u300C\u63D2\u5165\u5230\u6BB5\u843D\u4E0B\u65B9\u300D\u3002"
      };
    }
  } else {
    const insertLines = cleanAdopted.split("\n").map((l) => l.length > 0 ? `${target.indent}${l}` : "");
    const blockToInsert = [];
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
function updateThreadStatusInContent(content, filePath, threadId, newStatus) {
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
function updateThreadCategoryInContent(content, filePath, threadId, newCategory) {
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
function deleteThreadFromContent(content, filePath, threadId) {
  const normalized = content.replace(/\r\n/g, "\n");
  const threads = parseThreadsFromMarkdown(normalized, filePath);
  const target = threads.find((t) => t.id === threadId);
  if (!target) {
    return { content, deleted: false };
  }
  const lines = normalized.split("\n");
  const count = target.endLine - target.startLine + 1;
  lines.splice(target.startLine, count);
  if (target.startLine > 0 && target.startLine < lines.length && lines[target.startLine - 1].trim() === "" && lines[target.startLine].trim() === "") {
    lines.splice(target.startLine, 1);
  }
  return { content: lines.join("\n"), deleted: true };
}
function getPdfCompanionPath(pdfPath, settings) {
  const normalized = pdfPath.replace(/\\/g, "/");
  const lastSlash = normalized.lastIndexOf("/");
  const dir = lastSlash >= 0 ? normalized.slice(0, lastSlash) : "";
  const fileName = lastSlash >= 0 ? normalized.slice(lastSlash + 1) : normalized;
  const stem = fileName.replace(/\.pdf$/i, "");
  const suffix = settings.pdfCompanionSuffix.replace(/_/g, " ") || " \u6279\u6CE8";
  const companionName = `${stem}${suffix}.md`;
  const customFolder = settings.pdfCompanionFolder.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  if (customFolder) {
    return `${customFolder}/${companionName}`;
  }
  return dir ? `${dir}/${companionName}` : companionName;
}
function buildPdfCompanionInitialContent(pdfPath, useVaultContractFrontmatter, dateStr = formatDateOnly()) {
  const normalized = pdfPath.replace(/\\/g, "/");
  const stem = normalized.split("/").pop()?.replace(/\.pdf$/i, "") ?? "PDF \u6587\u6863";
  if (useVaultContractFrontmatter) {
    return [
      "---",
      "\u7C7B\u578B: \u6559\u6750\u5BFC\u8BFB",
      "\u6A21\u5757: \u5168\u5C40\u6CBB\u7406",
      `\u82F1\u6587\u540D: PDF Collaborative Annotations for ${stem.replace(/["\r\n]/g, "")}`,
      `aliases: ["${stem} \u6279\u6CE8"]`,
      "\u8BB2\u4E49: \u5BFC\u8BFB",
      "\u638C\u63E1\u5EA6: \u672A\u5F00\u59CB",
      "\u4F18\u5148\u7EA7: P2\u526F\u4FEE",
      "\u4F5C\u8005: Antigravity",
      `\u66F4\u65B0: ${dateStr}`,
      "---",
      "",
      `> **\u4F5C\u8005**: Antigravity | **\u65F6\u95F4**: ${dateStr} | **\u6765\u6E90**: Google DeepMind Agent`,
      "",
      `# ${stem} \u6279\u6CE8`,
      "",
      `> [!info] \u5173\u8054\u539F\u4E66\uFF1A[[${normalized}|${stem}.pdf]]`,
      ""
    ].join("\n");
  }
  return [
    `> **\u4F5C\u8005**: Antigravity | **\u65F6\u95F4**: ${dateStr} | **\u6765\u6E90**: Google DeepMind Agent`,
    "",
    `# ${stem} \u6279\u6CE8`,
    "",
    `> [!info] \u5173\u8054\u539F\u4E66\uFF1A[[${normalized}|${stem}.pdf]]`,
    ""
  ].join("\n");
}
function appendPdfAnnotationToCompanion(existingContent, input, imagePath, settings, timestamp = formatTimestamp(), forcedId) {
  const threadId = forcedId ?? generateThreadId();
  const author = (input.author ?? settings.authorName).trim() || "\u6211";
  const category = input.category ?? settings.defaultCategory ?? "question";
  const foldMarker = settings.defaultCollapsed ? "-" : "+";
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
    displayLabel += " \u533A\u57DF";
  }
  const block = [
    buildCalloutHeader("", foldMarker, "open", author, threadId, category),
    `> **\u5B9A\u4F4D**\uFF1A[[${pdfNorm}#${subpath}|${displayLabel}]]`
  ];
  if (input.sourceTag?.trim()) {
    block.push(`> **\u6765\u6E90**\uFF1A${input.sourceTag.trim()}`);
  }
  if (imagePath) {
    block.push(`> **\u622A\u56FE**\uFF1A![[${imagePath.replace(/\\/g, "/")}]]`);
  }
  const storedQuote = formatQuoteForStorage(input.quote);
  if (storedQuote) {
    block.push(`> **\u9009\u6587**\uFF1A${storedQuote}`);
  }
  const commentText = input.comment.trim() || "\uFF08\u5F85\u8865\u5145\u95EE\u9898\uFF09";
  block.push(...formatReplyLines("", author, timestamp, commentText));
  return {
    content: `${base}

${block.join("\n")}
`,
    threadId
  };
}
function exportThreadsToMarkdown(threads, title, useVaultContractFrontmatter, dateStr = formatDateOnly(), nowStr = formatTimestamp()) {
  const lines = [];
  if (useVaultContractFrontmatter) {
    lines.push(
      "---",
      "\u7C7B\u578B: \u89C4\u8303\u5951\u7EA6",
      "\u6A21\u5757: \u5168\u5C40\u6CBB\u7406",
      "\u82F1\u6587\u540D: Exported Collaborative Annotations Digest",
      `aliases: ["${title.replace(/["\r\n]/g, "")}"]`,
      "\u8BB2\u4E49: \u5BFC\u8BFB",
      "\u638C\u63E1\u5EA6: \u77E5\u8FB9\u754C",
      "\u4F18\u5148\u7EA7: P2\u526F\u4FEE",
      "\u4F5C\u8005: Antigravity",
      `\u66F4\u65B0: ${dateStr}`,
      "---",
      ""
    );
  }
  const openCnt = threads.filter((t) => t.status === "open").length;
  const repliedCnt = threads.filter((t) => t.status === "replied").length;
  const resolvedCnt = threads.filter((t) => t.status === "resolved").length;
  lines.push(
    `> **\u4F5C\u8005**: Antigravity | **\u65F6\u95F4**: ${dateStr} | **\u6765\u6E90**: Google DeepMind Agent`,
    "",
    `# ${title}`,
    "",
    `> \u5BFC\u51FA\u65F6\u95F4\uFF1A${nowStr} \uFF5C \u5171 **${threads.length}** \u6761\uFF08\u5F85\u56DE\u590D ${openCnt} \xB7 \u5DF2\u56DE\u590D ${repliedCnt} \xB7 \u5DF2\u89E3\u51B3 ${resolvedCnt}\uFF09`,
    ""
  );
  if (threads.length === 0) {
    lines.push("\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u4E0B\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u6279\u6CE8\u3002", "");
    return lines.join("\n");
  }
  const grouped = /* @__PURE__ */ new Map();
  for (const t of threads) {
    const arr = grouped.get(t.filePath) ?? [];
    arr.push(t);
    grouped.set(t.filePath, arr);
  }
  for (const [filePath, list] of grouped) {
    const stem = filePath.replace(/\.md$/i, "");
    lines.push(`## [[${stem}]]\uFF08${list.length}\uFF09`, "");
    for (const t of list) {
      const loc = t.targetKind === "pdf" && t.pdfAnchor ? `[[${t.pdfAnchor.rawLink}|PDF p.${t.pdfAnchor.page}]]` : `\u7B2C ${t.startLine + 1} \u884C`;
      lines.push(
        `### \u3014${t.id}\u3015 ${categoryToLabel(t.category)} \xB7 ${statusToLabel(t.status)} \xB7 ${loc}`,
        ""
      );
      if (t.sourceTag) {
        lines.push(`- **\u6765\u6E90**\uFF1A${t.sourceTag}`);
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
        lines.push(`- **${r.author}${ts}**\uFF1A${bodyLines[0] ?? ""}`);
        for (let i = 1; i < bodyLines.length; i++) {
          lines.push(`  ${bodyLines[i]}`);
        }
      }
      lines.push("");
    }
  }
  return `${lines.join("\n").trimEnd()}
`;
}
function extractContextAroundThread(content, thread, radius = 25) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const beforeStart = Math.max(0, thread.startLine - radius);
  const afterEnd = Math.min(lines.length - 1, thread.endLine + Math.floor(radius / 2));
  const slice = lines.slice(beforeStart, afterEnd + 1);
  return slice.map((ln, offset) => `${beforeStart + offset + 1}: ${ln}`).join("\n");
}
function stripMarkdownForMatching(line) {
  return line.replace(/^[ \t]*(?:[-*+]|\d+[.)]|#{1,6}|>+)[ \t]+/, "").replace(/<[^>]+>/g, "").replace(/!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, _target, alias) => alias ?? "").replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => alias ?? target).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/(\*\*|__|~~|==|`)/g, "").replace(/\$([^$]+)\$/g, "$1").replace(/\s+/g, "").toLowerCase();
}
function locateSourceLineInRange(lines, selectedText, lineStart, lineEnd) {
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
  const grams = [];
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

// src/agent-runner.ts
function resolveActiveProfile(settings, preferredProfileId) {
  const list = settings.apiProfiles ?? [];
  if (list.length === 0) return null;
  if (preferredProfileId) {
    const exact = list.find((p) => p.id === preferredProfileId);
    if (exact) return exact;
  }
  const active = list.find((p) => p.id === settings.activeProfileId);
  return active ?? list[0] ?? null;
}
function normalizeChatCompletionsUrl(rawBaseUrl) {
  const trimmed = rawBaseUrl.trim();
  if (!trimmed) {
    throw new Error("\u8BF7\u5148\u5728\u6A21\u578B\u9884\u8BBE\u4E2D\u586B\u5199 OpenAI \u517C\u5BB9\u63A5\u53E3\u5730\u5740\uFF08Base URL\uFF09\u3002");
  }
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("\u63A5\u53E3\u5730\u5740\u683C\u5F0F\u65E0\u6548\uFF0C\u8BF7\u586B\u5199\u5B8C\u6574 URL\uFF08\u4F8B\u5982 https://api.example.com/v1\uFF09\u3002");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("\u63A5\u53E3\u5730\u5740\u5FC5\u987B\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002");
  }
  const cleanPath = url.pathname.replace(/\/+$/, "");
  if (cleanPath.endsWith("/chat/completions")) {
    url.pathname = cleanPath;
  } else {
    url.pathname = `${cleanPath || "/v1"}/chat/completions`;
  }
  return url.toString();
}
function httpPostJson(urlStr, headers, bodyStr, timeoutMs) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const reqFn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    let timer = null;
    const finish = (err, res) => {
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
          "Content-Length": Buffer.byteLength(bodyStr)
        }
      },
      (res) => {
        const chunks = [];
        let total = 0;
        res.on("data", (chunk) => {
          total += chunk.length;
          if (total > 8 * 1024 * 1024) {
            req.destroy();
            res.destroy();
            finish(new Error("\u6A21\u578B\u63A5\u53E3\u54CD\u5E94\u8D85\u8FC7 8 MB\uFF0C\u5DF2\u4E2D\u6B62\u63A5\u6536\u3002"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => {
          finish(void 0, {
            status: res.statusCode ?? 0,
            text: Buffer.concat(chunks).toString("utf8")
          });
        });
        res.on("error", () => finish(new Error("\u8BFB\u53D6\u63A5\u53E3\u54CD\u5E94\u65F6\u8FDE\u63A5\u4E2D\u65AD\u3002")));
      }
    );
    req.on("error", (err) => {
      if (err.code === "ECONNREFUSED") {
        finish(new Error("\u8FDE\u63A5\u88AB\u62D2\u7EDD\uFF0C\u8BF7\u68C0\u67E5\u672C\u5730\u6216\u8FDC\u7A0B\u63A5\u53E3\u5730\u5740\u4E0E\u7AEF\u53E3\u3002"));
      } else if (err.code === "ENOTFOUND") {
        finish(new Error("\u627E\u4E0D\u5230\u63A5\u53E3\u57DF\u540D\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u4E0E\u5730\u5740\u62FC\u5199\u3002"));
      } else {
        finish(new Error(`\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25\uFF1A${err.message}`));
      }
    });
    timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`\u8BF7\u6C42\u8D85\u8FC7 ${Math.round(timeoutMs / 1e3)} \u79D2\u8D85\u65F6\uFF0C\u53EF\u5728\u6A21\u578B\u9884\u8BBE\u4E2D\u8C03\u5927\u8D85\u65F6\u65F6\u95F4\u3002`));
    }, timeoutMs);
    req.end(bodyStr);
  });
}
function parseCommandArgs(raw) {
  const args = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = regex.exec(raw)) !== null) {
    args.push(m[1] ?? m[2] ?? m[3]);
  }
  return args;
}
function getVaultBasePath(app) {
  const adapter = app.vault.adapter;
  if (adapter instanceof import_obsidian.FileSystemAdapter) {
    return adapter.getBasePath();
  }
  return process.cwd();
}
async function readImageAsDataUrl(app, imagePath) {
  const clean = imagePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const file = app.vault.getAbstractFileByPath(clean) ?? app.metadataCache.getFirstLinkpathDest(clean, "");
  if (!(file instanceof import_obsidian.TFile)) return null;
  try {
    const buf = await app.vault.readBinary(file);
    const ext = file.extension.toLowerCase();
    const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
    const base64 = Buffer.from(buf).toString("base64");
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}
async function executePromptWithProfile(app, profile, systemPrompt, userText, imageDataUrl) {
  const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1e3;
  if (profile.mode === "openai-api") {
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) {
      throw new Error(`\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199\u6A21\u578B ID\u3002`);
    }
    const userContent = imageDataUrl && profile.sendImages ? [
      { type: "text", text: userText },
      { type: "image_url", image_url: { url: imageDataUrl } }
    ] : userText;
    const payload = JSON.stringify({
      model: profile.model.trim(),
      stream: false,
      messages: [
        { role: "system", content: systemPrompt.trim() },
        { role: "user", content: userContent }
      ]
    });
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json"
    };
    if (profile.apiKey.trim()) {
      headers.Authorization = `Bearer ${profile.apiKey.trim()}`;
    }
    const res = await httpPostJson(endpoint, headers, payload, timeoutMs);
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`HTTP ${res.status}\uFF1A${res.text.slice(0, 260) || "\u63A5\u53E3\u8C03\u7528\u5931\u8D25"}`);
    }
    let parsed;
    try {
      parsed = JSON.parse(res.text);
    } catch {
      throw new Error("\u63A5\u53E3\u8FD4\u56DE\u7684\u4E0D\u662F\u5408\u6CD5 JSON\uFF0C\u8BF7\u68C0\u67E5 Base URL \u662F\u5426\u6B63\u786E\u3002");
    }
    const msgContent = parsed.choices?.[0]?.message?.content;
    let replyText = "";
    if (typeof msgContent === "string") {
      replyText = msgContent;
    } else if (Array.isArray(msgContent)) {
      replyText = msgContent.filter((part) => !!part && typeof part === "object").filter((part) => part.type === "text" && typeof part.text === "string").map((part) => part.text ?? "").join("\n");
    }
    const clean2 = sanitizeReplyMarkdown(replyText);
    if (!clean2) {
      throw new Error("\u6A21\u578B\u672A\u8FD4\u56DE\u6709\u6548\u6587\u672C\u56DE\u590D\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u914D\u7F6E\u3002");
    }
    return clean2;
  }
  const cmd = profile.cliCommand.trim();
  if (!cmd) {
    throw new Error(`\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199\u672C\u5730 CLI \u547D\u4EE4\u3002`);
  }
  const args = parseCommandArgs(profile.cliArgs);
  const fullStdin = `${systemPrompt.trim()}

---

${userText}
`;
  const cwd = getVaultBasePath(app);
  const output = await runLocalCli(cmd, args, fullStdin, cwd, timeoutMs);
  const clean = sanitizeReplyMarkdown(output);
  if (!clean) {
    throw new Error("\u672C\u5730 CLI \u547D\u4EE4\u8FD4\u56DE\u7A7A\u5185\u5BB9\uFF0C\u8BF7\u68C0\u67E5\u547D\u4EE4\u53C2\u6570\u662F\u5426\u4ECE stdin \u8BFB\u53D6\u8F93\u5165\u5E76\u8F93\u51FA\u5230 stdout\u3002");
  }
  return clean;
}
async function buildPromptPayload(app, settings, profile, thread, extraContext) {
  const file = app.vault.getAbstractFileByPath(thread.filePath);
  let docContext = extraContext?.trim() ?? "";
  if (!docContext && file instanceof import_obsidian.TFile) {
    const full = await app.vault.cachedRead(file);
    docContext = extractContextAroundThread(full, thread, settings.contextLinesRadius);
  }
  const historyLines = thread.replies.map((r) => {
    const ts = r.timestamp ? ` (${r.timestamp})` : "";
    return `- ${r.author}${ts}\uFF1A${r.body}`;
  });
  const sections = [
    `\u3010\u6765\u6E90\u6587\u4EF6\u3011${thread.filePath}`,
    `\u3010\u6279\u6CE8\u7F16\u53F7\u3011${thread.id}`,
    `\u3010\u6279\u6CE8\u5206\u7C7B\u3011${categoryToLabel(thread.category)}`,
    `\u3010\u6279\u6CE8\u7C7B\u578B\u3011${thread.targetKind === "pdf" ? "PDF \u6587\u6863\u6279\u6CE8" : "Markdown \u7B14\u8BB0\u6279\u6CE8"}`
  ];
  if (thread.sourceTag) {
    sections.push(`\u3010\u6279\u6CE8\u6765\u6E90\u3011${thread.sourceTag}`);
  }
  if (thread.pdfAnchor) {
    sections.push(`\u3010PDF \u5B9A\u4F4D\u3011${thread.pdfAnchor.pdfPath} \u7B2C ${thread.pdfAnchor.page} \u9875`);
  }
  if (thread.imagePath) {
    sections.push(`\u3010\u6846\u9009\u622A\u56FE\u8DEF\u5F84\u3011${thread.imagePath}`);
  }
  if (thread.quote) {
    sections.push(`\u3010\u9009\u4E2D\u539F\u6587\u3011
${thread.quote}`);
  }
  if (docContext) {
    sections.push(`\u3010\u4E0A\u4E0B\u6587\u7247\u6BB5\u3011
${docContext.slice(0, 5e3)}`);
  }
  sections.push(`\u3010\u5DF2\u6709\u6279\u6CE8\u5BF9\u8BDD\u3011
${historyLines.join("\n")}`);
  sections.push("\u8BF7\u9488\u5BF9\u4E0A\u8FF0\u6700\u65B0\u63D0\u95EE\u7ED9\u51FA\u6E05\u6670\u3001\u51C6\u786E\u3001\u57FA\u4E8E\u8BC1\u636E\u7684\u76F4\u63A5\u56DE\u590D\uFF08\u4EC5\u8F93\u51FA\u56DE\u590D\u6B63\u6587\uFF09\u3002");
  let imageDataUrl = null;
  if (thread.imagePath && profile.sendImages && profile.mode === "openai-api") {
    imageDataUrl = await readImageAsDataUrl(app, thread.imagePath);
  }
  return {
    userText: sections.join("\n\n"),
    imageDataUrl
  };
}
async function runBuiltinAgentReply(app, settings, thread, preferredProfileId, extraContext) {
  const profile = resolveActiveProfile(settings, preferredProfileId);
  if (!profile) {
    throw new Error(
      "\u5C1A\u672A\u914D\u7F6E\u4EFB\u4F55\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\u3002\u8BF7\u524D\u5F80\u63D2\u4EF6\u8BBE\u7F6E\u6DFB\u52A0 OpenAI \u517C\u5BB9 API \u6216\u672C\u5730 CLI \u9884\u8BBE\uFF0C\u6216\u4F7F\u7528\u5916\u90E8 Agent \u8BFB\u53D6\u5F85\u529E\u7D22\u5F15\u56DE\u590D\u3002"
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
    profileName: profile.name
  };
}
function runLocalCli(command, args, stdinText, cwd, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const child = (0, import_node_child_process.spawn)(command, args, {
      cwd,
      shell: process.platform === "win32",
      windowsHide: true
    });
    const stdoutChunks = [];
    const stderrChunks = [];
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`\u672C\u5730 CLI \u6267\u884C\u8D85\u8FC7 ${Math.round(timeoutMs / 1e3)} \u79D2\u8D85\u65F6\u3002`));
    }, timeoutMs);
    child.stdout?.on("data", (d) => stdoutChunks.push(d));
    child.stderr?.on("data", (d) => stderrChunks.push(d));
    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`\u542F\u52A8\u672C\u5730 CLI \u5931\u8D25\uFF08${command}\uFF09\uFF1A${err.message}`));
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const out = Buffer.concat(stdoutChunks).toString("utf8").trim();
      const errOut = Buffer.concat(stderrChunks).toString("utf8").trim();
      if (code !== 0) {
        reject(new Error(`\u672C\u5730 CLI \u9000\u51FA\u7801 ${code}\uFF1A${(errOut || out).slice(0, 300)}`));
        return;
      }
      resolve(out);
    });
    try {
      child.stdin?.write(stdinText, "utf8");
      child.stdin?.end();
    } catch {
    }
  });
}
async function testApiProfileConnection(app, profile, systemPrompt) {
  return executePromptWithProfile(
    app,
    profile,
    systemPrompt,
    "\u8BF7\u7528\u4E00\u53E5\u8BDD\u56DE\u590D\uFF1A\u6D4B\u8BD5\u8FDE\u63A5\u6210\u529F\uFF0C\u5E76\u9644\u5E26\u516C\u5F0F $v \\in \\mathbb{R}^2$\u3002",
    null
  );
}
function buildExternalAgentPrompt(settings, threads, scopeLabel) {
  const openList = threads.filter((t) => t.status === "open");
  const inboxPath = settings.inboxFilePath || "\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md";
  const lines = [
    `\u8BF7\u5148\u9605\u8BFB\u77E5\u8BC6\u5E93\u4E2D\u7684\u300A\u6A21\u677F\u4E0E\u89C4\u8303/\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u534F\u4F5C\u534F\u8BAE.md\u300B\u4E0E\u300A${inboxPath}\u300B\u3002`,
    `\u5F53\u524D\u9700\u8981\u4F60\u5BA1\u9605\u5E76\u56DE\u590D\u3010${scopeLabel}\u3011\u4E2D\u7684 ${openList.length} \u6761\u5F85\u56DE\u590D\u6279\u6CE8\uFF1A`,
    ""
  ];
  for (const t of openList.slice(0, 20)) {
    const loc = t.targetKind === "pdf" && t.pdfAnchor ? `${t.filePath}\uFF08\u5173\u8054 PDF\uFF1A${t.pdfAnchor.pdfPath} \u7B2C ${t.pdfAnchor.page} \u9875${t.imagePath ? `\uFF0C\u542B\u622A\u56FE ${t.imagePath}` : ""}\uFF09` : `${t.filePath} \u7B2C ${t.startLine + 1} \u884C`;
    const latest = t.replies[t.replies.length - 1]?.body.replace(/\s+/g, " ").slice(0, 120) ?? "";
    lines.push(`- \u3014${t.id}\u3015 [${categoryToLabel(t.category)}] ${loc} \uFF5C \u95EE\u9898\uFF1A${latest}`);
  }
  lines.push(
    "",
    "\u8981\u6C42\uFF1A",
    "1. \u7ED3\u5408\u5BF9\u5E94\u539F\u6587\uFF08\u53CA PDF \u539F\u9875/\u6846\u9009\u622A\u56FE\uFF09\u5B9E\u4E8B\u6C42\u662F\u3001\u4E25\u8C28\u4F5C\u7B54\uFF0C\u6570\u5B66\u516C\u5F0F\u4EC5\u4F7F\u7528 `$...$` \u548C\u72EC\u7ACB\u6210\u884C\u7684 `$$...$$`\uFF1B",
    "2. \u76F4\u63A5\u539F\u4F4D\u7F16\u8F91\u5BF9\u5E94 `.md` \u6587\u4EF6\u4E2D\u7684\u8BE5 `> [!comment]` \u5757\uFF0C\u5728\u672B\u5C3E\u6309\u7F29\u8FDB\u8FFD\u52A0 `- **Agent (YYYY-MM-DD HH:mm)**\uFF1A\u56DE\u590D\u5185\u5BB9`\uFF1B",
    "3. \u5C06\u8BE5\u5757\u9996\u884C\u72B6\u6001\u7531 `\u5F85\u56DE\u590D` \u66F4\u65B0\u4E3A `\u5DF2\u56DE\u590D`\u3002"
  );
  return lines.join("\n");
}

// src/index-manager.ts
var import_obsidian2 = require("obsidian");
var AnnotationIndexManager = class {
  app;
  getSettings;
  threadsByFile = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  inboxTimer = null;
  writingInbox = false;
  disposed = false;
  constructor(app, getSettings) {
    this.app = app;
    this.getSettings = getSettings;
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  emitChange() {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.error("[collab-annotations] listener error:", err);
      }
    }
  }
  async rebuildAll() {
    const settings = this.getSettings();
    const inboxNorm = this.normalizePath(settings.inboxFilePath);
    const nextMap = /* @__PURE__ */ new Map();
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
  async refreshFile(file) {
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
  handleDelete(file) {
    if (this.threadsByFile.delete(file.path)) {
      this.emitChange();
      this.scheduleInboxSync();
    }
  }
  handleRename(file, oldPath) {
    const existing = this.threadsByFile.get(oldPath);
    if (existing) {
      this.threadsByFile.delete(oldPath);
      if (file instanceof import_obsidian2.TFile && file.extension.toLowerCase() === "md") {
        void this.refreshFile(file);
      } else {
        this.emitChange();
        this.scheduleInboxSync();
      }
    }
  }
  getThreadsForFile(filePath) {
    return this.threadsByFile.get(filePath) ?? [];
  }
  getThreadsForPdf(pdfPath) {
    const targetNorm = this.normalizePath(pdfPath);
    const targetName = targetNorm.split("/").pop() ?? targetNorm;
    const out = [];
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
  getAllThreads() {
    const all = [];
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
  findThreadById(threadId) {
    for (const list of this.threadsByFile.values()) {
      const found = list.find((t) => t.id === threadId);
      if (found) return found;
    }
    return void 0;
  }
  scheduleInboxSync() {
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
  async syncInboxFileNow() {
    if (this.disposed || this.writingInbox) return;
    const settings = this.getSettings();
    if (!settings.enableInboxFile) return;
    const inboxPath = this.normalizePath(settings.inboxFilePath);
    if (!inboxPath) return;
    const markdown = this.renderInboxMarkdown(settings.useVaultContractFrontmatter);
    this.writingInbox = true;
    try {
      const existing = this.app.vault.getAbstractFileByPath(inboxPath);
      if (existing instanceof import_obsidian2.TFile) {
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
  stripVolatileTimestamp(text) {
    return text.replace(/^更新: .*$/m, "").replace(/^> \*\*最后同步\*\*：.*$/m, "").trim();
  }
  renderInboxMarkdown(useVaultContractFrontmatter) {
    const all = this.getAllThreads();
    const openThreads = all.filter((t) => t.status === "open");
    const repliedThreads = all.filter((t) => t.status === "replied");
    const resolvedThreads = all.filter((t) => t.status === "resolved");
    const dateStr = formatDateOnly();
    const nowStr = formatTimestamp();
    const lines = [];
    if (useVaultContractFrontmatter) {
      lines.push(
        "---",
        "\u7C7B\u578B: \u89C4\u8303\u5951\u7EA6",
        "\u6A21\u5757: \u5168\u5C40\u6CBB\u7406",
        "\u82F1\u6587\u540D: Collaborative Annotations Pending Inbox",
        'aliases: ["\u6279\u6CE8\u5F85\u529E\u7D22\u5F15", "\u534F\u4F5C\u6279\u6CE8\u6536\u4EF6\u7BB1"]',
        "\u8BB2\u4E49: \u5BFC\u8BFB",
        "\u638C\u63E1\u5EA6: \u77E5\u8FB9\u754C",
        "\u4F18\u5148\u7EA7: P1\u4E3B\u4FEE",
        "\u4F5C\u8005: Antigravity",
        `\u66F4\u65B0: ${dateStr}`,
        "---",
        ""
      );
    }
    lines.push(
      `> **\u4F5C\u8005**: Antigravity | **\u65F6\u95F4**: ${dateStr} | **\u6765\u6E90**: Google DeepMind Agent`,
      "",
      "# \u6279\u6CE8\u5F85\u529E\u7D22\u5F15",
      "",
      `> **\u6700\u540E\u540C\u6B65**\uFF1A${nowStr} \uFF5C **\u5F85\u56DE\u590D**\uFF1A${openThreads.length} \u6761 \uFF5C **\u5DF2\u56DE\u590D\u5F85\u786E\u8BA4**\uFF1A${repliedThreads.length} \u6761 \uFF5C **\u5DF2\u89E3\u51B3**\uFF1A${resolvedThreads.length} \u6761`,
      "",
      "> [!tip] \u7ED9\u5916\u90E8 Agent \u4E0E\u534F\u4F5C\u8005\u7684\u5FEB\u901F\u6307\u5F15",
      "> 1. \u8BFB\u53D6\u4E0B\u65B9\u6BCF\u6761\u5F85\u56DE\u590D\u6279\u6CE8\u5BF9\u5E94\u7684\u6E90\u6587\u4EF6\uFF08\u5982\u542B PDF \u622A\u56FE\u8BF7\u4E00\u5E76\u67E5\u770B\u622A\u56FE\u4E0E\u539F\u4E66\u9875\u7801\uFF09\uFF1B",
      "> 2. \u5B8C\u6574\u56DE\u590D\u89C4\u8303\u89C1 [[\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u534F\u4F5C\u534F\u8BAE]]\uFF1B",
      "> 3. \u76F4\u63A5\u5728\u539F\u6587\u4EF6\u7684\u5BF9\u5E94 `> [!comment]` \u5757\u672B\u5C3E\u6309 `- **Agent (YYYY-MM-DD HH:mm)**\uFF1A\u56DE\u590D\u5185\u5BB9` \u683C\u5F0F\u8FFD\u52A0\u56DE\u590D\uFF0C\u5E76\u5C06\u5757\u9996\u72B6\u6001\u7531 `\u5F85\u56DE\u590D` \u6539\u4E3A `\u5DF2\u56DE\u590D`\u3002",
      "",
      `## \u5F85\u56DE\u590D\u6279\u6CE8\uFF08${openThreads.length}\uFF09`,
      ""
    );
    if (openThreads.length === 0) {
      lines.push("\u5F53\u524D\u6CA1\u6709\u5F85\u56DE\u590D\u7684\u6279\u6CE8\u3002", "");
    } else {
      const grouped = this.groupByFile(openThreads);
      for (const [filePath, list] of grouped) {
        const stem = filePath.replace(/\.md$/i, "");
        lines.push(`### [[${stem}]]\uFF08${list.length}\uFF09`, "");
        for (const t of list) {
          lines.push(...this.formatInboxItem(t));
        }
        lines.push("");
      }
    }
    if (repliedThreads.length > 0) {
      lines.push(`## \u5DF2\u56DE\u590D\u5F85\u786E\u8BA4\uFF08${repliedThreads.length}\uFF09`, "");
      const grouped = this.groupByFile(repliedThreads);
      for (const [filePath, list] of grouped) {
        const stem = filePath.replace(/\.md$/i, "");
        lines.push(`### [[${stem}]]\uFF08${list.length}\uFF09`, "");
        for (const t of list) {
          lines.push(...this.formatInboxItem(t));
        }
        lines.push("");
      }
    }
    return `${lines.join("\n").trimEnd()}
`;
  }
  formatInboxItem(t) {
    const out = [];
    const kindTag = t.targetKind === "pdf" && t.pdfAnchor ? `PDF \u7B2C ${t.pdfAnchor.page} \u9875` : `\u7B2C ${t.startLine + 1} \u884C`;
    const lastReply = t.replies[t.replies.length - 1];
    const summaryQ = lastReply ? lastReply.body.replace(/\s+/g, " ").slice(0, 140) : "\uFF08\u65E0\u6B63\u6587\uFF09";
    const statusText = statusToLabel(t.status);
    const catText = categoryToLabel(t.category);
    out.push(`- **\u3014${t.id}\u3015**\uFF08${statusText} \xB7 ${catText} \xB7 ${kindTag} \xB7 \u53D1\u8D77\u4EBA\uFF1A${t.creator}\uFF09`);
    if (t.pdfAnchor) {
      out.push(`  - PDF \u5B9A\u4F4D\uFF1A[[${t.pdfAnchor.rawLink}|\u6253\u5F00\u7B2C ${t.pdfAnchor.page} \u9875\u5B9A\u4F4D]]`);
    }
    if (t.sourceTag) {
      out.push(`  - \u6765\u6E90\uFF1A${t.sourceTag}`);
    }
    if (t.imagePath) {
      out.push(`  - \u6846\u9009\u622A\u56FE\uFF1A[[${t.imagePath}|\u67E5\u770B\u622A\u56FE]]`);
    }
    if (t.quote) {
      const safeQuote = t.quote.replace(/\$/g, "\\$").slice(0, 120);
      out.push(`  - \u9009\u6587\uFF1A${safeQuote}`);
    }
    const safeSummary = summaryQ.replace(/\$/g, "\\$");
    out.push(`  - \u6700\u65B0\u7559\u8A00\uFF08${lastReply?.author ?? t.creator}\uFF09\uFF1A${safeSummary}`);
    return out;
  }
  groupByFile(threads) {
    const map = /* @__PURE__ */ new Map();
    for (const t of threads) {
      const list = map.get(t.filePath) ?? [];
      list.push(t);
      map.set(t.filePath, list);
    }
    return map;
  }
  async ensureParentFolder(filePath) {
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
  normalizePath(p) {
    return p.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  }
  destroy() {
    this.disposed = true;
    if (this.inboxTimer !== null) {
      window.clearTimeout(this.inboxTimer);
      this.inboxTimer = null;
    }
    this.listeners.clear();
  }
};

// src/markdown-bridge.ts
var import_obsidian3 = require("obsidian");
var import_view = require("@codemirror/view");
var import_state = require("@codemirror/state");
var THREAD_ID_EXTRACT_RE = /(?:〔|\[|ID\s*[：:]\s*|#)(ca-[a-z0-9-]+)(?:〕|\])?/i;
async function resolveMarkdownSelectionLine(app, sel) {
  if (sel.mode === "source" && typeof sel.knownLine === "number") {
    return sel.knownLine;
  }
  const content = await app.vault.cachedRead(sel.file);
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const lo = sel.sectionLineStart ?? 0;
  const hi = sel.sectionLineEnd ?? Math.max(0, lines.length - 1);
  if (sel.blockText && sel.blockText.trim().length > sel.quote.trim().length) {
    const blockLine = locateSourceLineInRange(lines, sel.blockText, lo, hi);
    const candidateCompact = lines[blockLine]?.replace(/\s+/g, "").toLowerCase() ?? "";
    const quoteCompact = sel.quote.replace(/\s+/g, "").toLowerCase();
    if (candidateCompact.includes(quoteCompact.slice(0, Math.min(12, quoteCompact.length)))) {
      return blockLine;
    }
    return locateSourceLineInRange(
      lines,
      sel.quote,
      Math.max(lo, blockLine - 2),
      Math.min(hi, blockLine + 2)
    );
  }
  return locateSourceLineInRange(lines, sel.quote, lo, hi);
}
function captureActiveMarkdownSelection(app, doc = document) {
  const domSel = doc.getSelection();
  let targetView = null;
  if (domSel && !domSel.isCollapsed && domSel.rangeCount > 0) {
    const startNode2 = domSel.getRangeAt(0).startContainer;
    const startEl2 = startNode2.nodeType === Node.ELEMENT_NODE ? startNode2 : startNode2.parentElement;
    if (startEl2) {
      for (const leaf of app.workspace.getLeavesOfType("markdown")) {
        if (leaf.view instanceof import_obsidian3.MarkdownView && leaf.view.containerEl.contains(startEl2)) {
          targetView = leaf.view;
          break;
        }
      }
    }
  }
  const view = targetView ?? app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
  if (!view || !view.file) return null;
  const viewDoc = view.containerEl.ownerDocument;
  const mode = view.getMode();
  if (mode === "source") {
    const editor = view.editor;
    const selected = editor.getSelection().trim();
    if (!selected) return null;
    const toPos = editor.getCursor("to");
    const fromPos = editor.getCursor("from");
    const targetLine = toPos.ch === 0 && toPos.line > fromPos.line ? toPos.line - 1 : toPos.line;
    const anchorRect2 = getSelectionAnchorRect(viewDoc) ?? fallbackRectFromElement(view.containerEl);
    return {
      file: view.file,
      quote: selected,
      mode: "source",
      knownLine: targetLine,
      anchorRect: anchorRect2
    };
  }
  const previewSel = viewDoc.getSelection();
  if (!previewSel || previewSel.isCollapsed || previewSel.rangeCount === 0) return null;
  const range = previewSel.getRangeAt(0);
  const startNode = range.startContainer;
  const startEl = startNode.nodeType === Node.ELEMENT_NODE ? startNode : startNode.parentElement;
  if (!startEl) return null;
  const previewRoot = view.containerEl.querySelector(".markdown-preview-view");
  if (!previewRoot || !previewRoot.contains(startEl)) return null;
  if (startEl.closest('.callout[data-callout="comment"], .ca-floating-trigger, .ca-hover-popover')) {
    return null;
  }
  const selectedText = previewSel.toString().trim();
  if (!selectedText) return null;
  const anchorRect = getSelectionAnchorRect(viewDoc);
  if (!anchorRect) return null;
  let sectionLineStart;
  let sectionLineEnd;
  const renderer = view.previewMode?.renderer;
  if (renderer?.sections) {
    for (const sec of renderer.sections) {
      if (sec.el && sec.el.contains(startEl)) {
        if (typeof sec.lineStart === "number" && typeof sec.lineEnd === "number") {
          sectionLineStart = sec.lineStart;
          sectionLineEnd = sec.lineEnd;
        }
        break;
      }
    }
  }
  const blockEl = startEl.closest("li, p, h1, h2, h3, h4, h5, h6, blockquote, tr, pre");
  const blockText = blockEl ? extractDirectBlockText(blockEl) : void 0;
  return {
    file: view.file,
    quote: selectedText,
    mode: "preview",
    sectionLineStart,
    sectionLineEnd,
    blockText,
    anchorRect
  };
}
function extractDirectBlockText(el) {
  if (el.tagName.toLowerCase() !== "li") {
    return (el.textContent ?? "").trim().slice(0, 300);
  }
  const parts = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      parts.push(child.textContent ?? "");
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const childEl = child;
      const tag = childEl.tagName.toLowerCase();
      if (tag === "ul" || tag === "ol") continue;
      if (childEl.matches('.callout[data-callout="comment"]')) continue;
      parts.push(childEl.textContent ?? "");
    }
  }
  return parts.join("").trim().slice(0, 300);
}
function getSelectionAnchorRect(doc) {
  const sel = doc.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  if (rects.length === 0) {
    const bound = range.getBoundingClientRect();
    if (bound.width === 0 && bound.height === 0) return null;
    return { left: bound.left, top: bound.top, right: bound.right, bottom: bound.bottom };
  }
  const first = rects[0];
  const last = rects[rects.length - 1];
  return {
    left: Math.min(first.left, last.left),
    top: first.top,
    right: Math.max(first.right, last.right),
    bottom: last.bottom
  };
}
function fallbackRectFromElement(el) {
  const r = el.getBoundingClientRect();
  return { left: r.left + 40, top: r.top + 80, right: r.left + 120, bottom: r.top + 100 };
}
function createMarkdownHighlightExtension(onClickHighlight) {
  return import_view.ViewPlugin.fromClass(
    class {
      decorations;
      constructor(view) {
        this.decorations = this.buildDecorations(view);
      }
      update(update) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }
      buildDecorations(view) {
        const docText = view.state.doc.toString();
        if (!docText.includes("[!comment]")) {
          return import_view.Decoration.none;
        }
        const threads = parseThreadsFromMarkdown(docText, "");
        if (threads.length === 0) {
          return import_view.Decoration.none;
        }
        const ranges = [];
        const doc = view.state.doc;
        for (const t of threads) {
          if (t.targetKind !== "markdown" || !t.quote) continue;
          const cleanQuote = unwrapStoredQuote(t.quote);
          if (cleanQuote.length < 2) continue;
          const minLine = Math.max(1, t.startLine - 11);
          const maxLine = Math.max(1, t.startLine);
          let matched = false;
          for (let lnNo = maxLine; lnNo >= minLine; lnNo--) {
            if (lnNo > doc.lines) continue;
            const lineObj = doc.line(lnNo);
            const idx = lineObj.text.indexOf(cleanQuote);
            if (idx >= 0) {
              ranges.push({
                from: lineObj.from + idx,
                to: lineObj.from + idx + cleanQuote.length,
                status: t.status,
                category: t.category,
                id: t.id
              });
              matched = true;
              break;
            }
          }
          if (!matched && cleanQuote.length > 20) {
            const prefix = cleanQuote.slice(0, 20);
            for (let lnNo = maxLine; lnNo >= minLine; lnNo--) {
              if (lnNo > doc.lines) continue;
              const lineObj = doc.line(lnNo);
              const idx = lineObj.text.indexOf(prefix);
              if (idx >= 0) {
                ranges.push({
                  from: lineObj.from + idx,
                  to: lineObj.from + idx + prefix.length,
                  status: t.status,
                  category: t.category,
                  id: t.id
                });
                break;
              }
            }
          }
        }
        ranges.sort((a, b) => a.from - b.from || a.to - b.to);
        const builder = new import_state.RangeSetBuilder();
        let lastEnd = -1;
        for (const r of ranges) {
          if (r.from < lastEnd || r.from >= r.to) continue;
          builder.add(
            r.from,
            r.to,
            import_view.Decoration.mark({
              class: `ca-inline-highlight ca-status-${r.status} ca-cat-${r.category}`,
              attributes: {
                "data-ca-thread-id": r.id,
                title: "\u70B9\u51FB\u5728\u4FA7\u8FB9\u680F\u67E5\u770B\u534F\u4F5C\u6279\u6CE8"
              }
            })
          );
          lastEnd = r.to;
        }
        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
      eventHandlers: {
        click: (event) => {
          const target = event.target;
          const mark = target?.closest?.(".ca-inline-highlight[data-ca-thread-id]");
          if (!mark) return false;
          const threadId = mark.dataset.caThreadId;
          if (threadId) {
            onClickHighlight(threadId);
          }
          return false;
        }
      }
    }
  );
}
function processReadingViewElement(el, ctx, callbacks) {
  const callouts = Array.from(el.querySelectorAll('.callout[data-callout="comment"]'));
  if (callouts.length === 0) return;
  for (const callout of callouts) {
    if (callout.dataset.caEnhanced === "1") continue;
    callout.dataset.caEnhanced = "1";
    const titleEl = callout.querySelector(".callout-title-inner");
    const titleText = titleEl?.textContent ?? "";
    const idMatch = titleText.match(THREAD_ID_EXTRACT_RE);
    const threadId = idMatch ? idMatch[1].toLowerCase() : "";
    const status = parseStatusToken(titleText);
    let category = "question";
    for (const seg of titleText.split("\xB7")) {
      const parsedCat = parseCategoryToken(seg);
      if (parsedCat) {
        category = parsedCat;
        break;
      }
    }
    callout.classList.add(`ca-callout-status-${status}`, `ca-callout-cat-${category}`);
    if (threadId) {
      callout.dataset.caThreadId = threadId;
    }
    const titleBar = callout.querySelector(".callout-title");
    if (titleBar && threadId) {
      const actions = titleBar.createSpan({ cls: "ca-callout-actions" });
      const sidebarBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: "\u56DE\u590D / \u4FA7\u680F",
        attr: { type: "button", title: "\u5728\u4FA7\u8FB9\u680F\u6253\u5F00\u5E76\u56DE\u590D\u6B64\u6279\u6CE8" }
      });
      sidebarBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onOpenThreadInSidebar(ctx.sourcePath, threadId);
      });
      const agentBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn ca-callout-action-agent",
        text: "Agent",
        attr: { type: "button", title: "\u8C03\u7528\u5185\u7F6E Agent \u76F4\u63A5\u56DE\u590D\u6B64\u6279\u6CE8" }
      });
      agentBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onQuickAgentReply(ctx.sourcePath, threadId);
      });
      const resolveBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: status === "resolved" ? "\u91CD\u5F00" : "\u5DF2\u89E3\u51B3",
        attr: { type: "button", title: status === "resolved" ? "\u91CD\u65B0\u6253\u5F00\u6B64\u6279\u6CE8" : "\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3\uFF08\u4FDD\u7559\u6298\u53E0\u5757\uFF09" }
      });
      resolveBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onQuickToggleResolve(ctx.sourcePath, threadId);
      });
    }
    const quoteText = extractQuoteFromRenderedCallout(callout);
    if (quoteText && threadId) {
      highlightQuotePrecedingCallout(callout, quoteText, status, category, threadId, () => {
        callbacks.onOpenThreadInSidebar(ctx.sourcePath, threadId);
      });
    }
  }
}
function extractQuoteFromRenderedCallout(callout) {
  const paragraphs = Array.from(callout.querySelectorAll(".callout-content p"));
  for (const p of paragraphs) {
    const raw = (p.textContent ?? "").trim();
    const m = raw.match(/^选文\s*[：:]\s*(.+)$/);
    if (m) {
      return unwrapStoredQuote(m[1]);
    }
  }
  return "";
}
function highlightQuotePrecedingCallout(callout, quote, status, category, threadId, onClick) {
  const cleanQuote = quote.trim();
  if (cleanQuote.length < 2) return;
  const parent = callout.parentElement;
  if (parent && parent.tagName.toLowerCase() === "li") {
    if (wrapTextInContainerBeforeNode(parent, callout, cleanQuote, status, category, threadId, onClick)) {
      return;
    }
  }
  let prev = callout.previousElementSibling;
  let hops = 0;
  while (prev && hops < 4) {
    if (!prev.matches('.callout[data-callout="comment"]')) {
      if (wrapTextInContainerBeforeNode(prev, null, cleanQuote, status, category, threadId, onClick)) {
        return;
      }
    }
    prev = prev.previousElementSibling;
    hops++;
  }
  const wrapper = callout.closest(".markdown-preview-section > div");
  if (wrapper) {
    let prevWrapper = wrapper.previousElementSibling;
    let wHops = 0;
    while (prevWrapper && wHops < 3) {
      if (!prevWrapper.querySelector('.callout[data-callout="comment"]')) {
        if (wrapTextInContainerBeforeNode(prevWrapper, null, cleanQuote, status, category, threadId, onClick)) {
          return;
        }
      }
      prevWrapper = prevWrapper.previousElementSibling;
      wHops++;
    }
  }
}
function wrapTextInContainerBeforeNode(container, stopBeforeNode, quote, status, category, threadId, onClick) {
  const doc = container.ownerDocument;
  const textNodes = [];
  const walk = (node) => {
    if (stopBeforeNode && node === stopBeforeNode) {
      return true;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent && node.textContent.length > 0) {
        textNodes.push(node);
      }
      return false;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node;
      const tag = el.tagName.toLowerCase();
      if (tag === "mjx-container" || tag === "script" || tag === "style" || tag === "ul" || tag === "ol" || el.matches('.callout[data-callout="comment"]') || el.classList.contains("ca-inline-highlight")) {
        return false;
      }
      for (const child of Array.from(el.childNodes)) {
        if (walk(child)) return true;
      }
    }
    return false;
  };
  walk(container);
  if (textNodes.length === 0) return false;
  let full = "";
  const segments = [];
  for (const tn of textNodes) {
    const len = tn.textContent?.length ?? 0;
    segments.push({ node: tn, start: full.length, end: full.length + len });
    full += tn.textContent ?? "";
  }
  let matchStart = full.indexOf(quote);
  let matchLen = quote.length;
  if (matchStart < 0 && quote.length > 16) {
    const shortQ = quote.slice(0, 16);
    matchStart = full.indexOf(shortQ);
    matchLen = shortQ.length;
  }
  if (matchStart < 0) return false;
  const matchEnd = matchStart + matchLen;
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    if (seg.end <= matchStart || seg.start >= matchEnd) continue;
    const localStart = Math.max(0, matchStart - seg.start);
    const localEnd = Math.min(seg.end - seg.start, matchEnd - seg.start);
    if (localStart >= localEnd) continue;
    const tn = seg.node;
    const beforeText = tn.textContent?.slice(0, localStart) ?? "";
    const targetText = tn.textContent?.slice(localStart, localEnd) ?? "";
    const afterText = tn.textContent?.slice(localEnd) ?? "";
    const mark = doc.createElement("mark");
    mark.className = `ca-inline-highlight ca-status-${status} ca-cat-${category}`;
    mark.dataset.caThreadId = threadId;
    mark.title = "\u70B9\u51FB\u5728\u4FA7\u8FB9\u680F\u67E5\u770B\u534F\u4F5C\u6279\u6CE8";
    mark.textContent = targetText;
    mark.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onClick();
    });
    const frag = doc.createDocumentFragment();
    if (beforeText) frag.appendChild(doc.createTextNode(beforeText));
    frag.appendChild(mark);
    if (afterText) frag.appendChild(doc.createTextNode(afterText));
    tn.parentNode?.replaceChild(frag, tn);
  }
  return true;
}
async function jumpToMarkdownThread(app, thread) {
  const file = app.vault.getAbstractFileByPath(thread.filePath);
  if (!(file instanceof import_obsidian3.TFile)) return;
  let targetLeaf = app.workspace.getLeavesOfType("markdown").find((leaf) => leaf.view.file?.path === file.path);
  if (!targetLeaf) {
    targetLeaf = app.workspace.getLeaf(false);
    await targetLeaf.openFile(file);
  } else {
    app.workspace.setActiveLeaf(targetLeaf, { focus: true });
  }
  const view = targetLeaf.view;
  if (!(view instanceof import_obsidian3.MarkdownView)) return;
  const targetLine = Math.max(0, thread.startLine - 1);
  if (view.getMode() === "source") {
    view.editor.setCursor({ line: targetLine, ch: 0 });
    view.editor.scrollIntoView(
      { from: { line: targetLine, ch: 0 }, to: { line: thread.endLine, ch: 0 } },
      true
    );
  } else {
    view.previewMode.applyScroll(targetLine);
  }
  window.setTimeout(() => {
    const el = view.containerEl.querySelector(`.callout[data-ca-thread-id="${thread.id}"]`) ?? view.containerEl.querySelector(`.ca-inline-highlight[data-ca-thread-id="${thread.id}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("ca-flash-target");
      void el.offsetWidth;
      el.classList.add("ca-flash-target");
      window.setTimeout(() => el.classList.remove("ca-flash-target"), 1800);
    }
  }, 160);
}
var MarkdownSelectionController = class {
  app;
  callbacks;
  floatingBtn = null;
  hoverPopover = null;
  hoverShowTimer = null;
  hoverHideTimer = null;
  activeHoverThreadId = null;
  debounceTimer = null;
  cleanups = [];
  constructor(app, callbacks) {
    this.app = app;
    this.callbacks = callbacks;
  }
  attachToDocument(doc) {
    const onPointerUp = (ev) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger, .ca-hover-popover")) return;
      if (targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) {
        this.hideButton();
        return;
      }
      this.scheduleCheck(doc);
    };
    const onPointerDown = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (!targetEl?.closest(".ca-floating-trigger")) {
        this.hideButton();
      }
      if (!targetEl?.closest(".ca-hover-popover")) {
        this.hideHoverPopover();
      }
    };
    const onContextMenu = (ev) => {
      if (!this.callbacks.getSettings().enableReadingContextMenu) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (!targetEl?.closest(".markdown-preview-view")) return;
      const captured = captureActiveMarkdownSelection(this.app, doc);
      if (!captured) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.hideButton();
      const menu = new import_obsidian3.Menu();
      menu.addItem((item) => {
        item.setTitle("\u6DFB\u52A0\u539F\u4F4D\u534F\u4F5C\u6279\u6CE8").setIcon("message-square-plus").onClick(() => this.callbacks.onTriggerNewAnnotation(captured));
      });
      menu.addSeparator();
      for (const cat of ALL_CATEGORIES) {
        menu.addItem((item) => {
          item.setTitle(`\u6309\u300C${categoryToLabel(cat)}\u300D\u6DFB\u52A0\u6279\u6CE8`).setIcon("tag").onClick(
            () => this.callbacks.onTriggerNewAnnotation({
              ...captured,
              defaultCategory: cat
            })
          );
        });
      }
      menu.showAtMouseEvent(ev);
    };
    const onMouseOver = (ev) => {
      if (!this.callbacks.getSettings().enableHoverPreview) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (!targetEl) return;
      if (targetEl.closest(".ca-hover-popover")) {
        this.cancelHoverHide();
        return;
      }
      const triggerEl = targetEl.closest(
        ".ca-inline-highlight[data-ca-thread-id], .ca-pdf-overlay-item[data-ca-thread-id]"
      );
      if (!triggerEl) return;
      const threadId = triggerEl.dataset.caThreadId;
      if (!threadId) return;
      this.cancelHoverHide();
      if (this.activeHoverThreadId === threadId && this.hoverPopover) return;
      if (this.hoverShowTimer !== null) window.clearTimeout(this.hoverShowTimer);
      this.hoverShowTimer = window.setTimeout(() => {
        this.hoverShowTimer = null;
        const thread = this.callbacks.findThreadById(threadId);
        if (thread && triggerEl.isConnected) {
          this.showHoverPopover(doc, triggerEl, thread);
        }
      }, 260);
    };
    const onMouseOut = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (!targetEl) return;
      if (targetEl.closest(
        ".ca-inline-highlight[data-ca-thread-id], .ca-pdf-overlay-item[data-ca-thread-id], .ca-hover-popover"
      )) {
        if (this.hoverShowTimer !== null) {
          window.clearTimeout(this.hoverShowTimer);
          this.hoverShowTimer = null;
        }
        this.scheduleHoverHide();
      }
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        this.hideButton();
        this.hideHoverPopover();
      }
    };
    const onScroll = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".markdown-preview-view, .cm-scroller, .pdf-viewer-container")) {
        this.hideButton();
        this.hideHoverPopover();
      }
    };
    doc.addEventListener("mouseup", onPointerUp, true);
    doc.addEventListener("mousedown", onPointerDown, true);
    doc.addEventListener("contextmenu", onContextMenu, true);
    doc.addEventListener("mouseover", onMouseOver, true);
    doc.addEventListener("mouseout", onMouseOut, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);
    this.cleanups.push(() => {
      doc.removeEventListener("mouseup", onPointerUp, true);
      doc.removeEventListener("mousedown", onPointerDown, true);
      doc.removeEventListener("contextmenu", onContextMenu, true);
      doc.removeEventListener("mouseover", onMouseOver, true);
      doc.removeEventListener("mouseout", onMouseOut, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }
  scheduleCheck(doc) {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.callbacks.getSettings().showFloatingButton) {
        this.hideButton();
        return;
      }
      const captured = captureActiveMarkdownSelection(this.app, doc);
      if (!captured) {
        this.hideButton();
        return;
      }
      this.showButton(doc, captured);
    }, 160);
  }
  showButton(doc, sel) {
    this.hideButton();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ca-floating-trigger";
    btn.title = "\u4E3A\u5F53\u524D\u9009\u4E2D\u6587\u5B57\u6DFB\u52A0\u539F\u4F4D\u534F\u4F5C\u6279\u6CE8";
    const iconSpan = doc.createElement("span");
    iconSpan.className = "ca-floating-icon";
    iconSpan.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>';
    const labelSpan = doc.createElement("span");
    labelSpan.textContent = "\u6279\u6CE8";
    btn.append(iconSpan, labelSpan);
    const capturedSel = sel;
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideButton();
      this.callbacks.onTriggerNewAnnotation(capturedSel);
    });
    doc.body.appendChild(btn);
    const btnW = btn.offsetWidth || 72;
    const btnH = btn.offsetHeight || 30;
    const left = Math.max(12, Math.min(sel.anchorRect.right - btnW, win.innerWidth - btnW - 12));
    const top = Math.max(12, sel.anchorRect.top - btnH - 8);
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;
    this.floatingBtn = btn;
  }
  showHoverPopover(doc, anchorEl, thread) {
    this.hideHoverPopover();
    const win = doc.defaultView ?? window;
    const pop = doc.createElement("div");
    pop.className = `ca-hover-popover ca-card-cat-${thread.category}`;
    pop.addEventListener("mouseenter", () => this.cancelHoverHide());
    pop.addEventListener("mouseleave", () => this.scheduleHoverHide());
    const head = doc.createElement("div");
    head.className = "ca-hover-head";
    const statusBadge = doc.createElement("span");
    statusBadge.className = `ca-status-pill ca-pill-${thread.status}`;
    statusBadge.textContent = statusToLabel(thread.status);
    const catBadge = doc.createElement("span");
    catBadge.className = `ca-cat-pill ca-cat-pill-${thread.category}`;
    catBadge.textContent = categoryToLabel(thread.category);
    const countSpan = doc.createElement("span");
    countSpan.className = "ca-hover-count";
    countSpan.textContent = `${thread.replies.length} \u6761\u5BF9\u8BDD`;
    head.append(statusBadge, catBadge, countSpan);
    pop.appendChild(head);
    if (thread.quote) {
      const q = doc.createElement("div");
      q.className = "ca-hover-quote";
      q.textContent = thread.quote.length > 100 ? `${thread.quote.slice(0, 100)}\u2026` : thread.quote;
      pop.appendChild(q);
    }
    const recentReplies = thread.replies.slice(-2);
    for (const r of recentReplies) {
      const item = doc.createElement("div");
      item.className = "ca-hover-reply";
      const author = doc.createElement("strong");
      author.textContent = `${r.author}\uFF1A`;
      const body = doc.createElement("span");
      const compact = r.body.replace(/\s+/g, " ");
      body.textContent = compact.length > 120 ? `${compact.slice(0, 120)}\u2026` : compact;
      item.append(author, body);
      pop.appendChild(item);
    }
    const foot = doc.createElement("div");
    foot.className = "ca-hover-foot";
    const openBtn = doc.createElement("button");
    openBtn.type = "button";
    openBtn.className = "ca-btn ca-btn-primary";
    openBtn.textContent = "\u5C55\u5F00\u56DE\u590D";
    openBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideHoverPopover();
      this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
    });
    const agentBtn = doc.createElement("button");
    agentBtn.type = "button";
    agentBtn.className = "ca-btn ca-btn-agent";
    agentBtn.textContent = "Agent \u56DE\u590D";
    agentBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideHoverPopover();
      this.callbacks.onQuickAgentReply(thread.filePath, thread.id);
    });
    foot.append(openBtn, agentBtn);
    pop.appendChild(foot);
    doc.body.appendChild(pop);
    const rect = anchorEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 300;
    const popH = pop.offsetHeight || 160;
    const left = Math.max(12, Math.min(rect.left, win.innerWidth - popW - 12));
    const belowTop = rect.bottom + 8;
    const top = belowTop + popH <= win.innerHeight - 12 ? belowTop : Math.max(12, rect.top - popH - 8);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    this.hoverPopover = pop;
    this.activeHoverThreadId = thread.id;
  }
  scheduleHoverHide() {
    this.cancelHoverHide();
    this.hoverHideTimer = window.setTimeout(() => {
      this.hoverHideTimer = null;
      this.hideHoverPopover();
    }, 220);
  }
  cancelHoverHide() {
    if (this.hoverHideTimer !== null) {
      window.clearTimeout(this.hoverHideTimer);
      this.hoverHideTimer = null;
    }
  }
  hideHoverPopover() {
    this.cancelHoverHide();
    if (this.hoverShowTimer !== null) {
      window.clearTimeout(this.hoverShowTimer);
      this.hoverShowTimer = null;
    }
    if (this.hoverPopover) {
      this.hoverPopover.remove();
      this.hoverPopover = null;
    }
    this.activeHoverThreadId = null;
  }
  hideButton() {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.floatingBtn) {
      this.floatingBtn.remove();
      this.floatingBtn = null;
    }
  }
  destroy() {
    this.hideButton();
    this.hideHoverPopover();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
  }
};

// src/modals.ts
var import_obsidian4 = require("obsidian");
var NewAnnotationModal = class extends import_obsidian4.Modal {
  opts;
  constructor(app, opts) {
    super(app);
    this.opts = opts;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");
    const header = contentEl.createDiv({ cls: "ca-modal-header" });
    header.createEl("h3", { cls: "ca-modal-title", text: this.opts.title });
    header.createDiv({ cls: "ca-modal-meta", text: this.opts.sourceLabel });
    let selectedCategory = this.opts.defaultCategory ?? this.opts.settings.defaultCategory ?? "question";
    const catRow = contentEl.createDiv({ cls: "ca-modal-cat-row" });
    catRow.createSpan({ cls: "ca-modal-label", text: "\u5206\u7C7B" });
    const catButtons = /* @__PURE__ */ new Map();
    for (const cat of ALL_CATEGORIES) {
      const btn = catRow.createEl("button", {
        cls: `ca-cat-chip ca-cat-chip-${cat} ${selectedCategory === cat ? "is-active" : ""}`,
        text: categoryToLabel(cat),
        attr: { type: "button" }
      });
      btn.addEventListener("click", () => {
        selectedCategory = cat;
        catButtons.forEach((b, k) => b.classList.toggle("is-active", k === cat));
      });
      catButtons.set(cat, btn);
    }
    if (this.opts.cropPreviewDataUrl) {
      const imgWrap = contentEl.createDiv({ cls: "ca-modal-image-preview" });
      const img = imgWrap.createEl("img", {
        attr: { src: this.opts.cropPreviewDataUrl, alt: "PDF \u6846\u9009\u622A\u56FE\u9884\u89C8" }
      });
      img.addClass("ca-modal-crop-img");
    }
    let currentQuote = this.opts.initialQuote;
    let quoteInput = null;
    if (this.opts.initialQuote || this.opts.cropPreviewDataUrl) {
      const quoteSection = contentEl.createDiv({ cls: "ca-modal-quote-section" });
      const quotePreviewRow = quoteSection.createDiv({ cls: "ca-modal-quote-bar" });
      quotePreviewRow.createSpan({
        cls: "ca-modal-quote-badge",
        text: this.opts.cropPreviewDataUrl ? "\u6846\u9009\u533A\u6587\u5B57" : "\u9009\u4E2D\u539F\u6587"
      });
      const editToggle = quotePreviewRow.createEl("button", {
        cls: "ca-modal-inline-toggle",
        text: "\u5FAE\u8C03\u9009\u6587",
        attr: { type: "button" }
      });
      const quoteDisplay = quoteSection.createDiv({
        cls: "ca-modal-quote-preview",
        text: this.opts.initialQuote || "\uFF08\u7EAF\u56FE\u50CF\u6846\u9009\uFF0C\u65E0\u8BC6\u522B\u6587\u5B57\uFF09"
      });
      quoteInput = quoteSection.createEl("textarea", {
        cls: "ca-modal-quote-input is-hidden",
        attr: { rows: "2", placeholder: "\u53EF\u5FAE\u8C03\u5F15\u7528\u7684\u9009\u6587\u5185\u5BB9\u2026" }
      });
      quoteInput.value = this.opts.initialQuote;
      editToggle.addEventListener("click", () => {
        const hiddenNow = quoteInput.classList.toggle("is-hidden");
        quoteDisplay.classList.toggle("is-hidden", !hiddenNow);
        editToggle.textContent = hiddenNow ? "\u5FAE\u8C03\u9009\u6587" : "\u5B8C\u6210\u7F16\u8F91";
        if (!hiddenNow) {
          quoteInput.focus();
        } else {
          currentQuote = quoteInput.value.trim();
          quoteDisplay.setText(currentQuote || "\uFF08\u7EAF\u56FE\u50CF\u6846\u9009\uFF0C\u65E0\u8BC6\u522B\u6587\u5B57\uFF09");
        }
      });
    }
    const labelRow = contentEl.createDiv({ cls: "ca-modal-label-row" });
    labelRow.createSpan({ cls: "ca-modal-label", text: "\u6279\u6CE8 / \u63D0\u95EE" });
    labelRow.createSpan({ cls: "ca-modal-shortcut", text: "Ctrl + Enter \u4FDD\u5B58" });
    const commentInput = contentEl.createEl("textarea", {
      cls: "ca-modal-comment-input",
      attr: {
        rows: "4",
        placeholder: "\u5199\u4E0B\u4F60\u7684\u7591\u95EE\u3001\u52D8\u8BEF\u3001\u7075\u611F\u6216\u5F85\u67E5\u8BC1\u5185\u5BB9\uFF08\u652F\u6301 Markdown \u4E0E $LaTeX$\uFF09\u2026"
      }
    });
    let triggerAgentCheckbox = null;
    let profileSelect = null;
    const profiles = this.opts.settings.apiProfiles ?? [];
    if (profiles.length > 0) {
      const agentRow = contentEl.createDiv({ cls: "ca-modal-agent-row" });
      const toggleLabel = agentRow.createEl("label", { cls: "ca-modal-checkbox-row" });
      triggerAgentCheckbox = toggleLabel.createEl("input", { attr: { type: "checkbox" } });
      toggleLabel.createSpan({ text: "\u4FDD\u5B58\u540E\u7ACB\u5373\u8C03\u7528\u5185\u7F6E Agent \u56DE\u590D" });
      profileSelect = agentRow.createEl("select", { cls: "ca-modal-profile-select" });
      for (const p of profiles) {
        const opt = profileSelect.createEl("option", { value: p.id, text: p.name });
        if (p.id === this.opts.settings.activeProfileId) {
          opt.selected = true;
        }
      }
    }
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const submitBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u4FDD\u5B58\u6279\u6CE8",
      attr: { type: "button" }
    });
    const doSubmit = async () => {
      const comment = commentInput.value.trim();
      const quote = (quoteInput ? quoteInput.value : currentQuote).trim();
      if (!comment) {
        commentInput.focus();
        commentInput.addClass("ca-input-shake");
        window.setTimeout(() => commentInput.removeClass("ca-input-shake"), 350);
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "\u4FDD\u5B58\u4E2D\u2026";
      try {
        await this.opts.onSubmit({
          quote,
          comment,
          category: selectedCategory,
          triggerAgent: !!triggerAgentCheckbox?.checked,
          profileId: profileSelect?.value || void 0
        });
        this.close();
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = "\u4FDD\u5B58\u6279\u6CE8";
        console.error("[collab-annotations] submit modal error:", err);
      }
    };
    cancelBtn.addEventListener("click", () => this.close());
    submitBtn.addEventListener("click", () => void doSubmit());
    commentInput.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        void doSubmit();
      }
    });
    window.setTimeout(() => commentInput.focus(), 30);
  }
  onClose() {
    this.contentEl.empty();
  }
};
var AdoptReplyModal = class extends import_obsidian4.Modal {
  thread;
  initialText;
  onConfirm;
  constructor(app, thread, initialText, onConfirm) {
    super(app);
    this.thread = thread;
    this.initialText = initialText;
    this.onConfirm = onConfirm;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");
    contentEl.createEl("h3", { cls: "ca-modal-title", text: "\u91C7\u7EB3\u5EFA\u8BAE\u5E76\u5199\u56DE\u6B63\u6587" });
    contentEl.createDiv({
      cls: "ca-modal-meta",
      text: `${this.thread.filePath} \xB7 \u3014${this.thread.id}\u3015`
    });
    const hasQuote = !!this.thread.quote.trim();
    let mode = hasQuote ? "replace-quote" : "insert-below";
    const modeRow = contentEl.createDiv({ cls: "ca-modal-mode-row" });
    const replaceBtn = modeRow.createEl("button", {
      cls: `ca-chip ${mode === "replace-quote" ? "is-active" : ""}`,
      text: "\u66FF\u6362\u9009\u4E2D\u539F\u6587",
      attr: { type: "button" }
    });
    replaceBtn.disabled = !hasQuote;
    const insertBtn = modeRow.createEl("button", {
      cls: `ca-chip ${mode === "insert-below" ? "is-active" : ""}`,
      text: "\u63D2\u5165\u5230\u6BB5\u843D\u4E0B\u65B9",
      attr: { type: "button" }
    });
    replaceBtn.addEventListener("click", () => {
      mode = "replace-quote";
      replaceBtn.classList.add("is-active");
      insertBtn.classList.remove("is-active");
    });
    insertBtn.addEventListener("click", () => {
      mode = "insert-below";
      insertBtn.classList.add("is-active");
      replaceBtn.classList.remove("is-active");
    });
    if (hasQuote) {
      const diffBefore = contentEl.createDiv({ cls: "ca-diff-box ca-diff-before" });
      diffBefore.createDiv({ cls: "ca-diff-label", text: "\u539F\u9009\u6587\uFF08\u5C06\u88AB\u66FF\u6362\u6216\u4FDD\u7559\u4E8E\u4E0A\u65B9\uFF09" });
      diffBefore.createDiv({ cls: "ca-diff-text", text: this.thread.quote });
    }
    contentEl.createDiv({
      cls: "ca-modal-label",
      text: "\u5199\u56DE\u6B63\u6587\u7684\u6700\u7EC8\u6587\u672C\uFF08\u53EF\u5728\u5199\u56DE\u524D\u7CBE\u7B80\u6216\u5FAE\u8C03\uFF09"
    });
    const textArea = contentEl.createEl("textarea", {
      cls: "ca-modal-comment-input",
      attr: { rows: "5" }
    });
    textArea.value = this.initialText;
    const resolveRow = contentEl.createEl("label", { cls: "ca-modal-checkbox-row" });
    const resolveCheck = resolveRow.createEl("input", { attr: { type: "checkbox" } });
    resolveCheck.checked = true;
    resolveRow.createSpan({ text: "\u5199\u56DE\u540E\u81EA\u52A8\u5C06\u6B64\u6279\u6CE8\u6807\u8BB0\u4E3A\u300C\u5DF2\u89E3\u51B3\u300D\uFF08\u539F\u4F4D\u4FDD\u7559\u6298\u53E0\u8BB0\u5F55\uFF09" });
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u786E\u8BA4\u5199\u56DE\u6B63\u6587",
      attr: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => this.close());
    applyBtn.addEventListener("click", async () => {
      const text = textArea.value.trim();
      if (!text) return;
      applyBtn.disabled = true;
      try {
        await this.onConfirm({ text, mode, markResolved: resolveCheck.checked });
        this.close();
      } finally {
        applyBtn.disabled = false;
      }
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ExportAnnotationsModal = class extends import_obsidian4.Modal {
  defaultPath;
  hasCurrentDoc;
  onExport;
  constructor(app, defaultPath, hasCurrentDoc, onExport) {
    super(app);
    this.defaultPath = defaultPath;
    this.hasCurrentDoc = hasCurrentDoc;
    this.onExport = onExport;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");
    contentEl.createEl("h3", { cls: "ca-modal-title", text: "\u5BFC\u51FA\u6279\u6CE8\u6C47\u603B\u62A5\u544A" });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u5BFC\u51FA\u8303\u56F4" });
    const scopeSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    if (this.hasCurrentDoc) {
      scopeSel.createEl("option", { value: "current", text: "\u4EC5\u5F53\u524D\u6587\u6863 / \u5F53\u524D PDF" });
    }
    scopeSel.createEl("option", { value: "all", text: "\u6574\u4E2A\u77E5\u8BC6\u5E93\u5168\u90E8\u6279\u6CE8" });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u72B6\u6001\u7B5B\u9009" });
    const statusSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    statusSel.createEl("option", { value: "all", text: "\u5168\u90E8\u72B6\u6001" });
    ["open", "replied", "resolved"].forEach((st) => {
      statusSel.createEl("option", { value: st, text: statusToLabel(st) });
    });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u5206\u7C7B\u7B5B\u9009" });
    const catSel = contentEl.createEl("select", { cls: "ca-modal-select" });
    catSel.createEl("option", { value: "all", text: "\u5168\u90E8\u5206\u7C7B" });
    ALL_CATEGORIES.forEach((c) => {
      catSel.createEl("option", { value: c, text: categoryToLabel(c) });
    });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u62A5\u544A\u6807\u9898" });
    const titleInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: "\u6279\u6CE8\u6C47\u603B\u4E0E\u95EE\u7B54\u590D\u76D8\u62A5\u544A" }
    });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u8F93\u51FA\u8DEF\u5F84\uFF08\u5E93\u5185\u76F8\u5BF9\u8DEF\u5F84\uFF0C\u7981\u6B62\u4E0B\u5212\u7EBF\uFF09" });
    const pathInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: this.defaultPath || "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md" }
    });
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const exportBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u751F\u6210\u5E76\u6253\u5F00\u62A5\u544A",
      attr: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => this.close());
    exportBtn.addEventListener("click", async () => {
      const outputPath = pathInput.value.trim().replace(/_/g, "-");
      if (!outputPath) return;
      exportBtn.disabled = true;
      try {
        await this.onExport({
          scope: scopeSel.value || "all",
          status: statusSel.value || "all",
          category: catSel.value || "all",
          outputPath: outputPath.endsWith(".md") ? outputPath : `${outputPath}.md`,
          title: titleInput.value.trim() || "\u6279\u6CE8\u6C47\u603B\u4E0E\u95EE\u7B54\u590D\u76D8\u62A5\u544A"
        });
        this.close();
      } finally {
        exportBtn.disabled = false;
      }
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ConfirmDeleteModal = class extends import_obsidian4.Modal {
  message;
  titleText;
  onConfirm;
  constructor(app, message, onConfirm, titleText = "\u786E\u8BA4\u5220\u9664") {
    super(app);
    this.message = message;
    this.onConfirm = onConfirm;
    this.titleText = titleText;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-modal");
    contentEl.createEl("h3", { cls: "ca-modal-title", text: this.titleText });
    contentEl.createEl("p", { cls: "ca-modal-confirm-text", text: this.message });
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const delBtn = footer.createEl("button", {
      cls: "mod-warning",
      text: "\u786E\u8BA4\u5220\u9664",
      attr: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => this.close());
    delBtn.addEventListener("click", async () => {
      delBtn.disabled = true;
      try {
        await this.onConfirm();
      } finally {
        this.close();
      }
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/pdf-bridge.ts
var import_obsidian5 = require("obsidian");
function getPdfFileForLeaf(leaf) {
  if (leaf.view.getViewType() !== "pdf") return null;
  const f = leaf.view.file;
  return f instanceof import_obsidian5.TFile ? f : null;
}
function getPdfViewerForLeaf(leaf) {
  const view = leaf.view;
  return view.viewer?.child?.pdfViewer ?? view.viewer?.pdfViewer ?? null;
}
function findPdfLeafContainingElement(app, el) {
  for (const leaf of app.workspace.getLeavesOfType("pdf")) {
    if (leaf.view.containerEl.contains(el)) {
      return leaf;
    }
  }
  return null;
}
function cleanPdfText(raw) {
  return raw.replace(/\u00ad/g, "").replace(/[\u200b\ufeff]/g, "").replace(/([A-Za-z])-\s*\r?\n\s*([a-z])/g, "$1$2").replace(/\s+/g, " ").trim();
}
function captureActivePdfTextSelection(app, doc = document) {
  const sel = doc.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const startNode = range.startContainer;
  const endNode = range.endContainer;
  const startEl = startNode.nodeType === Node.ELEMENT_NODE ? startNode : startNode.parentElement;
  const endEl = endNode.nodeType === Node.ELEMENT_NODE ? endNode : endNode.parentElement;
  if (!startEl || !endEl) return null;
  const startLayer = startEl.closest(".textLayer");
  const endLayer = endEl.closest(".textLayer");
  if (!startLayer || !endLayer) return null;
  const pageEl = startEl.closest(".page[data-page-number]");
  if (!pageEl) return null;
  const leaf = findPdfLeafContainingElement(app, pageEl);
  if (!leaf) return null;
  const pdfFile = getPdfFileForLeaf(leaf);
  if (!pdfFile) return null;
  const quote = cleanPdfText(sel.toString());
  if (!quote) return null;
  const pageNum = Math.max(1, parseInt(pageEl.getAttribute("data-page-number") ?? "1", 10) || 1);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
  if (rects.length === 0) return null;
  const anchorRect = {
    left: Math.min(...rects.map((r) => r.left)),
    top: Math.min(...rects.map((r) => r.top)),
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom))
  };
  let selectionSubpath;
  const pdfViewer = getPdfViewerForLeaf(leaf);
  const pageView = pdfViewer?.getPageView?.(pageNum - 1);
  const textDivs = pageView?.textLayer?.textDivs ?? Array.from(startLayer.querySelectorAll("span")).filter(
    (sp) => !sp.classList.contains("markedContent") && sp.childElementCount === 0
  );
  if (textDivs.length > 0 && startLayer === endLayer) {
    const startSpan = findClosestTextDiv(startNode, textDivs);
    const endSpan = findClosestTextDiv(endNode, textDivs);
    if (startSpan && endSpan) {
      const bIdx = textDivs.indexOf(startSpan);
      const eIdx = textDivs.indexOf(endSpan);
      if (bIdx >= 0 && eIdx >= 0) {
        const bOff = computeOffsetInElement(startSpan, range.startContainer, range.startOffset);
        const eOff = computeOffsetInElement(endSpan, range.endContainer, range.endOffset);
        selectionSubpath = `${bIdx},${bOff},${eIdx},${eOff}`;
      }
    }
  }
  let pageContext = "";
  try {
    const beforeRange = doc.createRange();
    beforeRange.selectNodeContents(startLayer);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const afterRange = doc.createRange();
    afterRange.selectNodeContents(endLayer);
    afterRange.setStart(range.endContainer, range.endOffset);
    const beforeTxt = cleanPdfText(beforeRange.toString()).slice(-350);
    const afterTxt = cleanPdfText(afterRange.toString()).slice(0, 350);
    pageContext = `${beforeTxt}
[\u9009\u4E2D] ${quote} [/\u9009\u4E2D]
${afterTxt}`.trim();
  } catch {
    pageContext = quote;
  }
  return {
    pdfFile,
    page: pageNum,
    quote,
    selection: selectionSubpath,
    pageContext,
    anchorRect
  };
}
function findClosestTextDiv(node, textDivs) {
  let cur = node;
  while (cur) {
    if (cur.nodeType === Node.ELEMENT_NODE && textDivs.includes(cur)) {
      return cur;
    }
    cur = cur.parentNode;
  }
  return null;
}
function computeOffsetInElement(root, targetNode, targetOffset) {
  try {
    const r = root.ownerDocument.createRange();
    r.selectNodeContents(root);
    r.setEnd(targetNode, targetOffset);
    return r.toString().length;
  } catch {
    return targetOffset;
  }
}
async function jumpToPdfThread(app, thread, syncOverlays) {
  if (!thread.pdfAnchor) return;
  await app.workspace.openLinkText(thread.pdfAnchor.rawLink, thread.filePath, false);
  window.setTimeout(() => {
    syncOverlays();
    for (const leaf of app.workspace.getLeavesOfType("pdf")) {
      const target = leaf.view.containerEl.querySelector(
        `.ca-pdf-overlay-item[data-ca-thread-id="${thread.id}"]`
      );
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.classList.remove("ca-flash-target");
        void target.offsetWidth;
        target.classList.add("ca-flash-target");
        window.setTimeout(() => target.classList.remove("ca-flash-target"), 2e3);
        break;
      }
    }
  }, 420);
}
var PdfAnnotationController = class {
  app;
  indexManager;
  callbacks;
  boxSelectMode = false;
  floatingBtn = null;
  debounceTimer = null;
  overlaySyncTimer = null;
  cleanups = [];
  observers = /* @__PURE__ */ new Map();
  dragState = null;
  constructor(app, indexManager, callbacks) {
    this.app = app;
    this.indexManager = indexManager;
    this.callbacks = callbacks;
  }
  isBoxSelectMode() {
    return this.boxSelectMode;
  }
  setBoxSelectMode(enabled) {
    this.boxSelectMode = enabled;
    document.body.classList.toggle("ca-pdf-box-mode", enabled);
    this.callbacks.onBoxModeChanged?.(enabled);
  }
  toggleBoxSelectMode() {
    this.setBoxSelectMode(!this.boxSelectMode);
    return this.boxSelectMode;
  }
  attachToDocument(doc) {
    const onMouseDown = (ev) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger")) return;
      this.hideButton();
      const pageEl = targetEl?.closest(".page[data-page-number]");
      if (!pageEl) return;
      const modifierPressed = this.isRectModifierPressed(ev);
      if (!this.boxSelectMode && !modifierPressed) return;
      if (targetEl?.closest(".ca-pdf-badge")) return;
      const leaf = findPdfLeafContainingElement(this.app, pageEl);
      if (!leaf) return;
      const pdfFile = getPdfFileForLeaf(leaf);
      if (!pdfFile) return;
      const pageNum = Math.max(1, parseInt(pageEl.getAttribute("data-page-number") ?? "1", 10) || 1);
      const pageRect = pageEl.getBoundingClientRect();
      const startX = ev.clientX - pageRect.left;
      const startY = ev.clientY - pageRect.top;
      ev.preventDefault();
      ev.stopPropagation();
      const boxEl = doc.createElement("div");
      boxEl.className = "ca-pdf-drag-box";
      boxEl.style.left = `${startX}px`;
      boxEl.style.top = `${startY}px`;
      boxEl.style.width = "0px";
      boxEl.style.height = "0px";
      pageEl.appendChild(boxEl);
      this.dragState = {
        pageEl,
        leaf,
        pdfFile,
        pageNum,
        startX,
        startY,
        boxEl,
        pageRect
      };
    };
    const onMouseMove = (ev) => {
      if (!this.dragState) return;
      ev.preventDefault();
      const { startX, startY, boxEl, pageRect } = this.dragState;
      const curX = Math.max(0, Math.min(pageRect.width, ev.clientX - pageRect.left));
      const curY = Math.max(0, Math.min(pageRect.height, ev.clientY - pageRect.top));
      const left = Math.min(startX, curX);
      const top = Math.min(startY, curY);
      const width = Math.abs(curX - startX);
      const height = Math.abs(curY - startY);
      boxEl.style.left = `${left}px`;
      boxEl.style.top = `${top}px`;
      boxEl.style.width = `${width}px`;
      boxEl.style.height = `${height}px`;
    };
    const onMouseUp = (ev) => {
      if (this.dragState) {
        const state = this.dragState;
        this.dragState = null;
        const left = parseFloat(state.boxEl.style.left) || 0;
        const top = parseFloat(state.boxEl.style.top) || 0;
        const width = parseFloat(state.boxEl.style.width) || 0;
        const height = parseFloat(state.boxEl.style.height) || 0;
        state.boxEl.remove();
        if (width >= 14 && height >= 14) {
          void this.finalizeRectSelection(state.leaf, state.pdfFile, state.pageEl, state.pageNum, {
            x: left,
            y: top,
            w: width,
            h: height
          });
        }
        return;
      }
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (targetEl?.closest(".ca-floating-trigger")) return;
      if (!targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) return;
      this.scheduleTextSelectionCheck(doc);
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        this.hideButton();
        if (this.dragState) {
          this.dragState.boxEl.remove();
          this.dragState = null;
        }
        if (this.boxSelectMode) {
          this.setBoxSelectMode(false);
        }
      }
    };
    const onScroll = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".pdf-container, .pdf-viewer-container, .pdf-embed")) {
        this.hideButton();
        this.scheduleOverlaySync(220);
      }
    };
    doc.addEventListener("mousedown", onMouseDown, true);
    doc.addEventListener("mousemove", onMouseMove, true);
    doc.addEventListener("mouseup", onMouseUp, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);
    this.cleanups.push(() => {
      doc.removeEventListener("mousedown", onMouseDown, true);
      doc.removeEventListener("mousemove", onMouseMove, true);
      doc.removeEventListener("mouseup", onMouseUp, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }
  isRectModifierPressed(ev) {
    const mod = this.callbacks.getSettings().pdfRectModifier;
    if (mod === "shift") return ev.shiftKey && !ev.altKey && !ev.ctrlKey;
    if (mod === "ctrl") return (ev.ctrlKey || ev.metaKey) && !ev.altKey;
    return ev.altKey && !ev.ctrlKey;
  }
  scheduleTextSelectionCheck(doc) {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      if (!this.callbacks.getSettings().showFloatingButton) {
        this.hideButton();
        return;
      }
      const captured = captureActivePdfTextSelection(this.app, doc);
      if (!captured) {
        this.hideButton();
        return;
      }
      this.showFloatingButton(doc, captured);
    }, 160);
  }
  showFloatingButton(doc, sel) {
    this.hideButton();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ca-floating-trigger ca-floating-trigger-pdf";
    btn.title = "\u5728\u4F34\u968F\u7B14\u8BB0\u4E2D\u4E3A\u5F53\u524D PDF \u9009\u533A\u521B\u5EFA\u534F\u4F5C\u6279\u6CE8";
    const iconSpan = doc.createElement("span");
    iconSpan.className = "ca-floating-icon";
    iconSpan.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>';
    const labelSpan = doc.createElement("span");
    labelSpan.textContent = "PDF \u6279\u6CE8";
    btn.append(iconSpan, labelSpan);
    const capturedSel = sel;
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideButton();
      this.callbacks.onTriggerNewPdfAnnotation(capturedSel);
    });
    doc.body.appendChild(btn);
    const btnW = btn.offsetWidth || 96;
    const btnH = btn.offsetHeight || 30;
    const left = Math.max(12, Math.min(sel.anchorRect.left, win.innerWidth - btnW - 12));
    const top = Math.max(12, sel.anchorRect.top - btnH - 10);
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;
    this.floatingBtn = btn;
  }
  hideButton() {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.floatingBtn) {
      this.floatingBtn.remove();
      this.floatingBtn = null;
    }
  }
  async finalizeRectSelection(leaf, pdfFile, pageEl, pageNum, box) {
    const pdfViewer = getPdfViewerForLeaf(leaf);
    const pageView = pdfViewer?.getPageView?.(pageNum - 1);
    const viewport = pageView?.viewport;
    let pdfRect;
    if (viewport?.convertToPdfPoint) {
      const p1 = viewport.convertToPdfPoint(box.x, box.y + box.h);
      const p2 = viewport.convertToPdfPoint(box.x + box.w, box.y);
      pdfRect = [
        Math.min(p1[0], p2[0]),
        Math.min(p1[1], p2[1]),
        Math.max(p1[0], p2[0]),
        Math.max(p1[1], p2[1])
      ];
    } else {
      const pageW = Math.max(1, pageEl.clientWidth);
      const pageH = Math.max(1, pageEl.clientHeight);
      const stdW = 612;
      const stdH = stdW * pageH / pageW;
      const x1 = box.x / pageW * stdW;
      const x2 = (box.x + box.w) / pageW * stdW;
      const yTop = (pageH - box.y) / pageH * stdH;
      const yBottom = (pageH - (box.y + box.h)) / pageH * stdH;
      pdfRect = [x1, yBottom, x2, yTop];
    }
    let cropImageBuffer;
    let cropPreviewDataUrl;
    const canvas = pageEl.querySelector(".canvasWrapper canvas, canvas");
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      try {
        const pageRect2 = pageEl.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        const offsetX = canvasRect.left - pageRect2.left;
        const offsetY = canvasRect.top - pageRect2.top;
        const scaleX = canvas.width / Math.max(1, canvasRect.width);
        const scaleY = canvas.height / Math.max(1, canvasRect.height);
        const sx = Math.max(0, Math.round((box.x - offsetX) * scaleX));
        const sy = Math.max(0, Math.round((box.y - offsetY) * scaleY));
        const sw = Math.max(1, Math.min(canvas.width - sx, Math.round(box.w * scaleX)));
        const sh = Math.max(1, Math.min(canvas.height - sy, Math.round(box.h * scaleY)));
        const off = pageEl.ownerDocument.createElement("canvas");
        off.width = sw;
        off.height = sh;
        const ctx = off.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, sw, sh);
          ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
          cropPreviewDataUrl = off.toDataURL("image/png");
          const blob = await new Promise((resolve) => off.toBlob(resolve, "image/png"));
          if (blob) {
            cropImageBuffer = await blob.arrayBuffer();
          }
        }
      } catch (err) {
        console.warn("[collab-annotations] failed cropping PDF canvas:", err);
      }
    }
    const pageRect = pageEl.getBoundingClientRect();
    const absBox = {
      left: pageRect.left + box.x,
      top: pageRect.top + box.y,
      right: pageRect.left + box.x + box.w,
      bottom: pageRect.top + box.y + box.h
    };
    const overlappingText = extractTextInsideBox(pageEl, absBox);
    this.callbacks.onTriggerNewPdfAnnotation({
      pdfFile,
      page: pageNum,
      quote: overlappingText,
      rect: pdfRect,
      cropImageBuffer,
      cropPreviewDataUrl,
      pageContext: overlappingText ? `PDF \u7B2C ${pageNum} \u9875\u6846\u9009\u533A\u57DF\u8BC6\u522B\u6587\u5B57\uFF1A${overlappingText}` : `PDF \u7B2C ${pageNum} \u9875\u6846\u9009\u56FE\u50CF\u533A\u57DF`,
      anchorRect: absBox
    });
  }
  observeOpenPdfLeaves() {
    const activeContainers = /* @__PURE__ */ new Set();
    for (const leaf of this.app.workspace.getLeavesOfType("pdf")) {
      const container = leaf.view.containerEl;
      activeContainers.add(container);
      if (!this.observers.has(container)) {
        const obs = new MutationObserver(() => {
          this.scheduleOverlaySync(260);
        });
        obs.observe(container, { childList: true, subtree: true });
        this.observers.set(container, obs);
      }
    }
    for (const [container, obs] of this.observers.entries()) {
      if (!activeContainers.has(container)) {
        obs.disconnect();
        this.observers.delete(container);
      }
    }
    this.scheduleOverlaySync(120);
  }
  scheduleOverlaySync(delayMs = 180) {
    if (this.overlaySyncTimer !== null) {
      window.clearTimeout(this.overlaySyncTimer);
    }
    this.overlaySyncTimer = window.setTimeout(() => {
      this.overlaySyncTimer = null;
      this.syncAllPdfOverlays();
    }, delayMs);
  }
  syncAllPdfOverlays() {
    for (const leaf of this.app.workspace.getLeavesOfType("pdf")) {
      const pdfFile = getPdfFileForLeaf(leaf);
      if (!pdfFile) continue;
      const threads = this.indexManager.getThreadsForPdf(pdfFile.path);
      const pdfViewer = getPdfViewerForLeaf(leaf);
      const pages = Array.from(leaf.view.containerEl.querySelectorAll(".page[data-page-number]"));
      for (const pageEl of pages) {
        const pageNum = parseInt(pageEl.getAttribute("data-page-number") ?? "0", 10);
        if (!pageNum) continue;
        const pageThreads = threads.filter((t) => t.pdfAnchor?.page === pageNum);
        this.renderPageOverlays(pageEl, pageNum, pageThreads, pdfViewer);
      }
    }
  }
  renderPageOverlays(pageEl, pageNum, threads, pdfViewer) {
    const existingLayer = pageEl.querySelector(".ca-pdf-overlay-layer");
    if (threads.length === 0) {
      existingLayer?.remove();
      return;
    }
    const doc = pageEl.ownerDocument;
    const layer = existingLayer ?? doc.createElement("div");
    layer.className = "ca-pdf-overlay-layer";
    layer.empty();
    if (!existingLayer) {
      pageEl.appendChild(layer);
    }
    const pageView = pdfViewer?.getPageView?.(pageNum - 1);
    const viewport = pageView?.viewport;
    const pageRect = pageEl.getBoundingClientRect();
    for (const thread of threads) {
      const anchor = thread.pdfAnchor;
      if (!anchor) continue;
      if (anchor.rect) {
        const box = this.projectPdfRectToCss(anchor.rect, pageEl, viewport);
        if (!box) continue;
        const item = layer.createDiv({
          cls: `ca-pdf-overlay-item ca-pdf-rect-highlight ca-status-${thread.status} ca-cat-${thread.category}`,
          attr: { "data-ca-thread-id": thread.id }
        });
        item.style.left = `${box.left}px`;
        item.style.top = `${box.top}px`;
        item.style.width = `${Math.max(12, box.width)}px`;
        item.style.height = `${Math.max(12, box.height)}px`;
        const badge = item.createEl("button", {
          cls: `ca-pdf-badge ca-badge-${thread.status} ca-cat-badge-${thread.category}`,
          text: `${categoryToLabel(thread.category)} \xB7 ${statusToLabel(thread.status)} (${thread.replies.length})`,
          attr: { type: "button", title: "\u70B9\u51FB\u5728\u53F3\u4FA7\u9762\u677F\u67E5\u770B\u4E0E\u56DE\u590D" }
        });
        badge.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });
        item.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });
        continue;
      }
      const rects = this.projectPdfTextSelectionRects(pageEl, pageView, anchor.selection, thread.quote);
      if (rects.length === 0) continue;
      rects.forEach((r, idx) => {
        const strip = layer.createDiv({
          cls: `ca-pdf-overlay-item ca-pdf-text-highlight ca-status-${thread.status} ca-cat-${thread.category}`,
          attr: { "data-ca-thread-id": thread.id }
        });
        strip.style.left = `${r.left - pageRect.left}px`;
        strip.style.top = `${r.top - pageRect.top}px`;
        strip.style.width = `${Math.max(6, r.width)}px`;
        strip.style.height = `${Math.max(8, r.height)}px`;
        strip.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
        });
        if (idx === 0) {
          const badge = strip.createEl("button", {
            cls: `ca-pdf-badge ca-badge-${thread.status} ca-cat-badge-${thread.category}`,
            text: `${categoryToLabel(thread.category)} \xB7 ${thread.replies.length}`,
            attr: { type: "button", title: "\u70B9\u51FB\u67E5\u770B PDF \u6279\u6CE8\u7EBF\u7A0B" }
          });
          badge.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
          });
        }
      });
    }
  }
  projectPdfRectToCss(pdfRect, pageEl, viewport) {
    if (viewport?.convertToViewportRectangle) {
      try {
        const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(pdfRect);
        const left2 = Math.min(x1, x2);
        const top2 = Math.min(y1, y2);
        const width = Math.abs(x2 - x1);
        const height = Math.abs(y2 - y1);
        if (Number.isFinite(left2) && Number.isFinite(top2) && width > 2 && height > 2) {
          return { left: left2, top: top2, width, height };
        }
      } catch {
      }
    }
    const pageW = pageEl.clientWidth;
    const pageH = pageEl.clientHeight;
    if (pageW < 10 || pageH < 10) return null;
    const stdW = 612;
    const stdH = stdW * pageH / pageW;
    const left = pdfRect[0] / stdW * pageW;
    const right = pdfRect[2] / stdW * pageW;
    const top = pageH - pdfRect[3] / stdH * pageH;
    const bottom = pageH - pdfRect[1] / stdH * pageH;
    return {
      left: Math.min(left, right),
      top: Math.min(top, bottom),
      width: Math.abs(right - left),
      height: Math.abs(bottom - top)
    };
  }
  projectPdfTextSelectionRects(pageEl, pageView, selectionSubpath, quote) {
    const textLayer = pageEl.querySelector(".textLayer");
    if (!textLayer) return [];
    const doc = pageEl.ownerDocument;
    if (selectionSubpath) {
      const parts = selectionSubpath.split(",").map((n) => parseInt(n.trim(), 10));
      if (parts.length === 4 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
        const [bIdx, bOff, eIdx, eOff] = parts;
        const textDivs = pageView?.textLayer?.textDivs ?? Array.from(textLayer.querySelectorAll("span")).filter(
          (sp) => !sp.classList.contains("markedContent") && sp.childElementCount === 0
        );
        const startDiv = textDivs[bIdx];
        const endDiv = textDivs[eIdx];
        if (startDiv && endDiv) {
          const range = createDomRangeAcrossElements(doc, startDiv, bOff, endDiv, eOff);
          if (range) {
            const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
            if (rects.length > 0) return rects;
          }
        }
      }
    }
    if (quote && quote.length >= 3) {
      const target = cleanPdfText(quote).slice(0, 60).toLowerCase();
      const spans = Array.from(textLayer.querySelectorAll("span"));
      let joined = "";
      const map = [];
      for (const sp of spans) {
        if (sp.childElementCount > 0) continue;
        const txt = cleanPdfText(sp.textContent ?? "");
        if (!txt) continue;
        const start = joined.length;
        joined += (joined ? " " : "") + txt;
        map.push({ el: sp, start, end: joined.length });
      }
      const idx = joined.toLowerCase().indexOf(target);
      if (idx >= 0) {
        const endIdx = idx + target.length;
        const matchedRects = [];
        for (const item of map) {
          if (item.end > idx && item.start < endIdx) {
            const rect = item.el.getBoundingClientRect();
            if (rect.width > 1 && rect.height > 1) matchedRects.push(rect);
          }
        }
        return matchedRects;
      }
    }
    return [];
  }
  destroy() {
    this.hideButton();
    if (this.overlaySyncTimer !== null) {
      window.clearTimeout(this.overlaySyncTimer);
      this.overlaySyncTimer = null;
    }
    if (this.dragState) {
      this.dragState.boxEl.remove();
      this.dragState = null;
    }
    for (const obs of this.observers.values()) {
      obs.disconnect();
    }
    this.observers.clear();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    document.body.classList.remove("ca-pdf-box-mode");
  }
};
function createDomRangeAcrossElements(doc, startEl, startOff, endEl, endOff) {
  try {
    const startPos = locateTextOffset(startEl, startOff);
    const endPos = locateTextOffset(endEl, endOff);
    if (!startPos || !endPos) return null;
    const r = doc.createRange();
    r.setStart(startPos.node, startPos.offset);
    r.setEnd(endPos.node, endPos.offset);
    return r;
  } catch {
    return null;
  }
}
function locateTextOffset(el, targetOffset) {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let remaining = Math.max(0, targetOffset);
  let lastText = null;
  let cur = walker.nextNode();
  while (cur) {
    const tn = cur;
    lastText = tn;
    const len = tn.textContent?.length ?? 0;
    if (remaining <= len) {
      return { node: tn, offset: remaining };
    }
    remaining -= len;
    cur = walker.nextNode();
  }
  if (lastText) {
    return { node: lastText, offset: lastText.textContent?.length ?? 0 };
  }
  return { node: el, offset: 0 };
}
function extractTextInsideBox(pageEl, absBox) {
  const textLayer = pageEl.querySelector(".textLayer");
  if (!textLayer) return "";
  const spans = Array.from(textLayer.querySelectorAll("span"));
  const chunks = [];
  for (const sp of spans) {
    if (sp.childElementCount > 0) continue;
    const r = sp.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const interW = Math.max(0, Math.min(r.right, absBox.right) - Math.max(r.left, absBox.left));
    const interH = Math.max(0, Math.min(r.bottom, absBox.bottom) - Math.max(r.top, absBox.top));
    const interArea = interW * interH;
    const spanArea = r.width * r.height;
    if (interArea / spanArea >= 0.35) {
      const txt = (sp.textContent ?? "").trim();
      if (txt) chunks.push(txt);
    }
  }
  return cleanPdfText(chunks.join(" ")).slice(0, 320);
}

// src/settings-tab.ts
var import_obsidian6 = require("obsidian");
function makeProfileId() {
  return `prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
var CollabAnnotationsSettingTab = class extends import_obsidian6.PluginSettingTab {
  plugin;
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("ca-settings");
    const s = this.plugin.settings;
    containerEl.createEl("h2", { text: "\u534F\u4F5C\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u56DE\u590D\uFF08v2.0\uFF09" });
    new import_obsidian6.Setting(containerEl).setName("\u534F\u4F5C\u4E0E\u4EA4\u4E92").setHeading();
    new import_obsidian6.Setting(containerEl).setName("\u9ED8\u8BA4\u7F72\u540D\uFF08\u4F5C\u8005\u6635\u79F0\uFF09").setDesc("\u53D1\u8D77\u65B0\u6279\u6CE8\u6216\u8FFD\u52A0\u56DE\u590D\u65F6\u4F7F\u7528\u7684\u7F72\u540D\uFF1B\u4E0D\u540C\u534F\u4F5C\u8005\u53EF\u5728\u5404\u81EA Obsidian \u4E2D\u8BBE\u7F6E\u6635\u79F0\u3002").addText(
      (text) => text.setPlaceholder("\u6211").setValue(s.authorName).onChange(async (val) => {
        s.authorName = val.trim() || "\u6211";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u5185\u7F6E Agent \u56DE\u590D\u7F72\u540D").setDesc("\u4F7F\u7528\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\u81EA\u52A8\u56DE\u590D\u65F6\u5199\u5165 Callout \u7684\u7F72\u540D\u3002").addText(
      (text) => text.setPlaceholder("Agent").setValue(s.agentDisplayName).onChange(async (val) => {
        s.agentDisplayName = val.trim() || "Agent";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u65B0\u5EFA\u6279\u6CE8\u9ED8\u8BA4\u5206\u7C7B").setDesc("\u521B\u5EFA\u6279\u6CE8\u65F6\u7684\u9ED8\u8BA4\u5206\u7C7B\u6807\u7B7E\uFF0C\u5F39\u7A97\u4E2D\u968F\u65F6\u53EF\u5207\u6362\u3002").addDropdown((dd) => {
      for (const cat of ALL_CATEGORIES) {
        dd.addOption(cat, categoryToLabel(cat));
      }
      dd.setValue(s.defaultCategory).onChange(async (val) => {
        s.defaultCategory = val;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian6.Setting(containerEl).setName("\u65B0\u5EFA\u6279\u6CE8 Callout \u9ED8\u8BA4\u6298\u53E0").setDesc("\u5F00\u542F\u540E\u4F7F\u7528 `> [!comment]-` \u9ED8\u8BA4\u6298\u53E0\uFF1B\u5173\u95ED\u5219\u4F7F\u7528 `> [!comment]+` \u9ED8\u8BA4\u5C55\u5F00\u3002").addToggle(
      (toggle) => toggle.setValue(s.defaultCollapsed).onChange(async (val) => {
        s.defaultCollapsed = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u5212\u8BCD\u540E\u663E\u793A\u60AC\u6D6E\u300C\u6279\u6CE8\u300D\u6309\u94AE").setDesc("\u5728 Markdown \u4E0E PDF \u9009\u533A\u4E0A\u65B9\u663E\u793A\u7D27\u51D1\u6D6E\u6807\uFF0C\u907F\u5F00\u5E95\u90E8\u7FFB\u8BD1\u5F39\u7A97\u3002").addToggle(
      (toggle) => toggle.setValue(s.showFloatingButton).onChange(async (val) => {
        s.showFloatingButton = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u60AC\u505C\u9AD8\u4EAE\u5757\u663E\u793A\u6279\u6CE8\u9884\u89C8\u6C14\u6CE1").setDesc("\u9F20\u6807\u60AC\u505C\u5728\u6B63\u6587\u9AD8\u4EAE\u6216 PDF \u9AD8\u4EAE\u5757\u4E0A\u65F6\u5F39\u51FA\u8F7B\u91CF\u6C14\u6CE1\uFF0C\u65E0\u9700\u5207\u6362\u4FA7\u680F\u5373\u53EF\u901F\u89C8\u6700\u65B0\u56DE\u590D\u3002").addToggle(
      (toggle) => toggle.setValue(s.enableHoverPreview).onChange(async (val) => {
        s.enableHoverPreview = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u9605\u8BFB\u89C6\u56FE\u5212\u8BCD\u542F\u7528\u53F3\u952E\u6279\u6CE8\u83DC\u5355").setDesc("\u5728 Markdown \u9605\u8BFB\u89C6\u56FE\u9009\u4E2D\u6587\u5B57\u540E\u6309\u9F20\u6807\u53F3\u952E\uFF0C\u76F4\u63A5\u9009\u62E9\u5206\u7C7B\u6DFB\u52A0\u539F\u4F4D\u6279\u6CE8\u3002").addToggle(
      (toggle) => toggle.setValue(s.enableReadingContextMenu).onChange(async (val) => {
        s.enableReadingContextMenu = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u540C\u6B65\u5728 Markdown \u539F\u6587\u63D2\u5165 ==\u9AD8\u4EAE== \u8BED\u6CD5").setDesc("\u9ED8\u8BA4\u5173\u95ED\u4EE5\u4FDD\u62A4 LaTeX \u516C\u5F0F\u4E0E\u53CC\u94FE\uFF1B\u5F00\u542F\u540E\u4F1A\u540C\u6B65\u5728\u539F\u53E5\u6DFB\u52A0 ==\u9AD8\u4EAE==\u3002").addToggle(
      (toggle) => toggle.setValue(s.wrapMarkdownHighlight).onChange(async (val) => {
        s.wrapMarkdownHighlight = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u591A\u6A21\u578B API \u9884\u8BBE\u4E2D\u5FC3\uFF08\u4E0E\u6587\u732E\u63D2\u4EF6\u81EA\u52A8\u5171\u4EAB\uFF09").setDesc(
      "\u81EA\u7531\u6DFB\u52A0\u4EFB\u610F\u6570\u91CF\u7684 OpenAI \u517C\u5BB9 API\uFF08DeepSeek / OpenAI / Gemini / Claude / Ollama \u7B49\uFF09\u6216\u672C\u5730 CLI \u547D\u4EE4\u3002\u4FDD\u5B58\u540E\uFF0C\u300C\u5168\u80FD\u6587\u732E\u7BA1\u7406\u4E0E\u9605\u8BFB\uFF08scholar-library\uFF09\u300D\u63D2\u4EF6\u4F1A\u81EA\u52A8\u590D\u7528\u8FD9\u91CC\u7684\u6A21\u578B\u9884\u8BBE\uFF0C\u65E0\u9700\u91CD\u590D\u914D\u7F6E Key\u3002"
    ).setHeading();
    new import_obsidian6.Setting(containerEl).setName("\u5728\u78C1\u76D8\u4E2D\u8BB0\u4F4F API Key").setDesc("\u5F00\u542F\u540E\u4FDD\u5B58\u4E8E\u63D2\u4EF6 data.json\uFF08\u8BF7\u52FF\u5C06 data.json \u63A8\u9001\u81F3\u516C\u5F00\u4ED3\u5E93\uFF09\uFF1B\u5173\u95ED\u5219\u4EC5\u672C\u6B21\u4F1A\u8BDD\u6709\u6548\u3002").addToggle(
      (toggle) => toggle.setValue(s.rememberApiKey).onChange(async (val) => {
        s.rememberApiKey = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u65B0\u589E\u6A21\u578B\u9884\u8BBE").addButton(
      (btn) => btn.setButtonText("+ \u6DFB\u52A0 OpenAI \u517C\u5BB9 API").setCta().onClick(async () => {
        const p = {
          id: makeProfileId(),
          name: `API \u6A21\u578B ${s.apiProfiles.length + 1}`,
          mode: "openai-api",
          baseUrl: "https://api.openai.com/v1",
          apiKey: "",
          model: "",
          sendImages: true,
          cliCommand: "",
          cliArgs: "",
          timeoutSeconds: 90
        };
        s.apiProfiles.push(p);
        if (!s.activeProfileId) s.activeProfileId = p.id;
        await this.plugin.saveSettings();
        this.display();
      })
    ).addButton(
      (btn) => btn.setButtonText("+ \u6DFB\u52A0\u672C\u5730 CLI").onClick(async () => {
        const p = {
          id: makeProfileId(),
          name: `\u672C\u5730 CLI ${s.apiProfiles.length + 1}`,
          mode: "local-cli",
          baseUrl: "",
          apiKey: "",
          model: "",
          sendImages: false,
          cliCommand: "claude",
          cliArgs: "-p",
          timeoutSeconds: 120
        };
        s.apiProfiles.push(p);
        if (!s.activeProfileId) s.activeProfileId = p.id;
        await this.plugin.saveSettings();
        this.display();
      })
    );
    if (s.apiProfiles.length === 0) {
      containerEl.createDiv({
        cls: "ca-settings-empty-profiles",
        text: "\u5F53\u524D\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF08\u9ED8\u8BA4\u4EC5\u4F7F\u7528\u5916\u90E8 Agent \u534F\u8BAE\uFF09\u3002\u70B9\u51FB\u4E0A\u65B9\u6309\u94AE\u5373\u53EF\u81EA\u7531\u6DFB\u52A0 API \u6216\u672C\u5730 CLI\u3002"
      });
    } else {
      for (let i = 0; i < s.apiProfiles.length; i++) {
        this.renderProfileCard(containerEl, s.apiProfiles[i], i);
      }
    }
    new import_obsidian6.Setting(containerEl).setName("\u4E0A\u4E0B\u6587\u63D0\u53D6\u884C\u6570\u534A\u5F84").setDesc("Markdown \u6279\u6CE8\u5411\u5185\u7F6E Agent \u53D1\u9001\u6279\u6CE8\u524D\u540E\u5404\u591A\u5C11\u884C\u539F\u6587\u4F5C\u4E3A\u4E0A\u4E0B\u6587\uFF08\u9ED8\u8BA4 25 \u884C\uFF09\u3002").addText((text) => {
      text.inputEl.type = "number";
      text.setValue(String(s.contextLinesRadius)).onChange(async (val) => {
        const n = parseInt(val, 10);
        if (Number.isFinite(n) && n >= 5 && n <= 120) {
          s.contextLinesRadius = n;
          await this.plugin.saveSettings();
        }
      });
    });
    new import_obsidian6.Setting(containerEl).setName("\u5185\u7F6E Agent \u7CFB\u7EDF\u63D0\u793A\u8BCD").setDesc("\u63A7\u5236\u6279\u6CE8\u56DE\u590D\u98CE\u683C\u4E0E Obsidian \u516C\u5F0F\u683C\u5F0F\u89C4\u8303\u3002").addTextArea((ta) => {
      ta.inputEl.rows = 5;
      ta.inputEl.addClass("ca-settings-textarea");
      ta.setValue(s.agentSystemPrompt).onChange(async (val) => {
        s.agentSystemPrompt = val.trim() || DEFAULT_AGENT_SYSTEM_PROMPT;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian6.Setting(containerEl).setName("PDF \u4F34\u968F\u7B14\u8BB0\u4E0E\u6846\u9009\u622A\u56FE").setHeading();
    new import_obsidian6.Setting(containerEl).setName("PDF \u4F34\u968F\u6279\u6CE8\u6587\u4EF6\u540E\u7F00").setDesc("\u9ED8\u8BA4\u201C \u6279\u6CE8\u201D\uFF0C\u4F8B\u5982 `\u7EBF\u6027\u4EE3\u6570 \u65AF\u7279\u6717.pdf` \u81EA\u52A8\u5BF9\u5E94 `\u7EBF\u6027\u4EE3\u6570 \u65AF\u7279\u6717 \u6279\u6CE8.md`\uFF08\u7981\u6B62\u4E0B\u5212\u7EBF\uFF09\u3002").addText(
      (text) => text.setPlaceholder(" \u6279\u6CE8").setValue(s.pdfCompanionSuffix).onChange(async (val) => {
        s.pdfCompanionSuffix = (val || " \u6279\u6CE8").replace(/_/g, " ");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("PDF \u4F34\u968F\u6279\u6CE8\u76EE\u5F55\uFF08\u7559\u7A7A\u5219\u653E PDF \u540C\u76EE\u5F55\uFF09").addText(
      (text) => text.setPlaceholder("\u7559\u7A7A = \u4E0E PDF \u540C\u76EE\u5F55").setValue(s.pdfCompanionFolder).onChange(async (val) => {
        s.pdfCompanionFolder = val.trim().replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("PDF \u6846\u9009\u622A\u56FE\u5B58\u653E\u76EE\u5F55").addText(
      (text) => text.setPlaceholder("\u6279\u6CE8\u9644\u4EF6").setValue(s.attachmentFolder).onChange(async (val) => {
        s.attachmentFolder = (val.trim() || "\u6279\u6CE8\u9644\u4EF6").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("PDF \u77E9\u5F62\u6846\u9009\u5FEB\u6377\u4FEE\u9970\u952E").addDropdown(
      (dd) => dd.addOption("alt", "Alt + \u62D6\u62FD\uFF08\u63A8\u8350\uFF09").addOption("shift", "Shift + \u62D6\u62FD").addOption("ctrl", "Ctrl / Cmd + \u62D6\u62FD").setValue(s.pdfRectModifier).onChange(async (val) => {
        s.pdfRectModifier = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u5916\u90E8 Agent \u5F85\u529E\u7D22\u5F15\u4E0E\u5BFC\u51FA").setHeading();
    new import_obsidian6.Setting(containerEl).setName("\u81EA\u52A8\u7EF4\u62A4\u5168\u5E93\u5F85\u56DE\u590D\u6279\u6CE8\u7D22\u5F15").addToggle(
      (toggle) => toggle.setValue(s.enableInboxFile).onChange(async (val) => {
        s.enableInboxFile = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u5F85\u529E\u7D22\u5F15\u6587\u4EF6\u8DEF\u5F84").addText(
      (text) => text.setPlaceholder("\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md").setValue(s.inboxFilePath).onChange(async (val) => {
        s.inboxFilePath = (val.trim() || "\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u9ED8\u8BA4\u6C47\u603B\u62A5\u544A\u5BFC\u51FA\u8DEF\u5F84").addText(
      (text) => text.setPlaceholder("\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md").setValue(s.exportDefaultPath).onChange(async (val) => {
        s.exportDefaultPath = (val.trim() || "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u81EA\u52A8\u8865\u9F50\u77E5\u8BC6\u5E93 YAML \u5951\u7EA6\u5934").setDesc("\u4E3A\u65B0\u5EFA\u7684 PDF \u4F34\u968F\u7B14\u8BB0\u3001\u5F85\u529E\u7D22\u5F15\u4E0E\u5BFC\u51FA\u62A5\u544A\u81EA\u52A8\u5199\u5165\u5B8C\u6574 YAML Frontmatter\u3002").addToggle(
      (toggle) => toggle.setValue(s.useVaultContractFrontmatter).onChange(async (val) => {
        s.useVaultContractFrontmatter = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian6.Setting(containerEl).setName("\u7ACB\u5373\u91CD\u65B0\u626B\u63CF\u5168\u5E93\u5E76\u66F4\u65B0\u7D22\u5F15").addButton(
      (btn) => btn.setButtonText("\u7ACB\u5373\u540C\u6B65").onClick(async () => {
        await this.plugin.rebuildAndSyncInbox();
        new import_obsidian6.Notice("\u5DF2\u5B8C\u6210\u5168\u5E93\u6279\u6CE8\u626B\u63CF\u4E0E\u7D22\u5F15\u66F4\u65B0\u3002");
      })
    );
  }
  renderProfileCard(containerEl, profile, idx) {
    const s = this.plugin.settings;
    const isDefault = s.activeProfileId === profile.id;
    const card = containerEl.createDiv({
      cls: `ca-profile-card ${isDefault ? "is-default" : ""}`
    });
    const headSetting = new import_obsidian6.Setting(card).setName(`${isDefault ? "\u2605 " : ""}${profile.name}\uFF08${profile.mode === "openai-api" ? "HTTP API" : "\u672C\u5730 CLI"}\uFF09`).addButton(
      (btn) => btn.setButtonText(isDefault ? "\u5F53\u524D\u9ED8\u8BA4" : "\u8BBE\u4E3A\u9ED8\u8BA4").setDisabled(isDefault).onClick(async () => {
        s.activeProfileId = profile.id;
        await this.plugin.saveSettings();
        this.display();
      })
    ).addButton(
      (btn) => btn.setButtonText("\u6D4B\u8BD5").onClick(async () => {
        btn.setDisabled(true);
        btn.setButtonText("\u6D4B\u8BD5\u4E2D\u2026");
        resultEl.setText("\u6B63\u5728\u6D4B\u8BD5\u6A21\u578B\u8FDE\u63A5\u2026");
        try {
          const reply = await testApiProfileConnection(this.app, profile, s.agentSystemPrompt);
          resultEl.setText(`\u8FDE\u63A5\u6210\u529F\uFF1A${reply.slice(0, 200)}`);
        } catch (err) {
          resultEl.setText(`\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
        } finally {
          btn.setDisabled(false);
          btn.setButtonText("\u6D4B\u8BD5");
        }
      })
    ).addButton(
      (btn) => btn.setButtonText("\u5220\u9664").setWarning().onClick(async () => {
        s.apiProfiles.splice(idx, 1);
        if (s.activeProfileId === profile.id) {
          s.activeProfileId = s.apiProfiles[0]?.id ?? "";
        }
        await this.plugin.saveSettings();
        this.display();
      })
    );
    headSetting.settingEl.addClass("ca-profile-head-setting");
    new import_obsidian6.Setting(card).setName("\u9884\u8BBE\u540D\u79F0").addText(
      (t) => t.setValue(profile.name).onChange(async (v) => {
        profile.name = v.trim() || `\u9884\u8BBE ${idx + 1}`;
        await this.plugin.saveSettings();
      })
    );
    if (profile.mode === "openai-api") {
      new import_obsidian6.Setting(card).setName("Base URL").addText(
        (t) => t.setPlaceholder("https://api.openai.com/v1").setValue(profile.baseUrl).onChange(async (v) => {
          profile.baseUrl = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian6.Setting(card).setName("API Key").addText((t) => {
        t.inputEl.type = "password";
        t.inputEl.autocomplete = "off";
        t.setPlaceholder("\u672C\u5730\u6A21\u578B\u53EF\u7559\u7A7A").setValue(profile.apiKey).onChange(async (v) => {
          profile.apiKey = v.trim();
          await this.plugin.saveSettings();
        });
      });
      new import_obsidian6.Setting(card).setName("\u6A21\u578B ID").addText(
        (t) => t.setPlaceholder("gpt-4o / deepseek-chat / gemini-2.5-pro").setValue(profile.model).onChange(async (v) => {
          profile.model = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian6.Setting(card).setName("\u53D1\u9001 PDF \u622A\u56FE\u7ED9\u89C6\u89C9\u6A21\u578B").addToggle(
        (tg) => tg.setValue(profile.sendImages).onChange(async (v) => {
          profile.sendImages = v;
          await this.plugin.saveSettings();
        })
      );
    } else {
      new import_obsidian6.Setting(card).setName("CLI \u547D\u4EE4").addText(
        (t) => t.setPlaceholder("claude / codex / python").setValue(profile.cliCommand).onChange(async (v) => {
          profile.cliCommand = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian6.Setting(card).setName("CLI \u53C2\u6570").addText(
        (t) => t.setPlaceholder("-p").setValue(profile.cliArgs).onChange(async (v) => {
          profile.cliArgs = v.trim();
          await this.plugin.saveSettings();
        })
      );
    }
    new import_obsidian6.Setting(card).setName("\u8D85\u65F6\u65F6\u95F4\uFF08\u79D2\uFF09").addText((t) => {
      t.inputEl.type = "number";
      t.setValue(String(profile.timeoutSeconds || 90)).onChange(async (v) => {
        const n = parseInt(v, 10);
        if (Number.isFinite(n) && n >= 10 && n <= 300) {
          profile.timeoutSeconds = n;
          await this.plugin.saveSettings();
        }
      });
    });
    const resultEl = card.createDiv({ cls: "ca-settings-test-result" });
  }
};

// src/sidebar-view.ts
var import_obsidian7 = require("obsidian");
var COLLAB_ANNOTATIONS_VIEW_TYPE = "collab-annotations-view";
var CollabAnnotationsSidebarView = class extends import_obsidian7.ItemView {
  actions;
  activeTab = "current";
  statusFilter = "all";
  categoryFilter = "all";
  kindFilter = "all";
  searchQuery = "";
  focusedThreadId = null;
  editingReplyKey = null;
  selectedProfileByThread = /* @__PURE__ */ new Map();
  busyAgentThreads = /* @__PURE__ */ new Set();
  activeDocPath = null;
  activeDocIsPdf = false;
  unsubscribeIndex = null;
  listContainer = null;
  headerCountCurrent = null;
  headerCountInbox = null;
  boxModeBtn = null;
  constructor(leaf, actions) {
    super(leaf);
    this.actions = actions;
  }
  getViewType() {
    return COLLAB_ANNOTATIONS_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u534F\u4F5C\u6279\u6CE8";
  }
  getIcon() {
    return "message-square-text";
  }
  async onOpen() {
    this.updateActiveDocumentContext();
    this.buildShell();
    this.renderThreadList();
    this.unsubscribeIndex = this.actions.getIndexManager().onChange(() => {
      this.renderThreadList();
    });
  }
  async onClose() {
    this.unsubscribeIndex?.();
    this.unsubscribeIndex = null;
    this.contentEl.empty();
  }
  notifyActiveLeafChanged() {
    this.updateActiveDocumentContext();
    this.renderThreadList();
  }
  notifySettingsChanged() {
    this.renderThreadList();
  }
  notifyPdfBoxModeChanged(active) {
    if (this.boxModeBtn) {
      this.boxModeBtn.classList.toggle("is-active", active);
      const label = this.boxModeBtn.querySelector(".ca-tool-label");
      if (label) {
        label.textContent = active ? "\u6846\u9009:\u5F00" : "\u6846\u9009";
      }
    }
  }
  setAgentBusy(threadId, busy) {
    if (busy) this.busyAgentThreads.add(threadId);
    else this.busyAgentThreads.delete(threadId);
    this.renderThreadList();
  }
  focusThread(_filePath, threadId) {
    this.focusedThreadId = threadId;
    const curThreads = this.getCurrentDocumentThreads();
    const inCurrent = curThreads.some((t) => t.id === threadId);
    this.activeTab = inCurrent ? "current" : "inbox";
    if (!inCurrent) {
      this.statusFilter = "all";
      this.categoryFilter = "all";
    }
    this.buildShell();
    this.renderThreadList();
    window.setTimeout(() => {
      const card = this.contentEl.querySelector(`.ca-thread-card[data-thread-id="${threadId}"]`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.remove("ca-flash-target");
        void card.offsetWidth;
        card.classList.add("ca-flash-target");
        const input = card.querySelector("textarea.ca-reply-input");
        input?.focus();
        window.setTimeout(() => card.classList.remove("ca-flash-target"), 1800);
      }
    }, 80);
  }
  updateActiveDocumentContext() {
    const activeView = this.app.workspace.getActiveViewOfType(import_obsidian7.MarkdownView);
    if (activeView?.file) {
      this.activeDocPath = activeView.file.path;
      this.activeDocIsPdf = false;
      return;
    }
    const activeLeaf = this.app.workspace.getMostRecentLeaf();
    if (activeLeaf && activeLeaf.view !== this) {
      const file = activeLeaf.view.file;
      if (file instanceof import_obsidian7.TFile) {
        this.activeDocPath = file.path;
        this.activeDocIsPdf = file.extension.toLowerCase() === "pdf";
        return;
      }
    }
    if (!this.activeDocPath) {
      const mdLeaf = this.app.workspace.getLeavesOfType("markdown")[0];
      const mdFile = mdLeaf?.view?.file;
      if (mdFile instanceof import_obsidian7.TFile) {
        this.activeDocPath = mdFile.path;
        this.activeDocIsPdf = false;
        return;
      }
      const pdfLeaf = this.app.workspace.getLeavesOfType("pdf")[0];
      const pdfFile = pdfLeaf?.view?.file;
      if (pdfFile instanceof import_obsidian7.TFile) {
        this.activeDocPath = pdfFile.path;
        this.activeDocIsPdf = true;
      }
    }
  }
  getCurrentDocumentThreads() {
    if (!this.activeDocPath) return [];
    const idx = this.actions.getIndexManager();
    if (this.activeDocIsPdf) {
      return idx.getThreadsForPdf(this.activeDocPath);
    }
    return idx.getThreadsForFile(this.activeDocPath);
  }
  createToolButton(parent, iconName, label, title, extraCls = "") {
    const btn = parent.createEl("button", {
      cls: `ca-tool-btn ${extraCls}`.trim(),
      attr: { type: "button", title }
    });
    const iconEl = btn.createSpan({ cls: "ca-tool-icon" });
    (0, import_obsidian7.setIcon)(iconEl, iconName);
    btn.createSpan({ cls: "ca-tool-label", text: label });
    return btn;
  }
  buildShell() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-sidebar");
    const topBar = contentEl.createDiv({ cls: "ca-sidebar-topbar" });
    const segmented = topBar.createDiv({ cls: "ca-segmented" });
    const tabCurrent = segmented.createEl("button", {
      cls: `ca-seg-btn ${this.activeTab === "current" ? "is-active" : ""}`,
      attr: { type: "button" }
    });
    tabCurrent.createSpan({ cls: "ca-seg-label", text: "\u5F53\u524D\u6587\u6863" });
    this.headerCountCurrent = tabCurrent.createSpan({ cls: "ca-seg-badge", text: "0" });
    tabCurrent.addEventListener("click", () => {
      this.activeTab = "current";
      this.buildShell();
      this.renderThreadList();
    });
    const tabInbox = segmented.createEl("button", {
      cls: `ca-seg-btn ${this.activeTab === "inbox" ? "is-active" : ""}`,
      attr: { type: "button" }
    });
    tabInbox.createSpan({ cls: "ca-seg-label", text: "\u5168\u5E93\u5F85\u529E" });
    this.headerCountInbox = tabInbox.createSpan({ cls: "ca-seg-badge", text: "0" });
    tabInbox.addEventListener("click", () => {
      this.activeTab = "inbox";
      this.buildShell();
      this.renderThreadList();
    });
    const tools = contentEl.createDiv({ cls: "ca-toolbar ca-toolbar-4" });
    this.boxModeBtn = this.createToolButton(
      tools,
      "crop",
      this.actions.isPdfBoxMode() ? "\u6846\u9009:\u5F00" : "\u6846\u9009",
      "\u5F00\u542F/\u5173\u95ED PDF \u77E9\u5F62\u533A\u57DF\u6846\u9009\u622A\u56FE\u6A21\u5F0F\uFF08\u5E73\u65F6\u4E5F\u53EF\u6309 Alt+\u62D6\u62FD\uFF09",
      this.actions.isPdfBoxMode() ? "is-active" : ""
    );
    this.boxModeBtn.addEventListener("click", () => this.actions.onTogglePdfBoxMode());
    const copyAgentBtn = this.createToolButton(
      tools,
      "bot",
      "\u53D1Agent",
      "\u590D\u5236\u5F85\u56DE\u590D\u6279\u6CE8\u4EFB\u52A1\u63D0\u793A\u8BCD\uFF0C\u7C98\u8D34\u7ED9 Antigravity / Claude Code / Codex"
    );
    copyAgentBtn.addEventListener("click", async () => {
      const threads = this.activeTab === "current" ? this.getCurrentDocumentThreads() : this.actions.getIndexManager().getAllThreads();
      const openCount = threads.filter((t) => t.status === "open").length;
      if (openCount === 0) {
        new import_obsidian7.Notice("\u5F53\u524D\u89C6\u56FE\u6CA1\u6709\u5F85\u56DE\u590D\u7684\u6279\u6CE8\u3002");
        return;
      }
      const label = this.activeTab === "current" && this.activeDocPath ? this.activeDocPath : "\u5168\u5E93\u5F85\u529E";
      const prompt = buildExternalAgentPrompt(this.actions.getSettings(), threads, label);
      await navigator.clipboard.writeText(prompt);
      new import_obsidian7.Notice(`\u5DF2\u590D\u5236 ${openCount} \u6761\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD\u3002`);
    });
    const exportBtn = this.createToolButton(
      tools,
      "file-output",
      "\u5BFC\u51FA",
      "\u5C06\u5F53\u524D\u6587\u6863\u6216\u5168\u5E93\u6279\u6CE8\u6309\u5206\u7C7B\u4E0E\u72B6\u6001\u6C47\u603B\u5BFC\u51FA\u4E3A Markdown \u590D\u76D8\u62A5\u544A"
    );
    exportBtn.addEventListener("click", () => {
      this.actions.onOpenExportModal(this.activeDocPath ? this.getCurrentDocumentThreads() : null);
    });
    const syncBtn = this.createToolButton(
      tools,
      "refresh-cw",
      "\u540C\u6B65",
      "\u91CD\u65B0\u626B\u63CF\u5168\u5E93\u6279\u6CE8\u5E76\u5237\u65B0\u5916\u90E8 Agent \u5F85\u529E\u7D22\u5F15\u6587\u4EF6"
    );
    syncBtn.addEventListener("click", async () => {
      await this.actions.onSyncInboxNow();
      new import_obsidian7.Notice("\u5168\u5E93\u6279\u6CE8\u4E0E\u5F85\u529E\u7D22\u5F15\u5DF2\u5237\u65B0\u3002");
    });
    const filterBar = contentEl.createDiv({ cls: "ca-filters" });
    const statuses = [
      ["all", "\u5168\u90E8", ""],
      ["open", "\u5F85\u56DE\u590D", "dot-open"],
      ["replied", "\u5DF2\u56DE\u590D", "dot-replied"],
      ["resolved", "\u5DF2\u89E3\u51B3", "dot-resolved"]
    ];
    const chipRow = filterBar.createDiv({ cls: "ca-chip-row" });
    for (const [val, label, dotCls] of statuses) {
      const chip = chipRow.createEl("button", {
        cls: `ca-chip ${this.statusFilter === val ? "is-active" : ""}`,
        attr: { type: "button" }
      });
      if (dotCls) chip.createSpan({ cls: `ca-chip-dot ${dotCls}` });
      chip.createSpan({ text: label });
      chip.addEventListener("click", () => {
        this.statusFilter = val;
        this.buildShell();
        this.renderThreadList();
      });
    }
    const catRow = filterBar.createDiv({ cls: "ca-chip-row" });
    const allCatChip = catRow.createEl("button", {
      cls: `ca-chip ${this.categoryFilter === "all" ? "is-active" : ""}`,
      text: "\u5168\u90E8\u5206\u7C7B",
      attr: { type: "button" }
    });
    allCatChip.addEventListener("click", () => {
      this.categoryFilter = "all";
      this.buildShell();
      this.renderThreadList();
    });
    for (const cat of ALL_CATEGORIES) {
      const cChip = catRow.createEl("button", {
        cls: `ca-chip ca-cat-chip-${cat} ${this.categoryFilter === cat ? "is-active" : ""}`,
        text: categoryToLabel(cat),
        attr: { type: "button" }
      });
      cChip.addEventListener("click", () => {
        this.categoryFilter = cat;
        this.buildShell();
        this.renderThreadList();
      });
    }
    if (this.activeTab === "inbox") {
      const kindRow = filterBar.createDiv({ cls: "ca-chip-row" });
      const kinds = [
        ["all", "\u5168\u90E8\u6765\u6E90"],
        ["markdown", "Markdown"],
        ["pdf", "PDF"]
      ];
      for (const [val, label] of kinds) {
        const chip = kindRow.createEl("button", {
          cls: `ca-chip ca-chip-kind ${this.kindFilter === val ? "is-active" : ""}`,
          text: label,
          attr: { type: "button" }
        });
        chip.addEventListener("click", () => {
          this.kindFilter = val;
          this.buildShell();
          this.renderThreadList();
        });
      }
    }
    const searchWrap = filterBar.createDiv({ cls: "ca-search-wrap" });
    const searchIcon = searchWrap.createSpan({ cls: "ca-search-icon" });
    (0, import_obsidian7.setIcon)(searchIcon, "search");
    const searchInput = searchWrap.createEl("input", {
      cls: "ca-search-input",
      attr: { type: "search", placeholder: "\u641C\u7D22\u9009\u6587\u3001\u7B14\u8BB0\u6216\u56DE\u590D\u2026" }
    });
    searchInput.value = this.searchQuery;
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.trim().toLowerCase();
      this.renderThreadList();
    });
    this.listContainer = contentEl.createDiv({ cls: "ca-thread-list" });
  }
  renderThreadList() {
    const idx = this.actions.getIndexManager();
    const curThreads = this.getCurrentDocumentThreads();
    const allThreads = idx.getAllThreads();
    const openTotal = allThreads.filter((t) => t.status === "open").length;
    if (this.headerCountCurrent) {
      this.headerCountCurrent.textContent = String(curThreads.length);
    }
    if (this.headerCountInbox) {
      this.headerCountInbox.textContent = String(openTotal);
    }
    if (!this.listContainer) return;
    const container = this.listContainer;
    container.empty();
    if (this.activeTab === "current") {
      const docBanner = container.createDiv({ cls: "ca-current-doc-banner" });
      const docIcon = docBanner.createSpan({ cls: "ca-doc-icon" });
      (0, import_obsidian7.setIcon)(docIcon, this.activeDocIsPdf ? "file-text" : "book-open");
      const docText = docBanner.createSpan({ cls: "ca-doc-name" });
      if (this.activeDocPath) {
        const shortName = this.activeDocPath.split("/").pop()?.replace(/\.md$/i, "") ?? this.activeDocPath;
        docText.setText(shortName);
        docBanner.title = this.activeDocPath;
      } else {
        docText.setText("\u672A\u6253\u5F00\u7B14\u8BB0\u6216 PDF");
      }
    }
    const sourceList = this.activeTab === "current" ? curThreads : allThreads;
    const filtered = sourceList.filter((t) => {
      if (this.statusFilter !== "all" && t.status !== this.statusFilter) return false;
      if (this.categoryFilter !== "all" && t.category !== this.categoryFilter) return false;
      if (this.activeTab === "inbox" && this.kindFilter !== "all" && t.targetKind !== this.kindFilter) {
        return false;
      }
      if (this.searchQuery) {
        const hay = [
          t.filePath,
          t.pdfAnchor?.pdfPath ?? "",
          t.quote,
          t.sourceTag ?? "",
          t.creator,
          t.id,
          categoryToLabel(t.category),
          ...t.replies.map((r) => `${r.author} ${r.body}`)
        ].join(" ").toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });
    if (filtered.length === 0) {
      const empty = container.createDiv({ cls: "ca-empty-state" });
      const emptyIcon = empty.createDiv({ cls: "ca-empty-icon" });
      (0, import_obsidian7.setIcon)(emptyIcon, "message-square-dashed");
      empty.createDiv({
        cls: "ca-empty-title",
        text: this.activeTab === "current" ? "\u5F53\u524D\u6587\u6863\u6682\u65E0\u6279\u6CE8" : "\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684\u6279\u6CE8"
      });
      if (this.activeTab === "current") {
        const hints = empty.createDiv({ cls: "ca-empty-hints" });
        hints.createDiv({ text: "\u2022 \u7B14\u8BB0\uFF1A\u9605\u8BFB/\u7F16\u8F91\u89C6\u56FE\u5212\u8BCD\u70B9\u300C\u6279\u6CE8\u300D\u6216\u53F3\u952E" });
        hints.createDiv({ text: "\u2022 PDF\uFF1A\u5212\u8BCD\u6216 Alt+\u62D6\u62FD\u6846\u9009\u516C\u5F0F\u56FE\u8868" });
        hints.createDiv({ text: "\u2022 \u6587\u732E\u4F34\u8BFB\uFF1A\u5728\u53CC\u8BED\u8BD1\u6587/\u6458\u8981\u4E2D\u76F4\u63A5\u5212\u8BCD\u6279\u6CE8" });
      }
      return;
    }
    for (const thread of filtered) {
      this.renderThreadCard(container, thread);
    }
  }
  renderThreadCard(container, thread) {
    const card = container.createDiv({
      cls: `ca-thread-card ca-card-status-${thread.status} ca-card-cat-${thread.category} ${this.focusedThreadId === thread.id ? "is-focused" : ""}`,
      attr: { "data-thread-id": thread.id }
    });
    const head = card.createDiv({ cls: "ca-card-head" });
    head.createSpan({
      cls: `ca-status-pill ca-pill-${thread.status}`,
      text: statusToLabel(thread.status)
    });
    const catSelect = head.createEl("select", {
      cls: `ca-cat-select ca-cat-pill-${thread.category}`,
      attr: { title: "\u70B9\u51FB\u5207\u6362\u6279\u6CE8\u5206\u7C7B" }
    });
    for (const c of ALL_CATEGORIES) {
      const opt = catSelect.createEl("option", { value: c, text: categoryToLabel(c) });
      if (c === thread.category) opt.selected = true;
    }
    catSelect.addEventListener("change", () => {
      void this.actions.onChangeCategory(thread, catSelect.value);
    });
    const locText = thread.targetKind === "pdf" && thread.pdfAnchor ? `PDF p.${thread.pdfAnchor.page}` : `L${thread.startLine + 1}`;
    head.createSpan({ cls: "ca-loc-tag", text: locText, attr: { title: `\u7F16\u53F7\uFF1A${thread.id}` } });
    const jumpBtn = head.createEl("button", {
      cls: "ca-icon-link-btn",
      attr: { type: "button", title: "\u8DF3\u8F6C\u5230\u539F\u6587\u884C\u6216 PDF \u7CBE\u786E\u4F4D\u7F6E" }
    });
    const jumpIcon = jumpBtn.createSpan({ cls: "ca-btn-icon" });
    (0, import_obsidian7.setIcon)(jumpIcon, "crosshair");
    jumpBtn.createSpan({ text: "\u5B9A\u4F4D" });
    jumpBtn.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    if (this.activeTab === "inbox") {
      const sourceName = thread.targetKind === "pdf" && thread.pdfAnchor ? thread.pdfAnchor.pdfPath : thread.filePath;
      const shortFile = sourceName.split("/").pop()?.replace(/\.md$/i, "") ?? sourceName;
      const pathRow = card.createDiv({ cls: "ca-card-filepath", text: shortFile });
      pathRow.title = sourceName;
      pathRow.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }
    if (thread.sourceTag) {
      card.createDiv({ cls: "ca-source-tag", text: `\u6765\u6E90\uFF1A${thread.sourceTag}` });
    }
    if (thread.quote) {
      const quoteEl = card.createDiv({ cls: "ca-card-quote" });
      quoteEl.setText(thread.quote);
      quoteEl.title = "\u70B9\u51FB\u5B9A\u4F4D\u539F\u6587";
      quoteEl.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }
    if (thread.imagePath) {
      const imgWrap = card.createDiv({ cls: "ca-card-image" });
      void import_obsidian7.MarkdownRenderer.render(this.app, `![[${thread.imagePath}]]`, imgWrap, thread.filePath, this);
    }
    const repliesBox = card.createDiv({ cls: "ca-replies" });
    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek/i.test(reply.author);
      const replyKey = `${thread.id}::${idx}`;
      const isEditing = this.editingReplyKey === replyKey;
      const item = repliesBox.createDiv({ cls: `ca-reply-item ${isAgent ? "is-agent-msg" : ""}` });
      const meta = item.createDiv({ cls: "ca-reply-meta" });
      meta.createSpan({
        cls: `ca-reply-author ${isAgent ? "is-agent" : ""}`,
        text: reply.author
      });
      const metaRight = meta.createDiv({ cls: "ca-reply-meta-right" });
      if (reply.timestamp) {
        const compactTime = reply.timestamp.slice(5);
        metaRight.createSpan({ cls: "ca-reply-time", text: compactTime, attr: { title: reply.timestamp } });
      }
      const miniActs = metaRight.createDiv({ cls: "ca-reply-mini-actions" });
      if (thread.targetKind === "markdown") {
        const adoptBtn = miniActs.createEl("button", {
          cls: "ca-mini-btn ca-mini-adopt",
          text: "\u91C7\u7EB3",
          attr: { type: "button", title: "\u5C06\u672C\u6761\u5EFA\u8BAE\u5199\u56DE\u6B63\u6587\uFF08\u66FF\u6362\u9009\u6587\u6216\u63D2\u5165\u6BB5\u843D\u4E0B\u65B9\uFF09" }
        });
        adoptBtn.addEventListener("click", () => this.actions.onAdoptReply(thread, reply.body));
      }
      const editBtn = miniActs.createEl("button", {
        cls: "ca-mini-btn",
        attr: { type: "button", title: "\u7F16\u8F91\u672C\u6761\u56DE\u590D" }
      });
      (0, import_obsidian7.setIcon)(editBtn, "pencil");
      editBtn.addEventListener("click", () => {
        this.editingReplyKey = isEditing ? null : replyKey;
        this.renderThreadList();
      });
      const delReplyBtn = miniActs.createEl("button", {
        cls: "ca-mini-btn ca-mini-danger",
        attr: { type: "button", title: "\u5220\u9664\u672C\u6761\u56DE\u590D" }
      });
      (0, import_obsidian7.setIcon)(delReplyBtn, "x");
      delReplyBtn.addEventListener("click", () => this.actions.onDeleteReply(thread, idx));
      if (isEditing) {
        const editBox = item.createDiv({ cls: "ca-reply-edit-box" });
        const ta = editBox.createEl("textarea", {
          cls: "ca-reply-input",
          attr: { rows: "3" }
        });
        ta.value = reply.body;
        const editBtns = editBox.createDiv({ cls: "ca-reply-edit-actions" });
        const saveEditBtn = editBtns.createEl("button", {
          cls: "ca-btn ca-btn-primary",
          text: "\u4FDD\u5B58",
          attr: { type: "button" }
        });
        const cancelEditBtn = editBtns.createEl("button", {
          cls: "ca-btn",
          text: "\u53D6\u6D88",
          attr: { type: "button" }
        });
        const commitEdit = async () => {
          const val = ta.value.trim();
          if (!val) return;
          saveEditBtn.disabled = true;
          this.editingReplyKey = null;
          await this.actions.onEditReply(thread, idx, val);
        };
        saveEditBtn.addEventListener("click", () => void commitEdit());
        cancelEditBtn.addEventListener("click", () => {
          this.editingReplyKey = null;
          this.renderThreadList();
        });
        ta.addEventListener("keydown", (ev) => {
          if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            void commitEdit();
          } else if (ev.key === "Escape") {
            this.editingReplyKey = null;
            this.renderThreadList();
          }
        });
        window.setTimeout(() => ta.focus(), 20);
      } else {
        const bodyEl = item.createDiv({ cls: "ca-reply-body" });
        void import_obsidian7.MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this);
      }
    });
    const composer = card.createDiv({ cls: "ca-composer" });
    const textarea = composer.createEl("textarea", {
      cls: "ca-reply-input",
      attr: {
        rows: "2",
        placeholder: `\u56DE\u590D\uFF08Ctrl+Enter \u53D1\u9001\uFF09\u2026`
      }
    });
    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];
    let selectedProfileId = this.selectedProfileByThread.get(thread.id) ?? settings.activeProfileId ?? profiles[0]?.id;
    if (profiles.length > 1) {
      const profileRow = composer.createDiv({ cls: "ca-profile-row" });
      const sel = profileRow.createEl("select", {
        cls: "ca-profile-select",
        attr: { title: "\u9009\u62E9\u672C\u6B21\u8C03\u7528\u7684\u5185\u7F6E\u6A21\u578B\u9884\u8BBE" }
      });
      for (const p of profiles) {
        const opt = sel.createEl("option", { value: p.id, text: `\u6A21\u578B\uFF1A${p.name}` });
        if (p.id === selectedProfileId) opt.selected = true;
      }
      sel.addEventListener("change", () => {
        selectedProfileId = sel.value;
        this.selectedProfileByThread.set(thread.id, sel.value);
      });
    }
    const btnRow = composer.createDiv({ cls: "ca-card-actions" });
    const sendBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-primary",
      text: "\u56DE\u590D",
      attr: { type: "button", title: `\u4EE5\u300C${settings.authorName || "\u6211"}\u300D\u8EAB\u4EFD\u5199\u5165\u56DE\u590D` }
    });
    const submitReply = async () => {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
      sendBtn.disabled = true;
      try {
        const curAuthor = (settings.authorName || "\u6211").trim();
        const nextStatus = thread.status === "replied" && curAuthor === thread.creator ? "open" : "replied";
        await this.actions.onReplyThread(thread, text, nextStatus);
        textarea.value = "";
      } finally {
        sendBtn.disabled = false;
      }
    };
    sendBtn.addEventListener("click", () => void submitReply());
    textarea.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        void submitReply();
      }
    });
    const isBusy = this.busyAgentThreads.has(thread.id);
    const agentBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-agent",
      text: isBusy ? "\u601D\u8003\u4E2D\u2026" : "Agent",
      attr: {
        type: "button",
        title: profiles.length === 0 ? "\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF0C\u70B9\u51FB\u524D\u5F80\u8BBE\u7F6E\u6216\u4F7F\u7528\u9876\u90E8\u300C\u53D1Agent\u300D" : "\u8C03\u7528\u9009\u4E2D\u7684\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\u751F\u6210\u5E76\u539F\u4F4D\u5199\u5165\u56DE\u590D"
      }
    });
    agentBtn.disabled = isBusy;
    agentBtn.addEventListener("click", () => {
      if (profiles.length === 0) {
        new import_obsidian7.Notice("\u5C1A\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF0C\u5DF2\u6253\u5F00\u8BBE\u7F6E\uFF1B\u4E5F\u53EF\u76F4\u63A5\u70B9\u51FB\u9876\u90E8\u300C\u53D1Agent\u300D\u4EA4\u7ED9\u5916\u90E8 Agent\u3002");
        this.actions.onOpenSettings();
        return;
      }
      void this.actions.onTriggerAgentReply(thread, selectedProfileId);
    });
    const toggleResolveBtn = btnRow.createEl("button", {
      cls: "ca-btn",
      text: thread.status === "resolved" ? "\u91CD\u5F00" : "\u89E3\u51B3",
      attr: {
        type: "button",
        title: thread.status === "resolved" ? "\u91CD\u65B0\u6253\u5F00\u5E76\u653E\u56DE\u5F85\u529E\u5217\u8868" : "\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3\uFF08\u539F\u4F4D\u4FDD\u7559\u6298\u53E0 Callout\uFF09"
      }
    });
    toggleResolveBtn.addEventListener("click", () => {
      const next = thread.status === "resolved" ? "open" : "resolved";
      void this.actions.onChangeStatus(thread, next);
    });
    const delBtn = btnRow.createEl("button", {
      cls: "ca-btn ca-btn-icon-only ca-btn-danger",
      attr: { type: "button", title: "\u5F7B\u5E95\u5220\u9664\u6B64\u6279\u6CE8\u7EBF\u7A0B" }
    });
    (0, import_obsidian7.setIcon)(delBtn, "trash-2");
    delBtn.addEventListener("click", () => {
      this.actions.onDeleteThread(thread);
    });
  }
};

// src/main.ts
var CollabAnnotationsPlugin = class extends import_obsidian8.Plugin {
  settings = { ...DEFAULT_SETTINGS };
  indexManager;
  api;
  mdController;
  pdfController;
  attachedDocs = /* @__PURE__ */ new Set();
  statusBarItem = null;
  async onload() {
    await this.loadSettings();
    this.indexManager = new AnnotationIndexManager(this.app, () => this.settings);
    this.api = {
      version: "2.0.0",
      getApiProfiles: () => this.settings.apiProfiles.map((p) => ({ ...p })),
      getActiveApiProfile: () => {
        const p = resolveActiveProfile(this.settings);
        return p ? { ...p } : null;
      },
      runPromptWithProfile: async (profileId, systemPrompt, userText, imageDataUrl) => {
        const profile = resolveActiveProfile(this.settings, profileId);
        if (!profile) {
          throw new Error("\u672A\u5728\u534F\u4F5C\u6279\u6CE8\u63D2\u4EF6\u4E2D\u914D\u7F6E\u4EFB\u4F55\u6A21\u578B\u9884\u8BBE\u3002");
        }
        return executePromptWithProfile(this.app, profile, systemPrompt, userText, imageDataUrl);
      },
      openExternalAnnotation: (req) => this.openExternalAnnotationFlow(req),
      getThreadsForFile: (filePath) => this.indexManager.getThreadsForFile(filePath),
      getThreadsForPdf: (pdfPath) => this.indexManager.getThreadsForPdf(pdfPath),
      openSettingsTab: () => this.openPluginSettings()
    };
    this.registerView(
      COLLAB_ANNOTATIONS_VIEW_TYPE,
      (leaf) => new CollabAnnotationsSidebarView(leaf, {
        getSettings: () => this.settings,
        getIndexManager: () => this.indexManager,
        isPdfBoxMode: () => this.pdfController.isBoxSelectMode(),
        onTogglePdfBoxMode: () => this.togglePdfBoxMode(),
        onSyncInboxNow: () => this.rebuildAndSyncInbox(),
        onOpenExportModal: (cur) => this.openExportModal(cur),
        onJumpToThread: (thread) => this.jumpToThread(thread),
        onReplyThread: (thread, text, nextStatus) => this.replyToThread(thread, text, nextStatus),
        onEditReply: (thread, replyIdx, newBody) => this.editReply(thread, replyIdx, newBody),
        onDeleteReply: (thread, replyIdx) => this.confirmDeleteReply(thread, replyIdx),
        onAdoptReply: (thread, replyBody) => this.openAdoptReplyModal(thread, replyBody),
        onTriggerAgentReply: (thread, profileId) => this.triggerBuiltinAgentReply(thread, profileId),
        onChangeStatus: (thread, nextStatus) => this.changeThreadStatus(thread, nextStatus),
        onChangeCategory: (thread, nextCategory) => this.changeThreadCategory(thread, nextCategory),
        onDeleteThread: (thread) => this.confirmDeleteThread(thread),
        onOpenSettings: () => this.openPluginSettings()
      })
    );
    this.mdController = new MarkdownSelectionController(this.app, {
      getSettings: () => this.settings,
      findThreadById: (id) => this.indexManager.findThreadById(id),
      onTriggerNewAnnotation: (sel) => void this.openNewMarkdownAnnotationFlow(sel),
      onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
      onQuickAgentReply: (filePath, threadId) => void this.triggerAgentReplyById(filePath, threadId),
      onQuickToggleResolve: (filePath, threadId) => void this.toggleResolveById(filePath, threadId)
    });
    this.pdfController = new PdfAnnotationController(this.app, this.indexManager, {
      getSettings: () => this.settings,
      onTriggerNewPdfAnnotation: (sel) => this.openNewPdfAnnotationFlow(sel),
      onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
      onBoxModeChanged: (active) => {
        this.updateStatusBar(active);
        this.forEachSidebar((v) => v.notifyPdfBoxModeChanged(active));
      }
    });
    this.registerEditorExtension(
      createMarkdownHighlightExtension((threadId) => {
        const found = this.indexManager.findThreadById(threadId);
        if (found) {
          void this.revealAndFocusThread(found.filePath, found.id);
        }
      })
    );
    this.registerMarkdownPostProcessor((el, ctx) => {
      processReadingViewElement(el, ctx, {
        getSettings: () => this.settings,
        findThreadById: (id) => this.indexManager.findThreadById(id),
        onTriggerNewAnnotation: (sel) => void this.openNewMarkdownAnnotationFlow(sel),
        onOpenThreadInSidebar: (filePath, threadId) => void this.revealAndFocusThread(filePath, threadId),
        onQuickAgentReply: (filePath, threadId) => void this.triggerAgentReplyById(filePath, threadId),
        onQuickToggleResolve: (filePath, threadId) => void this.toggleResolveById(filePath, threadId)
      });
    });
    this.addRibbonIcon("message-square-text", "\u6253\u5F00\u534F\u4F5C\u6279\u6CE8\u9762\u677F", () => {
      void this.activateSidebarView();
    });
    this.statusBarItem = this.addStatusBarItem();
    this.statusBarItem.addClass("ca-statusbar-item");
    this.registerDomEvent(this.statusBarItem, "click", () => this.togglePdfBoxMode());
    this.updateStatusBar(false);
    this.addCommand({
      id: "add-annotation-from-selection",
      name: "\u4E3A\u5F53\u524D\u9009\u4E2D\u6587\u5B57\u6DFB\u52A0\u539F\u4F4D\u534F\u4F5C\u6279\u6CE8\uFF08Markdown / PDF\uFF09",
      callback: () => void this.triggerAnnotationFromCurrentSelection()
    });
    this.addCommand({
      id: "toggle-pdf-box-select-mode",
      name: "\u5207\u6362 PDF \u77E9\u5F62\u6846\u9009\u622A\u56FE\u6279\u6CE8\u6A21\u5F0F",
      callback: () => this.togglePdfBoxMode()
    });
    this.addCommand({
      id: "open-collab-annotations-sidebar",
      name: "\u6253\u5F00\u534F\u4F5C\u6279\u6CE8\u4FA7\u8FB9\u680F",
      callback: () => void this.activateSidebarView()
    });
    this.addCommand({
      id: "export-collab-annotations-report",
      name: "\u5BFC\u51FA\u6279\u6CE8\u6C47\u603B\u4E0E\u95EE\u7B54\u590D\u76D8\u62A5\u544A",
      callback: () => {
        const activeSidebar = this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE)[0]?.view;
        const cur = activeSidebar instanceof CollabAnnotationsSidebarView ? activeSidebar.getCurrentDocumentThreads() : null;
        this.openExportModal(cur);
      }
    });
    this.addCommand({
      id: "sync-collab-annotations-inbox",
      name: "\u91CD\u65B0\u626B\u63CF\u5168\u5E93\u6279\u6CE8\u5E76\u540C\u6B65\u5F85\u529E\u7D22\u5F15",
      callback: async () => {
        await this.rebuildAndSyncInbox();
        new import_obsidian8.Notice("\u5168\u5E93\u6279\u6CE8\u4E0E\u5F85\u529E\u7D22\u5F15\u5DF2\u66F4\u65B0\u3002");
      }
    });
    this.addCommand({
      id: "copy-external-agent-prompt",
      name: "\u590D\u5236\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD",
      callback: async () => {
        const all = this.indexManager.getAllThreads();
        const openCount = all.filter((t) => t.status === "open").length;
        if (openCount === 0) {
          new import_obsidian8.Notice("\u5168\u5E93\u5F53\u524D\u6CA1\u6709\u5F85\u56DE\u590D\u7684\u6279\u6CE8\u3002");
          return;
        }
        const prompt = buildExternalAgentPrompt(this.settings, all, "\u5168\u5E93\u5F85\u529E");
        await navigator.clipboard.writeText(prompt);
        new import_obsidian8.Notice(`\u5DF2\u590D\u5236 ${openCount} \u6761\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD\u3002`);
      }
    });
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, info) => {
        const selected = editor.getSelection().trim();
        const file = info.file;
        if (!selected || !(file instanceof import_obsidian8.TFile)) return;
        menu.addItem((item) => {
          item.setTitle("\u6DFB\u52A0\u539F\u4F4D\u534F\u4F5C\u6279\u6CE8").setIcon("message-square-plus").onClick(() => {
            const toPos = editor.getCursor("to");
            const fromPos = editor.getCursor("from");
            const targetLine = toPos.ch === 0 && toPos.line > fromPos.line ? toPos.line - 1 : toPos.line;
            void this.openNewMarkdownAnnotationFlow({
              file,
              quote: selected,
              mode: "source",
              knownLine: targetLine,
              anchorRect: { left: 100, top: 100, right: 160, bottom: 120 }
            });
          });
        });
      })
    );
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian8.TFile && file.extension.toLowerCase() === "md") {
          void this.indexManager.refreshFile(file).then(() => {
            this.pdfController.scheduleOverlaySync(150);
          });
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof import_obsidian8.TFile && file.extension.toLowerCase() === "md") {
          void this.indexManager.refreshFile(file);
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        this.indexManager.handleDelete(file);
        this.pdfController.scheduleOverlaySync(150);
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        this.indexManager.handleRename(file, oldPath);
        this.pdfController.scheduleOverlaySync(150);
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.mdController.hideButton();
        this.mdController.hideHoverPopover();
        this.pdfController.hideButton();
        this.pdfController.observeOpenPdfLeaves();
        this.forEachSidebar((v) => v.notifyActiveLeafChanged());
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.scanWindows();
        this.pdfController.observeOpenPdfLeaves();
      })
    );
    this.registerEvent(
      this.app.workspace.on("window-open", (_win, windowObj) => {
        this.attachDocument(windowObj.document);
      })
    );
    this.addSettingTab(new CollabAnnotationsSettingTab(this.app, this));
    this.app.workspace.onLayoutReady(() => {
      this.attachDocument(document);
      this.scanWindows();
      void this.indexManager.rebuildAll().then(() => {
        this.pdfController.observeOpenPdfLeaves();
      });
    });
  }
  onunload() {
    this.mdController?.destroy();
    this.pdfController?.destroy();
    this.indexManager?.destroy();
    this.attachedDocs.clear();
  }
  async loadSettings() {
    const saved = await this.loadData();
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...saved ?? {},
      apiProfiles: Array.isArray(saved?.apiProfiles) ? saved.apiProfiles.map((p) => ({ ...p })) : []
    };
    if (this.settings.apiProfiles.length === 0 && saved?.agentMode && saved.agentMode !== "none") {
      const migrated = {
        id: "prof-migrated-v1",
        name: saved.agentMode === "openai-api" ? saved.apiModel || "\u9ED8\u8BA4 API \u6A21\u578B" : `\u672C\u5730 ${saved.cliCommand || "CLI"}`,
        mode: saved.agentMode,
        baseUrl: saved.apiBaseUrl ?? "",
        apiKey: saved.rememberApiKey ? saved.apiKey ?? "" : "",
        model: saved.apiModel ?? "",
        sendImages: saved.sendImagesToApi ?? true,
        cliCommand: saved.cliCommand ?? "claude",
        cliArgs: saved.cliArgs ?? "-p",
        timeoutSeconds: saved.agentTimeoutSeconds ?? 90
      };
      this.settings.apiProfiles = [migrated];
      this.settings.activeProfileId = migrated.id;
    }
    if (!this.settings.rememberApiKey) {
      this.settings.apiProfiles.forEach((p) => {
        p.apiKey = "";
      });
    }
  }
  async saveSettings() {
    const toPersist = {
      ...this.settings,
      apiProfiles: this.settings.apiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : ""
      }))
    };
    await this.saveData(toPersist);
    this.forEachSidebar((v) => v.notifySettingsChanged());
  }
  async rebuildAndSyncInbox() {
    await this.indexManager.rebuildAll();
    await this.indexManager.syncInboxFileNow();
    this.pdfController.syncAllPdfOverlays();
  }
  attachDocument(doc) {
    if (this.attachedDocs.has(doc)) return;
    this.attachedDocs.add(doc);
    this.mdController.attachToDocument(doc);
    this.pdfController.attachToDocument(doc);
  }
  scanWindows() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const doc = leaf.view.containerEl.ownerDocument;
      if (doc) this.attachDocument(doc);
    });
  }
  updateStatusBar(boxActive) {
    if (!this.statusBarItem) return;
    this.statusBarItem.setText(boxActive ? "\u6279\u6CE8 \xB7 PDF\u6846\u9009\u5F00" : "\u6279\u6CE8 \xB7 PDF\u6846\u9009\u5173");
    this.statusBarItem.toggleClass("is-active", boxActive);
    this.statusBarItem.title = "\u70B9\u51FB\u5207\u6362 PDF \u77E9\u5F62\u6846\u9009\u622A\u56FE\u6279\u6CE8\u6A21\u5F0F\uFF08\u5E73\u65F6\u4E5F\u53EF\u6309 Alt+\u62D6\u62FD\uFF09";
  }
  togglePdfBoxMode() {
    const next = this.pdfController.toggleBoxSelectMode();
    new import_obsidian8.Notice(
      next ? "\u5DF2\u5F00\u542F PDF \u77E9\u5F62\u6846\u9009\u6A21\u5F0F\uFF1A\u5728 PDF \u9875\u9762\u5DE6\u952E\u62D6\u62FD\u5373\u53EF\u6846\u9009\u516C\u5F0F\u6216\u56FE\u8868\uFF08\u6309 Esc \u9000\u51FA\uFF09\u3002" : "\u5DF2\u5173\u95ED PDF \u77E9\u5F62\u6846\u9009\u6A21\u5F0F\u3002"
    );
  }
  async triggerAnnotationFromCurrentSelection() {
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;
    const mdSel = captureActiveMarkdownSelection(this.app, activeDoc);
    if (mdSel) {
      await this.openNewMarkdownAnnotationFlow(mdSel);
      return;
    }
    const pdfSel = captureActivePdfTextSelection(this.app, activeDoc);
    if (pdfSel) {
      this.openNewPdfAnnotationFlow(pdfSel);
      return;
    }
    new import_obsidian8.Notice("\u8BF7\u5148\u5728 Markdown \u7B14\u8BB0\uFF08\u9605\u8BFB\u6216\u7F16\u8F91\u89C6\u56FE\uFF09\u6216 PDF \u4E2D\u9009\u4E2D\u6587\u5B57\uFF0C\u6216\u6309 Alt+\u62D6\u62FD\u6846\u9009 PDF \u533A\u57DF\u3002");
  }
  /**
   * Cross-plugin entry point invoked by scholar-library (or other panels) when annotating
   * translated text, abstracts, or AI summaries.
   */
  async openExternalAnnotationFlow(req) {
    const modal = new NewAnnotationModal(this.app, {
      title: "\u65B0\u5EFA\u6587\u732E / \u8BD1\u6587\u6279\u6CE8",
      sourceLabel: req.sourceLabel,
      initialQuote: req.quote,
      defaultCategory: req.defaultCategory,
      settings: this.settings,
      onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
        const threadId = generateThreadId();
        let targetPath = req.targetFilePath?.trim();
        if (!targetPath && req.pdfPath) {
          targetPath = getPdfCompanionPath(req.pdfPath, this.settings);
        }
        if (!targetPath) {
          new import_obsidian8.Notice("\u672A\u6307\u5B9A\u76EE\u6807\u7B14\u8BB0\u8DEF\u5F84\uFF0C\u65E0\u6CD5\u5199\u5165\u6279\u6CE8\u3002");
          return;
        }
        let targetFile = this.app.vault.getAbstractFileByPath(targetPath);
        if (req.pdfPath) {
          if (targetFile instanceof import_obsidian8.TFile) {
            await this.app.vault.process(targetFile, (data) => {
              return appendPdfAnnotationToCompanion(
                data,
                {
                  pdfPath: req.pdfPath,
                  page: req.pdfPage ?? 1,
                  quote,
                  comment,
                  category,
                  sourceTag: req.sourceTag || "\u6587\u732E\u8BD1\u6587"
                },
                void 0,
                this.settings,
                void 0,
                threadId
              ).content;
            });
          } else {
            await this.ensureParentFolder(targetPath);
            const res = appendPdfAnnotationToCompanion(
              "",
              {
                pdfPath: req.pdfPath,
                page: req.pdfPage ?? 1,
                quote,
                comment,
                category,
                sourceTag: req.sourceTag || "\u6587\u732E\u8BD1\u6587"
              },
              void 0,
              this.settings,
              void 0,
              threadId
            );
            targetFile = await this.app.vault.create(targetPath, res.content);
          }
        } else if (targetFile instanceof import_obsidian8.TFile) {
          await this.app.vault.process(targetFile, (data) => {
            const lineCount = data.replace(/\r\n/g, "\n").split("\n").length;
            return insertMarkdownAnnotation(
              data,
              {
                filePath: targetPath,
                targetLine: Math.max(0, lineCount - 1),
                quote,
                comment,
                category,
                sourceTag: req.sourceTag || "\u5916\u90E8\u9762\u677F"
              },
              this.settings,
              void 0,
              threadId
            ).content;
          });
        } else {
          new import_obsidian8.Notice(`\u627E\u4E0D\u5230\u76EE\u6807\u6587\u4EF6\uFF1A${targetPath}`);
          return;
        }
        if (targetFile instanceof import_obsidian8.TFile) {
          await this.indexManager.refreshFile(targetFile);
        }
        this.pdfController.syncAllPdfOverlays();
        new import_obsidian8.Notice(`\u5DF2\u5199\u5165\u6279\u6CE8\u81F3 ${targetPath}`);
        await this.revealAndFocusThread(targetPath, threadId);
        if (triggerAgent) {
          void this.triggerAgentReplyById(targetPath, threadId, profileId, req.extraContext);
        }
      }
    });
    modal.open();
  }
  async openNewMarkdownAnnotationFlow(sel) {
    try {
      const targetLine = await resolveMarkdownSelectionLine(this.app, sel);
      const modal = new NewAnnotationModal(this.app, {
        title: "\u65B0\u5EFA Markdown \u6279\u6CE8",
        sourceLabel: `${sel.file.basename} \xB7 \u7B2C ${targetLine + 1} \u884C`,
        initialQuote: sel.quote,
        defaultCategory: sel.defaultCategory,
        settings: this.settings,
        onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
          let createdId = "";
          await this.app.vault.process(sel.file, (data) => {
            const res = insertMarkdownAnnotation(
              data,
              {
                filePath: sel.file.path,
                targetLine,
                quote,
                comment,
                category
              },
              this.settings
            );
            createdId = res.threadId;
            return res.content;
          });
          await this.indexManager.refreshFile(sel.file);
          new import_obsidian8.Notice("\u5DF2\u539F\u4F4D\u5199\u5165\u6298\u53E0\u6279\u6CE8 Callout\u3002");
          if (createdId) {
            await this.revealAndFocusThread(sel.file.path, createdId);
            if (triggerAgent) {
              void this.triggerAgentReplyById(sel.file.path, createdId, profileId);
            }
          }
        }
      });
      modal.open();
    } catch (err) {
      console.error("[collab-annotations] openNewMarkdownAnnotationFlow failed:", err);
      new import_obsidian8.Notice(`\u6253\u5F00\u6279\u6CE8\u5F39\u7A97\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
  }
  openNewPdfAnnotationFlow(sel) {
    const isRect = !!sel.rect;
    const modal = new NewAnnotationModal(this.app, {
      title: isRect ? "\u65B0\u5EFA PDF \u6846\u9009\u6279\u6CE8" : "\u65B0\u5EFA PDF \u5212\u8BCD\u6279\u6CE8",
      sourceLabel: `${sel.pdfFile.path} \xB7 \u7B2C ${sel.page} \u9875`,
      initialQuote: sel.quote,
      cropPreviewDataUrl: sel.cropPreviewDataUrl,
      settings: this.settings,
      onSubmit: async ({ quote, comment, category, triggerAgent, profileId }) => {
        const threadId = generateThreadId();
        let savedImagePath;
        if (sel.cropImageBuffer) {
          savedImagePath = await this.savePdfCropImage(
            sel.pdfFile,
            sel.page,
            threadId,
            sel.cropImageBuffer
          );
        }
        const companionPath = getPdfCompanionPath(sel.pdfFile.path, this.settings);
        let companionFile = this.app.vault.getAbstractFileByPath(companionPath);
        if (companionFile instanceof import_obsidian8.TFile) {
          await this.app.vault.process(companionFile, (data) => {
            return appendPdfAnnotationToCompanion(
              data,
              {
                pdfPath: sel.pdfFile.path,
                page: sel.page,
                quote,
                comment,
                category,
                selection: sel.selection,
                rect: sel.rect
              },
              savedImagePath,
              this.settings,
              void 0,
              threadId
            ).content;
          });
        } else {
          await this.ensureParentFolder(companionPath);
          const res = appendPdfAnnotationToCompanion(
            "",
            {
              pdfPath: sel.pdfFile.path,
              page: sel.page,
              quote,
              comment,
              category,
              selection: sel.selection,
              rect: sel.rect
            },
            savedImagePath,
            this.settings,
            void 0,
            threadId
          );
          companionFile = await this.app.vault.create(companionPath, res.content);
        }
        if (companionFile instanceof import_obsidian8.TFile) {
          await this.indexManager.refreshFile(companionFile);
        }
        this.pdfController.syncAllPdfOverlays();
        new import_obsidian8.Notice(`\u5DF2\u5C06 PDF \u6279\u6CE8\u5199\u5165\u4F34\u968F\u7B14\u8BB0\uFF1A${companionPath}`);
        await this.revealAndFocusThread(companionPath, threadId);
        if (triggerAgent) {
          void this.triggerAgentReplyById(companionPath, threadId, profileId, sel.pageContext);
        }
      }
    });
    modal.open();
  }
  openAdoptReplyModal(thread, replyBody) {
    const modal = new AdoptReplyModal(this.app, thread, replyBody, async ({ text, mode, markResolved }) => {
      const file = this.app.vault.getAbstractFileByPath(thread.filePath);
      if (!(file instanceof import_obsidian8.TFile)) {
        new import_obsidian8.Notice(`\u627E\u4E0D\u5230\u6587\u4EF6\uFF1A${thread.filePath}`);
        return;
      }
      let result = { adopted: false };
      await this.app.vault.process(file, (data) => {
        const res = adoptReplyIntoContent(data, file.path, thread.id, text, mode, markResolved);
        result = { adopted: res.adopted, reason: res.reason };
        return res.content;
      });
      if (result.adopted) {
        await this.indexManager.refreshFile(file);
        new import_obsidian8.Notice(mode === "replace-quote" ? "\u5DF2\u66FF\u6362\u539F\u6587\u9009\u533A\u5E76\u66F4\u65B0\u7B14\u8BB0\u3002" : "\u5DF2\u5C06\u5EFA\u8BAE\u63D2\u5165\u6B63\u6587\u6BB5\u843D\u4E0B\u65B9\u3002");
      } else {
        new import_obsidian8.Notice(result.reason ?? "\u91C7\u7EB3\u5199\u56DE\u5931\u8D25\u3002", 6e3);
      }
    });
    modal.open();
  }
  openExportModal(currentDocThreads) {
    const modal = new ExportAnnotationsModal(
      this.app,
      this.settings.exportDefaultPath || "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md",
      !!currentDocThreads,
      async ({ scope, status, category, outputPath, title }) => {
        const baseList = scope === "current" && currentDocThreads ? currentDocThreads : this.indexManager.getAllThreads();
        const filtered = baseList.filter((t) => {
          if (status !== "all" && t.status !== status) return false;
          if (category !== "all" && t.category !== category) return false;
          return true;
        });
        const md = exportThreadsToMarkdown(
          filtered,
          title,
          this.settings.useVaultContractFrontmatter
        );
        const existing = this.app.vault.getAbstractFileByPath(outputPath);
        let outFile;
        if (existing instanceof import_obsidian8.TFile) {
          await this.app.vault.modify(existing, md);
          outFile = existing;
        } else {
          await this.ensureParentFolder(outputPath);
          outFile = await this.app.vault.create(outputPath, md);
        }
        await this.app.workspace.getLeaf(false).openFile(outFile);
        new import_obsidian8.Notice(`\u5DF2\u5BFC\u51FA ${filtered.length} \u6761\u6279\u6CE8\u81F3 ${outputPath}`);
      }
    );
    modal.open();
  }
  async savePdfCropImage(pdfFile, page, threadId, buffer) {
    const folder = (this.settings.attachmentFolder.trim() || "\u6279\u6CE8\u9644\u4EF6").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/_/g, "-");
    const safeStem = pdfFile.basename.replace(/[\\/:*?"<>|_]/g, "-").trim() || "PDF";
    const shortId = threadId.replace(/^ca-/, "").replace(/_/g, "-");
    const filePath = `${folder}/${safeStem} p${page}-${shortId}.png`;
    await this.ensureParentFolder(filePath);
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (existing instanceof import_obsidian8.TFile) {
      await this.app.vault.modifyBinary(existing, buffer);
    } else {
      await this.app.vault.createBinary(filePath, buffer);
    }
    return filePath;
  }
  async ensureParentFolder(filePath) {
    const idx = filePath.lastIndexOf("/");
    if (idx <= 0) return;
    const parts = filePath.slice(0, idx).split("/");
    let cur = "";
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(cur)) {
        await this.app.vault.createFolder(cur);
      }
    }
  }
  async replyToThread(thread, replyText, nextStatus, authorOverride) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian8.TFile)) {
      new import_obsidian8.Notice(`\u627E\u4E0D\u5230\u6279\u6CE8\u6240\u5728\u6587\u4EF6\uFF1A${thread.filePath}`);
      return;
    }
    const author = (authorOverride ?? this.settings.authorName).trim() || "\u6211";
    let updated = false;
    await this.app.vault.process(file, (data) => {
      const res = appendReplyToThread(data, file.path, thread.id, author, replyText, nextStatus);
      updated = res.updated;
      return res.content;
    });
    if (updated) {
      await this.indexManager.refreshFile(file);
      this.pdfController.syncAllPdfOverlays();
    } else {
      new import_obsidian8.Notice(`\u672A\u627E\u5230\u7F16\u53F7\u4E3A ${thread.id} \u7684\u6279\u6CE8\u5757\uFF0C\u53EF\u80FD\u5DF2\u88AB\u624B\u52A8\u4FEE\u6539\u3002`);
    }
  }
  async editReply(thread, replyIndex, newBody) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian8.TFile)) return;
    let updated = false;
    await this.app.vault.process(file, (data) => {
      const res = editReplyInContent(data, file.path, thread.id, replyIndex, newBody);
      updated = res.updated;
      return res.content;
    });
    if (updated) {
      await this.indexManager.refreshFile(file);
      new import_obsidian8.Notice("\u5DF2\u66F4\u65B0\u8BE5\u6761\u56DE\u590D\u3002");
    }
  }
  confirmDeleteReply(thread, replyIndex) {
    if (thread.replies.length <= 1) {
      this.confirmDeleteThread(thread);
      return;
    }
    const reply = thread.replies[replyIndex];
    const modal = new ConfirmDeleteModal(
      this.app,
      `\u786E\u5B9A\u5220\u9664\u300C${reply?.author ?? ""}\u300D\u7684\u8FD9\u6761\u56DE\u590D\u5417\uFF1F`,
      async () => {
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof import_obsidian8.TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteReplyFromContent(data, file.path, thread.id, replyIndex).content;
        });
        await this.indexManager.refreshFile(file);
        new import_obsidian8.Notice("\u5DF2\u5220\u9664\u8BE5\u6761\u56DE\u590D\u3002");
      },
      "\u786E\u8BA4\u5220\u9664\u5355\u6761\u56DE\u590D"
    );
    modal.open();
  }
  async changeThreadStatus(thread, nextStatus) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian8.TFile)) return;
    await this.app.vault.process(file, (data) => {
      return updateThreadStatusInContent(data, file.path, thread.id, nextStatus).content;
    });
    await this.indexManager.refreshFile(file);
    this.pdfController.syncAllPdfOverlays();
  }
  async changeThreadCategory(thread, nextCategory) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian8.TFile)) return;
    await this.app.vault.process(file, (data) => {
      return updateThreadCategoryInContent(data, file.path, thread.id, nextCategory).content;
    });
    await this.indexManager.refreshFile(file);
    this.pdfController.syncAllPdfOverlays();
  }
  confirmDeleteThread(thread) {
    const modal = new ConfirmDeleteModal(
      this.app,
      `\u786E\u5B9A\u5F7B\u5E95\u5220\u9664\u6279\u6CE8\u3014${thread.id}\u3015\u53CA\u5176\u5168\u90E8 ${thread.replies.length} \u6761\u5BF9\u8BDD\u5417\uFF1F\u6B64\u64CD\u4F5C\u5C06\u4ECE\u6587\u4EF6 ${thread.filePath} \u4E2D\u79FB\u9664\u8BE5 Callout\u3002`,
      async () => {
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof import_obsidian8.TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteThreadFromContent(data, file.path, thread.id).content;
        });
        await this.indexManager.refreshFile(file);
        this.pdfController.syncAllPdfOverlays();
        new import_obsidian8.Notice("\u5DF2\u5220\u9664\u6279\u6CE8\u7EBF\u7A0B\u3002");
      },
      "\u786E\u8BA4\u5220\u9664\u6279\u6CE8\u7EBF\u7A0B"
    );
    modal.open();
  }
  async triggerAgentReplyById(filePath, threadId, profileId, extraContext) {
    const thread = this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ?? this.indexManager.findThreadById(threadId);
    if (!thread) {
      new import_obsidian8.Notice("\u672A\u5B9A\u4F4D\u5230\u76EE\u6807\u6279\u6CE8\u7EBF\u7A0B\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002");
      return;
    }
    await this.triggerBuiltinAgentReply(thread, profileId, extraContext);
  }
  async toggleResolveById(filePath, threadId) {
    const thread = this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ?? this.indexManager.findThreadById(threadId);
    if (!thread) return;
    const next = thread.status === "resolved" ? "open" : "resolved";
    await this.changeThreadStatus(thread, next);
  }
  async triggerBuiltinAgentReply(thread, profileId, extraContext) {
    if (this.settings.apiProfiles.length === 0) {
      new import_obsidian8.Notice("\u5C1A\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF0C\u5DF2\u4E3A\u4F60\u6253\u5F00\u8BBE\u7F6E\uFF1B\u4E5F\u53EF\u4F7F\u7528\u9876\u90E8\u300C\u53D1Agent\u300D\u4EA4\u7ED9\u5916\u90E8 Agent\u3002");
      this.openPluginSettings();
      return;
    }
    this.forEachSidebar((v) => v.setAgentBusy(thread.id, true));
    new import_obsidian8.Notice(`\u6B63\u5728\u8BF7\u6C42 ${this.settings.agentDisplayName} \u56DE\u590D\u6279\u6CE8\u3014${thread.id}\u3015\u2026`);
    try {
      const res = await runBuiltinAgentReply(
        this.app,
        this.settings,
        thread,
        profileId,
        extraContext
      );
      await this.replyToThread(
        thread,
        res.replyMarkdown,
        "replied",
        this.settings.agentDisplayName || "Agent"
      );
      new import_obsidian8.Notice(`${this.settings.agentDisplayName}\uFF08${res.profileName}\uFF09\u5DF2\u5C06\u56DE\u590D\u5199\u5165\u539F\u4F4D Callout\u3002`);
    } catch (err) {
      new import_obsidian8.Notice(`Agent \u56DE\u590D\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`, 7e3);
    } finally {
      this.forEachSidebar((v) => v.setAgentBusy(thread.id, false));
    }
  }
  async jumpToThread(thread) {
    if (thread.targetKind === "pdf" && thread.pdfAnchor) {
      await jumpToPdfThread(this.app, thread, () => this.pdfController.syncAllPdfOverlays());
    } else {
      await jumpToMarkdownThread(this.app, thread);
    }
  }
  async activateSidebarView() {
    const existing = this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE);
    let leaf = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: COLLAB_ANNOTATIONS_VIEW_TYPE, active: true });
      }
    }
    if (leaf) {
      this.app.workspace.revealLeaf(leaf);
      return leaf.view instanceof CollabAnnotationsSidebarView ? leaf.view : null;
    }
    return null;
  }
  async revealAndFocusThread(filePath, threadId) {
    const view = await this.activateSidebarView();
    view?.focusThread(filePath, threadId);
  }
  forEachSidebar(fn) {
    for (const leaf of this.app.workspace.getLeavesOfType(COLLAB_ANNOTATIONS_VIEW_TYPE)) {
      if (leaf.view instanceof CollabAnnotationsSidebarView) {
        fn(leaf.view);
      }
    }
  }
  openPluginSettings() {
    const settingApi = this.app.setting;
    settingApi?.open();
    settingApi?.openTabById(this.manifest.id);
  }
};
