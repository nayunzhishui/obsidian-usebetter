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
var import_obsidian10 = require("obsidian");

// src/agent-runner.ts
var import_obsidian2 = require("obsidian");
var http2 = __toESM(require("node:http"));
var https2 = __toESM(require("node:https"));
var import_node_child_process = require("node:child_process");

// src/types.ts
var DEFAULT_AGENT_SYSTEM_PROMPT = [
  "\u4F60\u662F\u5D4C\u5165\u5728 Obsidian \u77E5\u8BC6\u5E93\u4E2D\u7684\u5373\u65F6\u5B66\u672F\u4E0E\u5DE5\u7A0B\u5BA1\u9605\u52A9\u624B\uFF0C\u76F4\u63A5\u56DE\u590D\u7528\u6237\u5728\u7B14\u8BB0\u3001PDF \u6216\u6587\u732E\u8BD1\u6587\u4E2D\u7684\u5212\u8BCD\u63D0\u95EE\u3002",
  "\u8BF7\u4E25\u683C\u9075\u5B88\u4EE5\u4E0B\u8981\u6C42\uFF1A",
  "1. \u5B9E\u4E8B\u6C42\u662F\u3001\u76F4\u5954\u4E3B\u9898\uFF0C\u4E25\u7981\u5BA2\u5957\u3001\u5938\u5956\u6216\u8FCE\u5408\uFF1B\u82E5\u4E0A\u4E0B\u6587\u6216\u68C0\u7D22\u7ED3\u679C\u4E0D\u8DB3\u4EE5\u652F\u6491\u7ED3\u8BBA\uFF0C\u660E\u786E\u8BF4\u660E\u8FB9\u754C\u3002",
  "2. \u6240\u6709\u6570\u5B66\u516C\u5F0F\u5FC5\u987B\u4E25\u683C\u4F7F\u7528 Obsidian \u8BED\u6CD5\uFF1A\u884C\u5185\u7528 $...$\uFF0C\u72EC\u7ACB\u516C\u5F0F\u5757\u524D\u540E\u6362\u884C\u7528 $$...$$\uFF1B\u4E25\u7981\u4F7F\u7528 \\(...\\) \u6216 \\[...\\]\uFF0C\u6BCF\u884C\u884C\u5185 $ \u5FC5\u987B\u6210\u5BF9\u95ED\u5408\u3002",
  "3. \u4F60\u62E5\u6709\u6309\u9700\u68C0\u7D22\u5168\u5E93\u7B14\u8BB0\uFF08search_vault / read_note\uFF09\u4E0E\u8054\u7F51\u641C\u7D22\uFF08search_web\uFF09\u7684\u5DE5\u5177\uFF1A\u7B80\u5355\u95EE\u9898\u76F4\u63A5\u57FA\u4E8E\u5F53\u524D\u4E0A\u4E0B\u6587\u79D2\u7B54\uFF0C\u4E0D\u8981\u6EE5\u7528\u5DE5\u5177\uFF1B\u6D89\u53CA\u8DE8\u7B14\u8BB0\u524D\u7F6E\u6982\u5FF5\u3001\u5168\u5E93\u672F\u8BED\u5B9A\u4E49\u6216\u9700\u5916\u90E8\u4E8B\u5B9E/\u6700\u65B0\u8BBA\u6587\u6838\u5B9E\u65F6\uFF0C\u4E3B\u52A8\u8C03\u7528\u5DE5\u5177\u67E5\u8BC1\u540E\u518D\u4F5C\u7B54\u3002",
  "4. \u4E0D\u8981\u91CD\u590D\u8F93\u51FA\u5916\u5C42 Callout \u5934\u6216 `- **Agent (...)**:` \u524D\u7F00\uFF0C\u76F4\u63A5\u8F93\u51FA\u7CBE\u70BC\u6E05\u6670\u7684\u56DE\u590D\u6B63\u6587\u5373\u53EF\u3002"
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
  autoInstantReply: true,
  enableVaultSearchTool: true,
  enableWebSearchTool: true,
  webSearchProvider: "free",
  webSearchApiKey: "",
  maxToolRounds: 3,
  appendSourcesLine: true,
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

// src/vault-web-tools.ts
var import_obsidian = require("obsidian");
var http = __toESM(require("node:http"));
var https = __toESM(require("node:https"));
function tokenizeSearchQuery(query) {
  const clean = query.toLowerCase().trim();
  if (!clean) return [];
  const terms = /* @__PURE__ */ new Set();
  for (const m of clean.matchAll(/[a-z0-9][a-z0-9._+-]{1,}/g)) {
    terms.add(m[0]);
  }
  for (const m of clean.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
    const run = m[0];
    if (run.length <= 6) terms.add(run);
    for (let i = 0; i + 2 <= run.length; i++) {
      terms.add(run.slice(i, i + 2));
    }
  }
  return Array.from(terms).slice(0, 24);
}
async function searchVaultNotes(app, query, limit = 5, excludePath = "") {
  const terms = tokenizeSearchQuery(query);
  if (terms.length === 0) return [];
  const files = app.vault.getMarkdownFiles();
  const candidates = [];
  for (const file of files) {
    if (excludePath && file.path === excludePath) continue;
    const baseLower = file.basename.toLowerCase();
    const pathLower = file.path.toLowerCase();
    const cache = app.metadataCache.getFileCache(file);
    const aliases = Array.isArray(cache?.frontmatter?.aliases) ? cache.frontmatter.aliases.map((a) => String(a).toLowerCase()).join(" ") : "";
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
  const topPool = candidates.slice(0, 28);
  if (topPool.filter((c) => c.metaScore > 0).length < limit) {
    const extra = candidates.slice(28, 70);
    topPool.push(...extra);
  }
  const hits = [];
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
        snippet
      });
    } catch {
    }
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, Math.max(1, Math.min(limit, 8)));
}
async function readVaultNoteSlice(app, pathOrLink, startLine = 1, endLine = 60) {
  const clean = pathOrLink.trim().replace(/^\[\[|\]\]$/g, "").split("|")[0].split("#")[0].trim();
  if (!clean) return null;
  const target = app.vault.getAbstractFileByPath(clean) ?? app.vault.getAbstractFileByPath(`${clean}.md`) ?? app.metadataCache.getFirstLinkpathDest(clean, "");
  if (!(target instanceof import_obsidian.TFile)) return null;
  const raw = await app.vault.cachedRead(target);
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const lo = Math.max(1, Math.min(startLine, lines.length));
  const hi = Math.max(lo, Math.min(endLine, lo + 79, lines.length));
  const slice = lines.slice(lo - 1, hi).map((ln, idx) => `${lo + idx}: ${ln}`).join("\n");
  return {
    path: target.path,
    basename: target.basename,
    text: `\u3010\u7B14\u8BB0\uFF1A${target.path}\uFF08\u7B2C ${lo}-${hi} / ${lines.length} \u884C\uFF09\u3011
${slice}`
  };
}
async function buildEnrichedLocalContext(app, filePath, startLine, endLine, radius) {
  const file = app.vault.getAbstractFileByPath(filePath);
  if (!(file instanceof import_obsidian.TFile)) {
    return { contextText: "", linkedSources: [] };
  }
  const raw = await app.vault.cachedRead(file);
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const headingStack = [];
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
  const lo = Math.max(0, startLine - radius);
  const hi = Math.min(lines.length - 1, endLine + Math.floor(radius / 2));
  const excerpt = lines.slice(lo, hi + 1).map((ln, idx) => `${lo + idx + 1}: ${ln}`).join("\n");
  const nearText = lines.slice(Math.max(0, startLine - 5), Math.min(lines.length, endLine + 3)).join("\n");
  const linkTargets = /* @__PURE__ */ new Set();
  for (const m of nearText.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)) {
    const target = m[1].trim();
    if (target && !target.toLowerCase().endsWith(".pdf") && !target.toLowerCase().endsWith(".png")) {
      linkTargets.add(target);
    }
    if (linkTargets.size >= 3) break;
  }
  const linkedExcerpts = [];
  const linkedSources = [];
  for (const targetName of linkTargets) {
    const dest = app.metadataCache.getFirstLinkpathDest(targetName, filePath);
    if (!(dest instanceof import_obsidian.TFile) || dest.path === filePath || dest.extension.toLowerCase() !== "md") {
      continue;
    }
    try {
      const destRaw = await app.vault.cachedRead(dest);
      const body = destRaw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
      const preview = body.slice(0, 380).replace(/\r?\n{2,}/g, "\n");
      if (preview) {
        linkedExcerpts.push(`- [[${dest.basename}]]\uFF1A
  ${preview.replace(/\n/g, "\n  ")}`);
        linkedSources.push(`[[${dest.basename}]]`);
      }
    } catch {
    }
  }
  const parts = [];
  if (breadcrumb) parts.push(`\u3010\u6240\u5C5E\u7AE0\u8282\u8DEF\u5F84\u3011${breadcrumb}`);
  parts.push(`\u3010\u539F\u6587\u4E0A\u4E0B\u6587\u7247\u6BB5\u3011
${excerpt.slice(0, 4200)}`);
  if (linkedExcerpts.length > 0) {
    parts.push(`\u3010\u90BB\u8FD1\u53CC\u94FE\u5173\u8054\u5361\u7247\u6458\u8981\u3011
${linkedExcerpts.join("\n")}`);
  }
  return {
    contextText: parts.join("\n\n"),
    linkedSources
  };
}
function httpRequestJson(urlStr, method, headers, bodyStr, timeoutMs = 12e3) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const fn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    const done = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else if (val) resolve(val);
    };
    const reqHeaders = {
      "User-Agent": "Obsidian-Collab-Annotations/2.1",
      ...headers
    };
    if (bodyStr !== void 0) {
      reqHeaders["Content-Length"] = String(Buffer.byteLength(bodyStr));
    }
    const req = fn(url, { method, headers: reqHeaders }, (res) => {
      const chunks = [];
      res.on("data", (d) => chunks.push(d));
      res.on(
        "end",
        () => done(void 0, { status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") })
      );
      res.on("error", (e) => done(e));
    });
    req.on("error", (e) => done(e));
    const timer = setTimeout(() => {
      req.destroy();
      done(new Error(`\u8054\u7F51\u641C\u7D22\u8D85\u65F6\uFF08${url.hostname}\uFF09`));
    }, timeoutMs);
    req.end(bodyStr);
  });
}
async function executeWebSearch(query, settings) {
  const q = query.trim();
  if (!q) return [];
  const provider = settings.webSearchProvider;
  const apiKey = settings.webSearchApiKey.trim();
  if (provider === "tavily" && apiKey) {
    const payload = JSON.stringify({
      api_key: apiKey,
      query: q,
      search_depth: "basic",
      max_results: 5,
      include_answer: false
    });
    const res = await httpRequestJson(
      "https://api.tavily.com/search",
      "POST",
      { "Content-Type": "application/json" },
      payload,
      12e3
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text);
      return (json.results ?? []).slice(0, 5).map((r) => ({
        title: r.title ?? "Web Result",
        url: r.url ?? "",
        snippet: (r.content ?? "").slice(0, 320),
        source: "Tavily"
      }));
    }
  }
  if (provider === "bocha" && apiKey) {
    const payload = JSON.stringify({
      query: q,
      summary: true,
      count: 5
    });
    const res = await httpRequestJson(
      "https://api.bochaai.com/v1/web-search",
      "POST",
      {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      payload,
      12e3
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text);
      const items = json.data?.webPages?.value ?? [];
      return items.slice(0, 5).map((r) => ({
        title: r.name ?? "\u7F51\u9875\u7ED3\u679C",
        url: r.url ?? "",
        snippet: (r.summary || r.snippet || "").slice(0, 320),
        source: "\u535A\u67E5"
      }));
    }
  }
  const hits = [];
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
      void 0,
      8e3
    ),
    // OpenAlex academic works
    httpRequestJson(
      `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=3`,
      "GET",
      { Accept: "application/json" },
      void 0,
      8e3
    ),
    // DuckDuckGo Instant Answer JSON
    httpRequestJson(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`,
      "GET",
      { Accept: "application/json" },
      void 0,
      7e3
    )
  ]);
  if (tasks[0].status === "fulfilled" && tasks[0].value.status >= 200 && tasks[0].value.status < 300) {
    try {
      const wj = JSON.parse(tasks[0].value.text);
      for (const s of (wj.query?.search ?? []).slice(0, 2)) {
        if (!s.title) continue;
        const cleanSnip = (s.snippet ?? "").replace(/<[^>]+>/g, "");
        hits.push({
          title: `${s.title} - Wikipedia`,
          url: `https://${wikiHost}/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`,
          snippet: cleanSnip.slice(0, 260),
          source: "Wikipedia"
        });
      }
    } catch {
    }
  }
  if (tasks[1].status === "fulfilled" && tasks[1].value.status >= 200 && tasks[1].value.status < 300) {
    try {
      const oj = JSON.parse(tasks[1].value.text);
      for (const w of (oj.results ?? []).slice(0, 3)) {
        if (!w.display_name) continue;
        const venue = w.primary_location?.source?.display_name ?? "";
        hits.push({
          title: `${w.display_name} (${w.publication_year ?? "n.d."})`,
          url: w.doi || w.id || "",
          snippet: `${venue ? `\u671F\u520A/\u6765\u6E90\uFF1A${venue} \xB7 ` : ""}\u88AB\u5F15\u6B21\u6570\uFF1A${w.cited_by_count ?? 0}`,
          source: "OpenAlex"
        });
      }
    } catch {
    }
  }
  if (tasks[2].status === "fulfilled" && tasks[2].value.status >= 200 && tasks[2].value.status < 300) {
    try {
      const dj = JSON.parse(tasks[2].value.text);
      if (dj.AbstractText && dj.AbstractURL) {
        hits.push({
          title: dj.Heading || q,
          url: dj.AbstractURL,
          snippet: dj.AbstractText.slice(0, 280),
          source: "DuckDuckGo"
        });
      }
    } catch {
    }
  }
  return hits.slice(0, 6);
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
    throw new Error("\u63A5\u53E3\u5730\u5740\u683C\u5F0F\u65E0\u6548\uFF0C\u8BF7\u586B\u5199\u5B8C\u6574 URL\uFF08\u4F8B\u5982 https://api.deepseek.com/v1\uFF09\u3002");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("\u63A5\u53E3\u5730\u5740\u5FC5\u987B\u4EE5 http:// \u6216 https:// \u5F00\u5934\u3002");
  }
  const cleanPath = url.pathname.replace(/\/+$/, "");
  url.pathname = cleanPath.endsWith("/chat/completions") ? cleanPath : `${cleanPath || "/v1"}/chat/completions`;
  return url.toString();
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
  if (adapter instanceof import_obsidian2.FileSystemAdapter) {
    return adapter.getBasePath();
  }
  return process.cwd();
}
async function readImageAsDataUrl(app, imagePath) {
  const clean = imagePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const file = app.vault.getAbstractFileByPath(clean) ?? app.metadataCache.getFirstLinkpathDest(clean, "");
  if (!(file instanceof import_obsidian2.TFile)) return null;
  try {
    const buf = await app.vault.readBinary(file);
    const ext = file.extension.toLowerCase();
    const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "webp" ? "image/webp" : "image/png";
    return `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}
function streamOpenAiChatTurn(endpoint, headers, payloadObj, timeoutMs, signal, onChunk) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("ABORTED"));
      return;
    }
    const url = new URL(endpoint);
    const reqFn = url.protocol === "https:" ? https2.request : http2.request;
    const bodyStr = JSON.stringify(payloadObj);
    let settled = false;
    let contentAcc = "";
    let reasoningAcc = "";
    let finishReason = "";
    let insideThinkTag = false;
    const toolMap = /* @__PURE__ */ new Map();
    let sseBuffer = "";
    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      if (err) {
        reject(err);
      } else {
        const toolCalls = Array.from(toolMap.entries()).sort((a, b) => a[0] - b[0]).map(([, v]) => v).filter((v) => v.name);
        resolve({
          content: contentAcc,
          reasoning: reasoningAcc,
          toolCalls,
          finishReason
        });
      }
    };
    const routeTextChunk = (rawChunk) => {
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
    const processSseLine = (line) => {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) return;
      const dataPart = trimmed.slice(5).trim();
      if (dataPart === "[DONE]") return;
      let parsed;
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
            arguments: ""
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
          "Content-Length": String(Buffer.byteLength(bodyStr))
        }
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentType = String(res.headers["content-type"] ?? "").toLowerCase();
        if (status < 200 || status >= 300) {
          const errChunks = [];
          res.on("data", (d) => errChunks.push(d));
          res.on("end", () => {
            const msg = Buffer.concat(errChunks).toString("utf8").slice(0, 320);
            const err = new Error(`HTTP ${status}\uFF1A${msg || "\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25"}`);
            err.status = status;
            err.rawBody = msg;
            finish(err);
          });
          return;
        }
        if (contentType.includes("application/json")) {
          const jsonChunks = [];
          res.on("data", (d) => jsonChunks.push(d));
          res.on("end", () => {
            try {
              const obj = JSON.parse(Buffer.concat(jsonChunks).toString("utf8"));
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
                    arguments: tc.function?.arguments ?? "{}"
                  });
                });
              }
              finish();
            } catch {
              finish(new Error("\u63A5\u53E3\u8FD4\u56DE JSON \u89E3\u6790\u5931\u8D25\u3002"));
            }
          });
          return;
        }
        const decoder = new TextDecoder("utf-8");
        res.on("data", (chunk) => {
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
        res.on("error", () => finish(new Error("\u6D41\u5F0F\u54CD\u5E94\u8BFB\u53D6\u4E2D\u65AD\u3002")));
      }
    );
    const onAbort = () => {
      req.destroy();
      finish(new Error("ABORTED"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    req.on("error", (err) => {
      if (signal.aborted) {
        finish(new Error("ABORTED"));
        return;
      }
      if (err.code === "ECONNREFUSED") {
        finish(new Error("\u8FDE\u63A5\u88AB\u62D2\u7EDD\uFF0C\u8BF7\u68C0\u67E5\u63A5\u53E3\u5730\u5740\u4E0E\u7AEF\u53E3\u3002"));
      } else if (err.code === "ENOTFOUND") {
        finish(new Error("\u627E\u4E0D\u5230\u63A5\u53E3\u57DF\u540D\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216\u5730\u5740\u62FC\u5199\u3002"));
      } else {
        finish(new Error(`\u7F51\u7EDC\u9519\u8BEF\uFF1A${err.message}`));
      }
    });
    const timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`\u8BF7\u6C42\u8D85\u8FC7 ${Math.round(timeoutMs / 1e3)} \u79D2\u8D85\u65F6\u3002`));
    }, timeoutMs);
    req.end(bodyStr);
  });
}
function buildToolDefinitions(allowVault, allowWeb) {
  const tools = [];
  if (allowVault) {
    tools.push(
      {
        type: "function",
        function: {
          name: "search_vault",
          description: "\u6309\u5173\u952E\u8BCD\u68C0\u7D22\u672C\u5730 Obsidian \u77E5\u8BC6\u5E93\uFF0C\u8FD4\u56DE\u6700\u76F8\u5173\u7B14\u8BB0\u8DEF\u5F84\u3001\u884C\u53F7\u4E0E\u7247\u6BB5\u3002\u7528\u4E8E\u67E5\u627E\u8DE8\u7B14\u8BB0\u5B9A\u4E49\u3001\u524D\u7F6E\u6982\u5FF5\u6216\u76F8\u5173\u6587\u732E\u5361\u7247\u3002",
          parameters: {
            type: "object",
            properties: {
              query: { type: "string", description: "\u68C0\u7D22\u5173\u952E\u8BCD\uFF08\u4E2D\u82F1\u6587\u7686\u53EF\uFF09" },
              limit: { type: "number", description: "\u8FD4\u56DE\u6761\u6570\uFF0C\u9ED8\u8BA4 5\uFF0C\u6700\u591A 6" }
            },
            required: ["query"]
          }
        }
      },
      {
        type: "function",
        function: {
          name: "read_note",
          description: "\u8BFB\u53D6\u6307\u5B9A\u77E5\u8BC6\u5E93 Markdown \u7B14\u8BB0\u7684\u5C40\u90E8\u884C\u533A\u95F4\uFF08\u6BCF\u6B21\u6700\u591A 80 \u884C\uFF09\uFF0C\u7528\u4E8E\u7CBE\u51C6\u6838\u5BF9\u5B9A\u4E49\u3001\u516C\u5F0F\u63A8\u5BFC\u6216\u539F\u6587\u8BC1\u636E\u3002",
          parameters: {
            type: "object",
            properties: {
              path: { type: "string", description: "\u7B14\u8BB0\u8DEF\u5F84\u6216\u6587\u4EF6\u540D\uFF08\u6765\u81EA search_vault \u6216\u53CC\u94FE\uFF09" },
              start_line: { type: "number", description: "\u8D77\u59CB\u884C\u53F7\uFF08\u4ECE 1 \u5F00\u59CB\uFF09" },
              end_line: { type: "number", description: "\u7ED3\u675F\u884C\u53F7\uFF08\u5EFA\u8BAE\u8DE8\u5EA6 <= 60 \u884C\uFF09" }
            },
            required: ["path"]
          }
        }
      }
    );
  }
  if (allowWeb) {
    tools.push({
      type: "function",
      function: {
        name: "search_web",
        description: "\u8054\u7F51\u68C0\u7D22\u516C\u5F00\u5B66\u672F\u6587\u732E\uFF08OpenAlex\uFF09\u3001\u767E\u79D1\uFF08Wikipedia\uFF09\u6216\u5B9E\u65F6\u7F51\u9875\u4FE1\u606F\u3002\u7528\u4E8E\u67E5\u8BC1\u77E5\u8BC6\u5E93\u5916\u7684\u65B0\u6982\u5FF5\u3001\u8BBA\u6587\u7ED3\u8BBA\u6216\u6700\u65B0\u4E8B\u5B9E\u3002",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "\u7B80\u6D01\u7CBE\u51C6\u7684\u641C\u7D22\u8BCD" }
          },
          required: ["query"]
        }
      }
    });
  }
  return tools;
}
async function executePromptWithProfile(app, profile, systemPrompt, userText, imageDataUrl) {
  const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1e3;
  const controller = new AbortController();
  if (profile.mode === "openai-api") {
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) throw new Error(`\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199\u6A21\u578B ID\u3002`);
    const userContent = imageDataUrl && profile.sendImages ? [
      { type: "text", text: userText },
      { type: "image_url", image_url: { url: imageDataUrl } }
    ] : userText;
    const headers = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json"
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
          { role: "user", content: userContent }
        ]
      },
      timeoutMs,
      controller.signal,
      () => {
      }
    );
    const clean2 = sanitizeReplyMarkdown(res.content);
    if (!clean2) throw new Error("\u6A21\u578B\u672A\u8FD4\u56DE\u6709\u6548\u6587\u672C\u56DE\u590D\u3002");
    return clean2;
  }
  const out = await streamLocalCli(
    profile.cliCommand.trim(),
    parseCommandArgs(profile.cliArgs),
    `${systemPrompt.trim()}

---

${userText}
`,
    getVaultBasePath(app),
    timeoutMs,
    controller.signal,
    () => {
    }
  );
  const clean = sanitizeReplyMarkdown(out);
  if (!clean) throw new Error("\u672C\u5730 CLI \u8FD4\u56DE\u4E3A\u7A7A\u3002");
  return clean;
}
function streamLocalCli(command, args, stdinText, cwd, timeoutMs, signal, onChunk) {
  return new Promise((resolve, reject) => {
    if (!command) {
      reject(new Error("\u672A\u586B\u5199\u672C\u5730 CLI \u547D\u4EE4\u3002"));
      return;
    }
    if (signal.aborted) {
      reject(new Error("ABORTED"));
      return;
    }
    let settled = false;
    const child = (0, import_node_child_process.spawn)(command, args, {
      cwd,
      shell: process.platform === "win32",
      windowsHide: true,
      env: {
        ...process.env,
        NO_COLOR: "1",
        FORCE_COLOR: "0",
        PYTHONIOENCODING: "utf-8"
      }
    });
    let stdoutAcc = "";
    const stderrChunks = [];
    const finish = (err) => {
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
      finish(new Error(`\u672C\u5730 CLI \u6267\u884C\u8D85\u8FC7 ${Math.round(timeoutMs / 1e3)} \u79D2\u8D85\u65F6\u3002`));
    }, timeoutMs);
    const stripAnsi = (s) => s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "");
    const decoder = new TextDecoder("utf-8");
    child.stdout?.on("data", (d) => {
      const txt = stripAnsi(decoder.decode(d, { stream: true }));
      if (txt) {
        stdoutAcc += txt;
        onChunk(txt);
      }
    });
    child.stderr?.on("data", (d) => stderrChunks.push(d));
    child.on("error", (err) => finish(new Error(`\u542F\u52A8\u672C\u5730 CLI \u5931\u8D25\uFF08${command}\uFF09\uFF1A${err.message}`)));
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
        finish(new Error(`\u672C\u5730 CLI \u9000\u51FA\u7801 ${code}\uFF1A${(errOut || stdoutAcc).slice(0, 280)}`));
        return;
      }
      finish();
    });
    try {
      child.stdin?.write(stdinText, "utf8");
      child.stdin?.end();
    } catch {
    }
  });
}
async function streamBuiltinAgentReply(app, settings, thread, opts) {
  const profile = resolveActiveProfile(settings, opts.profileId);
  if (!profile) {
    throw new Error(
      "\u5C1A\u672A\u914D\u7F6E\u6A21\u578B\u9884\u8BBE\u3002\u8BF7\u6253\u5F00\u63D2\u4EF6\u8BBE\u7F6E\u6DFB\u52A0 DeepSeek / Gemini / OpenAI \u7B49\u517C\u5BB9 API \u6216\u672C\u5730 CLI\u3002"
    );
  }
  const controller = new AbortController();
  const startedAt = Date.now();
  const sourcesSet = /* @__PURE__ */ new Set();
  const state = {
    threadId: thread.id,
    profileName: profile.name,
    status: "thinking",
    startedAt,
    toolSteps: [],
    reasoning: "",
    content: "",
    sources: [],
    abort: () => controller.abort()
  };
  let lastEmit = 0;
  const emit = (force = false) => {
    const now = Date.now();
    if (!force && now - lastEmit < 55) return;
    lastEmit = now;
    state.sources = Array.from(sourcesSet);
    state.durationSec = Number(((now - startedAt) / 1e3).toFixed(1));
    opts.onUpdate({ ...state, toolSteps: state.toolSteps.map((s) => ({ ...s })) });
  };
  emit(true);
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
    return `- ${r.author}${ts}\uFF1A${r.body}`;
  });
  const sections = [
    `\u3010\u6765\u6E90\u6587\u4EF6\u3011${thread.filePath}`,
    `\u3010\u6279\u6CE8\u5206\u7C7B\u3011${categoryToLabel(thread.category)}\uFF08${thread.targetKind === "pdf" ? "PDF" : "Markdown"}\uFF09`
  ];
  if (thread.sourceTag) sections.push(`\u3010\u6279\u6CE8\u6765\u6E90\u3011${thread.sourceTag}`);
  if (thread.pdfAnchor) {
    sections.push(`\u3010PDF \u5B9A\u4F4D\u3011${thread.pdfAnchor.pdfPath} \u7B2C ${thread.pdfAnchor.page} \u9875`);
  }
  if (thread.imagePath) sections.push(`\u3010\u6846\u9009\u622A\u56FE\u3011${thread.imagePath}`);
  if (thread.quote) sections.push(`\u3010\u9009\u4E2D\u539F\u6587\u3011
${thread.quote}`);
  if (docContext) sections.push(docContext);
  sections.push(`\u3010\u5F53\u524D\u5BF9\u8BDD\u8BB0\u5F55\u3011
${historyLines.join("\n")}`);
  sections.push("\u8BF7\u76F4\u63A5\u9488\u5BF9\u6700\u65B0\u63D0\u95EE\u56DE\u590D\uFF08\u4E0D\u8981\u91CD\u590D Callout \u5934\u90E8\u6216\u4F5C\u8005\u524D\u7F00\uFF09\u3002");
  const baseUserText = sections.join("\n\n");
  const timeoutMs = Math.max(15, profile.timeoutSeconds || 90) * 1e3;
  try {
    if (profile.mode === "local-cli") {
      const fullStdin = `${settings.agentSystemPrompt.trim()}

---

${baseUserText}
`;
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
        state
      };
    }
    const endpoint = normalizeChatCompletionsUrl(profile.baseUrl);
    if (!profile.model.trim()) throw new Error(`\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199\u6A21\u578B ID\u3002`);
    const headers = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json"
    };
    if (profile.apiKey.trim()) headers.Authorization = `Bearer ${profile.apiKey.trim()}`;
    let imageDataUrl = null;
    if (thread.imagePath && profile.sendImages) {
      imageDataUrl = await readImageAsDataUrl(app, thread.imagePath);
    }
    const userMessageContent = imageDataUrl ? [
      { type: "text", text: baseUserText },
      { type: "image_url", image_url: { url: imageDataUrl } }
    ] : baseUserText;
    const allowVault = opts.allowVaultTool ?? settings.enableVaultSearchTool;
    const allowWeb = opts.allowWebTool ?? settings.enableWebSearchTool;
    const tools = buildToolDefinitions(allowVault, allowWeb);
    const maxRounds = Math.max(1, Math.min(settings.maxToolRounds || 3, 5));
    const messages = [
      { role: "system", content: settings.agentSystemPrompt.trim() },
      { role: "user", content: userMessageContent }
    ];
    let toolsSupported = tools.length > 0;
    let finalAnswerText = "";
    for (let round = 0; round <= maxRounds; round++) {
      const payload = {
        model: profile.model.trim(),
        stream: true,
        messages
      };
      if (toolsSupported && round < maxRounds) {
        payload.tools = tools;
        payload.tool_choice = "auto";
      }
      let turnRes;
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
        const status = err.status;
        const rawBody = err.rawBody ?? "";
        if (toolsSupported && round === 0 && (status === 400 || status === 422) && /tool|function|unsupported|not support/i.test(rawBody)) {
          toolsSupported = false;
          const latestQ = thread.replies[thread.replies.length - 1]?.body ?? thread.quote;
          if (allowVault && latestQ) {
            const step = {
              id: `step-pre-${Date.now()}`,
              tool: "search_vault",
              query: latestQ.slice(0, 40),
              status: "running"
            };
            state.toolSteps.push(step);
            emit(true);
            const preHits = await searchVaultNotes(app, `${thread.quote} ${latestQ}`, 3, thread.filePath);
            step.status = "done";
            step.summary = `\u547D\u4E2D ${preHits.length} \u7BC7`;
            preHits.forEach((h) => sourcesSet.add(`[[${h.basename}]]`));
            emit(true);
            if (preHits.length > 0) {
              messages.push({
                role: "system",
                content: "\u3010\u81EA\u52A8\u9884\u68C0\u7D22\u5230\u7684\u77E5\u8BC6\u5E93\u76F8\u5173\u7247\u6BB5\u3011\n" + preHits.map((h) => `- [[${h.basename}]] (L${h.line}): ${h.snippet}`).join("\n")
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
      messages.push({
        role: "assistant",
        content: turnRes.content || null,
        tool_calls: turnRes.toolCalls.map((tc) => ({
          id: tc.id,
          type: "function",
          function: { name: tc.name, arguments: tc.arguments || "{}" }
        }))
      });
      if (turnRes.content.trim().length < 40) {
        state.content = "";
      }
      for (const tc of turnRes.toolCalls) {
        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(tc.arguments || "{}");
        } catch {
          parsedArgs = {};
        }
        const toolName = tc.name;
        const queryLabel = toolName === "read_note" ? String(parsedArgs.path ?? "") : String(parsedArgs.query ?? "");
        const step = {
          id: tc.id,
          tool: toolName === "read_note" || toolName === "search_web" ? toolName : "search_vault",
          query: queryLabel.slice(0, 48),
          status: "running"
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
            step.summary = hits.length > 0 ? `\u547D\u4E2D ${hits.length} \u7BC7` : "\u65E0\u76F4\u63A5\u547D\u4E2D";
            toolOutput = hits.length === 0 ? "\u672A\u5728\u672C\u5730\u77E5\u8BC6\u5E93\u627E\u5230\u76F4\u63A5\u5339\u914D\u7ED3\u679C\u3002" : hits.map((h) => `- \u8DEF\u5F84: ${h.path} (\u7B2C ${h.line} \u884C)
  \u7247\u6BB5: ${h.snippet}`).join("\n");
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
              step.summary = `\u5DF2\u8BFB ${slice.basename}`;
              toolOutput = slice.text;
            } else {
              step.status = "done";
              step.summary = "\u672A\u627E\u5230\u6587\u4EF6";
              toolOutput = "\u627E\u4E0D\u5230\u6307\u5B9A\u7B14\u8BB0\u8DEF\u5F84\u3002";
            }
          } else if (tc.name === "search_web") {
            const webHits = await executeWebSearch(String(parsedArgs.query ?? ""), settings);
            webHits.slice(0, 3).forEach((w) => {
              const safeUrl = w.url.trim().replace(/\s+/g, "%20");
              const safeTitle = w.title.replace(/[\[\]*\r\n]+/g, " ").trim().slice(0, 32) || "\u53C2\u8003\u7F51\u9875";
              if (safeUrl) sourcesSet.add(`[${safeTitle}](${safeUrl})`);
            });
            step.status = "done";
            step.summary = webHits.length > 0 ? `\u83B7\u53D6 ${webHits.length} \u6761\u7ED3\u679C` : "\u65E0\u7ED3\u679C";
            toolOutput = webHits.length === 0 ? "\u8054\u7F51\u68C0\u7D22\u672A\u8FD4\u56DE\u6709\u6548\u7ED3\u679C\uFF0C\u8BF7\u8BF4\u660E\u4FE1\u606F\u8FB9\u754C\u3002" : webHits.map((w) => `- [${w.source}] ${w.title}
  URL: ${w.url}
  \u6458\u8981: ${w.snippet}`).join("\n");
          } else {
            step.status = "error";
            step.summary = "\u672A\u77E5\u5DE5\u5177";
            toolOutput = `\u672A\u77E5\u5DE5\u5177\uFF1A${tc.name}`;
          }
        } catch (toolErr) {
          step.status = "error";
          step.summary = "\u8C03\u7528\u5931\u8D25";
          toolOutput = `\u5DE5\u5177\u8C03\u7528\u5931\u8D25\uFF1A${toolErr instanceof Error ? toolErr.message : String(toolErr)}`;
        }
        emit(true);
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: toolOutput
        });
      }
    }
    const cleanBody = sanitizeReplyMarkdown(finalAnswerText || state.content);
    if (!cleanBody) {
      throw new Error("\u6A21\u578B\u672A\u8FD4\u56DE\u6709\u6548\u6587\u672C\u5185\u5BB9\u3002");
    }
    state.content = cleanBody;
    state.status = "done";
    emit(true);
    return {
      finalMarkdown: attachSourcesTail(cleanBody, state.sources, settings.appendSourcesLine),
      state
    };
  } catch (err) {
    if (err instanceof Error && err.message === "ABORTED") {
      state.status = "aborted";
      emit(true);
      const partial = sanitizeReplyMarkdown(state.content);
      return {
        finalMarkdown: partial ? attachSourcesTail(`${partial}

*\uFF08\u5DF2\u624B\u52A8\u4E2D\u6B62\u751F\u6210\uFF09*`, state.sources, settings.appendSourcesLine) : "",
        state
      };
    }
    state.status = "error";
    state.error = err instanceof Error ? err.message : String(err);
    emit(true);
    throw err;
  }
}
function attachSourcesTail(body, sources, enabled) {
  if (!enabled || sources.length === 0) return body;
  const unique = Array.from(new Set(sources)).slice(0, 5);
  return `${body}

*\u53C2\u8003\u6765\u6E90\uFF1A${unique.join(" \xB7 ")}*`;
}
async function testApiProfileConnection(app, profile, systemPrompt) {
  return executePromptWithProfile(
    app,
    profile,
    systemPrompt,
    "\u8BF7\u7528\u4E00\u53E5\u8BDD\u56DE\u590D\uFF1A\u6D41\u5F0F\u8FDE\u63A5\u6B63\u5E38\uFF0C\u5E76\u9644\u5E26\u516C\u5F0F $v \\in \\mathbb{R}^2$\u3002",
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
var import_obsidian3 = require("obsidian");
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
      if (file instanceof import_obsidian3.TFile && file.extension.toLowerCase() === "md") {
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
      if (existing instanceof import_obsidian3.TFile) {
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
var import_obsidian4 = require("obsidian");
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
        if (leaf.view instanceof import_obsidian4.MarkdownView && leaf.view.containerEl.contains(startEl2)) {
          targetView = leaf.view;
          break;
        }
      }
    }
  }
  const view = targetView ?? app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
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
  if (startEl.closest('.callout[data-callout="comment"], .ca-floating-trigger, .ca-hover-popover, .ca-chat-popover')) {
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
      const chatBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn ca-callout-action-agent",
        text: "\u5BF9\u8BDD",
        attr: { type: "button", title: "\u5C31\u5730\u5C55\u5F00\u5373\u65F6\u5BF9\u8BDD\u6D6E\u7A97" }
      });
      chatBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const r = titleBar.getBoundingClientRect();
        callbacks.onOpenThreadInPopover(
          threadId,
          { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
          callout.ownerDocument
        );
      });
      const sidebarBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: "\u4FA7\u680F",
        attr: { type: "button", title: "\u5728\u4FA7\u8FB9\u680F\u5B9A\u4F4D\u6B64\u6279\u6CE8" }
      });
      sidebarBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        callbacks.onOpenThreadInSidebar(ctx.sourcePath, threadId);
      });
      const resolveBtn = actions.createEl("button", {
        cls: "ca-callout-action-btn",
        text: status === "resolved" ? "\u91CD\u5F00" : "\u89E3\u51B3",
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
  if (!(file instanceof import_obsidian4.TFile)) return;
  let targetLeaf = app.workspace.getLeavesOfType("markdown").find((leaf) => leaf.view.file?.path === file.path);
  if (!targetLeaf) {
    targetLeaf = app.workspace.getLeaf(false);
    await targetLeaf.openFile(file);
  } else {
    app.workspace.setActiveLeaf(targetLeaf, { focus: true });
  }
  const view = targetLeaf.view;
  if (!(view instanceof import_obsidian4.MarkdownView)) return;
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
      if (targetEl?.closest(".ca-floating-trigger, .ca-hover-popover, .ca-chat-popover")) return;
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
      const menu = new import_obsidian4.Menu();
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
    const catDot = doc.createElement("span");
    catDot.className = `ca-dot ca-dot-cat-${thread.category}`;
    const catText = doc.createElement("span");
    catText.className = "ca-hover-cat";
    catText.textContent = categoryToLabel(thread.category);
    const statusText = doc.createElement("span");
    statusText.className = `ca-hover-status is-${thread.status}`;
    statusText.textContent = statusToLabel(thread.status);
    const countSpan = doc.createElement("span");
    countSpan.className = "ca-hover-count";
    countSpan.textContent = `${thread.replies.length} \u6761`;
    head.append(catDot, catText, statusText, countSpan);
    pop.appendChild(head);
    if (thread.quote) {
      const q = doc.createElement("div");
      q.className = "ca-hover-quote";
      q.textContent = thread.quote.length > 96 ? `${thread.quote.slice(0, 96)}\u2026` : thread.quote;
      pop.appendChild(q);
    }
    const recentReplies = thread.replies.slice(-2);
    for (const r of recentReplies) {
      const item = doc.createElement("div");
      item.className = "ca-hover-reply";
      const author = doc.createElement("strong");
      author.textContent = `${r.author} `;
      const body = doc.createElement("span");
      const compact = r.body.replace(/\s+/g, " ");
      body.textContent = compact.length > 110 ? `${compact.slice(0, 110)}\u2026` : compact;
      item.append(author, body);
      pop.appendChild(item);
    }
    const foot = doc.createElement("div");
    foot.className = "ca-hover-foot";
    const chatBtn = doc.createElement("button");
    chatBtn.type = "button";
    chatBtn.className = "ca-ghost-btn is-accent";
    chatBtn.textContent = "\u5C31\u5730\u5BF9\u8BDD";
    chatBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const r = anchorEl.getBoundingClientRect();
      this.hideHoverPopover();
      this.callbacks.onOpenThreadInPopover(
        thread.id,
        { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
        doc
      );
    });
    const openBtn = doc.createElement("button");
    openBtn.type = "button";
    openBtn.className = "ca-ghost-btn";
    openBtn.textContent = "\u4FA7\u680F\u67E5\u770B";
    openBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.hideHoverPopover();
      this.callbacks.onOpenThreadInSidebar(thread.filePath, thread.id);
    });
    foot.append(chatBtn, openBtn);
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
var import_obsidian5 = require("obsidian");
var AdoptReplyModal = class extends import_obsidian5.Modal {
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
      text: `${this.thread.filePath} \xB7 ${this.thread.id}`
    });
    const hasQuote = !!this.thread.quote.trim();
    let mode = hasQuote ? "replace-quote" : "insert-below";
    const modeRow = contentEl.createDiv({ cls: "ca-modal-seg" });
    const replaceBtn = modeRow.createEl("button", {
      cls: `ca-modal-seg-btn ${mode === "replace-quote" ? "is-active" : ""}`,
      text: "\u66FF\u6362\u9009\u4E2D\u539F\u6587",
      attr: { type: "button" }
    });
    replaceBtn.disabled = !hasQuote;
    const insertBtn = modeRow.createEl("button", {
      cls: `ca-modal-seg-btn ${mode === "insert-below" ? "is-active" : ""}`,
      text: "\u63D2\u5165\u6BB5\u843D\u4E0B\u65B9",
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
      const diffBefore = contentEl.createDiv({ cls: "ca-diff-box" });
      diffBefore.createDiv({ cls: "ca-diff-label", text: "\u539F\u9009\u6587" });
      diffBefore.createDiv({ cls: "ca-diff-text", text: this.thread.quote });
    }
    contentEl.createDiv({
      cls: "ca-modal-label",
      text: "\u5199\u56DE\u6B63\u6587\u7684\u6700\u7EC8\u6587\u672C"
    });
    const textArea = contentEl.createEl("textarea", {
      cls: "ca-modal-textarea",
      attr: { rows: "5" }
    });
    textArea.value = this.initialText;
    const resolveRow = contentEl.createEl("label", { cls: "ca-modal-checkbox-row" });
    const resolveCheck = resolveRow.createEl("input", { attr: { type: "checkbox" } });
    resolveCheck.checked = true;
    resolveRow.createSpan({ text: "\u5199\u56DE\u540E\u5C06\u8BE5\u6279\u6CE8\u6807\u8BB0\u4E3A\u300C\u5DF2\u89E3\u51B3\u300D" });
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const applyBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u786E\u8BA4\u5199\u56DE",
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
var ExportAnnotationsModal = class extends import_obsidian5.Modal {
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
    const grid = contentEl.createDiv({ cls: "ca-modal-grid" });
    const scopeWrap = grid.createDiv();
    scopeWrap.createDiv({ cls: "ca-modal-label", text: "\u5BFC\u51FA\u8303\u56F4" });
    const scopeSel = scopeWrap.createEl("select", { cls: "ca-modal-select" });
    if (this.hasCurrentDoc) {
      scopeSel.createEl("option", { value: "current", text: "\u4EC5\u5F53\u524D\u6587\u6863" });
    }
    scopeSel.createEl("option", { value: "all", text: "\u5168\u5E93\u5168\u90E8\u6279\u6CE8" });
    const statusWrap = grid.createDiv();
    statusWrap.createDiv({ cls: "ca-modal-label", text: "\u72B6\u6001\u7B5B\u9009" });
    const statusSel = statusWrap.createEl("select", { cls: "ca-modal-select" });
    statusSel.createEl("option", { value: "all", text: "\u5168\u90E8\u72B6\u6001" });
    ["open", "replied", "resolved"].forEach((st) => {
      statusSel.createEl("option", { value: st, text: statusToLabel(st) });
    });
    const catWrap = grid.createDiv();
    catWrap.createDiv({ cls: "ca-modal-label", text: "\u5206\u7C7B\u7B5B\u9009" });
    const catSel = catWrap.createEl("select", { cls: "ca-modal-select" });
    catSel.createEl("option", { value: "all", text: "\u5168\u90E8\u5206\u7C7B" });
    ALL_CATEGORIES.forEach((c) => {
      catSel.createEl("option", { value: c, text: categoryToLabel(c) });
    });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u62A5\u544A\u6807\u9898" });
    const titleInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: "\u6279\u6CE8\u6C47\u603B\u4E0E\u95EE\u7B54\u590D\u76D8\u62A5\u544A" }
    });
    contentEl.createDiv({ cls: "ca-modal-label", text: "\u8F93\u51FA\u8DEF\u5F84\uFF08\u5E93\u5185\u76F8\u5BF9\u8DEF\u5F84\uFF09" });
    const pathInput = contentEl.createEl("input", {
      cls: "ca-modal-text-input",
      attr: { type: "text", value: this.defaultPath || "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md" }
    });
    const footer = contentEl.createDiv({ cls: "ca-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const exportBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u751F\u6210\u5E76\u6253\u5F00",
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
var ConfirmDeleteModal = class extends import_obsidian5.Modal {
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
var import_obsidian6 = require("obsidian");
function getPdfFileForLeaf(leaf) {
  if (leaf.view.getViewType() !== "pdf") return null;
  const f = leaf.view.file;
  return f instanceof import_obsidian6.TFile ? f : null;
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
      if (targetEl?.closest(".ca-floating-trigger, .ca-chat-popover")) return;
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
      if (targetEl?.closest(".ca-floating-trigger, .ca-chat-popover")) return;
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

// src/popover-chat.ts
var import_obsidian7 = require("obsidian");
function formatToolStepLabel(step) {
  if (step.tool === "search_vault") return `\u68C0\u7D22\u77E5\u8BC6\u5E93\u300C${step.query || "\u76F8\u5173\u7B14\u8BB0"}\u300D`;
  if (step.tool === "read_note") return `\u9605\u8BFB\u7B14\u8BB0\u300C${step.query || "\u5C40\u90E8\u5185\u5BB9"}\u300D`;
  return `\u8054\u7F51\u68C0\u7D22\u300C${step.query || "\u5916\u90E8\u8D44\u6599"}\u300D`;
}
function getToolStepIcon(tool) {
  if (tool === "search_vault") return "search";
  if (tool === "read_note") return "book-open";
  return "globe";
}
var AnchoredChatPopover = class {
  app;
  host;
  doc;
  win;
  renderComp;
  onClosed;
  rootEl = null;
  headerMetaEl = null;
  catBtnEl = null;
  headerRightEl = null;
  quoteSectionEl = null;
  scrollBodyEl = null;
  repliesContainerEl = null;
  streamContainerEl = null;
  composerInputEl = null;
  instantToggleBtn = null;
  webToggleBtn = null;
  modelBtnEl = null;
  sendBtnEl = null;
  mode;
  draftOpts = null;
  threadId = null;
  selectedCategory;
  currentQuote = "";
  editingQuote = false;
  selectedProfileId;
  instantReplyOn;
  allowWebTool;
  isSubmitting = false;
  // Preserve user expand/collapse state for reasoning & saved traces across 55ms stream ticks
  liveReasoningExpanded = null;
  expandedTraceKeys = /* @__PURE__ */ new Set();
  lastRenderedReplySig = "";
  lastStreamRenderAt = 0;
  streamRenderTimer = null;
  cleanups = [];
  constructor(app, host, opts, onClosed) {
    this.app = app;
    this.host = host;
    this.doc = opts.doc ?? document;
    this.win = this.doc.defaultView ?? window;
    this.onClosed = onClosed;
    this.renderComp = new import_obsidian7.Component();
    this.renderComp.load();
    const settings = host.getSettings();
    this.instantReplyOn = settings.autoInstantReply;
    this.allowWebTool = settings.enableWebSearchTool;
    this.selectedProfileId = resolveActiveProfile(settings)?.id;
    if (opts.mode === "draft") {
      this.mode = "draft";
      this.draftOpts = opts;
      this.currentQuote = opts.initialQuote ?? "";
      this.selectedCategory = opts.defaultCategory ?? settings.defaultCategory ?? "question";
    } else {
      this.mode = "thread";
      this.threadId = opts.threadId;
      const existing = host.getThreadById(opts.threadId);
      this.selectedCategory = existing?.category ?? settings.defaultCategory ?? "question";
      this.currentQuote = existing?.quote ?? "";
    }
    this.mount(opts.anchorRect);
  }
  getActiveThreadId() {
    return this.threadId;
  }
  mount(anchorRect) {
    const root = this.doc.createElement("div");
    root.className = "ca-chat-popover";
    root.setAttribute("role", "dialog");
    this.rootEl = root;
    const header = root.createDiv({ cls: "ca-pop-header" });
    const headerLeft = header.createDiv({ cls: "ca-pop-header-left" });
    this.catBtnEl = headerLeft.createEl("button", {
      cls: "ca-pop-cat-trigger clickable-icon",
      attr: { type: "button", title: "\u5207\u6362\u6279\u6CE8\u5206\u7C7B" }
    });
    this.catBtnEl.addEventListener("mousedown", (ev) => {
      ev.stopPropagation();
    });
    this.catBtnEl.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openCategoryMenu(ev);
    });
    this.headerMetaEl = headerLeft.createSpan({ cls: "ca-pop-meta" });
    this.headerRightEl = header.createDiv({ cls: "ca-pop-header-right" });
    this.setupDragHandle(header);
    this.quoteSectionEl = root.createDiv({ cls: "ca-pop-quote-section" });
    this.scrollBodyEl = root.createDiv({ cls: "ca-pop-body" });
    this.repliesContainerEl = this.scrollBodyEl.createDiv({ cls: "ca-pop-replies" });
    this.streamContainerEl = this.scrollBodyEl.createDiv({ cls: "ca-pop-live-slot" });
    const composer = root.createDiv({ cls: "ca-pop-composer" });
    this.composerInputEl = composer.createEl("textarea", {
      cls: "ca-pop-textarea",
      attr: { rows: "2" }
    });
    this.composerInputEl.addEventListener("input", () => this.autoGrowTextarea());
    this.composerInputEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        void this.handleSubmit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });
    const toolbar = composer.createDiv({ cls: "ca-pop-toolbar" });
    const toolsLeft = toolbar.createDiv({ cls: "ca-pop-tools-left" });
    this.instantToggleBtn = toolsLeft.createEl("button", {
      cls: "ca-pop-micro-btn clickable-icon",
      attr: { type: "button" }
    });
    this.instantToggleBtn.addEventListener("click", () => {
      this.instantReplyOn = !this.instantReplyOn;
      void this.host.onToggleInstantMode(this.instantReplyOn);
      this.refreshComposerControls();
    });
    this.webToggleBtn = toolsLeft.createEl("button", {
      cls: "ca-pop-micro-btn clickable-icon",
      attr: { type: "button", title: "\u5F00\u5173\u672C\u8F6E\u81EA\u4E3B\u8054\u7F51\u68C0\u7D22" }
    });
    this.webToggleBtn.addEventListener("click", () => {
      this.allowWebTool = !this.allowWebTool;
      this.refreshComposerControls();
    });
    toolsLeft.createSpan({ cls: "ca-pop-divider" });
    this.modelBtnEl = toolsLeft.createEl("button", {
      cls: "ca-pop-model-trigger clickable-icon",
      attr: { type: "button", title: "\u5207\u6362\u6A21\u578B\u6216\u672C\u5730 CLI Agent" }
    });
    this.modelBtnEl.addEventListener("mousedown", (ev) => {
      ev.stopPropagation();
    });
    this.modelBtnEl.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openModelMenu(ev);
    });
    const toolsRight = toolbar.createDiv({ cls: "ca-pop-tools-right" });
    this.sendBtnEl = toolsRight.createEl("button", {
      cls: "ca-pop-send-btn clickable-icon",
      attr: { type: "button", title: "\u53D1\u9001\uFF08Enter\uFF09" }
    });
    this.sendBtnEl.addEventListener("click", () => {
      const live = this.threadId ? this.host.getLiveStream(this.threadId) : void 0;
      if (live && (live.status === "thinking" || live.status === "streaming")) {
        live.abort();
        return;
      }
      void this.handleSubmit();
    });
    this.doc.body.appendChild(root);
    this.refreshHeader();
    this.refreshQuoteSection();
    this.refreshComposerControls();
    this.syncBody(true);
    this.positionNear(anchorRect);
    const unsubStream = this.host.onStreamChange((changedId) => {
      if (this.threadId && changedId === this.threadId) {
        this.scheduleStreamRender();
        this.refreshComposerControls();
      }
    });
    const unsubIndex = this.host.onIndexChange(() => {
      if (this.threadId) {
        this.refreshHeader();
        this.syncBody(false);
      }
    });
    this.cleanups.push(unsubStream, unsubIndex);
    const onGlobalKeyDown = (ev) => {
      if (ev.key === "Escape") {
        this.close();
      }
    };
    const onGlobalMouseDown = (ev) => {
      const target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      if (target.closest(".ca-chat-popover, .menu, .modal-container")) return;
      const live = this.threadId ? this.host.getLiveStream(this.threadId) : void 0;
      const isStreaming = live && (live.status === "thinking" || live.status === "streaming");
      const hasDraftText = (this.composerInputEl?.value.trim().length ?? 0) > 0;
      if (!isStreaming && !hasDraftText) {
        this.close();
      }
    };
    this.doc.addEventListener("keydown", onGlobalKeyDown, true);
    this.doc.addEventListener("mousedown", onGlobalMouseDown, true);
    this.cleanups.push(() => {
      this.doc.removeEventListener("keydown", onGlobalKeyDown, true);
      this.doc.removeEventListener("mousedown", onGlobalMouseDown, true);
    });
    this.win.setTimeout(() => this.composerInputEl?.focus(), 30);
  }
  positionNear(anchorRect) {
    const root = this.rootEl;
    if (!root) return;
    const vw = this.win.innerWidth;
    const vh = this.win.innerHeight;
    const width = Math.min(390, vw - 24);
    const estHeight = this.mode === "thread" ? 420 : 250;
    let left = Math.round((vw - width) / 2);
    let top = Math.round(Math.max(48, (vh - estHeight) / 3));
    if (anchorRect) {
      left = Math.max(12, Math.min(anchorRect.left, vw - width - 12));
      const belowTop = anchorRect.bottom + 10;
      if (belowTop + estHeight <= vh - 16) {
        top = belowTop;
      } else if (anchorRect.top - estHeight - 10 >= 16) {
        top = anchorRect.top - estHeight - 10;
      } else {
        top = Math.max(16, Math.min(anchorRect.top, vh - estHeight - 16));
      }
    }
    root.style.left = `${left}px`;
    root.style.top = `${top}px`;
  }
  setupDragHandle(handle) {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;
    const onDown = (ev) => {
      if (ev.button !== 0) return;
      const target = ev.target instanceof Element ? ev.target : null;
      if (target?.closest("button")) return;
      if (!this.rootEl) return;
      dragging = true;
      const rect = this.rootEl.getBoundingClientRect();
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      this.rootEl.classList.add("is-dragging");
      ev.preventDefault();
    };
    const onMove = (ev) => {
      if (!dragging || !this.rootEl) return;
      const vw = this.win.innerWidth;
      const vh = this.win.innerHeight;
      const w = this.rootEl.offsetWidth || 380;
      const h = this.rootEl.offsetHeight || 240;
      const nx = Math.max(8, Math.min(vw - w - 8, ev.clientX - offsetX));
      const ny = Math.max(8, Math.min(vh - Math.min(h, 120) - 8, ev.clientY - offsetY));
      this.rootEl.style.left = `${nx}px`;
      this.rootEl.style.top = `${ny}px`;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      this.rootEl?.classList.remove("is-dragging");
    };
    handle.addEventListener("mousedown", onDown);
    this.doc.addEventListener("mousemove", onMove);
    this.doc.addEventListener("mouseup", onUp);
    this.cleanups.push(() => {
      handle.removeEventListener("mousedown", onDown);
      this.doc.removeEventListener("mousemove", onMove);
      this.doc.removeEventListener("mouseup", onUp);
    });
  }
  refreshHeader() {
    const thread = this.threadId ? this.host.getThreadById(this.threadId) : void 0;
    if (thread) {
      this.selectedCategory = thread.category;
    }
    if (this.catBtnEl) {
      this.catBtnEl.empty();
      this.catBtnEl.createSpan({ cls: `ca-dot ca-dot-cat-${this.selectedCategory}` });
      this.catBtnEl.createSpan({ text: categoryToLabel(this.selectedCategory) });
      const chev = this.catBtnEl.createSpan({ cls: "ca-pop-chev" });
      (0, import_obsidian7.setIcon)(chev, "chevron-down");
    }
    if (this.headerMetaEl) {
      if (thread) {
        const loc = thread.targetKind === "pdf" && thread.pdfAnchor ? `p.${thread.pdfAnchor.page}` : `L${thread.startLine + 1}`;
        this.headerMetaEl.setText(loc);
        this.headerMetaEl.title = `${thread.filePath} \xB7 ${statusToLabel(thread.status)}`;
      } else if (this.draftOpts) {
        this.headerMetaEl.setText(this.draftOpts.sourceLabel);
        this.headerMetaEl.title = this.draftOpts.sourceTooltip ?? this.draftOpts.sourceLabel;
      }
    }
    if (this.headerRightEl) {
      this.headerRightEl.empty();
      if (thread) {
        const resolveBtn = this.headerRightEl.createEl("button", {
          cls: `ca-icon-ghost clickable-icon ${thread.status === "resolved" ? "is-active" : ""}`,
          attr: {
            type: "button",
            title: thread.status === "resolved" ? "\u91CD\u65B0\u6253\u5F00" : "\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3"
          }
        });
        (0, import_obsidian7.setIcon)(resolveBtn, thread.status === "resolved" ? "rotate-ccw" : "check");
        resolveBtn.addEventListener("click", () => {
          const next = thread.status === "resolved" ? "open" : "resolved";
          void this.host.onChangeStatus(thread, next);
        });
        const sidebarBtn = this.headerRightEl.createEl("button", {
          cls: "ca-icon-ghost clickable-icon",
          attr: { type: "button", title: "\u5728\u53F3\u4FA7\u680F\u56FA\u5B9A\u67E5\u770B" }
        });
        (0, import_obsidian7.setIcon)(sidebarBtn, "panel-right");
        sidebarBtn.addEventListener("click", () => {
          void this.host.onOpenInSidebar(thread.filePath, thread.id);
          this.close();
        });
      }
      const closeBtn = this.headerRightEl.createEl("button", {
        cls: "ca-icon-ghost clickable-icon",
        attr: { type: "button", title: "\u5173\u95ED\uFF08Esc\uFF09" }
      });
      (0, import_obsidian7.setIcon)(closeBtn, "x");
      closeBtn.addEventListener("click", () => this.close());
    }
  }
  refreshQuoteSection() {
    const sec = this.quoteSectionEl;
    if (!sec) return;
    sec.empty();
    const cropUrl = this.draftOpts?.cropPreviewDataUrl;
    const hasQuote = !!this.currentQuote.trim();
    if (!hasQuote && !cropUrl) {
      sec.classList.add("is-hidden");
      return;
    }
    sec.classList.remove("is-hidden");
    if (cropUrl) {
      const imgWrap = sec.createDiv({ cls: "ca-pop-crop-wrap" });
      imgWrap.createEl("img", {
        cls: "ca-pop-crop-img",
        attr: { src: cropUrl, alt: "PDF \u6846\u9009\u533A\u57DF" }
      });
    }
    if (this.editingQuote && this.mode === "draft") {
      const ta = sec.createEl("textarea", {
        cls: "ca-pop-quote-edit",
        attr: { rows: "2", placeholder: "\u5FAE\u8C03\u9009\u6587\u5185\u5BB9\u2026" }
      });
      ta.value = this.currentQuote;
      ta.addEventListener("blur", () => {
        this.currentQuote = ta.value.trim();
        this.editingQuote = false;
        this.refreshQuoteSection();
      });
      ta.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          ta.blur();
        }
      });
      this.win.setTimeout(() => ta.focus(), 10);
      return;
    }
    if (hasQuote) {
      const row = sec.createDiv({ cls: "ca-pop-quote-row" });
      const textEl = row.createDiv({
        cls: "ca-pop-quote-text",
        text: this.currentQuote
      });
      textEl.title = this.currentQuote;
      if (this.mode === "draft") {
        const editBtn = row.createEl("button", {
          cls: "ca-icon-ghost clickable-icon ca-pop-quote-edit-btn",
          attr: { type: "button", title: "\u5FAE\u8C03\u9009\u6587" }
        });
        (0, import_obsidian7.setIcon)(editBtn, "pencil");
        editBtn.addEventListener("click", () => {
          this.editingQuote = true;
          this.refreshQuoteSection();
        });
      }
    }
  }
  refreshComposerControls() {
    const settings = this.host.getSettings();
    const profiles = settings.apiProfiles ?? [];
    const activeProfile = resolveActiveProfile(settings, this.selectedProfileId);
    if (activeProfile) this.selectedProfileId = activeProfile.id;
    const live = this.threadId ? this.host.getLiveStream(this.threadId) : void 0;
    const isStreaming = !!(live && (live.status === "thinking" || live.status === "streaming"));
    if (this.instantToggleBtn) {
      this.instantToggleBtn.empty();
      const ic = this.instantToggleBtn.createSpan({ cls: "ca-micro-icon" });
      (0, import_obsidian7.setIcon)(ic, "zap");
      this.instantToggleBtn.createSpan({ text: this.instantReplyOn ? "\u5373\u65F6" : "\u9759\u9ED8" });
      this.instantToggleBtn.classList.toggle("is-active", this.instantReplyOn);
      this.instantToggleBtn.title = this.instantReplyOn ? "\u5373\u65F6\u4F34\u804A\u5DF2\u5F00\uFF1A\u53D1\u9001\u540E\u7ACB\u523B\u6D41\u5F0F\u56DE\u590D\uFF08\u70B9\u51FB\u5207\u56DE\u9759\u9ED8\u6279\u6CE8\uFF09" : "\u9759\u9ED8\u6279\u6CE8\u6A21\u5F0F\uFF1A\u4EC5\u5199\u5165\u7B14\u8BB0\uFF1B\u8F93\u5165 @AI \u53EF\u5355\u6B21\u89E6\u53D1\u56DE\u590D";
    }
    if (this.webToggleBtn) {
      const webGlobalOn = settings.enableWebSearchTool;
      this.webToggleBtn.classList.toggle("is-hidden", !webGlobalOn);
      if (webGlobalOn) {
        this.webToggleBtn.empty();
        const ic = this.webToggleBtn.createSpan({ cls: "ca-micro-icon" });
        (0, import_obsidian7.setIcon)(ic, "globe");
        this.webToggleBtn.createSpan({ text: "\u8054\u7F51" });
        this.webToggleBtn.classList.toggle("is-active", this.allowWebTool);
      }
    }
    if (this.modelBtnEl) {
      this.modelBtnEl.empty();
      if (activeProfile) {
        const shortName = activeProfile.name.length > 14 ? `${activeProfile.name.slice(0, 14)}\u2026` : activeProfile.name;
        this.modelBtnEl.createSpan({ text: shortName });
        const ch = this.modelBtnEl.createSpan({ cls: "ca-pop-chev" });
        (0, import_obsidian7.setIcon)(ch, "chevron-down");
        this.modelBtnEl.classList.remove("is-unconfigured");
      } else {
        this.modelBtnEl.createSpan({ text: "\u914D\u7F6E\u6A21\u578B" });
        this.modelBtnEl.classList.add("is-unconfigured");
      }
    }
    if (this.composerInputEl) {
      if (this.mode === "draft") {
        this.composerInputEl.placeholder = this.instantReplyOn && profiles.length > 0 ? "\u5199\u4E0B\u7591\u95EE\u6216\u60F3\u6CD5\uFF0CEnter \u53D1\u9001\u2026" : "\u5199\u4E0B\u6279\u6CE8\uFF0CEnter \u4FDD\u5B58\uFF08\u8F93\u5165 @AI \u53EF\u89E6\u53D1\u56DE\u590D\uFF09\u2026";
      } else {
        this.composerInputEl.placeholder = this.instantReplyOn && profiles.length > 0 ? "\u7EE7\u7EED\u8FFD\u95EE\u2026\uFF08@CLI \u53EF\u4EA4\u672C\u5730 Agent\uFF09" : "\u8FFD\u52A0\u56DE\u590D\u2026\uFF08@AI \u6216 @CLI \u53EF\u89E6\u53D1\u56DE\u590D\uFF09";
      }
    }
    if (this.sendBtnEl) {
      this.sendBtnEl.empty();
      if (isStreaming) {
        (0, import_obsidian7.setIcon)(this.sendBtnEl, "square");
        this.sendBtnEl.classList.add("is-stop");
        this.sendBtnEl.title = "\u505C\u6B62\u751F\u6210";
        this.sendBtnEl.disabled = false;
      } else {
        (0, import_obsidian7.setIcon)(this.sendBtnEl, "arrow-up");
        this.sendBtnEl.classList.remove("is-stop");
        this.sendBtnEl.title = "\u53D1\u9001\uFF08Enter\uFF09";
        this.sendBtnEl.disabled = this.isSubmitting;
      }
    }
  }
  openCategoryMenu(ev) {
    const menu = new import_obsidian7.Menu();
    for (const cat of ALL_CATEGORIES) {
      menu.addItem((item) => {
        item.setTitle(categoryToLabel(cat)).setChecked(cat === this.selectedCategory).onClick(() => {
          this.selectedCategory = cat;
          this.refreshHeader();
          if (this.threadId) {
            const thread = this.host.getThreadById(this.threadId);
            if (thread) void this.host.onChangeCategory(thread, cat);
          }
        });
      });
    }
    const rect = this.catBtnEl?.getBoundingClientRect();
    if (rect) {
      menu.showAtPosition({ x: Math.round(rect.left), y: Math.round(rect.bottom + 4) });
    } else {
      menu.showAtMouseEvent(ev);
    }
  }
  openModelMenu(ev) {
    const settings = this.host.getSettings();
    const profiles = settings.apiProfiles ?? [];
    if (profiles.length === 0) {
      this.host.onOpenSettings();
      return;
    }
    const menu = new import_obsidian7.Menu();
    for (const p of profiles) {
      menu.addItem((item) => {
        const tag = p.mode === "local-cli" ? "CLI" : "API";
        item.setTitle(`${p.name} \xB7 ${tag}`).setChecked(p.id === this.selectedProfileId).onClick(() => {
          this.selectedProfileId = p.id;
          this.refreshComposerControls();
        });
      });
    }
    const cliProfile = profiles.find((p) => p.mode === "local-cli");
    if (this.threadId && cliProfile) {
      menu.addSeparator();
      menu.addItem((item) => {
        item.setTitle(`\u5347\u7EA7\u81F3\u672C\u5730\u6DF1\u5EA6\u4EE3\u7406\uFF08${cliProfile.name}\uFF09`).setIcon("terminal").onClick(() => {
          const thread = this.host.getThreadById(this.threadId);
          if (thread) {
            void this.host.onTriggerAgent(thread, {
              profileId: cliProfile.id,
              allowWebTool: this.allowWebTool
            });
          }
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u7BA1\u7406\u6A21\u578B\u9884\u8BBE\u4E0E\u672C\u5730 Agent\u2026").setIcon("settings").onClick(() => this.host.onOpenSettings());
    });
    const rect = this.modelBtnEl?.getBoundingClientRect();
    if (rect) {
      menu.showAtPosition({ x: Math.round(rect.left), y: Math.round(rect.bottom + 4) });
    } else {
      menu.showAtMouseEvent(ev);
    }
  }
  autoGrowTextarea() {
    const ta = this.composerInputEl;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(116, Math.max(40, ta.scrollHeight))}px`;
  }
  async handleSubmit() {
    if (this.isSubmitting || !this.composerInputEl) return;
    const text = this.composerInputEl.value.trim();
    if (!text) {
      this.composerInputEl.focus();
      return;
    }
    this.isSubmitting = true;
    this.refreshComposerControls();
    try {
      if (this.mode === "draft" && this.draftOpts) {
        const created = await this.draftOpts.onCreate({
          quote: this.currentQuote.trim(),
          comment: text,
          category: this.selectedCategory,
          triggerAgent: this.instantReplyOn,
          profileId: this.selectedProfileId,
          allowWebTool: this.allowWebTool
        });
        if (!created) return;
        this.composerInputEl.value = "";
        this.autoGrowTextarea();
        this.mode = "thread";
        this.threadId = created.threadId;
        this.draftOpts = null;
        this.liveReasoningExpanded = null;
        this.refreshHeader();
        this.refreshQuoteSection();
        this.refreshComposerControls();
        this.syncBody(true);
        this.clampVerticalIntoViewport();
      } else if (this.threadId) {
        const thread = this.host.getThreadById(this.threadId);
        if (!thread) {
          new import_obsidian7.Notice("\u672A\u627E\u5230\u5BF9\u5E94\u6279\u6CE8\u7EBF\u7A0B\u3002");
          return;
        }
        this.composerInputEl.value = "";
        this.autoGrowTextarea();
        this.liveReasoningExpanded = null;
        await this.host.onFollowUp(thread, text, {
          triggerAgent: this.instantReplyOn,
          profileId: this.selectedProfileId,
          allowWebTool: this.allowWebTool
        });
        this.syncBody(true);
      }
    } finally {
      this.isSubmitting = false;
      this.refreshComposerControls();
      this.composerInputEl?.focus();
    }
  }
  syncBody(forceReplies) {
    const scrollEl = this.scrollBodyEl;
    if (!scrollEl) return;
    if (this.mode === "draft" || !this.threadId) {
      scrollEl.classList.add("is-hidden");
      return;
    }
    scrollEl.classList.remove("is-hidden");
    const thread = this.host.getThreadById(this.threadId);
    if (thread && this.repliesContainerEl) {
      const sig = `${thread.id}|${thread.status}|${thread.replies.map((r) => `${r.author}:${r.body}`).join("||")}`;
      if (forceReplies || sig !== this.lastRenderedReplySig) {
        this.lastRenderedReplySig = sig;
        this.renderPersistedReplies(thread);
      }
    }
    this.renderLiveStream(true);
  }
  renderPersistedReplies(thread) {
    const container = this.repliesContainerEl;
    if (!container) return;
    const wasNearBottom = this.isNearBottom();
    container.empty();
    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek|qwen|ollama/i.test(
        reply.author
      );
      const row = container.createDiv({
        cls: `ca-msg-row ${isAgent ? "is-agent" : "is-user"}`
      });
      const meta = row.createDiv({ cls: "ca-msg-meta" });
      meta.createSpan({ cls: "ca-msg-author", text: reply.author });
      if (reply.timestamp) {
        meta.createSpan({ cls: "ca-msg-time", text: reply.timestamp.slice(5) });
      }
      const actions = meta.createDiv({ cls: "ca-msg-hover-actions" });
      if (thread.targetKind === "markdown" && isAgent) {
        const adoptBtn = actions.createEl("button", {
          cls: "ca-mini-text-btn",
          text: "\u91C7\u7EB3",
          attr: { type: "button", title: "\u5C06\u672C\u6761\u5EFA\u8BAE\u5199\u56DE\u6B63\u6587" }
        });
        adoptBtn.addEventListener("click", () => this.host.onAdoptReply(thread, reply.body));
      }
      const copyBtn = actions.createEl("button", {
        cls: "ca-mini-icon-btn",
        attr: { type: "button", title: "\u590D\u5236\u56DE\u590D\u5185\u5BB9" }
      });
      (0, import_obsidian7.setIcon)(copyBtn, "copy");
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(reply.body);
        new import_obsidian7.Notice("\u5DF2\u590D\u5236\u56DE\u590D\u5185\u5BB9\u3002");
      });
      const trace = this.host.getReplyTrace(thread.id, idx);
      if (trace && (trace.reasoning || trace.toolSteps.length > 0)) {
        const key = `${thread.id}::${idx}`;
        const expanded = this.expandedTraceKeys.has(key);
        this.renderTraceDisclosure(row, trace, expanded, () => {
          if (this.expandedTraceKeys.has(key)) this.expandedTraceKeys.delete(key);
          else this.expandedTraceKeys.add(key);
          this.renderPersistedReplies(thread);
        });
      }
      const bodyEl = row.createDiv({ cls: "ca-msg-body" });
      void import_obsidian7.MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this.renderComp);
    });
    const settings = this.host.getSettings();
    const live = this.host.getLiveStream(thread.id);
    if (!live && settings.apiProfiles.length === 0 && thread.replies.length === 1) {
      const hint = container.createDiv({ cls: "ca-pop-setup-hint" });
      hint.createSpan({ text: "\u6279\u6CE8\u5DF2\u539F\u4F4D\u4FDD\u5B58\u3002\u5982\u9700\u5373\u65F6\u6D41\u5F0F\u5BF9\u8BDD\uFF0C\u53EF " });
      const link = hint.createEl("button", {
        cls: "ca-inline-link-btn",
        text: "\u914D\u7F6E\u6A21\u578B\u9884\u8BBE",
        attr: { type: "button" }
      });
      link.addEventListener("click", () => this.host.onOpenSettings());
    }
    if (wasNearBottom) this.scrollToBottom();
  }
  renderTraceDisclosure(parent, trace, expanded, onToggle) {
    const parts = [];
    if (trace.toolSteps.length > 0) parts.push(`\u8C03\u7528 ${trace.toolSteps.length} \u6B21\u68C0\u7D22`);
    if (trace.durationSec > 0) parts.push(`\u601D\u8003 ${trace.durationSec.toFixed(1)}s`);
    const summaryLabel = parts.join(" \xB7 ") || "\u67E5\u770B\u601D\u8003\u8FC7\u7A0B";
    const wrap = parent.createDiv({ cls: "ca-trace-wrap" });
    const toggle = wrap.createEl("button", {
      cls: "ca-trace-toggle",
      attr: { type: "button" }
    });
    const iconEl = toggle.createSpan({ cls: "ca-trace-chev" });
    (0, import_obsidian7.setIcon)(iconEl, expanded ? "chevron-down" : "chevron-right");
    toggle.createSpan({ text: summaryLabel });
    toggle.addEventListener("click", onToggle);
    if (expanded) {
      const detail = wrap.createDiv({ cls: "ca-trace-detail" });
      for (const step of trace.toolSteps) {
        const sRow = detail.createDiv({ cls: "ca-tool-step-row is-done" });
        const sIc = sRow.createSpan({ cls: "ca-tool-step-icon" });
        (0, import_obsidian7.setIcon)(sIc, getToolStepIcon(step.tool));
        sRow.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) {
          sRow.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
        }
      }
      if (trace.reasoning.trim()) {
        detail.createDiv({ cls: "ca-reasoning-text", text: trace.reasoning.trim() });
      }
    }
  }
  scheduleStreamRender() {
    const now = Date.now();
    if (now - this.lastStreamRenderAt >= 70) {
      this.renderLiveStream(false);
      return;
    }
    if (this.streamRenderTimer !== null) return;
    this.streamRenderTimer = this.win.setTimeout(() => {
      this.streamRenderTimer = null;
      this.renderLiveStream(false);
    }, 70);
  }
  renderLiveStream(forceScroll) {
    const slot = this.streamContainerEl;
    if (!slot) return;
    const live = this.threadId ? this.host.getLiveStream(this.threadId) : void 0;
    if (!live) {
      slot.empty();
      return;
    }
    this.lastStreamRenderAt = Date.now();
    const shouldStick = forceScroll || this.isNearBottom();
    slot.empty();
    const box = slot.createDiv({ cls: `ca-msg-row is-agent is-live is-state-${live.status}` });
    const meta = box.createDiv({ cls: "ca-msg-meta" });
    const left = meta.createDiv({ cls: "ca-live-meta-left" });
    if (live.status === "thinking" || live.status === "streaming") {
      left.createSpan({ cls: "ca-pulse-dot" });
    }
    left.createSpan({ cls: "ca-msg-author", text: live.profileName || "Agent" });
    const secText = live.durationSec ? `${live.durationSec.toFixed(1)}s` : "";
    const statusLabel = live.status === "thinking" ? `\u601D\u8003\u4E2D ${secText}` : live.status === "streaming" ? `\u751F\u6210\u4E2D ${secText}` : live.status === "error" ? "\u8BF7\u6C42\u5931\u8D25" : live.status === "aborted" ? "\u5DF2\u4E2D\u6B62" : "";
    if (statusLabel) {
      left.createSpan({ cls: "ca-msg-time", text: statusLabel });
    }
    if (live.status === "thinking" || live.status === "streaming") {
      const stopBtn = meta.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u505C\u6B62",
        attr: { type: "button" }
      });
      stopBtn.addEventListener("click", () => live.abort());
    }
    if (live.toolSteps.length > 0) {
      const stepsBox = box.createDiv({ cls: "ca-tool-steps-list" });
      for (const step of live.toolSteps) {
        const sRow = stepsBox.createDiv({ cls: `ca-tool-step-row is-${step.status}` });
        const sIc = sRow.createSpan({ cls: "ca-tool-step-icon" });
        (0, import_obsidian7.setIcon)(sIc, step.status === "running" ? "loader" : getToolStepIcon(step.tool));
        sRow.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) {
          sRow.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
        }
      }
    }
    if (live.reasoning.trim()) {
      const autoExpanded = live.status === "thinking" && !live.content.trim();
      const expanded = this.liveReasoningExpanded ?? autoExpanded;
      const rWrap = box.createDiv({ cls: "ca-trace-wrap" });
      const rBtn = rWrap.createEl("button", {
        cls: "ca-trace-toggle",
        attr: { type: "button" }
      });
      const ic = rBtn.createSpan({ cls: "ca-trace-chev" });
      (0, import_obsidian7.setIcon)(ic, expanded ? "chevron-down" : "chevron-right");
      rBtn.createSpan({
        text: live.status === "thinking" ? "\u601D\u8003\u8FC7\u7A0B" : `\u601D\u8003\u8FC7\u7A0B\uFF08${live.reasoning.length} \u5B57\uFF09`
      });
      rBtn.addEventListener("click", () => {
        this.liveReasoningExpanded = !expanded;
        this.renderLiveStream(false);
      });
      if (expanded) {
        rWrap.createDiv({ cls: "ca-reasoning-text", text: live.reasoning.trim() });
      }
    }
    if (live.content.trim()) {
      const thread = this.threadId ? this.host.getThreadById(this.threadId) : void 0;
      const bodyEl = box.createDiv({ cls: "ca-msg-body ca-streaming-body" });
      void import_obsidian7.MarkdownRenderer.render(
        this.app,
        live.content,
        bodyEl,
        thread?.filePath ?? "",
        this.renderComp
      );
    }
    if (live.status === "error" && live.error) {
      const errBox = box.createDiv({ cls: "ca-stream-error" });
      errBox.createDiv({ cls: "ca-stream-error-msg", text: live.error });
      const errActs = errBox.createDiv({ cls: "ca-stream-error-actions" });
      const retryBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u91CD\u8BD5",
        attr: { type: "button" }
      });
      retryBtn.addEventListener("click", () => {
        const thread = this.threadId ? this.host.getThreadById(this.threadId) : void 0;
        if (thread) {
          void this.host.onTriggerAgent(thread, {
            profileId: this.selectedProfileId,
            allowWebTool: this.allowWebTool
          });
        }
      });
      const cfgBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u68C0\u67E5\u8BBE\u7F6E",
        attr: { type: "button" }
      });
      cfgBtn.addEventListener("click", () => this.host.onOpenSettings());
    }
    if (shouldStick) this.scrollToBottom();
  }
  clampVerticalIntoViewport() {
    if (!this.rootEl) return;
    this.win.requestAnimationFrame(() => {
      if (!this.rootEl) return;
      const rect = this.rootEl.getBoundingClientRect();
      const vh = this.win.innerHeight;
      if (rect.bottom > vh - 12) {
        const nextTop = Math.max(12, vh - rect.height - 12);
        this.rootEl.style.top = `${nextTop}px`;
      }
    });
  }
  isNearBottom() {
    const el = this.scrollBodyEl;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 64;
  }
  scrollToBottom() {
    const el = this.scrollBodyEl;
    if (!el) return;
    this.win.requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }
  close() {
    if (this.streamRenderTimer !== null) {
      this.win.clearTimeout(this.streamRenderTimer);
      this.streamRenderTimer = null;
    }
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    this.renderComp.unload();
    this.rootEl?.remove();
    this.rootEl = null;
    this.onClosed();
  }
};

// src/settings-tab.ts
var import_obsidian8 = require("obsidian");
function makeProfileId() {
  return `prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
var QUICK_API_TEMPLATES = [
  {
    label: "+ DeepSeek",
    name: "DeepSeek V3",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    sendImages: false
  },
  {
    label: "+ Gemini Flash",
    name: "Gemini 2.5 Flash",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    sendImages: true
  },
  {
    label: "+ \u901A\u4E49\u5343\u95EE",
    name: "Qwen Plus",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
    sendImages: false
  },
  {
    label: "+ Ollama \u672C\u5730",
    name: "Ollama \u672C\u5730",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:7b",
    sendImages: false
  }
];
var CollabAnnotationsSettingTab = class extends import_obsidian8.PluginSettingTab {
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
    containerEl.createEl("h2", { text: "\u534F\u4F5C\u6279\u6CE8\u4E0E\u5373\u65F6\u4F34\u804A\uFF08v2.1\uFF09" });
    new import_obsidian8.Setting(containerEl).setName("\u5373\u65F6\u4F34\u804A\u4E0E\u81EA\u4E3B\u68C0\u7D22\u5DE5\u5177").setDesc("\u5212\u8BCD\u6216\u6846\u9009\u540E\u76F4\u63A5\u5728\u539F\u6587\u65C1\u5C55\u5F00\u6D41\u5F0F\u5BF9\u8BDD\uFF0C\u6309\u9700\u81EA\u52A8\u67E5\u5168\u5E93\u7B14\u8BB0\u4E0E\u8054\u7F51\u68C0\u7D22\uFF0C\u4EC5\u5C06\u5E72\u51C0\u7ED3\u8BBA\u843D\u76D8\u5230 Markdown Callout\u3002").setHeading();
    new import_obsidian8.Setting(containerEl).setName("\u9ED8\u8BA4\u5F00\u542F\u5373\u65F6\u4F34\u804A").setDesc("\u5F00\u542F\u540E\uFF0C\u65B0\u5EFA\u6279\u6CE8\u6216\u8FFD\u95EE\u5C06\u7ACB\u523B\u53D1\u8D77\u6D41\u5F0F\u56DE\u590D\uFF1B\u5173\u95ED\u5219\u4EC5\u505A\u9759\u9ED8\u7B14\u8BB0\uFF08\u8F93\u5165 @AI \u6216 @CLI \u65F6\u5355\u6B21\u89E6\u53D1\uFF09\u3002").addToggle(
      (toggle) => toggle.setValue(s.autoInstantReply).onChange(async (val) => {
        s.autoInstantReply = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u542F\u7528\u5168\u5E93\u7B14\u8BB0\u81EA\u4E3B\u68C0\u7D22\uFF08search_vault / read_note\uFF09").setDesc("\u6A21\u578B\u5224\u65AD\u9700\u8981\u524D\u7F6E\u6982\u5FF5\u6216\u8DE8\u7B14\u8BB0\u6838\u5BF9\u65F6\uFF0C\u81EA\u52A8\u641C\u7D22\u5E76\u6309\u884C\u53F7\u5C40\u90E8\u8BFB\u53D6\u76F8\u5173\u7B14\u8BB0\u3002").addToggle(
      (toggle) => toggle.setValue(s.enableVaultSearchTool).onChange(async (val) => {
        s.enableVaultSearchTool = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u542F\u7528\u81EA\u4E3B\u8054\u7F51\u68C0\u7D22\uFF08search_web\uFF09").setDesc("\u9047\u5230\u5E93\u5916\u6700\u65B0\u6982\u5FF5\u6216\u6587\u732E\u6838\u5B9E\u65F6\uFF0C\u7531\u6A21\u578B\u6309\u9700\u53D1\u8D77\u8054\u7F51\u68C0\u7D22\uFF1B\u6D6E\u7A97\u5185\u4E5F\u53EF\u5355\u8F6E\u5F00\u5173\u3002").addToggle(
      (toggle) => toggle.setValue(s.enableWebSearchTool).onChange(async (val) => {
        s.enableWebSearchTool = val;
        await this.plugin.saveSettings();
        this.display();
      })
    );
    if (s.enableWebSearchTool) {
      new import_obsidian8.Setting(containerEl).setName("\u8054\u7F51\u68C0\u7D22\u5F15\u64CE").setDesc("\u9ED8\u8BA4\u514D\u8D39\u7EC4\u5408\u4F7F\u7528 OpenAlex \u5B66\u672F + Wikipedia + DuckDuckGo\uFF08\u96F6\u914D\u7F6E\uFF09\uFF1B\u5982\u9700\u6DF1\u5EA6\u7F51\u9875\u641C\u7D22\u53EF\u9009 Tavily \u6216\u535A\u67E5\u3002").addDropdown(
        (dd) => dd.addOption("free", "\u514D\u8D39\u5B66\u672F\u4E0E\u767E\u79D1\u7EC4\u5408\uFF08\u9ED8\u8BA4\uFF0C\u65E0\u9700 Key\uFF09").addOption("tavily", "Tavily Search API\uFF08\u9700 Key\uFF09").addOption("bocha", "\u535A\u67E5\u4E2D\u6587 Web Search\uFF08\u9700 Key\uFF09").setValue(s.webSearchProvider).onChange(async (val) => {
          s.webSearchProvider = val;
          await this.plugin.saveSettings();
          this.display();
        })
      );
      if (s.webSearchProvider !== "free") {
        new import_obsidian8.Setting(containerEl).setName(`${s.webSearchProvider === "tavily" ? "Tavily" : "\u535A\u67E5 Bocha"} API Key`).setDesc("\u9075\u5FAA\u4E0B\u65B9\u300C\u5728\u78C1\u76D8\u4E2D\u8BB0\u4F4F API Key\u300D\u7B56\u7565\uFF0C\u5173\u95ED\u8BB0\u5FC6\u65F6\u4EC5\u672C\u6B21\u4F1A\u8BDD\u6709\u6548\u3002").addText((text) => {
          text.inputEl.type = "password";
          text.inputEl.autocomplete = "off";
          text.setPlaceholder("\u586B\u5199\u5BF9\u5E94\u641C\u7D22\u5F15\u64CE\u7684 API Key").setValue(s.webSearchApiKey).onChange(async (val) => {
            s.webSearchApiKey = val.trim();
            await this.plugin.saveSettings();
          });
        });
      }
    }
    new import_obsidian8.Setting(containerEl).setName("\u5355\u8F6E\u6700\u5927\u81EA\u4E3B\u68C0\u7D22\u6B21\u6570").setDesc("\u9650\u5236\u6A21\u578B\u6BCF\u8F6E\u6700\u591A\u53D1\u8D77\u51E0\u6B21\u5DE5\u5177\u8C03\u7528\uFF08\u9ED8\u8BA4 3 \u6B21\uFF09\uFF0C\u517C\u987E\u51C6\u786E\u5EA6\u4E0E\u4F4E Token \u6210\u672C\u3002").addText((text) => {
      text.inputEl.type = "number";
      text.setValue(String(s.maxToolRounds)).onChange(async (val) => {
        const n = parseInt(val, 10);
        if (Number.isFinite(n) && n >= 1 && n <= 5) {
          s.maxToolRounds = n;
          await this.plugin.saveSettings();
        }
      });
    });
    new import_obsidian8.Setting(containerEl).setName("\u843D\u76D8\u56DE\u590D\u672B\u5C3E\u9644\u52A0\u5355\u884C\u53C2\u8003\u6765\u6E90").setDesc("\u5C06\u68C0\u7D22\u547D\u4E2D\u7684\u5E93\u5185\u53CC\u94FE\u4E0E\u7F51\u9875\u94FE\u63A5\u538B\u7F29\u4E3A\u672B\u5C3E\u4E00\u884C `*\u53C2\u8003\u6765\u6E90\uFF1A...*`\uFF0C\u601D\u8003\u8FC7\u7A0B\u4EC5\u5728\u9762\u677F\u4E2D\u53EF\u6298\u53E0\u67E5\u770B\uFF0C\u4E0D\u6C61\u67D3\u7B14\u8BB0\u3002").addToggle(
      (toggle) => toggle.setValue(s.appendSourcesLine).onChange(async (val) => {
        s.appendSourcesLine = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u591A\u6A21\u578B\u9884\u8BBE\u4E2D\u5FC3\uFF08\u4E0E\u6587\u732E\u4F34\u8BFB\u63D2\u4EF6\u81EA\u52A8\u5171\u4EAB\uFF09").setDesc(
      "\u81EA\u7531\u6DFB\u52A0\u9AD8\u6027\u4EF7\u6BD4 OpenAI \u517C\u5BB9 API\uFF08\u5982 DeepSeek\u3001Gemini Flash\u3001\u901A\u4E49\u5343\u95EE\u3001Ollama\uFF09\u6216\u672C\u5730 CLI\uFF08claude / codex\uFF09\u3002\u300C\u6587\u732E\u7BA1\u7406\u4E0E\u9605\u8BFB\u300D\u63D2\u4EF6\u4F1A\u81EA\u52A8\u590D\u7528\u8FD9\u91CC\u7684\u6A21\u578B\u9884\u8BBE\u3002"
    ).setHeading();
    new import_obsidian8.Setting(containerEl).setName("\u5728\u78C1\u76D8\u4E2D\u8BB0\u4F4F API Key").setDesc("\u5F00\u542F\u540E\u4FDD\u5B58\u4E8E\u63D2\u4EF6 data.json\uFF08\u8BF7\u52FF\u5C06 data.json \u63D0\u4EA4\u81F3\u516C\u5F00\u4ED3\u5E93\uFF09\uFF1B\u5173\u95ED\u5219\u4EC5\u672C\u6B21\u4F1A\u8BDD\u6709\u6548\u3002").addToggle(
      (toggle) => toggle.setValue(s.rememberApiKey).onChange(async (val) => {
        s.rememberApiKey = val;
        await this.plugin.saveSettings();
      })
    );
    const tplWrap = containerEl.createDiv({ cls: "ca-settings-templates" });
    tplWrap.createSpan({ cls: "ca-settings-tpl-label", text: "\u4E00\u952E\u6DFB\u52A0\u5E38\u7528\u9884\u8BBE\uFF1A" });
    const tplRow = tplWrap.createDiv({ cls: "ca-settings-tpl-row" });
    for (const tpl of QUICK_API_TEMPLATES) {
      const btn = tplRow.createEl("button", {
        cls: "ca-settings-tpl-btn",
        text: tpl.label,
        attr: { type: "button" }
      });
      btn.addEventListener("click", async () => {
        const p = {
          id: makeProfileId(),
          name: tpl.name,
          mode: "openai-api",
          baseUrl: tpl.baseUrl,
          apiKey: "",
          model: tpl.model,
          sendImages: tpl.sendImages,
          cliCommand: "",
          cliArgs: "",
          timeoutSeconds: 90
        };
        s.apiProfiles.push(p);
        if (!s.activeProfileId) s.activeProfileId = p.id;
        await this.plugin.saveSettings();
        this.display();
      });
    }
    const customApiBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ \u81EA\u5B9A\u4E49 API",
      attr: { type: "button" }
    });
    customApiBtn.addEventListener("click", async () => {
      const p = {
        id: makeProfileId(),
        name: `\u81EA\u5B9A\u4E49 API ${s.apiProfiles.length + 1}`,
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
    });
    const claudeCliBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ Claude Code (\u672C\u5730)",
      attr: { type: "button", title: "\u76F4\u63A5\u8C03\u7528\u672C\u673A\u5DF2\u5B89\u88C5\u7684 Claude Code CLI \u8BFB\u5E93\u5E76\u6D41\u5F0F\u56DE\u590D" }
    });
    claudeCliBtn.addEventListener("click", async () => {
      const p = {
        id: makeProfileId(),
        name: "Claude Code \u672C\u5730",
        mode: "local-cli",
        baseUrl: "",
        apiKey: "",
        model: "",
        sendImages: false,
        cliCommand: "claude",
        cliArgs: "-p --output-format text",
        timeoutSeconds: 180
      };
      s.apiProfiles.push(p);
      if (!s.activeProfileId) s.activeProfileId = p.id;
      await this.plugin.saveSettings();
      this.display();
    });
    const codexCliBtn = tplRow.createEl("button", {
      cls: "ca-settings-tpl-btn",
      text: "+ Codex CLI (\u672C\u5730)",
      attr: { type: "button", title: "\u76F4\u63A5\u8C03\u7528\u672C\u673A\u5DF2\u5B89\u88C5\u7684 OpenAI Codex CLI \u8BFB\u5E93\u5E76\u6D41\u5F0F\u56DE\u590D\uFF08\u517C\u5BB9\u975E Git \u77E5\u8BC6\u5E93\uFF09" }
    });
    codexCliBtn.addEventListener("click", async () => {
      const p = {
        id: makeProfileId(),
        name: "Codex \u672C\u5730",
        mode: "local-cli",
        baseUrl: "",
        apiKey: "",
        model: "",
        sendImages: false,
        cliCommand: "codex",
        cliArgs: "exec --skip-git-repo-check --color never -s read-only -",
        timeoutSeconds: 180
      };
      s.apiProfiles.push(p);
      if (!s.activeProfileId) s.activeProfileId = p.id;
      await this.plugin.saveSettings();
      this.display();
    });
    if (s.apiProfiles.length === 0) {
      containerEl.createDiv({
        cls: "ca-settings-empty-profiles",
        text: "\u5F53\u524D\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\u3002\u70B9\u51FB\u4E0A\u65B9\u4EFB\u610F\u6A21\u677F\u586B\u5165 API Key \u5373\u53EF\u4F53\u9A8C 1 \u79D2\u7EA7\u6D41\u5F0F\u4F34\u804A\u3002"
      });
    } else {
      for (let i = 0; i < s.apiProfiles.length; i++) {
        this.renderProfileCard(containerEl, s.apiProfiles[i], i);
      }
    }
    new import_obsidian8.Setting(containerEl).setName("\u4E0A\u4E0B\u6587\u63D0\u53D6\u884C\u6570\u534A\u5F84").setDesc("\u53D1\u9001\u6279\u6CE8\u524D\u540E\u5404\u591A\u5C11\u884C\u539F\u6587\uFF08\u542B\u81EA\u52A8\u5C55\u5F00\u7684\u5468\u8FB9\u53CC\u94FE\u5361\u7247\u6458\u8981\uFF0C\u9ED8\u8BA4 25 \u884C\uFF09\u3002").addText((text) => {
      text.inputEl.type = "number";
      text.setValue(String(s.contextLinesRadius)).onChange(async (val) => {
        const n = parseInt(val, 10);
        if (Number.isFinite(n) && n >= 5 && n <= 120) {
          s.contextLinesRadius = n;
          await this.plugin.saveSettings();
        }
      });
    });
    new import_obsidian8.Setting(containerEl).setName("\u5185\u7F6E Agent \u7CFB\u7EDF\u63D0\u793A\u8BCD").setDesc("\u63A7\u5236\u56DE\u7B54\u98CE\u683C\u3001\u5B9E\u4E8B\u6C42\u662F\u8FB9\u754C\u4E0E Obsidian \u6570\u5B66\u516C\u5F0F\u89C4\u8303\u3002").addTextArea((ta) => {
      ta.inputEl.rows = 5;
      ta.inputEl.addClass("ca-settings-textarea");
      ta.setValue(s.agentSystemPrompt).onChange(async (val) => {
        s.agentSystemPrompt = val.trim() || DEFAULT_AGENT_SYSTEM_PROMPT;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian8.Setting(containerEl).setName("\u534F\u4F5C\u4E0E\u4EA4\u4E92").setHeading();
    new import_obsidian8.Setting(containerEl).setName("\u9ED8\u8BA4\u7F72\u540D\uFF08\u4F5C\u8005\u6635\u79F0\uFF09").addText(
      (text) => text.setPlaceholder("\u6211").setValue(s.authorName).onChange(async (val) => {
        s.authorName = val.trim() || "\u6211";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u5185\u7F6E Agent \u56DE\u590D\u7F72\u540D").addText(
      (text) => text.setPlaceholder("Agent").setValue(s.agentDisplayName).onChange(async (val) => {
        s.agentDisplayName = val.trim() || "Agent";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u65B0\u5EFA\u6279\u6CE8\u9ED8\u8BA4\u5206\u7C7B").addDropdown((dd) => {
      for (const cat of ALL_CATEGORIES) {
        dd.addOption(cat, categoryToLabel(cat));
      }
      dd.setValue(s.defaultCategory).onChange(async (val) => {
        s.defaultCategory = val;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian8.Setting(containerEl).setName("\u65B0\u5EFA\u6279\u6CE8 Callout \u9ED8\u8BA4\u6298\u53E0").setDesc("\u5F00\u542F\u540E\u4F7F\u7528 `> [!comment]-` \u9ED8\u8BA4\u6298\u53E0\uFF1B\u5173\u95ED\u5219\u9ED8\u8BA4\u5C55\u5F00\u3002").addToggle(
      (toggle) => toggle.setValue(s.defaultCollapsed).onChange(async (val) => {
        s.defaultCollapsed = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u5212\u8BCD\u540E\u663E\u793A\u60AC\u6D6E\u300C\u6279\u6CE8\u300D\u6309\u94AE").addToggle(
      (toggle) => toggle.setValue(s.showFloatingButton).onChange(async (val) => {
        s.showFloatingButton = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u60AC\u505C\u9AD8\u4EAE\u5757\u663E\u793A\u6279\u6CE8\u9884\u89C8\u6C14\u6CE1").addToggle(
      (toggle) => toggle.setValue(s.enableHoverPreview).onChange(async (val) => {
        s.enableHoverPreview = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u9605\u8BFB\u89C6\u56FE\u5212\u8BCD\u542F\u7528\u53F3\u952E\u6279\u6CE8\u83DC\u5355").addToggle(
      (toggle) => toggle.setValue(s.enableReadingContextMenu).onChange(async (val) => {
        s.enableReadingContextMenu = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u540C\u6B65\u5728 Markdown \u539F\u6587\u63D2\u5165 ==\u9AD8\u4EAE== \u8BED\u6CD5").setDesc("\u9ED8\u8BA4\u5173\u95ED\u4EE5\u4FDD\u62A4 LaTeX \u516C\u5F0F\u4E0E\u53CC\u94FE\u3002").addToggle(
      (toggle) => toggle.setValue(s.wrapMarkdownHighlight).onChange(async (val) => {
        s.wrapMarkdownHighlight = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("PDF \u4F34\u968F\u7B14\u8BB0\u4E0E\u6846\u9009\u622A\u56FE").setHeading();
    new import_obsidian8.Setting(containerEl).setName("PDF \u4F34\u968F\u6279\u6CE8\u6587\u4EF6\u540E\u7F00").setDesc("\u9ED8\u8BA4\u201C \u6279\u6CE8\u201D\uFF0C\u81EA\u52A8\u7981\u7528\u4E0B\u5212\u7EBF\u3002").addText(
      (text) => text.setPlaceholder(" \u6279\u6CE8").setValue(s.pdfCompanionSuffix).onChange(async (val) => {
        s.pdfCompanionSuffix = (val || " \u6279\u6CE8").replace(/_/g, " ");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("PDF \u4F34\u968F\u6279\u6CE8\u76EE\u5F55\uFF08\u7559\u7A7A\u5219\u653E PDF \u540C\u76EE\u5F55\uFF09").addText(
      (text) => text.setPlaceholder("\u7559\u7A7A = \u4E0E PDF \u540C\u76EE\u5F55").setValue(s.pdfCompanionFolder).onChange(async (val) => {
        s.pdfCompanionFolder = val.trim().replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("PDF \u6846\u9009\u622A\u56FE\u5B58\u653E\u76EE\u5F55").addText(
      (text) => text.setPlaceholder("\u6279\u6CE8\u9644\u4EF6").setValue(s.attachmentFolder).onChange(async (val) => {
        s.attachmentFolder = (val.trim() || "\u6279\u6CE8\u9644\u4EF6").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("PDF \u77E9\u5F62\u6846\u9009\u5FEB\u6377\u4FEE\u9970\u952E").addDropdown(
      (dd) => dd.addOption("alt", "Alt + \u62D6\u62FD\uFF08\u63A8\u8350\uFF09").addOption("shift", "Shift + \u62D6\u62FD").addOption("ctrl", "Ctrl / Cmd + \u62D6\u62FD").setValue(s.pdfRectModifier).onChange(async (val) => {
        s.pdfRectModifier = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u5916\u90E8 Agent \u901A\u9053\u4E0E\u5BFC\u51FA").setHeading();
    new import_obsidian8.Setting(containerEl).setName("\u81EA\u52A8\u7EF4\u62A4\u5168\u5E93\u5F85\u56DE\u590D\u6279\u6CE8\u7D22\u5F15").addToggle(
      (toggle) => toggle.setValue(s.enableInboxFile).onChange(async (val) => {
        s.enableInboxFile = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u5F85\u529E\u7D22\u5F15\u6587\u4EF6\u8DEF\u5F84").addText(
      (text) => text.setPlaceholder("\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md").setValue(s.inboxFilePath).onChange(async (val) => {
        s.inboxFilePath = (val.trim() || "\u89C6\u56FE/\u6279\u6CE8\u5F85\u529E\u7D22\u5F15.md").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u9ED8\u8BA4\u6C47\u603B\u62A5\u544A\u5BFC\u51FA\u8DEF\u5F84").addText(
      (text) => text.setPlaceholder("\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md").setValue(s.exportDefaultPath).onChange(async (val) => {
        s.exportDefaultPath = (val.trim() || "\u89C6\u56FE/\u6279\u6CE8\u6C47\u603B\u62A5\u544A.md").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u81EA\u52A8\u8865\u9F50\u77E5\u8BC6\u5E93 YAML \u5951\u7EA6\u5934").addToggle(
      (toggle) => toggle.setValue(s.useVaultContractFrontmatter).onChange(async (val) => {
        s.useVaultContractFrontmatter = val;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian8.Setting(containerEl).setName("\u7ACB\u5373\u91CD\u65B0\u626B\u63CF\u5168\u5E93\u5E76\u66F4\u65B0\u7D22\u5F15").addButton(
      (btn) => btn.setButtonText("\u7ACB\u5373\u540C\u6B65").onClick(async () => {
        await this.plugin.rebuildAndSyncInbox();
        new import_obsidian8.Notice("\u5DF2\u5B8C\u6210\u5168\u5E93\u6279\u6CE8\u626B\u63CF\u4E0E\u7D22\u5F15\u66F4\u65B0\u3002");
      })
    );
  }
  renderProfileCard(containerEl, profile, idx) {
    const s = this.plugin.settings;
    const isDefault = s.activeProfileId === profile.id;
    const card = containerEl.createDiv({
      cls: `ca-profile-card ${isDefault ? "is-default" : ""}`
    });
    const headSetting = new import_obsidian8.Setting(card).setName(`${profile.name} \xB7 ${profile.mode === "openai-api" ? "API" : "\u672C\u5730 CLI"}`).addButton(
      (btn) => btn.setButtonText(isDefault ? "\u5F53\u524D\u9ED8\u8BA4" : "\u8BBE\u4E3A\u9ED8\u8BA4").setDisabled(isDefault).onClick(async () => {
        s.activeProfileId = profile.id;
        await this.plugin.saveSettings();
        this.display();
      })
    ).addButton(
      (btn) => btn.setButtonText("\u6D4B\u8BD5\u6D41\u5F0F\u8FDE\u63A5").onClick(async () => {
        btn.setDisabled(true);
        btn.setButtonText("\u6D4B\u8BD5\u4E2D\u2026");
        resultEl.setText("\u6B63\u5728\u9A8C\u8BC1\u6D41\u5F0F\u63A5\u53E3\u8FDE\u63A5\u2026");
        try {
          const reply = await testApiProfileConnection(this.app, profile, s.agentSystemPrompt);
          resultEl.setText(`\u8FDE\u63A5\u6210\u529F\uFF1A${reply.slice(0, 180)}`);
        } catch (err) {
          resultEl.setText(`\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
        } finally {
          btn.setDisabled(false);
          btn.setButtonText("\u6D4B\u8BD5\u6D41\u5F0F\u8FDE\u63A5");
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
    new import_obsidian8.Setting(card).setName("\u9884\u8BBE\u540D\u79F0").addText(
      (t) => t.setValue(profile.name).onChange(async (v) => {
        profile.name = v.trim() || `\u9884\u8BBE ${idx + 1}`;
        await this.plugin.saveSettings();
      })
    );
    if (profile.mode === "openai-api") {
      new import_obsidian8.Setting(card).setName("Base URL").addText(
        (t) => t.setPlaceholder("https://api.deepseek.com/v1").setValue(profile.baseUrl).onChange(async (v) => {
          profile.baseUrl = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian8.Setting(card).setName("API Key").addText((t) => {
        t.inputEl.type = "password";
        t.inputEl.autocomplete = "off";
        t.setPlaceholder("Ollama \u7B49\u672C\u5730\u6A21\u578B\u53EF\u7559\u7A7A").setValue(profile.apiKey).onChange(async (v) => {
          profile.apiKey = v.trim();
          await this.plugin.saveSettings();
        });
      });
      new import_obsidian8.Setting(card).setName("\u6A21\u578B ID").addText(
        (t) => t.setPlaceholder("deepseek-chat / gemini-2.5-flash / gpt-4o").setValue(profile.model).onChange(async (v) => {
          profile.model = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian8.Setting(card).setName("\u53D1\u9001 PDF \u6846\u9009\u622A\u56FE\u7ED9\u89C6\u89C9\u6A21\u578B").addToggle(
        (tg) => tg.setValue(profile.sendImages).onChange(async (v) => {
          profile.sendImages = v;
          await this.plugin.saveSettings();
        })
      );
    } else {
      new import_obsidian8.Setting(card).setName("CLI \u547D\u4EE4").addText(
        (t) => t.setPlaceholder("claude / codex").setValue(profile.cliCommand).onChange(async (v) => {
          profile.cliCommand = v.trim();
          await this.plugin.saveSettings();
        })
      );
      new import_obsidian8.Setting(card).setName("CLI \u53C2\u6570").addText(
        (t) => t.setPlaceholder("-p").setValue(profile.cliArgs).onChange(async (v) => {
          profile.cliArgs = v.trim();
          await this.plugin.saveSettings();
        })
      );
    }
    new import_obsidian8.Setting(card).setName("\u8D85\u65F6\u65F6\u95F4\uFF08\u79D2\uFF09").addText((t) => {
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
var import_obsidian9 = require("obsidian");
var COLLAB_ANNOTATIONS_VIEW_TYPE = "collab-annotations-view";
var CollabAnnotationsSidebarView = class extends import_obsidian9.ItemView {
  actions;
  activeTab = "current";
  statusFilter = "all";
  categoryFilter = "all";
  kindFilter = "all";
  searchOpen = false;
  searchQuery = "";
  focusedThreadId = null;
  editingReplyKey = null;
  selectedProfileByThread = /* @__PURE__ */ new Map();
  expandedTraceKeys = /* @__PURE__ */ new Set();
  liveReasoningExpanded = /* @__PURE__ */ new Map();
  lastStreamRenderByThread = /* @__PURE__ */ new Map();
  activeDocPath = null;
  activeDocIsPdf = false;
  unsubscribeIndex = null;
  unsubscribeStream = null;
  listContainer = null;
  headerCountCurrent = null;
  headerCountInbox = null;
  instantBtnEl = null;
  filterBtnEl = null;
  pdfBoxIndicatorEl = null;
  searchBarWrap = null;
  searchInputEl = null;
  activeFilterStripEl = null;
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
    this.unsubscribeStream = this.actions.onStreamChange((threadId) => {
      this.updateLiveStreamSlot(threadId);
    });
  }
  async onClose() {
    this.unsubscribeIndex?.();
    this.unsubscribeIndex = null;
    this.unsubscribeStream?.();
    this.unsubscribeStream = null;
    this.contentEl.empty();
  }
  notifyActiveLeafChanged() {
    this.updateActiveDocumentContext();
    this.renderThreadList();
  }
  notifySettingsChanged() {
    this.syncHeaderChromeState();
    this.renderThreadList();
  }
  notifyPdfBoxModeChanged(active) {
    if (this.pdfBoxIndicatorEl) {
      this.pdfBoxIndicatorEl.classList.toggle("is-hidden", !active);
    }
  }
  focusThread(_filePath, threadId) {
    this.focusedThreadId = threadId;
    const curThreads = this.getCurrentDocumentThreads();
    const inCurrent = curThreads.some((t) => t.id === threadId);
    this.activeTab = inCurrent ? "current" : "inbox";
    if (!inCurrent) {
      this.statusFilter = "all";
      this.categoryFilter = "all";
      this.kindFilter = "all";
    }
    this.buildShell();
    this.renderThreadList();
    window.setTimeout(() => {
      const card = this.contentEl.querySelector(
        `.ca-thread-item[data-thread-id="${threadId}"]`
      );
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.remove("ca-flash-target");
        void card.offsetWidth;
        card.classList.add("ca-flash-target");
        const input = card.querySelector("textarea.ca-composer-input");
        input?.focus();
        window.setTimeout(() => card.classList.remove("ca-flash-target"), 1600);
      }
    }, 60);
  }
  updateActiveDocumentContext() {
    const activeView = this.app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);
    if (activeView?.file) {
      this.activeDocPath = activeView.file.path;
      this.activeDocIsPdf = false;
      return;
    }
    const activeLeaf = this.app.workspace.getMostRecentLeaf();
    if (activeLeaf && activeLeaf.view !== this) {
      const file = activeLeaf.view.file;
      if (file instanceof import_obsidian9.TFile) {
        this.activeDocPath = file.path;
        this.activeDocIsPdf = file.extension.toLowerCase() === "pdf";
        return;
      }
    }
    if (!this.activeDocPath) {
      const mdLeaf = this.app.workspace.getLeavesOfType("markdown")[0];
      const mdFile = mdLeaf?.view?.file;
      if (mdFile instanceof import_obsidian9.TFile) {
        this.activeDocPath = mdFile.path;
        this.activeDocIsPdf = false;
        return;
      }
      const pdfLeaf = this.app.workspace.getLeavesOfType("pdf")[0];
      const pdfFile = pdfLeaf?.view?.file;
      if (pdfFile instanceof import_obsidian9.TFile) {
        this.activeDocPath = pdfFile.path;
        this.activeDocIsPdf = true;
      }
    }
  }
  getCurrentDocumentThreads() {
    if (!this.activeDocPath) return [];
    const idx = this.actions.getIndexManager();
    return this.activeDocIsPdf ? idx.getThreadsForPdf(this.activeDocPath) : idx.getThreadsForFile(this.activeDocPath);
  }
  hasActiveFilters() {
    return this.statusFilter !== "all" || this.categoryFilter !== "all" || this.activeTab === "inbox" && this.kindFilter !== "all";
  }
  buildShell() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("ca-sidebar");
    const header = contentEl.createDiv({ cls: "ca-header" });
    const tabs = header.createDiv({ cls: "ca-tabs" });
    const tabCurrent = tabs.createEl("button", {
      cls: `ca-tab ${this.activeTab === "current" ? "is-active" : ""}`,
      attr: { type: "button" }
    });
    tabCurrent.createSpan({ text: "\u672C\u6587" });
    this.headerCountCurrent = tabCurrent.createSpan({ cls: "ca-tab-count", text: "0" });
    tabCurrent.addEventListener("click", () => {
      if (this.activeTab === "current") return;
      this.activeTab = "current";
      this.buildShell();
      this.renderThreadList();
    });
    const tabInbox = tabs.createEl("button", {
      cls: `ca-tab ${this.activeTab === "inbox" ? "is-active" : ""}`,
      attr: { type: "button" }
    });
    tabInbox.createSpan({ text: "\u5168\u5E93" });
    this.headerCountInbox = tabInbox.createSpan({ cls: "ca-tab-count", text: "0" });
    tabInbox.addEventListener("click", () => {
      if (this.activeTab === "inbox") return;
      this.activeTab = "inbox";
      this.buildShell();
      this.renderThreadList();
    });
    const headerActions = header.createDiv({ cls: "ca-header-actions" });
    this.pdfBoxIndicatorEl = headerActions.createEl("button", {
      cls: `ca-box-pill ${this.actions.isPdfBoxMode() ? "" : "is-hidden"}`,
      text: "\u6846\u9009\u4E2D",
      attr: { type: "button", title: "\u70B9\u51FB\u9000\u51FA PDF \u6846\u9009\u6A21\u5F0F\uFF08\u6216\u6309 Esc\uFF09" }
    });
    this.pdfBoxIndicatorEl.addEventListener("click", () => this.actions.onTogglePdfBoxMode());
    this.instantBtnEl = headerActions.createEl("button", {
      cls: "ca-icon-ghost",
      attr: { type: "button" }
    });
    (0, import_obsidian9.setIcon)(this.instantBtnEl, "zap");
    this.instantBtnEl.addEventListener("click", async () => {
      const next = !this.actions.getSettings().autoInstantReply;
      await this.actions.onToggleInstantMode(next);
      this.syncHeaderChromeState();
      new import_obsidian9.Notice(next ? "\u5373\u65F6\u4F34\u804A\u5DF2\u5F00\u542F\uFF1A\u6279\u6CE8\u540E\u7ACB\u5373\u6D41\u5F0F\u56DE\u590D\u3002" : "\u5DF2\u5207\u4E3A\u9759\u9ED8\u6279\u6CE8\u6A21\u5F0F\u3002");
    });
    const searchToggleBtn = headerActions.createEl("button", {
      cls: `ca-icon-ghost ${this.searchOpen || this.searchQuery ? "is-active" : ""}`,
      attr: { type: "button", title: "\u641C\u7D22\u6279\u6CE8" }
    });
    (0, import_obsidian9.setIcon)(searchToggleBtn, "search");
    searchToggleBtn.addEventListener("click", () => {
      this.searchOpen = !this.searchOpen;
      if (!this.searchOpen && this.searchQuery) {
        this.searchQuery = "";
        if (this.searchInputEl) this.searchInputEl.value = "";
        this.renderThreadList();
      }
      this.searchBarWrap?.classList.toggle("is-hidden", !this.searchOpen);
      searchToggleBtn.classList.toggle("is-active", this.searchOpen);
      if (this.searchOpen) {
        window.setTimeout(() => this.searchInputEl?.focus(), 20);
      }
    });
    this.filterBtnEl = headerActions.createEl("button", {
      cls: "ca-icon-ghost ca-filter-btn",
      attr: { type: "button", title: "\u7B5B\u9009\u72B6\u6001\u4E0E\u5206\u7C7B" }
    });
    (0, import_obsidian9.setIcon)(this.filterBtnEl, "sliders-horizontal");
    this.filterBtnEl.addEventListener("click", (ev) => this.openFilterMenu(ev));
    const moreBtn = headerActions.createEl("button", {
      cls: "ca-icon-ghost",
      attr: { type: "button", title: "\u66F4\u591A\u64CD\u4F5C" }
    });
    (0, import_obsidian9.setIcon)(moreBtn, "more-horizontal");
    moreBtn.addEventListener("click", (ev) => this.openMoreMenu(ev));
    this.searchBarWrap = contentEl.createDiv({
      cls: `ca-search-drawer ${this.searchOpen || this.searchQuery ? "" : "is-hidden"}`
    });
    const searchIc = this.searchBarWrap.createSpan({ cls: "ca-search-icon" });
    (0, import_obsidian9.setIcon)(searchIc, "search");
    this.searchInputEl = this.searchBarWrap.createEl("input", {
      cls: "ca-search-input",
      attr: { type: "search", placeholder: "\u641C\u7D22\u9009\u6587\u3001\u7B14\u8BB0\u6216\u5BF9\u8BDD\u2026" }
    });
    this.searchInputEl.value = this.searchQuery;
    this.searchInputEl.addEventListener("input", () => {
      this.searchQuery = this.searchInputEl?.value.trim().toLowerCase() ?? "";
      this.renderThreadList();
    });
    this.activeFilterStripEl = contentEl.createDiv({ cls: "ca-active-filters is-hidden" });
    this.listContainer = contentEl.createDiv({ cls: "ca-thread-feed" });
    this.syncHeaderChromeState();
  }
  syncHeaderChromeState() {
    const settings = this.actions.getSettings();
    if (this.instantBtnEl) {
      this.instantBtnEl.classList.toggle("is-accent-on", settings.autoInstantReply);
      this.instantBtnEl.title = settings.autoInstantReply ? "\u5373\u65F6\u4F34\u804A\u5DF2\u5F00\uFF08\u5212\u8BCD/\u8FFD\u95EE\u81EA\u52A8\u6D41\u5F0F\u56DE\u590D\uFF0C\u70B9\u51FB\u5207\u9759\u9ED8\uFF09" : "\u9759\u9ED8\u6279\u6CE8\u6A21\u5F0F\uFF08\u70B9\u51FB\u5F00\u542F\u5373\u65F6\u4F34\u804A\uFF09";
    }
    if (this.filterBtnEl) {
      this.filterBtnEl.classList.toggle("has-active-filter", this.hasActiveFilters());
    }
    if (this.pdfBoxIndicatorEl) {
      this.pdfBoxIndicatorEl.classList.toggle("is-hidden", !this.actions.isPdfBoxMode());
    }
    this.renderActiveFilterStrip();
  }
  renderActiveFilterStrip() {
    const el = this.activeFilterStripEl;
    if (!el) return;
    el.empty();
    if (!this.hasActiveFilters()) {
      el.classList.add("is-hidden");
      return;
    }
    el.classList.remove("is-hidden");
    const labels = [];
    if (this.statusFilter !== "all") labels.push(statusToLabel(this.statusFilter));
    if (this.categoryFilter !== "all") labels.push(categoryToLabel(this.categoryFilter));
    if (this.activeTab === "inbox" && this.kindFilter !== "all") {
      labels.push(this.kindFilter === "pdf" ? "PDF" : "Markdown");
    }
    el.createSpan({ cls: "ca-active-filter-text", text: `\u7B5B\u9009\uFF1A${labels.join(" \xB7 ")}` });
    const clearBtn = el.createEl("button", {
      cls: "ca-inline-link-btn",
      text: "\u6E05\u9664",
      attr: { type: "button" }
    });
    clearBtn.addEventListener("click", () => {
      this.statusFilter = "all";
      this.categoryFilter = "all";
      this.kindFilter = "all";
      this.syncHeaderChromeState();
      this.renderThreadList();
    });
  }
  openFilterMenu(ev) {
    const menu = new import_obsidian9.Menu();
    const statuses = [
      ["all", "\u5168\u90E8\u72B6\u6001"],
      ["open", "\u5F85\u56DE\u590D"],
      ["replied", "\u5DF2\u56DE\u590D"],
      ["resolved", "\u5DF2\u89E3\u51B3"]
    ];
    for (const [val, label] of statuses) {
      menu.addItem((item) => {
        item.setTitle(label).setChecked(this.statusFilter === val).onClick(() => {
          this.statusFilter = val;
          this.syncHeaderChromeState();
          this.renderThreadList();
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u5168\u90E8\u5206\u7C7B").setChecked(this.categoryFilter === "all").onClick(() => {
        this.categoryFilter = "all";
        this.syncHeaderChromeState();
        this.renderThreadList();
      });
    });
    for (const cat of ALL_CATEGORIES) {
      menu.addItem((item) => {
        item.setTitle(categoryToLabel(cat)).setChecked(this.categoryFilter === cat).onClick(() => {
          this.categoryFilter = cat;
          this.syncHeaderChromeState();
          this.renderThreadList();
        });
      });
    }
    if (this.activeTab === "inbox") {
      menu.addSeparator();
      const kinds = [
        ["all", "\u5168\u90E8\u6765\u6E90\uFF08Markdown + PDF\uFF09"],
        ["markdown", "\u4EC5 Markdown \u7B14\u8BB0"],
        ["pdf", "\u4EC5 PDF \u6279\u6CE8"]
      ];
      for (const [val, label] of kinds) {
        menu.addItem((item) => {
          item.setTitle(label).setChecked(this.kindFilter === val).onClick(() => {
            this.kindFilter = val;
            this.syncHeaderChromeState();
            this.renderThreadList();
          });
        });
      }
    }
    menu.showAtMouseEvent(ev);
  }
  openMoreMenu(ev) {
    const menu = new import_obsidian9.Menu();
    const boxActive = this.actions.isPdfBoxMode();
    menu.addItem((item) => {
      item.setTitle(boxActive ? "\u5173\u95ED PDF \u6846\u9009\u622A\u56FE\u6A21\u5F0F" : "\u5F00\u542F PDF \u6846\u9009\u622A\u56FE\u6A21\u5F0F").setIcon("crop").setChecked(boxActive).onClick(() => this.actions.onTogglePdfBoxMode());
    });
    menu.addItem((item) => {
      item.setTitle("\u590D\u5236\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD").setIcon("bot").onClick(async () => {
        const threads = this.activeTab === "current" ? this.getCurrentDocumentThreads() : this.actions.getIndexManager().getAllThreads();
        const openCount = threads.filter((t) => t.status === "open").length;
        if (openCount === 0) {
          new import_obsidian9.Notice("\u5F53\u524D\u89C6\u56FE\u6CA1\u6709\u5F85\u56DE\u590D\u7684\u6279\u6CE8\u3002");
          return;
        }
        const label = this.activeTab === "current" && this.activeDocPath ? this.activeDocPath : "\u5168\u5E93\u5F85\u529E";
        const prompt = buildExternalAgentPrompt(this.actions.getSettings(), threads, label);
        await navigator.clipboard.writeText(prompt);
        new import_obsidian9.Notice(`\u5DF2\u590D\u5236 ${openCount} \u6761\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD\u3002`);
      });
    });
    menu.addItem((item) => {
      item.setTitle("\u5BFC\u51FA\u6279\u6CE8\u6C47\u603B\u62A5\u544A\u2026").setIcon("file-output").onClick(() => {
        this.actions.onOpenExportModal(this.activeDocPath ? this.getCurrentDocumentThreads() : null);
      });
    });
    menu.addItem((item) => {
      item.setTitle("\u91CD\u65B0\u626B\u63CF\u5E76\u540C\u6B65\u5F85\u529E\u7D22\u5F15").setIcon("refresh-cw").onClick(async () => {
        await this.actions.onSyncInboxNow();
        new import_obsidian9.Notice("\u5168\u5E93\u6279\u6CE8\u4E0E\u5F85\u529E\u7D22\u5F15\u5DF2\u5237\u65B0\u3002");
      });
    });
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u6A21\u578B\u9884\u8BBE\u4E0E\u63D2\u4EF6\u8BBE\u7F6E\u2026").setIcon("settings").onClick(() => this.actions.onOpenSettings());
    });
    menu.showAtMouseEvent(ev);
  }
  renderThreadList() {
    const idx = this.actions.getIndexManager();
    const curThreads = this.getCurrentDocumentThreads();
    const allThreads = idx.getAllThreads();
    const openTotal = allThreads.filter((t) => t.status === "open").length;
    if (this.headerCountCurrent) {
      this.headerCountCurrent.textContent = curThreads.length > 0 ? String(curThreads.length) : "";
    }
    if (this.headerCountInbox) {
      this.headerCountInbox.textContent = openTotal > 0 ? String(openTotal) : "";
    }
    if (!this.listContainer) return;
    const container = this.listContainer;
    container.empty();
    if (this.activeTab === "current" && this.activeDocPath) {
      const docStrip = container.createDiv({ cls: "ca-doc-strip" });
      const shortName = this.activeDocPath.split("/").pop()?.replace(/\.md$/i, "") ?? this.activeDocPath;
      docStrip.createSpan({ cls: "ca-doc-strip-name", text: shortName, attr: { title: this.activeDocPath } });
      const settings = this.actions.getSettings();
      const activeProf = resolveActiveProfile(settings);
      docStrip.createSpan({
        cls: "ca-doc-strip-mode",
        text: settings.autoInstantReply ? activeProf ? `\u5373\u65F6 \xB7 ${activeProf.name.slice(0, 12)}` : "\u5373\u65F6\uFF08\u5F85\u914D\u7F6E\u6A21\u578B\uFF09" : "\u9759\u9ED8\u6279\u6CE8"
      });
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
      const empty = container.createDiv({ cls: "ca-empty" });
      const emptyIc = empty.createDiv({ cls: "ca-empty-icon" });
      (0, import_obsidian9.setIcon)(emptyIc, "message-square-text");
      empty.createDiv({
        cls: "ca-empty-title",
        text: this.activeTab === "current" ? "\u5F53\u524D\u6587\u6863\u6682\u65E0\u6279\u6CE8" : "\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684\u6279\u6CE8"
      });
      if (this.activeTab === "current") {
        const sub = empty.createDiv({ cls: "ca-empty-sub" });
        sub.createDiv({ text: "\u5728\u6B63\u6587\u3001PDF \u6216\u53CC\u8BED\u8BD1\u6587\u4E2D\u5212\u8BCD\uFF0C\u5373\u53EF\u5C31\u5730\u5C55\u5F00\u6D41\u5F0F\u6279\u6CE8\u5BF9\u8BDD\u3002" });
        sub.createDiv({ text: "\u5728 PDF \u9875\u9762\u6309\u4F4F Alt \u62D6\u62FD\uFF0C\u53EF\u6846\u9009\u516C\u5F0F\u4E0E\u56FE\u8868\u3002" });
      }
      return;
    }
    for (const thread of filtered) {
      this.renderThreadItem(container, thread);
    }
  }
  renderThreadItem(container, thread) {
    const item = container.createDiv({
      cls: `ca-thread-item ca-state-${thread.status} ${this.focusedThreadId === thread.id ? "is-focused" : ""}`,
      attr: { "data-thread-id": thread.id }
    });
    const head = item.createDiv({ cls: "ca-item-head" });
    const headLeft = head.createDiv({ cls: "ca-item-head-left" });
    const catBtn = headLeft.createEl("button", {
      cls: "ca-cat-trigger",
      attr: { type: "button", title: "\u70B9\u51FB\u5207\u6362\u6279\u6CE8\u5206\u7C7B" }
    });
    catBtn.createSpan({ cls: `ca-dot ca-dot-cat-${thread.category}` });
    catBtn.createSpan({ text: categoryToLabel(thread.category) });
    catBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const menu = new import_obsidian9.Menu();
      for (const c of ALL_CATEGORIES) {
        menu.addItem((mi) => {
          mi.setTitle(categoryToLabel(c)).setChecked(c === thread.category).onClick(() => void this.actions.onChangeCategory(thread, c));
        });
      }
      menu.showAtMouseEvent(ev);
    });
    headLeft.createSpan({ cls: "ca-sep-dot", text: "\xB7" });
    const statusBtn = headLeft.createEl("button", {
      cls: `ca-status-trigger is-${thread.status}`,
      text: statusToLabel(thread.status),
      attr: {
        type: "button",
        title: thread.status === "resolved" ? "\u70B9\u51FB\u91CD\u65B0\u6253\u5F00" : "\u70B9\u51FB\u6807\u8BB0\u5DF2\u89E3\u51B3"
      }
    });
    statusBtn.addEventListener("click", () => {
      const next = thread.status === "resolved" ? "open" : "resolved";
      void this.actions.onChangeStatus(thread, next);
    });
    const locText = thread.targetKind === "pdf" && thread.pdfAnchor ? `p.${thread.pdfAnchor.page}` : `L${thread.startLine + 1}`;
    const locBtn = headLeft.createEl("button", {
      cls: "ca-loc-btn",
      text: locText,
      attr: { type: "button", title: `\u5B9A\u4F4D\u81F3\u539F\u6587\uFF08${thread.id}\uFF09` }
    });
    locBtn.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    const headRight = head.createDiv({ cls: "ca-item-head-actions" });
    const popBtn = headRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: { type: "button", title: "\u5728\u6D6E\u7A97\u4E2D\u5C55\u5F00\u5BF9\u8BDD" }
    });
    (0, import_obsidian9.setIcon)(popBtn, "maximize-2");
    popBtn.addEventListener("click", () => this.actions.onOpenThreadPopover(thread));
    const moreThreadBtn = headRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: { type: "button", title: "\u66F4\u591A\u7EBF\u7A0B\u64CD\u4F5C" }
    });
    (0, import_obsidian9.setIcon)(moreThreadBtn, "more-horizontal");
    moreThreadBtn.addEventListener("click", (ev) => this.openThreadMoreMenu(ev, thread));
    if (this.activeTab === "inbox") {
      const sourceName = thread.targetKind === "pdf" && thread.pdfAnchor ? thread.pdfAnchor.pdfPath : thread.filePath;
      const shortFile = sourceName.split("/").pop()?.replace(/\.md$/i, "") ?? sourceName;
      const fileRow = item.createDiv({
        cls: "ca-item-file",
        text: thread.sourceTag ? `${shortFile} \xB7 ${thread.sourceTag}` : shortFile,
        attr: { title: sourceName }
      });
      fileRow.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    } else if (thread.sourceTag) {
      item.createDiv({ cls: "ca-item-file", text: thread.sourceTag });
    }
    if (thread.quote) {
      const quoteEl = item.createDiv({ cls: "ca-item-quote" });
      quoteEl.setText(thread.quote);
      quoteEl.title = "\u70B9\u51FB\u5B9A\u4F4D\u539F\u6587";
      quoteEl.addEventListener("click", () => void this.actions.onJumpToThread(thread));
    }
    if (thread.imagePath) {
      const imgWrap = item.createDiv({ cls: "ca-item-image" });
      void import_obsidian9.MarkdownRenderer.render(this.app, `![[${thread.imagePath}]]`, imgWrap, thread.filePath, this);
    }
    const repliesBox = item.createDiv({ cls: "ca-replies-flow" });
    thread.replies.forEach((reply, idx) => {
      const isAgent = /agent|claude|codex|antigravity|gpt|gemini|deepseek|qwen|ollama/i.test(
        reply.author
      );
      const replyKey = `${thread.id}::${idx}`;
      const isEditing = this.editingReplyKey === replyKey;
      const msgRow = repliesBox.createDiv({
        cls: `ca-msg-row ${isAgent ? "is-agent" : "is-user"}`
      });
      const meta = msgRow.createDiv({ cls: "ca-msg-meta" });
      meta.createSpan({ cls: "ca-msg-author", text: reply.author });
      if (reply.timestamp) {
        meta.createSpan({
          cls: "ca-msg-time",
          text: reply.timestamp.slice(5),
          attr: { title: reply.timestamp }
        });
      }
      const miniActs = meta.createDiv({ cls: "ca-msg-hover-actions" });
      if (thread.targetKind === "markdown") {
        const adoptBtn = miniActs.createEl("button", {
          cls: "ca-mini-text-btn",
          text: "\u91C7\u7EB3",
          attr: { type: "button", title: "\u5C06\u672C\u6761\u5EFA\u8BAE\u5199\u56DE\u6B63\u6587" }
        });
        adoptBtn.addEventListener("click", () => this.actions.onAdoptReply(thread, reply.body));
      }
      const editBtn = miniActs.createEl("button", {
        cls: "ca-mini-icon-btn",
        attr: { type: "button", title: "\u7F16\u8F91" }
      });
      (0, import_obsidian9.setIcon)(editBtn, "pencil");
      editBtn.addEventListener("click", () => {
        this.editingReplyKey = isEditing ? null : replyKey;
        this.renderThreadList();
      });
      const delBtn = miniActs.createEl("button", {
        cls: "ca-mini-icon-btn is-danger",
        attr: { type: "button", title: "\u5220\u9664" }
      });
      (0, import_obsidian9.setIcon)(delBtn, "x");
      delBtn.addEventListener("click", () => this.actions.onDeleteReply(thread, idx));
      const trace = this.actions.getReplyTrace(thread.id, idx);
      if (trace && (trace.reasoning || trace.toolSteps.length > 0)) {
        const expanded = this.expandedTraceKeys.has(replyKey);
        this.renderSavedTrace(msgRow, trace, expanded, () => {
          if (this.expandedTraceKeys.has(replyKey)) this.expandedTraceKeys.delete(replyKey);
          else this.expandedTraceKeys.add(replyKey);
          this.renderThreadList();
        });
      }
      if (isEditing) {
        const editBox = msgRow.createDiv({ cls: "ca-edit-box" });
        const ta = editBox.createEl("textarea", {
          cls: "ca-composer-input",
          attr: { rows: "3" }
        });
        ta.value = reply.body;
        const editRow = editBox.createDiv({ cls: "ca-edit-actions" });
        const saveBtn = editRow.createEl("button", {
          cls: "ca-ghost-btn is-accent",
          text: "\u4FDD\u5B58",
          attr: { type: "button" }
        });
        const cancelBtn = editRow.createEl("button", {
          cls: "ca-ghost-btn",
          text: "\u53D6\u6D88",
          attr: { type: "button" }
        });
        const commit = async () => {
          const val = ta.value.trim();
          if (!val) return;
          this.editingReplyKey = null;
          await this.actions.onEditReply(thread, idx, val);
        };
        saveBtn.addEventListener("click", () => void commit());
        cancelBtn.addEventListener("click", () => {
          this.editingReplyKey = null;
          this.renderThreadList();
        });
        ta.addEventListener("keydown", (ev) => {
          if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            void commit();
          } else if (ev.key === "Escape") {
            this.editingReplyKey = null;
            this.renderThreadList();
          }
        });
        window.setTimeout(() => ta.focus(), 16);
      } else {
        const bodyEl = msgRow.createDiv({ cls: "ca-msg-body" });
        void import_obsidian9.MarkdownRenderer.render(this.app, reply.body, bodyEl, thread.filePath, this);
      }
    });
    const liveSlot = item.createDiv({
      cls: "ca-card-live-slot",
      attr: { "data-live-thread-id": thread.id }
    });
    this.renderLiveSlotContent(liveSlot, thread);
    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];
    const selectedProfileId = this.selectedProfileByThread.get(thread.id) ?? resolveActiveProfile(settings)?.id;
    const composer = item.createDiv({ cls: "ca-composer-pill" });
    const textarea = composer.createEl("textarea", {
      cls: "ca-composer-input",
      attr: {
        rows: "1",
        placeholder: settings.autoInstantReply ? "\u8FFD\u95EE\u6216\u56DE\u590D\u2026\uFF08Enter \u53D1\u9001\uFF09" : "\u56DE\u590D\u2026\uFF08Enter \u53D1\u9001\uFF0C@AI \u5524\u8D77\u56DE\u590D\uFF09"
      }
    });
    textarea.addEventListener("input", () => {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(108, Math.max(28, textarea.scrollHeight))}px`;
    });
    const composerBar = composer.createDiv({ cls: "ca-composer-bar" });
    const barLeft = composerBar.createDiv({ cls: "ca-composer-bar-left" });
    const activeProf = resolveActiveProfile(settings, selectedProfileId);
    const modelBtn = barLeft.createEl("button", {
      cls: "ca-composer-model-btn",
      attr: { type: "button", title: "\u9009\u62E9\u6A21\u578B\u9884\u8BBE" }
    });
    modelBtn.createSpan({
      text: activeProf ? activeProf.name.length > 12 ? `${activeProf.name.slice(0, 12)}\u2026` : activeProf.name : "\u914D\u7F6E\u6A21\u578B"
    });
    const chev = modelBtn.createSpan({ cls: "ca-pop-chev" });
    (0, import_obsidian9.setIcon)(chev, "chevron-down");
    modelBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.openProfilePickerMenu(ev, thread);
    });
    const barRight = composerBar.createDiv({ cls: "ca-composer-bar-right" });
    const askAiBtn = barRight.createEl("button", {
      cls: "ca-icon-ghost ca-icon-xs",
      attr: {
        type: "button",
        title: profiles.length > 0 ? "\u7ACB\u5373\u8BA9 AI \u56DE\u590D\u6B64\u7EBF\u7A0B" : "\u914D\u7F6E\u6A21\u578B\u9884\u8BBE"
      }
    });
    (0, import_obsidian9.setIcon)(askAiBtn, "sparkles");
    askAiBtn.addEventListener("click", () => {
      if (profiles.length === 0) {
        this.actions.onOpenSettings();
        return;
      }
      const chosen = this.selectedProfileByThread.get(thread.id) ?? activeProf?.id;
      void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
    });
    const sendBtn = barRight.createEl("button", {
      cls: "ca-send-mini-btn",
      attr: { type: "button", title: "\u53D1\u9001\uFF08Enter\uFF09" }
    });
    (0, import_obsidian9.setIcon)(sendBtn, "arrow-up");
    const submitReply = async () => {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
      sendBtn.disabled = true;
      try {
        const chosen = this.selectedProfileByThread.get(thread.id) ?? activeProf?.id;
        textarea.value = "";
        textarea.style.height = "28px";
        await this.actions.onReplyThread(thread, text, {
          triggerAgent: this.actions.getSettings().autoInstantReply,
          profileId: chosen
        });
      } finally {
        sendBtn.disabled = false;
      }
    };
    sendBtn.addEventListener("click", () => void submitReply());
    textarea.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        void submitReply();
      }
    });
  }
  renderSavedTrace(parent, trace, expanded, onToggle) {
    const parts = [];
    if (trace.toolSteps.length > 0) parts.push(`\u68C0\u7D22 ${trace.toolSteps.length} \u6B21`);
    if (trace.durationSec > 0) parts.push(`\u601D\u8003 ${trace.durationSec.toFixed(1)}s`);
    const label = parts.join(" \xB7 ") || "\u601D\u8003\u8FC7\u7A0B";
    const wrap = parent.createDiv({ cls: "ca-trace-wrap" });
    const btn = wrap.createEl("button", { cls: "ca-trace-toggle", attr: { type: "button" } });
    const ic = btn.createSpan({ cls: "ca-trace-chev" });
    (0, import_obsidian9.setIcon)(ic, expanded ? "chevron-down" : "chevron-right");
    btn.createSpan({ text: label });
    btn.addEventListener("click", onToggle);
    if (expanded) {
      const detail = wrap.createDiv({ cls: "ca-trace-detail" });
      for (const step of trace.toolSteps) {
        const row = detail.createDiv({ cls: "ca-tool-step-row is-done" });
        const sIc = row.createSpan({ cls: "ca-tool-step-icon" });
        (0, import_obsidian9.setIcon)(sIc, getToolStepIcon(step.tool));
        row.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) row.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
      }
      if (trace.reasoning.trim()) {
        detail.createDiv({ cls: "ca-reasoning-text", text: trace.reasoning.trim() });
      }
    }
  }
  updateLiveStreamSlot(threadId) {
    const now = Date.now();
    const last = this.lastStreamRenderByThread.get(threadId) ?? 0;
    const live = this.actions.getLiveStream(threadId);
    if (live && (live.status === "thinking" || live.status === "streaming") && now - last < 70) {
      return;
    }
    this.lastStreamRenderByThread.set(threadId, now);
    const slot = this.contentEl.querySelector(
      `.ca-card-live-slot[data-live-thread-id="${threadId}"]`
    );
    if (!slot) return;
    const thread = this.actions.getIndexManager().findThreadById(threadId);
    if (!thread) return;
    this.renderLiveSlotContent(slot, thread);
  }
  renderLiveSlotContent(slot, thread) {
    const live = this.actions.getLiveStream(thread.id);
    slot.empty();
    if (!live) return;
    const box = slot.createDiv({ cls: `ca-msg-row is-agent is-live is-state-${live.status}` });
    const meta = box.createDiv({ cls: "ca-msg-meta" });
    const left = meta.createDiv({ cls: "ca-live-meta-left" });
    if (live.status === "thinking" || live.status === "streaming") {
      left.createSpan({ cls: "ca-pulse-dot" });
    }
    left.createSpan({ cls: "ca-msg-author", text: live.profileName || "Agent" });
    const sec = live.durationSec ? `${live.durationSec.toFixed(1)}s` : "";
    const statusTxt = live.status === "thinking" ? `\u601D\u8003\u4E2D ${sec}` : live.status === "streaming" ? `\u751F\u6210\u4E2D ${sec}` : live.status === "error" ? "\u8BF7\u6C42\u5931\u8D25" : live.status === "aborted" ? "\u5DF2\u4E2D\u6B62" : "";
    if (statusTxt) left.createSpan({ cls: "ca-msg-time", text: statusTxt });
    if (live.status === "thinking" || live.status === "streaming") {
      const stopBtn = meta.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u505C\u6B62",
        attr: { type: "button" }
      });
      stopBtn.addEventListener("click", () => live.abort());
    }
    if (live.toolSteps.length > 0) {
      const list = box.createDiv({ cls: "ca-tool-steps-list" });
      for (const step of live.toolSteps) {
        const row = list.createDiv({ cls: `ca-tool-step-row is-${step.status}` });
        const ic = row.createSpan({ cls: "ca-tool-step-icon" });
        (0, import_obsidian9.setIcon)(ic, step.status === "running" ? "loader" : getToolStepIcon(step.tool));
        row.createSpan({ cls: "ca-tool-step-text", text: formatToolStepLabel(step) });
        if (step.summary) row.createSpan({ cls: "ca-tool-step-meta", text: step.summary });
      }
    }
    if (live.reasoning.trim()) {
      const autoExp = live.status === "thinking" && !live.content.trim();
      const expanded = this.liveReasoningExpanded.get(thread.id) ?? autoExp;
      const rWrap = box.createDiv({ cls: "ca-trace-wrap" });
      const rBtn = rWrap.createEl("button", { cls: "ca-trace-toggle", attr: { type: "button" } });
      const rIc = rBtn.createSpan({ cls: "ca-trace-chev" });
      (0, import_obsidian9.setIcon)(rIc, expanded ? "chevron-down" : "chevron-right");
      rBtn.createSpan({
        text: live.status === "thinking" ? "\u601D\u8003\u8FC7\u7A0B" : `\u601D\u8003\u8FC7\u7A0B\uFF08${live.reasoning.length} \u5B57\uFF09`
      });
      rBtn.addEventListener("click", () => {
        this.liveReasoningExpanded.set(thread.id, !expanded);
        this.renderLiveSlotContent(slot, thread);
      });
      if (expanded) {
        rWrap.createDiv({ cls: "ca-reasoning-text", text: live.reasoning.trim() });
      }
    }
    if (live.content.trim()) {
      const bodyEl = box.createDiv({ cls: "ca-msg-body ca-streaming-body" });
      void import_obsidian9.MarkdownRenderer.render(this.app, live.content, bodyEl, thread.filePath, this);
    }
    if (live.status === "error" && live.error) {
      const errBox = box.createDiv({ cls: "ca-stream-error" });
      errBox.createDiv({ cls: "ca-stream-error-msg", text: live.error });
      const errActs = errBox.createDiv({ cls: "ca-stream-error-actions" });
      const retryBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u91CD\u8BD5",
        attr: { type: "button" }
      });
      retryBtn.addEventListener("click", () => {
        const chosen = this.selectedProfileByThread.get(thread.id);
        void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
      });
      const cfgBtn = errActs.createEl("button", {
        cls: "ca-mini-text-btn",
        text: "\u68C0\u67E5\u8BBE\u7F6E",
        attr: { type: "button" }
      });
      cfgBtn.addEventListener("click", () => this.actions.onOpenSettings());
    }
  }
  openProfilePickerMenu(ev, thread) {
    const settings = this.actions.getSettings();
    const profiles = settings.apiProfiles ?? [];
    if (profiles.length === 0) {
      this.actions.onOpenSettings();
      return;
    }
    const currentId = this.selectedProfileByThread.get(thread.id) ?? resolveActiveProfile(settings)?.id;
    const menu = new import_obsidian9.Menu();
    for (const p of profiles) {
      menu.addItem((item) => {
        item.setTitle(`${p.name} \xB7 ${p.mode === "local-cli" ? "CLI" : "API"}`).setChecked(p.id === currentId).onClick(() => {
          this.selectedProfileByThread.set(thread.id, p.id);
          this.renderThreadList();
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u7BA1\u7406\u6A21\u578B\u9884\u8BBE\u2026").setIcon("settings").onClick(() => this.actions.onOpenSettings());
    });
    menu.showAtMouseEvent(ev);
  }
  openThreadMoreMenu(ev, thread) {
    const menu = new import_obsidian9.Menu();
    const settings = this.actions.getSettings();
    const hasCli = settings.apiProfiles.some((p) => p.mode === "local-cli");
    menu.addItem((item) => {
      item.setTitle("\u5B9A\u4F4D\u81F3\u539F\u6587\u4F4D\u7F6E").setIcon("crosshair").onClick(() => void this.actions.onJumpToThread(thread));
    });
    menu.addItem((item) => {
      item.setTitle("\u5728\u6D6E\u7A97\u4E2D\u7EE7\u7EED\u5BF9\u8BDD").setIcon("maximize-2").onClick(() => this.actions.onOpenThreadPopover(thread));
    });
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u8C03\u7528\u5185\u7F6E AI \u56DE\u590D").setIcon("sparkles").onClick(() => {
        const chosen = this.selectedProfileByThread.get(thread.id);
        void this.actions.onTriggerAgentReply(thread, { profileId: chosen });
      });
    });
    if (hasCli) {
      menu.addItem((item) => {
        item.setTitle("\u5347\u7EA7\u81F3\u672C\u5730 CLI \u6DF1\u5EA6\u5206\u6790").setIcon("terminal").onClick(() => void this.actions.onEscalateToCli(thread));
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle(thread.status === "resolved" ? "\u91CD\u65B0\u6253\u5F00\u7EBF\u7A0B" : "\u6807\u8BB0\u4E3A\u5DF2\u89E3\u51B3").setIcon(thread.status === "resolved" ? "rotate-ccw" : "check").onClick(() => {
        const next = thread.status === "resolved" ? "open" : "resolved";
        void this.actions.onChangeStatus(thread, next);
      });
    });
    menu.addItem((item) => {
      item.setTitle("\u5220\u9664\u6B64\u6279\u6CE8\u7EBF\u7A0B").setIcon("trash-2").onClick(() => this.actions.onDeleteThread(thread));
    });
    menu.showAtMouseEvent(ev);
  }
};

// src/main.ts
var MAX_SAVED_TRACES = 200;
var CollabAnnotationsPlugin = class extends import_obsidian10.Plugin {
  settings = { ...DEFAULT_SETTINGS };
  indexManager;
  api;
  mdController;
  pdfController;
  attachedDocs = /* @__PURE__ */ new Set();
  statusBarItem = null;
  // Real-time streaming session & in-memory reasoning/tool trace cache (never pollutes .md files)
  liveStreams = /* @__PURE__ */ new Map();
  replyTraces = /* @__PURE__ */ new Map();
  streamListeners = /* @__PURE__ */ new Set();
  activePopover = null;
  async onload() {
    await this.loadSettings();
    this.indexManager = new AnnotationIndexManager(this.app, () => this.settings);
    this.api = {
      version: "2.1.0",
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
        getLiveStream: (threadId) => this.liveStreams.get(threadId),
        getReplyTrace: (threadId, replyIndex) => this.replyTraces.get(`${threadId}::${replyIndex}`),
        onStreamChange: (listener) => this.onStreamChange(listener),
        onToggleInstantMode: (next) => this.setAutoInstantReply(next),
        isPdfBoxMode: () => this.pdfController.isBoxSelectMode(),
        onTogglePdfBoxMode: () => this.togglePdfBoxMode(),
        onSyncInboxNow: () => this.rebuildAndSyncInbox(),
        onOpenExportModal: (cur) => this.openExportModal(cur),
        onJumpToThread: (thread) => this.jumpToThread(thread),
        onOpenThreadPopover: (thread) => this.openThreadPopover(thread.id),
        onReplyThread: (thread, text, opts) => this.handleUserFollowUp(thread, text, opts),
        onEditReply: (thread, replyIdx, newBody) => this.editReply(thread, replyIdx, newBody),
        onDeleteReply: (thread, replyIdx) => this.confirmDeleteReply(thread, replyIdx),
        onAdoptReply: (thread, replyBody) => this.openAdoptReplyModal(thread, replyBody),
        onTriggerAgentReply: (thread, opts) => this.triggerBuiltinAgentReply(thread, opts?.profileId, void 0, opts?.allowWebTool),
        onEscalateToCli: (thread) => this.escalateThreadToCli(thread),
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
      onOpenThreadInPopover: (threadId, rect, doc) => this.openThreadPopover(threadId, rect, doc),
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
        onOpenThreadInPopover: (threadId, rect, doc) => this.openThreadPopover(threadId, rect, doc),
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
      name: "\u4E3A\u5F53\u524D\u9009\u4E2D\u6587\u5B57\u53D1\u8D77\u5373\u65F6\u6279\u6CE8\u5BF9\u8BDD\uFF08Markdown / PDF\uFF09",
      callback: () => void this.triggerAnnotationFromCurrentSelection()
    });
    this.addCommand({
      id: "toggle-instant-reply-mode",
      name: "\u5207\u6362\u5373\u65F6\u4F34\u804A / \u9759\u9ED8\u6279\u6CE8\u6A21\u5F0F",
      callback: async () => {
        const next = !this.settings.autoInstantReply;
        await this.setAutoInstantReply(next);
        new import_obsidian10.Notice(next ? "\u5DF2\u5F00\u542F\u5373\u65F6\u4F34\u804A\uFF1A\u5212\u8BCD\u6279\u6CE8\u540E\u81EA\u52A8\u6D41\u5F0F\u56DE\u590D\u3002" : "\u5DF2\u5207\u4E3A\u9759\u9ED8\u6279\u6CE8\uFF1A\u4EC5\u624B\u52A8\u89E6\u53D1\u6216\u8F93\u5165 @AI \u65F6\u56DE\u590D\u3002");
      }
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
        new import_obsidian10.Notice("\u5168\u5E93\u6279\u6CE8\u4E0E\u5F85\u529E\u7D22\u5F15\u5DF2\u66F4\u65B0\u3002");
      }
    });
    this.addCommand({
      id: "copy-external-agent-prompt",
      name: "\u590D\u5236\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD",
      callback: async () => {
        const all = this.indexManager.getAllThreads();
        const openCount = all.filter((t) => t.status === "open").length;
        if (openCount === 0) {
          new import_obsidian10.Notice("\u5168\u5E93\u5F53\u524D\u6CA1\u6709\u5F85\u56DE\u590D\u7684\u6279\u6CE8\u3002");
          return;
        }
        const prompt = buildExternalAgentPrompt(this.settings, all, "\u5168\u5E93\u5F85\u529E");
        await navigator.clipboard.writeText(prompt);
        new import_obsidian10.Notice(`\u5DF2\u590D\u5236 ${openCount} \u6761\u5F85\u56DE\u590D\u6279\u6CE8\u7684\u5916\u90E8 Agent \u4EFB\u52A1\u63D0\u793A\u8BCD\u3002`);
      }
    });
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, info) => {
        const selected = editor.getSelection().trim();
        const file = info.file;
        if (!selected || !(file instanceof import_obsidian10.TFile)) return;
        menu.addItem((item) => {
          item.setTitle("\u6DFB\u52A0\u539F\u4F4D\u534F\u4F5C\u6279\u6CE8").setIcon("message-square-plus").onClick(() => {
            const toPos = editor.getCursor("to");
            const fromPos = editor.getCursor("from");
            const targetLine = toPos.ch === 0 && toPos.line > fromPos.line ? toPos.line - 1 : toPos.line;
            const anchorRect = this.captureDomSelectionRect();
            void this.openNewMarkdownAnnotationFlow({
              file,
              quote: selected,
              mode: "source",
              knownLine: targetLine,
              anchorRect: anchorRect ?? { left: 260, top: 180, right: 340, bottom: 204 }
            });
          });
        });
      })
    );
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian10.TFile && file.extension.toLowerCase() === "md") {
          void this.indexManager.refreshFile(file).then(() => {
            this.pdfController.scheduleOverlaySync(150);
          });
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof import_obsidian10.TFile && file.extension.toLowerCase() === "md") {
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
    this.activePopover?.close();
    this.activePopover = null;
    for (const s of this.liveStreams.values()) {
      s.abort();
    }
    this.liveStreams.clear();
    this.replyTraces.clear();
    this.streamListeners.clear();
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
      this.settings.webSearchApiKey = "";
    }
  }
  async saveSettings() {
    const toPersist = {
      ...this.settings,
      webSearchApiKey: this.settings.rememberApiKey ? this.settings.webSearchApiKey : "",
      apiProfiles: this.settings.apiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : ""
      }))
    };
    await this.saveData(toPersist);
    this.forEachSidebar((v) => v.notifySettingsChanged());
  }
  async setAutoInstantReply(next) {
    this.settings.autoInstantReply = next;
    await this.saveSettings();
  }
  async rebuildAndSyncInbox() {
    await this.indexManager.rebuildAll();
    await this.indexManager.syncInboxFileNow();
    this.pdfController.syncAllPdfOverlays();
  }
  onStreamChange(listener) {
    this.streamListeners.add(listener);
    return () => this.streamListeners.delete(listener);
  }
  emitStreamChange(threadId) {
    for (const fn of this.streamListeners) {
      try {
        fn(threadId);
      } catch {
      }
    }
  }
  recordReplyTrace(threadId, replyIndex, trace) {
    if (!trace.reasoning && trace.toolSteps.length === 0) return;
    if (this.replyTraces.size >= MAX_SAVED_TRACES) {
      const oldest = this.replyTraces.keys().next().value;
      if (oldest) this.replyTraces.delete(oldest);
    }
    this.replyTraces.set(`${threadId}::${replyIndex}`, trace);
  }
  createPopoverHost() {
    return {
      getSettings: () => this.settings,
      getThreadById: (id) => this.indexManager.findThreadById(id),
      getLiveStream: (id) => this.liveStreams.get(id),
      getReplyTrace: (id, idx) => this.replyTraces.get(`${id}::${idx}`),
      onStreamChange: (fn) => this.onStreamChange(fn),
      onIndexChange: (fn) => this.indexManager.onChange(fn),
      onToggleInstantMode: (next) => this.setAutoInstantReply(next),
      onFollowUp: (thread, text, opts) => this.handleUserFollowUp(thread, text, opts),
      onTriggerAgent: (thread, opts) => this.triggerBuiltinAgentReply(thread, opts.profileId, void 0, opts.allowWebTool),
      onChangeCategory: (thread, cat) => this.changeThreadCategory(thread, cat),
      onChangeStatus: (thread, status) => this.changeThreadStatus(thread, status),
      onAdoptReply: (thread, body) => this.openAdoptReplyModal(thread, body),
      onOpenInSidebar: (filePath, threadId) => this.revealAndFocusThread(filePath, threadId),
      onOpenSettings: () => this.openPluginSettings()
    };
  }
  closeActivePopover() {
    if (this.activePopover) {
      const prev = this.activePopover;
      this.activePopover = null;
      prev.close();
    }
  }
  openThreadPopover(threadId, anchorRect, doc) {
    if (this.activePopover?.getActiveThreadId() === threadId) {
      return;
    }
    this.closeActivePopover();
    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "thread",
        doc: doc ?? (typeof activeDocument !== "undefined" ? activeDocument : document),
        threadId,
        anchorRect
      },
      () => {
        this.activePopover = null;
      }
    );
  }
  resolveAgentIntent(text, defaultTrigger, preferredProfileId) {
    const hasCliMention = /(?:^|[^\w.])(?:@cli|\/cli)(?=$|[^\w])/i.test(text);
    const hasAiMention = /(?:^|[^\w.])(?:@ai|@agent|\/ai)(?=$|[^\w])/i.test(text);
    if (hasCliMention) {
      const cli = this.settings.apiProfiles.find((p) => p.mode === "local-cli");
      return { shouldRun: true, profileId: cli?.id ?? preferredProfileId, explicit: true };
    }
    if (hasAiMention) {
      return { shouldRun: true, profileId: preferredProfileId, explicit: true };
    }
    return { shouldRun: defaultTrigger, profileId: preferredProfileId, explicit: false };
  }
  captureDomSelectionRect() {
    const doc = typeof activeDocument !== "undefined" ? activeDocument : document;
    const sel = doc.getSelection();
    if (!sel || sel.rangeCount === 0) return void 0;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return void 0;
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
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
    new import_obsidian10.Notice(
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
    new import_obsidian10.Notice("\u8BF7\u5148\u5728 Markdown \u7B14\u8BB0\uFF08\u9605\u8BFB\u6216\u7F16\u8F91\u89C6\u56FE\uFF09\u6216 PDF \u4E2D\u9009\u4E2D\u6587\u5B57\uFF0C\u6216\u6309 Alt+\u62D6\u62FD\u6846\u9009 PDF \u533A\u57DF\u3002");
  }
  /**
   * Cross-plugin entry point invoked by scholar-library (or other panels) when annotating
   * translated text, abstracts, or AI summaries. Opens the anchored instant chat popover!
   */
  async openExternalAnnotationFlow(req) {
    this.closeActivePopover();
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;
    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "draft",
        doc: activeDoc,
        sourceLabel: req.sourceLabel,
        initialQuote: req.quote,
        defaultCategory: req.defaultCategory,
        anchorRect: req.anchorRect,
        onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
          const threadId = generateThreadId();
          let targetPath = req.targetFilePath?.trim();
          if (!targetPath && req.pdfPath) {
            targetPath = getPdfCompanionPath(req.pdfPath, this.settings);
          }
          if (!targetPath) {
            new import_obsidian10.Notice("\u672A\u6307\u5B9A\u76EE\u6807\u7B14\u8BB0\u8DEF\u5F84\uFF0C\u65E0\u6CD5\u5199\u5165\u6279\u6CE8\u3002");
            return null;
          }
          let targetFile = this.app.vault.getAbstractFileByPath(targetPath);
          if (req.pdfPath) {
            if (targetFile instanceof import_obsidian10.TFile) {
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
          } else if (targetFile instanceof import_obsidian10.TFile) {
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
            new import_obsidian10.Notice(`\u627E\u4E0D\u5230\u76EE\u6807\u6587\u4EF6\uFF1A${targetPath}`);
            return null;
          }
          if (targetFile instanceof import_obsidian10.TFile) {
            await this.indexManager.refreshFile(targetFile);
          }
          this.pdfController.syncAllPdfOverlays();
          const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
          if (intent.shouldRun) {
            void this.maybeTriggerAgentById(
              targetPath,
              threadId,
              intent.profileId,
              req.extraContext,
              allowWebTool,
              intent.explicit
            );
          }
          return { threadId, filePath: targetPath };
        }
      },
      () => {
        this.activePopover = null;
      }
    );
  }
  async openNewMarkdownAnnotationFlow(sel) {
    try {
      const targetLine = await resolveMarkdownSelectionLine(this.app, sel);
      this.closeActivePopover();
      const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;
      this.activePopover = new AnchoredChatPopover(
        this.app,
        this.createPopoverHost(),
        {
          mode: "draft",
          doc: activeDoc,
          sourceLabel: `\u7B2C ${targetLine + 1} \u884C`,
          sourceTooltip: `${sel.file.path} \xB7 \u7B2C ${targetLine + 1} \u884C`,
          initialQuote: sel.quote,
          defaultCategory: sel.defaultCategory,
          anchorRect: sel.anchorRect,
          onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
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
            if (!createdId) return null;
            const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
            if (intent.shouldRun) {
              void this.maybeTriggerAgentById(
                sel.file.path,
                createdId,
                intent.profileId,
                void 0,
                allowWebTool,
                intent.explicit
              );
            }
            return { threadId: createdId, filePath: sel.file.path };
          }
        },
        () => {
          this.activePopover = null;
        }
      );
    } catch (err) {
      console.error("[collab-annotations] openNewMarkdownAnnotationFlow failed:", err);
      new import_obsidian10.Notice(`\u6253\u5F00\u6279\u6CE8\u6D6E\u7A97\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
  }
  openNewPdfAnnotationFlow(sel) {
    this.closeActivePopover();
    const activeDoc = typeof activeDocument !== "undefined" ? activeDocument : document;
    this.activePopover = new AnchoredChatPopover(
      this.app,
      this.createPopoverHost(),
      {
        mode: "draft",
        doc: activeDoc,
        sourceLabel: `PDF \xB7 p.${sel.page}`,
        sourceTooltip: `${sel.pdfFile.path} \xB7 \u7B2C ${sel.page} \u9875`,
        initialQuote: sel.quote,
        cropPreviewDataUrl: sel.cropPreviewDataUrl,
        anchorRect: sel.anchorRect,
        onCreate: async ({ quote, comment, category, triggerAgent, profileId, allowWebTool }) => {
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
          if (companionFile instanceof import_obsidian10.TFile) {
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
          if (companionFile instanceof import_obsidian10.TFile) {
            await this.indexManager.refreshFile(companionFile);
          }
          this.pdfController.syncAllPdfOverlays();
          const intent = this.resolveAgentIntent(comment, triggerAgent, profileId);
          if (intent.shouldRun) {
            void this.maybeTriggerAgentById(
              companionPath,
              threadId,
              intent.profileId,
              sel.pageContext,
              allowWebTool,
              intent.explicit
            );
          }
          return { threadId, filePath: companionPath };
        }
      },
      () => {
        this.activePopover = null;
      }
    );
  }
  async handleUserFollowUp(thread, replyText, opts) {
    const curAuthor = (this.settings.authorName || "\u6211").trim();
    const nextStatus = thread.status === "replied" && curAuthor === thread.creator ? "open" : "replied";
    await this.replyToThread(thread, replyText, nextStatus);
    const intent = this.resolveAgentIntent(
      replyText,
      opts?.triggerAgent ?? this.settings.autoInstantReply,
      opts?.profileId
    );
    if (intent.shouldRun) {
      await this.maybeTriggerAgentById(
        thread.filePath,
        thread.id,
        intent.profileId,
        void 0,
        opts?.allowWebTool,
        intent.explicit
      );
    }
  }
  async maybeTriggerAgentById(filePath, threadId, profileId, extraContext, allowWebTool, explicitRequest = false) {
    if (this.settings.apiProfiles.length === 0) {
      if (explicitRequest) {
        new import_obsidian10.Notice("\u5C1A\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF0C\u5DF2\u4E3A\u4F60\u6253\u5F00\u8BBE\u7F6E\uFF1B\u4E5F\u53EF\u590D\u5236\u63D0\u793A\u8BCD\u4EA4\u7ED9\u5916\u90E8 Agent\u3002");
        this.openPluginSettings();
      }
      return;
    }
    await this.triggerAgentReplyById(filePath, threadId, profileId, extraContext, allowWebTool);
  }
  async escalateThreadToCli(thread) {
    const cli = this.settings.apiProfiles.find((p) => p.mode === "local-cli");
    if (!cli) {
      new import_obsidian10.Notice("\u5C1A\u672A\u914D\u7F6E\u672C\u5730 CLI \u9884\u8BBE\uFF08\u5982 claude / codex\uFF09\uFF0C\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u6DFB\u52A0\u3002");
      this.openPluginSettings();
      return;
    }
    await this.triggerBuiltinAgentReply(thread, cli.id);
  }
  openAdoptReplyModal(thread, replyBody) {
    const modal = new AdoptReplyModal(
      this.app,
      thread,
      replyBody,
      async ({ text, mode, markResolved }) => {
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof import_obsidian10.TFile)) {
          new import_obsidian10.Notice(`\u627E\u4E0D\u5230\u6587\u4EF6\uFF1A${thread.filePath}`);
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
          new import_obsidian10.Notice(mode === "replace-quote" ? "\u5DF2\u66FF\u6362\u539F\u6587\u9009\u533A\u5E76\u66F4\u65B0\u7B14\u8BB0\u3002" : "\u5DF2\u5C06\u5EFA\u8BAE\u63D2\u5165\u6B63\u6587\u6BB5\u843D\u4E0B\u65B9\u3002");
        } else {
          new import_obsidian10.Notice(result.reason ?? "\u91C7\u7EB3\u5199\u56DE\u5931\u8D25\u3002", 6e3);
        }
      }
    );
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
        if (existing instanceof import_obsidian10.TFile) {
          await this.app.vault.modify(existing, md);
          outFile = existing;
        } else {
          await this.ensureParentFolder(outputPath);
          outFile = await this.app.vault.create(outputPath, md);
        }
        await this.app.workspace.getLeaf(false).openFile(outFile);
        new import_obsidian10.Notice(`\u5DF2\u5BFC\u51FA ${filtered.length} \u6761\u6279\u6CE8\u81F3 ${outputPath}`);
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
    if (existing instanceof import_obsidian10.TFile) {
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
    if (!(file instanceof import_obsidian10.TFile)) {
      new import_obsidian10.Notice(`\u627E\u4E0D\u5230\u6279\u6CE8\u6240\u5728\u6587\u4EF6\uFF1A${thread.filePath}`);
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
      new import_obsidian10.Notice(`\u672A\u627E\u5230\u7F16\u53F7\u4E3A ${thread.id} \u7684\u6279\u6CE8\u5757\uFF0C\u53EF\u80FD\u5DF2\u88AB\u624B\u52A8\u4FEE\u6539\u3002`);
    }
  }
  async editReply(thread, replyIndex, newBody) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian10.TFile)) return;
    let updated = false;
    await this.app.vault.process(file, (data) => {
      const res = editReplyInContent(data, file.path, thread.id, replyIndex, newBody);
      updated = res.updated;
      return res.content;
    });
    if (updated) {
      await this.indexManager.refreshFile(file);
      new import_obsidian10.Notice("\u5DF2\u66F4\u65B0\u8BE5\u6761\u56DE\u590D\u3002");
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
        if (!(file instanceof import_obsidian10.TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteReplyFromContent(data, file.path, thread.id, replyIndex).content;
        });
        await this.indexManager.refreshFile(file);
        new import_obsidian10.Notice("\u5DF2\u5220\u9664\u8BE5\u6761\u56DE\u590D\u3002");
      },
      "\u786E\u8BA4\u5220\u9664\u5355\u6761\u56DE\u590D"
    );
    modal.open();
  }
  async changeThreadStatus(thread, nextStatus) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian10.TFile)) return;
    await this.app.vault.process(file, (data) => {
      return updateThreadStatusInContent(data, file.path, thread.id, nextStatus).content;
    });
    await this.indexManager.refreshFile(file);
    this.pdfController.syncAllPdfOverlays();
  }
  async changeThreadCategory(thread, nextCategory) {
    const file = this.app.vault.getAbstractFileByPath(thread.filePath);
    if (!(file instanceof import_obsidian10.TFile)) return;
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
        const existingStream = this.liveStreams.get(thread.id);
        if (existingStream) {
          existingStream.abort();
          this.liveStreams.delete(thread.id);
        }
        const file = this.app.vault.getAbstractFileByPath(thread.filePath);
        if (!(file instanceof import_obsidian10.TFile)) return;
        await this.app.vault.process(file, (data) => {
          return deleteThreadFromContent(data, file.path, thread.id).content;
        });
        await this.indexManager.refreshFile(file);
        this.pdfController.syncAllPdfOverlays();
        if (this.activePopover?.getActiveThreadId() === thread.id) {
          this.closeActivePopover();
        }
        new import_obsidian10.Notice("\u5DF2\u5220\u9664\u6279\u6CE8\u7EBF\u7A0B\u3002");
      },
      "\u786E\u8BA4\u5220\u9664\u6279\u6CE8\u7EBF\u7A0B"
    );
    modal.open();
  }
  async triggerAgentReplyById(filePath, threadId, profileId, extraContext, allowWebTool) {
    const thread = this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ?? this.indexManager.findThreadById(threadId);
    if (!thread) {
      new import_obsidian10.Notice("\u672A\u5B9A\u4F4D\u5230\u76EE\u6807\u6279\u6CE8\u7EBF\u7A0B\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002");
      return;
    }
    await this.triggerBuiltinAgentReply(thread, profileId, extraContext, allowWebTool);
  }
  async toggleResolveById(filePath, threadId) {
    const thread = this.indexManager.getThreadsForFile(filePath).find((t) => t.id === threadId) ?? this.indexManager.findThreadById(threadId);
    if (!thread) return;
    const next = thread.status === "resolved" ? "open" : "resolved";
    await this.changeThreadStatus(thread, next);
  }
  async triggerBuiltinAgentReply(thread, profileId, extraContext, allowWebTool) {
    if (this.settings.apiProfiles.length === 0) {
      new import_obsidian10.Notice("\u5C1A\u672A\u914D\u7F6E\u5185\u7F6E\u6A21\u578B\u9884\u8BBE\uFF0C\u5DF2\u4E3A\u4F60\u6253\u5F00\u8BBE\u7F6E\uFF1B\u4E5F\u53EF\u590D\u5236\u63D0\u793A\u8BCD\u4EA4\u7ED9\u5916\u90E8 Agent\u3002");
      this.openPluginSettings();
      return;
    }
    const prev = this.liveStreams.get(thread.id);
    if (prev && (prev.status === "thinking" || prev.status === "streaming")) {
      prev.abort();
    }
    try {
      const res = await streamBuiltinAgentReply(this.app, this.settings, thread, {
        profileId,
        extraContext,
        allowVaultTool: this.settings.enableVaultSearchTool,
        allowWebTool: allowWebTool ?? this.settings.enableWebSearchTool,
        onUpdate: (liveState) => {
          this.liveStreams.set(thread.id, liveState);
          this.emitStreamChange(thread.id);
        }
      });
      const finalText = res.finalMarkdown.trim();
      if (finalText) {
        const latestThread = this.indexManager.findThreadById(thread.id) ?? thread;
        const nextReplyIdx = latestThread.replies.length;
        this.recordReplyTrace(thread.id, nextReplyIdx, {
          profileName: res.state.profileName,
          durationSec: res.state.durationSec ?? 0,
          reasoning: res.state.reasoning,
          toolSteps: res.state.toolSteps,
          sources: res.state.sources
        });
        await this.replyToThread(
          latestThread,
          finalText,
          "replied",
          this.settings.agentDisplayName || "Agent"
        );
      }
      this.liveStreams.delete(thread.id);
      this.emitStreamChange(thread.id);
    } catch (err) {
      const cur = this.liveStreams.get(thread.id);
      if (!cur || cur.status !== "error") {
        this.liveStreams.set(thread.id, {
          threadId: thread.id,
          profileName: resolveActiveProfile(this.settings, profileId)?.name ?? "Agent",
          status: "error",
          startedAt: Date.now(),
          toolSteps: [],
          reasoning: "",
          content: "",
          sources: [],
          error: err instanceof Error ? err.message : String(err),
          abort: () => {
          }
        });
      }
      this.emitStreamChange(thread.id);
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
