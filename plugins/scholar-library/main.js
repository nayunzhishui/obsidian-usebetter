/* Scholar Library & Immersive Reader v1.0.0 | Built by Antigravity */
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
  default: () => ScholarLibraryPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian7 = require("obsidian");

// src/library-store.ts
var import_obsidian = require("obsidian");

// src/citation-formatter.ts
function makeCitekey(authors, year, title, existingKeys = /* @__PURE__ */ new Set()) {
  const firstAuthor = authors[0]?.family || authors[0]?.given || "Anon";
  const authorToken = firstAuthor.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 16) || "Anon";
  const yearToken = year.match(/\d{4}/)?.[0] ?? "nd";
  const stopWords = /* @__PURE__ */ new Set(["the", "a", "an", "of", "in", "on", "for", "and", "to", "with", "from", "by"]);
  const words = title.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 0 && !stopWords.has(w.toLowerCase()));
  const titleWord = (words[0] ?? "Paper").slice(0, 14);
  const titleCap = titleWord.charAt(0).toUpperCase() + titleWord.slice(1);
  const base = `${authorToken}${yearToken}${titleCap}`.replace(/_/g, "");
  if (!existingKeys.has(base)) return base;
  for (let suffixCode = 97; suffixCode <= 122; suffixCode++) {
    const cand = `${base}${String.fromCharCode(suffixCode)}`;
    if (!existingKeys.has(cand)) return cand;
  }
  return `${base}-${Date.now().toString(36).slice(-3)}`;
}
function formatShortAuthors(authors) {
  if (!authors || authors.length === 0) return "\u672A\u77E5\u4F5C\u8005";
  const fmt = (a) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) {
      return `${a.family}${a.given}`.trim();
    }
    return a.family || a.given;
  };
  if (authors.length === 1) return fmt(authors[0]);
  if (authors.length === 2) return `${fmt(authors[0])} & ${fmt(authors[1])}`;
  return `${fmt(authors[0])} et al.`;
}
function formatApaAuthor(a) {
  const isCjk = /[\u4e00-\u9fff]/.test(a.family + a.given);
  if (isCjk) return `${a.family}${a.given}`.trim();
  if (!a.given) return a.family;
  const initials = a.given.split(/[\s-]+/).filter(Boolean).map((p) => `${p[0].toUpperCase()}.`).join(" ");
  return `${a.family}, ${initials}`;
}
function formatApa7(item) {
  const list = item.authors.map(formatApaAuthor);
  let authorStr = "Unknown Author";
  if (list.length === 1) {
    authorStr = list[0];
  } else if (list.length === 2) {
    authorStr = `${list[0]}, & ${list[1]}`;
  } else if (list.length <= 20) {
    authorStr = `${list.slice(0, -1).join(", ")}, & ${list[list.length - 1]}`;
  } else if (list.length > 20) {
    authorStr = `${list.slice(0, 19).join(", ")}, ... ${list[list.length - 1]}`;
  }
  const yearStr = item.year ? `(${item.year}).` : "(n.d.).";
  const titleStr = `${item.title.replace(/\.$/, "")}.`;
  let venue = "";
  if (item.journal) {
    venue = `*${item.journal}*`;
    if (item.volume) {
      venue += `, *${item.volume}*`;
      if (item.issue) venue += `(${item.issue})`;
    }
    if (item.pages) venue += `, ${item.pages}`;
    venue += ".";
  }
  const doiStr = item.doi ? ` https://doi.org/${item.doi.replace(/^https?:\/\/doi\.org\//i, "")}` : item.url ? ` ${item.url}` : "";
  return `${authorStr} ${yearStr} ${titleStr}${venue ? ` ${venue}` : ""}${doiStr}`.trim();
}
function formatGbt7714(item) {
  const fmtOne = (a) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) {
      return `${a.family}${a.given}`.trim();
    }
    const initials = a.given ? " " + a.given.split(/[\s-]+/).filter(Boolean).map((p) => p[0].toUpperCase()).join(" ") : "";
    return `${a.family.toUpperCase()}${initials}`.trim();
  };
  const isCjk = /[\u4e00-\u9fff]/.test(item.title + item.journal);
  const etAl = isCjk ? "\u7B49" : "et al";
  const authorsStr = item.authors.length === 0 ? "\u4F5A\u540D" : item.authors.length <= 3 ? item.authors.map(fmtOne).join(", ") : `${item.authors.slice(0, 3).map(fmtOne).join(", ")}, ${etAl}`;
  const typeCode = item.itemType === "book" ? "M" : item.itemType === "conferencePaper" ? "C" : item.itemType === "thesis" ? "D" : item.itemType === "report" ? "R" : "J";
  const volIssue = item.volume ? `${item.volume}${item.issue ? `(${item.issue})` : ""}` : item.issue ? `(${item.issue})` : "";
  const pages = item.pages ? `: ${item.pages}` : "";
  const venue = item.journal ? `${item.journal}, ${item.year || "n.d."}${volIssue ? `, ${volIssue}` : ""}${pages}.` : `${item.year || "n.d."}.`;
  const doi = item.doi ? ` DOI: ${item.doi.replace(/^https?:\/\/doi\.org\//i, "")}.` : "";
  return `${authorsStr}. ${item.title}[${typeCode}]. ${venue}${doi}`.trim();
}
function formatIeee(item) {
  const fmtOne = (a) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) return `${a.family}${a.given}`.trim();
    const initials = a.given ? a.given.split(/[\s-]+/).filter(Boolean).map((p) => `${p[0].toUpperCase()}.`).join(" ") + " " : "";
    return `${initials}${a.family}`.trim();
  };
  const authors = item.authors.length === 0 ? "Unknown" : item.authors.length > 6 ? `${fmtOne(item.authors[0])} et al.` : item.authors.map(fmtOne).join(", ");
  const parts = [`${authors}, "${item.title},"`];
  if (item.journal) parts.push(`*${item.journal}*,`);
  if (item.volume) parts.push(`vol. ${item.volume},`);
  if (item.issue) parts.push(`no. ${item.issue},`);
  if (item.pages) parts.push(`pp. ${item.pages},`);
  if (item.year) parts.push(`${item.year}.`);
  if (item.doi) parts.push(`doi: ${item.doi.replace(/^https?:\/\/doi\.org\//i, "")}.`);
  return parts.join(" ");
}
function formatBibTeX(item) {
  const entryType = item.itemType === "conferencePaper" ? "inproceedings" : item.itemType === "book" ? "book" : item.itemType === "thesis" ? "phdthesis" : item.itemType === "preprint" ? "misc" : "article";
  const authorsBib = item.authors.map((a) => a.given ? `${a.family}, ${a.given}` : a.family).join(" and ");
  const fields = [
    ["title", item.title],
    ["author", authorsBib || void 0],
    [entryType === "inproceedings" ? "booktitle" : "journal", item.journal || void 0],
    ["year", item.year || void 0],
    ["volume", item.volume],
    ["number", item.issue],
    ["pages", item.pages],
    ["doi", item.doi],
    ["url", item.url],
    ["abstract", item.abstract],
    ["keywords", item.keywords.length > 0 ? item.keywords.join(", ") : void 0]
  ];
  const body = fields.filter(([, v]) => !!v && v.trim().length > 0).map(([k, v]) => `  ${k} = {${v.replace(/[{}]/g, "")}}`).join(",\n");
  return `@${entryType}{${item.citekey},
${body}
}`;
}
function formatCitation(item, style) {
  switch (style) {
    case "gbt7714":
      return formatGbt7714(item);
    case "ieee":
      return formatIeee(item);
    case "bibtex":
      return formatBibTeX(item);
    case "apa7":
    default:
      return formatApa7(item);
  }
}
function extractCitedKeysFromMarkdown(markdown) {
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const re = /\[[^\]]*@([A-Za-z\u4e00-\u9fff0-9-]+)[^\]]*\]/g;
  let m;
  while ((m = re.exec(markdown)) !== null) {
    const innerRe = /@([A-Za-z\u4e00-\u9fff0-9-]+)/g;
    let im;
    while ((im = innerRe.exec(m[0])) !== null) {
      const k = im[1];
      if (!seen.has(k)) {
        seen.add(k);
        found.push(k);
      }
    }
  }
  return found;
}

// src/journal-ranks.ts
var http = __toESM(require("node:http"));
var https = __toESM(require("node:https"));
function normalizeJournalKey(name) {
  return name.toLowerCase().replace(/&amp;/g, "and").replace(/&/g, " and ").replace(/^the\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
var BUILTIN_DATE = "2026-01";
function mk(casMajor, casTop, jcr, impactFactor, extra) {
  return {
    casMajor,
    casTop,
    jcr,
    impactFactor,
    ...extra,
    source: "builtin",
    updatedAt: BUILTIN_DATE
  };
}
var BUILTIN_JOURNAL_ENTRIES = [
  // Multidisciplinary
  [["nature"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "50.5")],
  [["science"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "44.7")],
  [["proceedings of the national academy of sciences", "pnas"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "9.4")],
  [["nature communications"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "14.7")],
  [["science advances"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "11.7")],
  [["nature human behaviour", "nature human behavior"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "21.4")],
  [["nature reviews psychology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "16.8")],
  [["nature neuroscience"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "21.2")],
  [["trends in cognitive sciences"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "16.7")],
  [["annual review of psychology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "24.8")],
  [["annual review of clinical psychology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "15.8")],
  // Psychology & Clinical Psychology
  [["psychological bulletin"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "17.3")],
  [["psychological review"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "7.0")],
  [["american psychologist"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "12.3")],
  [["perspectives on psychological science"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "8.2")],
  [["psychological science"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.8")],
  [["clinical psychology review"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "13.7")],
  [["clinical psychological science"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.8")],
  [["journal of personality and social psychology", "jpsp"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "6.4")],
  [["personality and social psychology review"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "10.1")],
  [["journal of consulting and clinical psychology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.5")],
  [["journal of psychopathology and clinical science", "journal of abnormal psychology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "5.3")],
  [["development and psychopathology"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.0")],
  [["child development"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "3.9")],
  [["developmental psychology"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.4")],
  [["journal of child psychology and psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "6.5")],
  [["journal of the american academy of child and adolescent psychiatry", "jaacap"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "9.2")],
  [["european child and adolescent psychiatry"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "6.0")],
  [["journal of youth and adolescence"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "3.7")],
  [["journal of family psychology"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "2.6")],
  [["parenting science and practice", "parenting"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "1.9")],
  [["personality disorders theory research and treatment"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.2")],
  [["journal of personality disorders"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.3")],
  [["journal of personality"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.4")],
  [["journal of personality assessment"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.0")],
  [["assessment"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.6")],
  [["psychological assessment"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.5")],
  [["emotion"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.3")],
  [["behaviour research and therapy"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.2")],
  [["journal of affective disorders"], mk("\u4E2D\u79D1\u96622\u533A", true, "Q1", "4.9")],
  [["journal of behavior therapy and experimental psychiatry"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.5")],
  [["cognitive therapy and research"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.3")],
  [["journal of research in personality"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.6")],
  [["personality and individual differences"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q1", "3.5")],
  [["frontiers in psychology"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.6")],
  [["plos one"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q1", "2.9")],
  [["scientific reports"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.8")],
  // Psychiatry & Neuroscience
  [["world psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "60.5")],
  [["lancet psychiatry", "the lancet psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "30.8")],
  [["jama psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "22.5")],
  [["american journal of psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "15.1")],
  [["molecular psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "9.6")],
  [["biological psychiatry"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "9.6")],
  [["psychological medicine"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "5.9")],
  [["psychotherapy and psychosomatics"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "16.3")],
  // Quantitative Psychology, Psychometrics & Statistics
  [["psychological methods"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "9.0")],
  [["structural equation modeling", "structural equation modeling a multidisciplinary journal"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "4.9")],
  [["multivariate behavioral research"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "3.4")],
  [["behavior research methods"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "4.6")],
  [["psychometrika"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "2.8")],
  [["british journal of mathematical and statistical psychology"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "2.6")],
  [["advances in methods and practices in psychological science", "ampps"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "11.5")],
  [["annals of statistics"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "3.7")],
  [["journal of the american statistical association", "jasa"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "3.4")],
  [["biometrika"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "2.7")],
  [["journal of the royal statistical society series b"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "5.8")],
  [["journal of statistical software"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "6.0")],
  // Machine Learning, AI & Computer Science
  [["journal of machine learning research", "jmlr"], mk("\u4E2D\u79D1\u96622\u533A", false, "Q1", "4.3", { ccf: "CCF-A" })],
  [["ieee transactions on pattern analysis and machine intelligence", "tpami"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "20.8", { ccf: "CCF-A" })],
  [["artificial intelligence"], mk("\u4E2D\u79D1\u96621\u533A", true, "Q1", "5.1", { ccf: "CCF-A" })],
  [["neural computation"], mk("\u4E2D\u79D1\u96623\u533A", false, "Q2", "2.2", { ccf: "CCF-B" })],
  [["advances in neural information processing systems", "neurips"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["international conference on machine learning", "icml"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["international conference on learning representations", "iclr"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["annual meeting of the association for computational linguistics", "acl"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["conference on empirical methods in natural language processing", "emnlp"], mk(void 0, false, void 0, void 0, { ccf: "CCF-B" })],
  [["ieee cvf conference on computer vision and pattern recognition", "cvpr"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["aaai conference on artificial intelligence", "aaai"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  [["international joint conference on artificial intelligence", "ijcai"], mk(void 0, true, void 0, void 0, { ccf: "CCF-A" })],
  // Chinese Core Journals (CSSCI / 北大核心 / CSCD)
  [["\u5FC3\u7406\u5B66\u62A5", "acta psychologica sinica"], mk("CSSCI\u9876\u520A", true, void 0, void 0, { cssci: true, pkuCore: true, cscd: true })],
  [["\u5FC3\u7406\u79D1\u5B66\u8FDB\u5C55", "advances in psychological science"], mk("CSSCI\u6743\u5A01", true, void 0, void 0, { cssci: true, pkuCore: true, cscd: true })],
  [["\u5FC3\u7406\u53D1\u5C55\u4E0E\u6559\u80B2", "psychological development and education"], mk("CSSCI", false, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u5FC3\u7406\u79D1\u5B66", "journal of psychological science"], mk("CSSCI", false, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u4E2D\u56FD\u4E34\u5E8A\u5FC3\u7406\u5B66\u6742\u5FD7", "chinese journal of clinical psychology"], mk("CSSCI", false, void 0, void 0, { cssci: true, pkuCore: true, cscd: true })],
  [["\u4E2D\u56FD\u5FC3\u7406\u536B\u751F\u6742\u5FD7", "chinese mental health journal"], mk("CSCD\u6838\u5FC3", false, void 0, void 0, { pkuCore: true, cscd: true })],
  [["\u5E94\u7528\u5FC3\u7406\u5B66"], mk("CSSCI\u6269\u5C55", false, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u5FC3\u7406\u5B66\u63A2\u65B0"], mk("CSSCI", false, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u5FC3\u7406\u4E0E\u884C\u4E3A\u7814\u7A76"], mk("CSSCI", false, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u793E\u4F1A\u5B66\u7814\u7A76"], mk("CSSCI\u9876\u520A", true, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u6559\u80B2\u7814\u7A76"], mk("CSSCI\u9876\u520A", true, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u7BA1\u7406\u4E16\u754C"], mk("CSSCI\u9876\u520A", true, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u7EDF\u8BA1\u7814\u7A76"], mk("CSSCI\u9876\u520A", true, void 0, void 0, { cssci: true, pkuCore: true })],
  [["\u8BA1\u7B97\u673A\u5B66\u62A5"], mk("\u4E2D\u6587\u9876\u520A", true, void 0, void 0, { pkuCore: true, cscd: true, ccf: "CCF-T1" })],
  [["\u8F6F\u4EF6\u5B66\u62A5"], mk("\u4E2D\u6587\u9876\u520A", true, void 0, void 0, { pkuCore: true, cscd: true, ccf: "CCF-T1" })],
  [["\u81EA\u52A8\u5316\u5B66\u62A5"], mk("\u4E2D\u6587\u9876\u520A", true, void 0, void 0, { pkuCore: true, cscd: true, ccf: "CCF-T1" })]
];
var BUILTIN_MAP = (() => {
  const m = /* @__PURE__ */ new Map();
  for (const [names, info] of BUILTIN_JOURNAL_ENTRIES) {
    for (const n of names) {
      m.set(normalizeJournalKey(n), info);
    }
  }
  return m;
})();
function lookupOfflineJournalRank(journalName, customMap = {}) {
  const key = normalizeJournalKey(journalName);
  if (!key) return void 0;
  if (customMap[key]) return customMap[key];
  if (BUILTIN_MAP.has(key)) return BUILTIN_MAP.get(key);
  for (const [k, info] of BUILTIN_MAP.entries()) {
    if (k.length >= 4 && (key === k || key.includes(` ${k} `) || key.startsWith(`${k} `) || key.endsWith(` ${k}`))) {
      return info;
    }
  }
  return void 0;
}
function parseCustomJournalRanks(rawText) {
  const trimmed = rawText.trim();
  const out = {};
  const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  if (!trimmed) return out;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : Object.entries(parsed).map(([k, v]) => ({
      journal: k,
      ...typeof v === "object" && v ? v : {}
    }));
    for (const row of list) {
      const name = String(row.journal ?? row.name ?? row.publicationName ?? "").trim();
      const key = normalizeJournalKey(name);
      if (!key) continue;
      out[key] = {
        casMajor: row.casMajor ? String(row.casMajor) : row.cas ? String(row.cas) : void 0,
        casTop: Boolean(row.casTop ?? row.top),
        jcr: row.jcr ? String(row.jcr) : void 0,
        impactFactor: row.impactFactor ? String(row.impactFactor) : row.if ? String(row.if) : void 0,
        cssci: Boolean(row.cssci),
        pkuCore: Boolean(row.pkuCore ?? row.pku),
        cscd: Boolean(row.cscd),
        ccf: row.ccf ? String(row.ccf) : void 0,
        source: "custom",
        updatedAt: now
      };
    }
    return out;
  }
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return out;
  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idxOf = (...aliases) => headers.findIndex((h) => aliases.includes(h));
  const iJournal = idxOf("journal", "name", "\u671F\u520A", "\u671F\u520A\u540D");
  if (iJournal < 0) return out;
  const iCas = idxOf("casmajor", "cas", "\u4E2D\u79D1\u9662", "\u4E2D\u79D1\u9662\u5206\u533A");
  const iTop = idxOf("castop", "top");
  const iJcr = idxOf("jcr", "jcr\u5206\u533A");
  const iIf = idxOf("impactfactor", "if", "\u5F71\u54CD\u56E0\u5B50");
  const iCssci = idxOf("cssci");
  const iPku = idxOf("pkucore", "pku", "\u5317\u5927\u6838\u5FC3");
  const iCscd = idxOf("cscd");
  const iCcf = idxOf("ccf");
  const truthy = (v) => !!v && /^(1|true|yes|y|是)$/i.test(v.trim());
  for (let r = 1; r < lines.length; r++) {
    const cols = splitCsvLine(lines[r]);
    const name = (cols[iJournal] ?? "").trim();
    const key = normalizeJournalKey(name);
    if (!key) continue;
    out[key] = {
      casMajor: iCas >= 0 && cols[iCas]?.trim() ? cols[iCas].trim() : void 0,
      casTop: iTop >= 0 ? truthy(cols[iTop]) : false,
      jcr: iJcr >= 0 && cols[iJcr]?.trim() ? cols[iJcr].trim() : void 0,
      impactFactor: iIf >= 0 && cols[iIf]?.trim() ? cols[iIf].trim() : void 0,
      cssci: iCssci >= 0 ? truthy(cols[iCssci]) : false,
      pkuCore: iPku >= 0 ? truthy(cols[iPku]) : false,
      cscd: iCscd >= 0 ? truthy(cols[iCscd]) : false,
      ccf: iCcf >= 0 && cols[iCcf]?.trim() ? cols[iCcf].trim() : void 0,
      source: "custom",
      updatedAt: now
    };
  }
  return out;
}
function splitCsvLine(line) {
  const res = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      res.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  res.push(cur);
  return res;
}
function simpleHttpsGet(urlStr, timeoutMs = 1e4) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const fn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else if (val) resolve(val);
    };
    const req = fn(
      url,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "Obsidian-Scholar-Library/1.0 (mailto:scholar-library@users.noreply.github.com)"
        }
      },
      (res) => {
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on(
          "end",
          () => finish(void 0, { status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") })
        );
        res.on("error", (e) => finish(e));
      }
    );
    req.on("error", (e) => finish(e));
    const timer = setTimeout(() => {
      req.destroy();
      finish(new Error("Journal rank request timeout"));
    }, timeoutMs);
    req.end();
  });
}
async function fetchEasyScholarRank(journalName, secretKey) {
  const key = secretKey.trim();
  const cleanName = journalName.trim();
  if (!key || !cleanName) return null;
  const url = `https://www.easyscholar.cc/open/getPublicationRank?secretKey=${encodeURIComponent(
    key
  )}&publicationName=${encodeURIComponent(cleanName)}`;
  const res = await simpleHttpsGet(url, 12e3);
  if (res.status < 200 || res.status >= 300) return null;
  const json = JSON.parse(res.text);
  const all = json?.data?.officialRank?.all ?? json?.data?.officialRank?.select;
  if (!all || Object.keys(all).length === 0) return null;
  const casRaw = all.sciUp ?? all.sciBase ?? all.sciUpSmall ?? "";
  const casTop = Boolean(all.sciUpTop && all.sciUpTop !== "\u5426") || /top/i.test(casRaw);
  const jcr = all.sci ?? all.ssci ?? all.jcr ?? void 0;
  const impactFactor = all.sciif ?? all.ssciif ?? void 0;
  const cssci = Boolean(all.cssci);
  const pkuCore = Boolean(all.pku);
  const cscd = Boolean(all.cscd);
  const ccf = all.ccf ? all.ccf.startsWith("CCF") ? all.ccf : `CCF-${all.ccf}` : void 0;
  return {
    casMajor: casRaw || void 0,
    casTop,
    jcr: jcr ? String(jcr) : void 0,
    impactFactor: impactFactor ? String(impactFactor) : void 0,
    cssci,
    pkuCore,
    cscd,
    ccf,
    source: "easyscholar",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
  };
}
async function fetchOpenAlexJournalMetrics(journalName) {
  const clean = journalName.trim();
  if (!clean || clean.length < 3) return null;
  const url = `https://api.openalex.org/sources?search=${encodeURIComponent(clean)}&per-page=3`;
  const res = await simpleHttpsGet(url, 1e4);
  if (res.status < 200 || res.status >= 300) return null;
  const json = JSON.parse(res.text);
  const results = json.results ?? [];
  if (results.length === 0) return null;
  const normTarget = normalizeJournalKey(clean);
  const best = results.find((r) => normalizeJournalKey(r.display_name ?? "") === normTarget) ?? results[0];
  const stats = best.summary_stats;
  if (!stats) return null;
  const cited2y = typeof stats["2yr_mean_citedness"] === "number" ? Number(stats["2yr_mean_citedness"].toFixed(2)) : void 0;
  const hIdx = typeof stats.h_index === "number" ? stats.h_index : void 0;
  if (cited2y === void 0 && hIdx === void 0) return null;
  return {
    openAlexCitedness: cited2y,
    hIndex: hIdx,
    source: "openalex",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
  };
}
async function resolveJournalRank(journalName, opts) {
  const key = normalizeJournalKey(journalName);
  if (!key) return void 0;
  if (!opts.forceRefresh && opts.cache[key]) {
    return opts.cache[key];
  }
  if (opts.customMap[key]) {
    opts.cache[key] = opts.customMap[key];
    return opts.customMap[key];
  }
  if (opts.easyScholarSecretKey.trim()) {
    try {
      const online = await fetchEasyScholarRank(journalName, opts.easyScholarSecretKey);
      if (online) {
        opts.cache[key] = online;
        return online;
      }
    } catch {
    }
  }
  const offline = lookupOfflineJournalRank(journalName, opts.customMap);
  if (offline) {
    opts.cache[key] = offline;
    return offline;
  }
  if (opts.enableOpenAlexFallback) {
    try {
      const oa = await fetchOpenAlexJournalMetrics(journalName);
      if (oa) {
        opts.cache[key] = oa;
        return oa;
      }
    } catch {
    }
  }
  return void 0;
}
function formatJournalRankBadges(rank) {
  if (!rank) return [];
  const badges = [];
  if (rank.casMajor) {
    const isTop = rank.casTop || /1区|顶刊/.test(rank.casMajor);
    badges.push({
      label: rank.casTop && !/top/i.test(rank.casMajor) ? `${rank.casMajor} Top` : rank.casMajor,
      tone: isTop ? "gold" : "blue"
    });
  }
  if (rank.jcr) {
    badges.push({
      label: rank.jcr.startsWith("Q") ? `JCR ${rank.jcr}` : rank.jcr,
      tone: /Q1/i.test(rank.jcr) ? "teal" : "neutral"
    });
  }
  if (rank.impactFactor) {
    badges.push({ label: `IF ${rank.impactFactor}`, tone: "purple" });
  }
  if (rank.ccf) {
    badges.push({ label: rank.ccf, tone: /A|T1/i.test(rank.ccf) ? "gold" : "blue" });
  }
  if (rank.cssci && !rank.casMajor?.includes("CSSCI")) {
    badges.push({ label: "CSSCI", tone: "gold" });
  }
  if (rank.pkuCore) {
    badges.push({ label: "\u5317\u5927\u6838\u5FC3", tone: "teal" });
  }
  if (rank.cscd) {
    badges.push({ label: "CSCD", tone: "blue" });
  }
  if (badges.length === 0 && rank.openAlexCitedness !== void 0) {
    badges.push({ label: `2Y\u88AB\u5F15 ${rank.openAlexCitedness}`, tone: "neutral" });
  }
  if (badges.length === 0 && rank.hIndex !== void 0) {
    badges.push({ label: `H-${rank.hIndex}`, tone: "neutral" });
  }
  return badges;
}

// src/types.ts
var READING_STATUS_LABELS = {
  unread: "\u672A\u8BFB",
  skimming: "\u6CDB\u8BFB",
  reading: "\u5728\u8BFB",
  deep: "\u7CBE\u8BFB",
  synthesized: "\u5DF2\u5165\u5361"
};
var CITATION_STYLE_LABELS = {
  apa7: "APA 7th",
  gbt7714: "GB/T 7714",
  ieee: "IEEE",
  bibtex: "BibTeX"
};
var DEFAULT_GLOSSARY = [
  { source: "RI-CLPM", target: "\u968F\u673A\u622A\u8DDD\u4EA4\u53C9\u6EDE\u540E\u9762\u677F\u6A21\u578B\uFF08RI-CLPM\uFF09" },
  { source: "structural equation modeling", target: "\u7ED3\u6784\u65B9\u7A0B\u6A21\u578B\uFF08SEM\uFF09" },
  { source: "measurement invariance", target: "\u6D4B\u91CF\u4E0D\u53D8\u6027" },
  { source: "effect size", target: "\u6548\u5E94\u91CF" },
  { source: "confounder", target: "\u6DF7\u6742\u53D8\u91CF" },
  { source: "collider", target: "\u78B0\u649E\u8282\u70B9\uFF08Collider\uFF09" }
];
var DEFAULT_SCHOLAR_SETTINGS = {
  notesFolder: "\u6587\u732E\u7CBE\u8BFB\u5E93",
  pdfArchiveFolder: "\u6587\u732E\u7CBE\u8BFB\u5E93/PDF\u539F\u6587",
  autoRenamePdf: false,
  noteTemplatePath: "\u6A21\u677F\u4E0E\u89C4\u8303/\u6A21\u677F \u8BBA\u6587\u7CBE\u8BFB\u8BC1\u636E\u5361.md",
  autoCreateNoteOnImport: false,
  useVaultContractFrontmatter: true,
  easyScholarSecretKey: "",
  enableOpenAlexFallback: true,
  zoteroLocalApiUrl: "http://127.0.0.1:23119",
  translationTrigger: "button",
  targetLanguage: "\u7B80\u4F53\u4E2D\u6587",
  useSharedCollabApi: true,
  localApiProfiles: [],
  activeLocalProfileId: "",
  rememberApiKey: false,
  glossary: [...DEFAULT_GLOSSARY],
  defaultCitationStyle: "apa7",
  visibleColumns: ["title", "authors", "year", "journal", "rank", "status", "progress", "rating"]
};
var EMPTY_LIBRARY_DB = {
  version: 1,
  items: [],
  collections: [
    { id: "col-inbox", name: "\u5F85\u7CBE\u8BFB\u961F\u5217", parentId: null, color: "#d97706" },
    { id: "col-core", name: "\u6838\u5FC3\u65B9\u6CD5\u4E0E\u7EFC\u8FF0", parentId: null, color: "#2563eb" }
  ],
  journalRankCache: {},
  customJournalRanks: {},
  bilingualPageCache: {},
  aiBreakdownCache: {}
};

// src/library-store.ts
var ScholarLibraryStore = class {
  app;
  pluginDir;
  getSettings;
  db = structuredClone(EMPTY_LIBRARY_DB);
  listeners = /* @__PURE__ */ new Set();
  saveTimer = null;
  constructor(app, pluginDir, getSettings) {
    this.app = app;
    this.pluginDir = pluginDir;
    this.getSettings = getSettings;
  }
  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  emit() {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.error("[scholar-library] listener error:", err);
      }
    }
  }
  get dbPath() {
    return (0, import_obsidian.normalizePath)(`${this.pluginDir}/library-db.json`);
  }
  async load() {
    try {
      const adapter = this.app.vault.adapter;
      if (await adapter.exists(this.dbPath)) {
        const raw = await adapter.read(this.dbPath);
        const parsed = JSON.parse(raw);
        this.db = {
          version: parsed.version ?? 1,
          items: Array.isArray(parsed.items) ? parsed.items : [],
          collections: Array.isArray(parsed.collections) && parsed.collections.length > 0 ? parsed.collections : structuredClone(EMPTY_LIBRARY_DB.collections),
          journalRankCache: parsed.journalRankCache ?? {},
          customJournalRanks: parsed.customJournalRanks ?? {},
          bilingualPageCache: parsed.bilingualPageCache ?? {},
          aiBreakdownCache: parsed.aiBreakdownCache ?? {}
        };
      }
    } catch (err) {
      console.warn("[scholar-library] failed loading library-db.json, using empty db:", err);
      this.db = structuredClone(EMPTY_LIBRARY_DB);
    }
  }
  scheduleSave() {
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.saveNow();
    }, 350);
  }
  async saveNow() {
    try {
      await this.app.vault.adapter.write(this.dbPath, JSON.stringify(this.db, null, 2));
    } catch (err) {
      console.error("[scholar-library] failed saving library-db.json:", err);
    }
  }
  getDatabase() {
    return this.db;
  }
  getAllItems() {
    return this.db.items;
  }
  getCollections() {
    return this.db.collections;
  }
  getItemById(id) {
    return this.db.items.find((i) => i.id === id);
  }
  getItemByCitekey(citekey) {
    return this.db.items.find((i) => i.citekey.toLowerCase() === citekey.toLowerCase());
  }
  findItemByPdfPath(pdfPath) {
    const norm = pdfPath.replace(/\\/g, "/");
    const base = norm.split("/").pop() ?? norm;
    return this.db.items.find((i) => i.pdfPath?.replace(/\\/g, "/") === norm) ?? this.db.items.find((i) => i.pdfPath?.replace(/\\/g, "/").endsWith(`/${base}`));
  }
  findItemByNotePath(notePath) {
    const norm = notePath.replace(/\\/g, "/");
    return this.db.items.find((i) => i.notePath?.replace(/\\/g, "/") === norm);
  }
  addCollection(name, parentId = null, color = "#2563eb") {
    const clean = name.trim();
    const existing = this.db.collections.find(
      (c) => c.name === clean && c.parentId === parentId
    );
    if (existing) return existing;
    const node = {
      id: `col-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      parentId,
      color
    };
    this.db.collections.push(node);
    this.emit();
    this.scheduleSave();
    return node;
  }
  deleteCollection(colId) {
    this.db.collections = this.db.collections.filter((c) => c.id !== colId && c.parentId !== colId);
    for (const item of this.db.items) {
      item.collections = item.collections.filter((id) => id !== colId);
    }
    this.emit();
    this.scheduleSave();
  }
  mergeCollections(incoming) {
    for (const col of incoming) {
      if (!this.db.collections.some((c) => c.id === col.id || c.name === col.name)) {
        this.db.collections.push(col);
      }
    }
    this.emit();
    this.scheduleSave();
  }
  async addOrUpdateImportedEntry(raw, extraCollectionId) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const cleanDoi = raw.doi?.trim().toLowerCase();
    const cleanTitle = raw.title.trim().toLowerCase();
    const existing = this.db.items.find(
      (it) => cleanDoi && it.doi?.toLowerCase() === cleanDoi || raw.arxivId && it.arxivId === raw.arxivId || raw.zoteroKey && it.zoteroKey === raw.zoteroKey || it.title.trim().toLowerCase() === cleanTitle
    );
    const collectionIds = [];
    if (extraCollectionId) collectionIds.push(extraCollectionId);
    if (raw.collectionNames) {
      for (const name of raw.collectionNames) {
        const col = this.addCollection(name);
        if (!collectionIds.includes(col.id)) collectionIds.push(col.id);
      }
    }
    if (existing) {
      if (!existing.abstract && raw.abstract) existing.abstract = raw.abstract;
      if (!existing.journal && raw.journal) existing.journal = raw.journal;
      if (!existing.doi && raw.doi) existing.doi = raw.doi;
      if (!existing.pdfPath && raw.pdfPath) existing.pdfPath = raw.pdfPath;
      for (const cid of collectionIds) {
        if (!existing.collections.includes(cid)) existing.collections.push(cid);
      }
      if (raw.tags) {
        for (const tg of raw.tags) {
          if (!existing.tags.includes(tg)) existing.tags.push(tg);
        }
      }
      existing.dateModified = now;
      if (!existing.journalRank && existing.journal) {
        existing.journalRank = await this.lookupRankForJournal(existing.journal);
      }
      this.emit();
      this.scheduleSave();
      return { item: existing, created: false };
    }
    const existingKeys = new Set(this.db.items.map((x) => x.citekey));
    const citekey = raw.citekey && !existingKeys.has(raw.citekey) ? raw.citekey.replace(/_/g, "-") : makeCitekey(raw.authors, raw.year, raw.title, existingKeys);
    const rank = raw.journal ? await this.lookupRankForJournal(raw.journal) : void 0;
    const item = {
      id: `lit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      citekey,
      itemType: raw.itemType,
      title: raw.title.trim(),
      titleZh: raw.titleZh,
      authors: raw.authors,
      year: raw.year.trim(),
      journal: raw.journal.trim(),
      volume: raw.volume,
      issue: raw.issue,
      pages: raw.pages,
      doi: raw.doi,
      arxivId: raw.arxivId,
      pmid: raw.pmid,
      isbn: raw.isbn,
      url: raw.url,
      abstract: raw.abstract,
      keywords: raw.keywords ?? [],
      collections: collectionIds,
      tags: raw.tags ?? [],
      status: "unread",
      rating: 0,
      starred: false,
      pdfPath: raw.pdfPath,
      readingProgress: 0,
      lastPage: 1,
      totalPages: 0,
      readingSeconds: 0,
      journalRank: rank,
      zoteroKey: raw.zoteroKey,
      dateAdded: now,
      dateModified: now
    };
    this.db.items.unshift(item);
    const settings = this.getSettings();
    if (settings.autoCreateNoteOnImport) {
      await this.ensureLiteratureNote(item);
    }
    this.emit();
    this.scheduleSave();
    return { item, created: true };
  }
  updateItem(id, patch) {
    const item = this.getItemById(id);
    if (!item) return null;
    Object.assign(item, patch, { dateModified: (/* @__PURE__ */ new Date()).toISOString() });
    this.emit();
    this.scheduleSave();
    return item;
  }
  deleteItems(ids) {
    const set = new Set(ids);
    this.db.items = this.db.items.filter((i) => !set.has(i.id));
    this.emit();
    this.scheduleSave();
  }
  recordPdfReadingTick(pdfPath, currentPage, totalPages, addSeconds) {
    const item = this.findItemByPdfPath(pdfPath);
    if (!item) return;
    item.lastPage = Math.max(1, currentPage);
    if (totalPages > 0) {
      item.totalPages = totalPages;
      item.readingProgress = Math.min(100, Math.round(currentPage / totalPages * 100));
    }
    item.readingSeconds = (item.readingSeconds || 0) + addSeconds;
    if (item.status === "unread" && currentPage >= 1) {
      item.status = "reading";
    }
    item.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    this.scheduleSave();
    this.emit();
  }
  async lookupRankForJournal(journalName, forceRefresh = false) {
    const settings = this.getSettings();
    const res = await resolveJournalRank(journalName, {
      customMap: this.db.customJournalRanks,
      cache: this.db.journalRankCache,
      easyScholarSecretKey: settings.easyScholarSecretKey,
      enableOpenAlexFallback: settings.enableOpenAlexFallback,
      forceRefresh
    });
    if (res) {
      this.scheduleSave();
    }
    return res;
  }
  importCustomRanks(map) {
    let count = 0;
    for (const [k, v] of Object.entries(map)) {
      this.db.customJournalRanks[k] = v;
      this.db.journalRankCache[k] = v;
      count++;
    }
    for (const item of this.db.items) {
      const key = normalizeJournalKey(item.journal);
      if (key && this.db.customJournalRanks[key]) {
        item.journalRank = this.db.customJournalRanks[key];
      }
    }
    this.emit();
    this.scheduleSave();
    return count;
  }
  getBilingualCache(pdfPath, page) {
    return this.db.bilingualPageCache[`${pdfPath}#p${page}`];
  }
  setBilingualCache(pdfPath, page, paragraphs) {
    this.db.bilingualPageCache[`${pdfPath}#p${page}`] = {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      paragraphs
    };
    this.scheduleSave();
  }
  getAiBreakdownCache(key) {
    return this.db.aiBreakdownCache[key];
  }
  setAiBreakdownCache(key, markdown) {
    this.db.aiBreakdownCache[key] = {
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      markdown
    };
    this.scheduleSave();
  }
  /**
   * Auto-rename & archive an existing vault PDF file using zero-underscore naming.
   */
  async archivePdfIfEnabled(item) {
    const settings = this.getSettings();
    if (!item.pdfPath || !settings.autoRenamePdf) return item.pdfPath;
    const file = this.app.vault.getAbstractFileByPath(item.pdfPath);
    if (!(file instanceof import_obsidian.TFile)) return item.pdfPath;
    const folder = (settings.pdfArchiveFolder.trim() || "\u6587\u732E\u7CBE\u8BFB\u5E93/PDF\u539F\u6587").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/_/g, "-");
    const firstAuthor = (item.authors[0]?.family || "Anon").replace(/[\\/:*?"<>|_]/g, "");
    const year = item.year || "nd";
    const shortTitle = item.title.replace(/[\\/:*?"<>|_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 42);
    const targetPath = (0, import_obsidian.normalizePath)(`${folder}/${year}-${firstAuthor}-${shortTitle}.pdf`);
    if (targetPath === file.path) return file.path;
    await this.ensureParentFolder(targetPath);
    if (!this.app.vault.getAbstractFileByPath(targetPath)) {
      await this.app.fileManager.renameFile(file, targetPath);
      item.pdfPath = targetPath;
      this.scheduleSave();
      this.emit();
      return targetPath;
    }
    return file.path;
  }
  /**
   * Create (or open existing) Markdown Literature Note aligned with the user's custom template
   * (e.g. 模板与规范/模板 论文精读证据卡.md) and vault YAML contract.
   */
  async ensureLiteratureNote(item) {
    if (item.notePath) {
      const existing = this.app.vault.getAbstractFileByPath(item.notePath);
      if (existing instanceof import_obsidian.TFile) return existing;
    }
    const settings = this.getSettings();
    const folder = (settings.notesFolder.trim() || "\u6587\u732E\u7CBE\u8BFB\u5E93").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/_/g, "-");
    const safeAuthor = formatShortAuthors(item.authors).replace(/[\\/:*?"<>|_&]/g, " ").replace(/\s+/g, " ").trim().slice(0, 20);
    const safeTitle = (item.titleZh || item.title).replace(/[\\/:*?"<>|_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 42);
    const noteName = `${safeAuthor || "\u6587\u732E"} ${item.year || "nd"} ${safeTitle}`.replace(/_/g, "-").trim();
    const targetPath = (0, import_obsidian.normalizePath)(`${folder}/${noteName}.md`);
    const existingTarget = this.app.vault.getAbstractFileByPath(targetPath);
    if (existingTarget instanceof import_obsidian.TFile) {
      item.notePath = existingTarget.path;
      this.emit();
      this.scheduleSave();
      return existingTarget;
    }
    await this.ensureParentFolder(targetPath);
    const content = await this.buildLiteratureNoteContent(item);
    const created = await this.app.vault.create(targetPath, content);
    item.notePath = created.path;
    if (item.status === "unread") item.status = "reading";
    this.emit();
    this.scheduleSave();
    return created;
  }
  async buildLiteratureNoteContent(item) {
    const settings = this.getSettings();
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const apa = formatApa7(item);
    const rankStr = formatJournalRankBadges(item.journalRank).map((b) => b.label).join(" / ") || "\u672A\u6807\u6CE8";
    const pdfLink = item.pdfPath ? `[[${item.pdfPath}|\u6253\u5F00\u539F PDF]]` : "\uFF08\u672A\u7ED1\u5B9A\u672C\u5730 PDF\uFF09";
    const tplPath = settings.noteTemplatePath.trim();
    if (tplPath) {
      const tplFile = this.app.vault.getAbstractFileByPath((0, import_obsidian.normalizePath)(tplPath));
      if (tplFile instanceof import_obsidian.TFile) {
        let raw = await this.app.vault.read(tplFile);
        raw = raw.replace(/^英文名:.*$/m, `\u82F1\u6587\u540D: ${item.title.replace(/["\r\n]/g, "")}`).replace(/^aliases:.*$/m, `aliases: ["${item.citekey}", "${item.title.slice(0, 40).replace(/["\r\n]/g, "")}"]`).replace(
          /^来源教材:.*$/m,
          `\u6765\u6E90\u6559\u6750: "${(item.journal || "\u6587\u732E").replace(/["\r\n]/g, "")} (${item.year || "n.d."}) ${item.doi ? `DOI:${item.doi}` : ""}"`
        ).replace(/^更新:.*$/m, `\u66F4\u65B0: ${dateStr}`).replace(/^# 模板.*$/m, `# ${item.titleZh || item.title}`).replace(
          /^- \*\*完整引文与 DOI\*\*：.*$/m,
          `- **\u5B8C\u6574\u5F15\u6587\u4E0E DOI**\uFF1A${apa}
- **\u671F\u520A\u5206\u533A\u4E0E\u6307\u6807**\uFF1A${rankStr} \uFF5C **CiteKey**\uFF1A\`@${item.citekey}\` \uFF5C **PDF \u539F\u6587**\uFF1A${pdfLink}`
        );
        if (item.abstract) {
          raw = raw.replace(
            /(## 一、文献元数据与研究问题[\s\S]*?\n\n)/,
            `$1> [!abstract]- \u8BBA\u6587\u6458\u8981
> ${item.abstract.replace(/\r?\n/g, " ")}
${item.abstractZh ? `>
> **\u4E2D\u6587\u8BD1\u6587**\uFF1A${item.abstractZh.replace(/\r?\n/g, " ")}
` : ""}
`
          );
        }
        return raw;
      }
    }
    const lines = [];
    if (settings.useVaultContractFrontmatter) {
      lines.push(
        "---",
        "\u7C7B\u578B: \u5FC3\u7406\u65B9\u6CD5",
        "\u6A21\u5757: M10\u9879\u76EE\u5B9E\u8DF5",
        `\u82F1\u6587\u540D: ${item.title.replace(/["\r\n]/g, "")}`,
        `aliases: ["${item.citekey}"]`,
        "\u8BB2\u4E49: \u5B8C\u6574",
        `\u638C\u63E1\u5EA6: ${READING_STATUS_LABELS[item.status]}`,
        "\u4F18\u5148\u7EA7: P2\u526F\u4FEE",
        "\u4F5C\u8005: Antigravity",
        `\u66F4\u65B0: ${dateStr}`,
        `citekey: ${item.citekey}`,
        `doi: "${item.doi ?? ""}"`,
        `year: "${item.year}"`,
        `journal: "${item.journal.replace(/["\r\n]/g, "")}"`,
        "---",
        ""
      );
    } else {
      lines.push(
        "---",
        `citekey: ${item.citekey}`,
        `title: "${item.title.replace(/["\r\n]/g, "")}"`,
        `authors: "${formatShortAuthors(item.authors)}"`,
        `year: "${item.year}"`,
        `journal: "${item.journal.replace(/["\r\n]/g, "")}"`,
        `doi: "${item.doi ?? ""}"`,
        `rank: "${rankStr}"`,
        `status: ${item.status}`,
        "---",
        ""
      );
    }
    lines.push(
      `> **\u4F5C\u8005**: Antigravity | **\u65F6\u95F4**: ${dateStr} | **\u6765\u6E90**: Google DeepMind Agent`,
      "",
      `# ${item.titleZh || item.title}`,
      "",
      `- **\u5B8C\u6574\u5F15\u6587**\uFF1A${apa}`,
      `- **\u671F\u520A\u5206\u533A**\uFF1A${rankStr} \uFF5C **CiteKey**\uFF1A\`@${item.citekey}\` \uFF5C **PDF \u539F\u6587**\uFF1A${pdfLink}`,
      ""
    );
    if (item.abstract) {
      lines.push("> [!abstract]- \u6458\u8981\uFF08\u539F\u6587\u4E0E\u8BD1\u6587\uFF09");
      lines.push(`> ${item.abstract.replace(/\r?\n/g, " ")}`);
      if (item.abstractZh) {
        lines.push(">", `> **\u4E2D\u6587\u8BD1\u6587**\uFF1A${item.abstractZh.replace(/\r?\n/g, " ")}`);
      }
      lines.push("");
    }
    lines.push(
      "## \u6838\u5FC3\u7814\u7A76\u95EE\u9898\u4E0E\u65B9\u6CD5\u5BA1\u8BA1",
      "",
      "- **\u6837\u672C\u4E0E\u8BBE\u8BA1**\uFF1A",
      "- **\u7EDF\u8BA1\u6A21\u578B\u4E0E\u4F30\u8BA1\u5668**\uFF1A",
      "- **\u6838\u5FC3\u6548\u5E94\u91CF\u4E0E\u7F6E\u4FE1\u533A\u95F4**\uFF1A",
      "- **\u5C40\u9650\u4E0E\u8BC1\u636E\u8FB9\u754C**\uFF1A",
      "",
      "## \u7CBE\u8BFB\u7B14\u8BB0\u4E0E\u6279\u6CE8",
      ""
    );
    return lines.join("\n");
  }
  async appendBreakdownToNote(item, breakdownMd) {
    const noteFile = await this.ensureLiteratureNote(item);
    await this.app.vault.process(noteFile, (data) => {
      const section = `

## AI \u7ED3\u6784\u5316\u7CBE\u8BFB\u62C6\u89E3

${breakdownMd.trim()}
`;
      if (data.includes("## \u5173\u8054")) {
        return data.replace("## \u5173\u8054", `${section.trimStart()}
## \u5173\u8054`);
      }
      return `${data.trimEnd()}${section}`;
    });
    return noteFile;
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
  destroy() {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
      void this.saveNow();
    }
    this.listeners.clear();
  }
};

// src/library-view.ts
var import_obsidian3 = require("obsidian");

// src/metadata-fetcher.ts
var http2 = __toESM(require("node:http"));
var https2 = __toESM(require("node:https"));
function httpGetText(urlStr, headers = {}, timeoutMs = 14e3, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const fn = url.protocol === "https:" ? https2.request : http2.request;
    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) reject(err);
      else if (val) resolve(val);
    };
    const req = fn(
      url,
      {
        method: "GET",
        headers: {
          "User-Agent": "Obsidian-Scholar-Library/1.0 (mailto:scholar-library@users.noreply.github.com)",
          ...headers
        }
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (redirectsLeft > 0 && [301, 302, 303, 307, 308].includes(status) && res.headers.location) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          clearTimeout(timer);
          settled = true;
          httpGetText(nextUrl, headers, timeoutMs, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on(
          "end",
          () => finish(void 0, { status, text: Buffer.concat(chunks).toString("utf8") })
        );
        res.on("error", (e) => finish(e));
      }
    );
    req.on("error", (e) => finish(e));
    const timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`\u8BF7\u6C42\u8D85\u65F6\uFF1A${url.hostname}`));
    }, timeoutMs);
    req.end();
  });
}
function parseSingleAuthorName(raw) {
  const clean = raw.replace(/[{}]/g, "").trim();
  if (!clean) return { family: "", given: "" };
  if (clean.includes(",")) {
    const [family, ...rest] = clean.split(",");
    return { family: family.trim(), given: rest.join(",").trim() };
  }
  if (/^[\u4e00-\u9fff·\s]+$/.test(clean)) {
    const compact = clean.replace(/\s+/g, "");
    return { family: compact, given: "" };
  }
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return { family: parts[0], given: "" };
  return {
    family: parts[parts.length - 1],
    given: parts.slice(0, -1).join(" ")
  };
}
function stripHtmlTags(raw) {
  return raw.replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}
function reconstructOpenAlexAbstract(inv) {
  if (!inv || typeof inv !== "object") return "";
  const pairs = [];
  for (const [word, positions] of Object.entries(inv)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      pairs.push([pos, word]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((p) => p[1]).join(" ").trim();
}
async function fetchByDoi(rawDoi) {
  const doi = rawDoi.trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").trim();
  if (!doi) throw new Error("DOI \u4E0D\u80FD\u4E3A\u7A7A\u3002");
  try {
    const res = await httpGetText(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}`,
      { Accept: "application/json" }
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text);
      const msg = json.message;
      if (msg) {
        const titleArr = msg.title;
        const containerArr = msg["container-title"];
        const authorArr = msg.author ?? [];
        const issued = msg.issued?.["date-parts"]?.[0]?.[0];
        const created = msg.created?.["date-parts"]?.[0]?.[0];
        const crType = String(msg.type ?? "");
        const itemType = crType.includes("proceedings") ? "conferencePaper" : crType.includes("book") ? "book" : crType.includes("dissertation") ? "thesis" : crType.includes("posted-content") ? "preprint" : "journalArticle";
        return {
          title: stripHtmlTags(titleArr?.[0] ?? doi),
          itemType,
          authors: authorArr.map((a) => ({
            family: (a.family ?? a.name ?? "").trim(),
            given: (a.given ?? "").trim()
          })),
          year: String(issued ?? created ?? ""),
          journal: stripHtmlTags(containerArr?.[0] ?? ""),
          volume: msg.volume ? String(msg.volume) : void 0,
          issue: msg.issue ? String(msg.issue) : void 0,
          pages: msg.page ? String(msg.page) : void 0,
          doi,
          url: msg.URL ? String(msg.URL) : `https://doi.org/${doi}`,
          abstract: msg.abstract ? stripHtmlTags(String(msg.abstract)) : void 0,
          keywords: Array.isArray(msg.subject) ? msg.subject.slice(0, 8) : []
        };
      }
    }
  } catch {
  }
  const oaRes = await httpGetText(
    `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`,
    { Accept: "application/json" }
  );
  if (oaRes.status < 200 || oaRes.status >= 300) {
    throw new Error(`\u65E0\u6CD5\u901A\u8FC7 Crossref \u6216 OpenAlex \u67E5\u8BE2\u5230 DOI\uFF1A${doi}`);
  }
  const w = JSON.parse(oaRes.text);
  return mapOpenAlexWorkToEntry(w, doi);
}
function mapOpenAlexWorkToEntry(w, fallbackDoi) {
  const authorships = w.authorships ?? [];
  const primaryLoc = w.primary_location;
  const biblio = w.biblio;
  const pages = biblio?.first_page && biblio?.last_page ? `${biblio.first_page}-${biblio.last_page}` : biblio?.first_page ?? void 0;
  const doiRaw = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, "") : fallbackDoi;
  const keywordsRaw = w.keywords ?? [];
  return {
    title: stripHtmlTags(String(w.display_name ?? w.title ?? fallbackDoi ?? "Untitled")),
    itemType: String(w.type ?? "").includes("book") ? "book" : "journalArticle",
    authors: authorships.map((a) => parseSingleAuthorName(a.author?.display_name ?? "")).filter((a) => a.family || a.given),
    year: w.publication_year ? String(w.publication_year) : "",
    journal: primaryLoc?.source?.display_name ?? "",
    volume: biblio?.volume ?? void 0,
    issue: biblio?.issue ?? void 0,
    pages,
    doi: doiRaw,
    url: doiRaw ? `https://doi.org/${doiRaw}` : void 0,
    abstract: reconstructOpenAlexAbstract(w.abstract_inverted_index),
    keywords: keywordsRaw.map((k) => k.display_name ?? "").filter(Boolean).slice(0, 8)
  };
}
async function fetchByArxivId(rawId) {
  const idMatch = rawId.trim().match(/(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+\/\d{7}(?:v\d+)?)/i);
  if (!idMatch) throw new Error(`\u65E0\u6548\u7684 arXiv \u7F16\u53F7\uFF1A${rawId}`);
  const arxivId = idMatch[1];
  const res = await httpGetText(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`);
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`arXiv \u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
  }
  const entryMatch = res.text.match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entryMatch) throw new Error(`\u672A\u5728 arXiv \u627E\u5230\u7F16\u53F7 ${arxivId}`);
  const block = entryMatch[1];
  const getTag = (tag) => stripHtmlTags(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1] ?? "");
  const authors = [];
  const authorRe = /<author>\s*<name>([\s\S]*?)<\/name>/g;
  let am;
  while ((am = authorRe.exec(block)) !== null) {
    authors.push(parseSingleAuthorName(stripHtmlTags(am[1])));
  }
  const published = getTag("published");
  const year = published.slice(0, 4);
  const doi = getTag("arxiv:doi") || void 0;
  const journalRef = getTag("arxiv:journal_ref");
  return {
    title: getTag("title"),
    itemType: journalRef ? "journalArticle" : "preprint",
    authors,
    year,
    journal: journalRef || "arXiv",
    doi,
    arxivId,
    url: `https://arxiv.org/abs/${arxivId}`,
    abstract: getTag("summary"),
    keywords: []
  };
}
async function fetchByPmid(rawPmid) {
  const pmid = rawPmid.replace(/[^\d]/g, "");
  if (!pmid) throw new Error(`\u65E0\u6548\u7684 PubMed PMID\uFF1A${rawPmid}`);
  const sumRes = await httpGetText(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmid}&retmode=json`
  );
  if (sumRes.status < 200 || sumRes.status >= 300) {
    throw new Error(`PubMed \u63A5\u53E3\u5931\u8D25\uFF08HTTP ${sumRes.status}\uFF09`);
  }
  const sumJson = JSON.parse(sumRes.text);
  const rec = sumJson.result?.[pmid];
  if (!rec) throw new Error(`\u672A\u627E\u5230 PMID: ${pmid}`);
  const authorsRaw = rec.authors ?? [];
  const articleIds = rec.articleids ?? [];
  const doi = articleIds.find((x) => x.idtype === "doi")?.value;
  const pubdate = String(rec.pubdate ?? "");
  const year = pubdate.match(/\d{4}/)?.[0] ?? "";
  let abstract = "";
  try {
    const absRes = await httpGetText(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${pmid}&retmode=xml`
    );
    const parts = Array.from(absRes.text.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)).map(
      (m) => stripHtmlTags(m[1])
    );
    abstract = parts.join(" ");
  } catch {
  }
  return {
    title: stripHtmlTags(String(rec.title ?? pmid)).replace(/\.$/, ""),
    itemType: "journalArticle",
    authors: authorsRaw.map((a) => parseSingleAuthorName(a.name ?? "")),
    year,
    journal: stripHtmlTags(String(rec.fulljournalname ?? rec.source ?? "")),
    volume: rec.volume ? String(rec.volume) : void 0,
    issue: rec.issue ? String(rec.issue) : void 0,
    pages: rec.pages ? String(rec.pages) : void 0,
    doi,
    pmid,
    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    abstract: abstract || void 0
  };
}
async function searchOpenAlexByQuery(query, limit = 8) {
  const clean = query.trim();
  if (!clean) return [];
  const res = await httpGetText(
    `https://api.openalex.org/works?search=${encodeURIComponent(clean)}&per-page=${limit}`,
    { Accept: "application/json" }
  );
  if (res.status < 200 || res.status >= 300) return [];
  const json = JSON.parse(res.text);
  return (json.results ?? []).map((w) => mapOpenAlexWorkToEntry(w));
}
function parseBibTeX(rawText) {
  const entries = [];
  const len = rawText.length;
  let i = 0;
  while (i < len) {
    const atIdx = rawText.indexOf("@", i);
    if (atIdx < 0) break;
    const typeMatch = rawText.slice(atIdx).match(/^@([a-zA-Z]+)\s*[{(]/);
    if (!typeMatch) {
      i = atIdx + 1;
      continue;
    }
    const rawType = typeMatch[1].toLowerCase();
    const openPos = atIdx + typeMatch[0].length - 1;
    const openChar = rawText[openPos];
    const closeChar = openChar === "{" ? "}" : ")";
    let depth = 1;
    let pos = openPos + 1;
    while (pos < len && depth > 0) {
      const ch = rawText[pos];
      if (ch === openChar) depth++;
      else if (ch === closeChar) depth--;
      pos++;
    }
    const body = rawText.slice(openPos + 1, pos - 1).trim();
    i = pos;
    if (["comment", "preamble", "string"].includes(rawType)) continue;
    const commaIdx = body.indexOf(",");
    if (commaIdx < 0) continue;
    const citekey = body.slice(0, commaIdx).trim();
    const fieldsStr = body.slice(commaIdx + 1);
    const fields = parseBibFields(fieldsStr);
    const itemType = rawType === "inproceedings" || rawType === "conference" ? "conferencePaper" : rawType === "book" || rawType === "incollection" ? "book" : rawType === "phdthesis" || rawType === "mastersthesis" ? "thesis" : rawType === "techreport" ? "report" : rawType === "misc" ? "preprint" : "journalArticle";
    const authorRaw = fields.author ?? fields.editor ?? "";
    const authors = authorRaw ? authorRaw.split(/\s+and\s+/i).map((a) => parseSingleAuthorName(a)).filter((a) => a.family || a.given) : [];
    let pdfPath;
    if (fields.file) {
      const segs = fields.file.split(";");
      for (const seg of segs) {
        const m = seg.match(/([^:;]+\.pdf)/i);
        if (m) {
          pdfPath = m[1].replace(/\\:/g, ":").replace(/\\\\/g, "/").trim();
          break;
        }
      }
    }
    const keywords = fields.keywords ? fields.keywords.split(/[,;，；]/).map((k) => k.trim()).filter(Boolean) : [];
    const year = (fields.year ?? fields.date ?? "").match(/\d{4}/)?.[0] ?? "";
    const title = cleanBibValue(fields.title ?? citekey);
    if (!title) continue;
    entries.push({
      citekey: citekey.replace(/_/g, "-"),
      title,
      itemType,
      authors,
      year,
      journal: cleanBibValue(fields.journal ?? fields.journaltitle ?? fields.booktitle ?? fields.publisher ?? ""),
      volume: fields.volume ? cleanBibValue(fields.volume) : void 0,
      issue: fields.number ? cleanBibValue(fields.number) : void 0,
      pages: fields.pages ? cleanBibValue(fields.pages).replace(/--/g, "-") : void 0,
      doi: fields.doi ? cleanBibValue(fields.doi).replace(/^https?:\/\/doi\.org\//i, "") : void 0,
      arxivId: fields.eprint ? cleanBibValue(fields.eprint) : void 0,
      isbn: fields.isbn ? cleanBibValue(fields.isbn) : void 0,
      url: fields.url ? cleanBibValue(fields.url) : void 0,
      abstract: fields.abstract ? cleanBibValue(fields.abstract) : void 0,
      keywords,
      pdfPath
    });
  }
  return entries;
}
function parseBibFields(str) {
  const out = {};
  let i = 0;
  const len = str.length;
  while (i < len) {
    while (i < len && /[\s,]/.test(str[i])) i++;
    const keyStart = i;
    while (i < len && /[A-Za-z0-9_-]/.test(str[i])) i++;
    const key = str.slice(keyStart, i).toLowerCase();
    while (i < len && /\s/.test(str[i])) i++;
    if (!key || str[i] !== "=") {
      while (i < len && str[i] !== ",") i++;
      continue;
    }
    i++;
    while (i < len && /\s/.test(str[i])) i++;
    let val = "";
    if (str[i] === "{") {
      let depth = 1;
      i++;
      const start = i;
      while (i < len && depth > 0) {
        if (str[i] === "{") depth++;
        else if (str[i] === "}") depth--;
        i++;
      }
      val = str.slice(start, i - 1);
    } else if (str[i] === '"') {
      i++;
      const start = i;
      while (i < len && !(str[i] === '"' && str[i - 1] !== "\\")) i++;
      val = str.slice(start, i);
      i++;
    } else {
      const start = i;
      while (i < len && str[i] !== ",") i++;
      val = str.slice(start, i).trim();
    }
    out[key] = val.trim();
  }
  return out;
}
function cleanBibValue(v) {
  return v.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
}
function parseRisOrEnw(rawText) {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const isEnw = lines.some((l) => /^%[0TAJDVNPRXKU]\s+/.test(l));
  return isEnw ? parseEnw(lines) : parseRis(lines);
}
function parseEnw(lines) {
  const out = [];
  let cur = {
    authors: [],
    keywords: []
  };
  const flush = () => {
    if (!cur.title) return;
    out.push({
      title: cur.title,
      itemType: cur.itemType ?? "journalArticle",
      authors: cur.authors,
      year: cur.year ?? "",
      journal: cur.journal ?? "",
      volume: cur.volume,
      issue: cur.issue,
      pages: cur.pages,
      doi: cur.doi,
      url: cur.url,
      abstract: cur.abstract,
      keywords: cur.keywords
    });
    cur = { authors: [], keywords: [] };
  };
  for (const ln of lines) {
    if (!ln.trim()) {
      flush();
      continue;
    }
    const m = ln.match(/^%([A-Za-z0-9])\s+(.*)$/);
    if (!m) continue;
    const [, tag, val] = m;
    const v = val.trim();
    if (tag === "0") {
      if (cur.title) flush();
      cur.itemType = /book/i.test(v) ? "book" : /thesis/i.test(v) ? "thesis" : /conf/i.test(v) ? "conferencePaper" : "journalArticle";
    } else if (tag === "T") cur.title = v;
    else if (tag === "A") cur.authors.push(parseSingleAuthorName(v));
    else if (tag === "J" || tag === "B") cur.journal = v;
    else if (tag === "D") cur.year = v.match(/\d{4}/)?.[0] ?? v;
    else if (tag === "V") cur.volume = v;
    else if (tag === "N") cur.issue = v;
    else if (tag === "P") cur.pages = v;
    else if (tag === "R") cur.doi = v.replace(/^https?:\/\/doi\.org\//i, "");
    else if (tag === "X") cur.abstract = cur.abstract ? `${cur.abstract} ${v}` : v;
    else if (tag === "K") cur.keywords.push(...v.split(/[,;，；]/).map((s) => s.trim()).filter(Boolean));
    else if (tag === "U") cur.url = v;
  }
  flush();
  return out;
}
function parseRis(lines) {
  const out = [];
  let cur = {
    authors: [],
    keywords: []
  };
  const flush = () => {
    if (!cur.title) return;
    const pages = cur.sp && cur.ep ? `${cur.sp}-${cur.ep}` : cur.sp;
    out.push({
      title: cur.title,
      itemType: cur.itemType ?? "journalArticle",
      authors: cur.authors,
      year: cur.year ?? "",
      journal: cur.journal ?? "",
      volume: cur.volume,
      issue: cur.issue,
      pages,
      doi: cur.doi,
      url: cur.url,
      abstract: cur.abstract,
      keywords: cur.keywords
    });
    cur = { authors: [], keywords: [] };
  };
  for (const ln of lines) {
    const m = ln.match(/^([A-Z0-9]{2})\s*-\s*(.*)$/);
    if (!m) continue;
    const [, tag, val] = m;
    const v = val.trim();
    if (tag === "ER") {
      flush();
    } else if (tag === "TY") {
      cur.itemType = v === "BOOK" ? "book" : v === "CONF" || v === "CPAPER" ? "conferencePaper" : v === "THES" ? "thesis" : "journalArticle";
    } else if (tag === "TI" || tag === "T1") cur.title = v;
    else if (tag === "AU" || tag === "A1") cur.authors.push(parseSingleAuthorName(v));
    else if (tag === "JO" || tag === "JF" || tag === "T2") cur.journal = cur.journal || v;
    else if (tag === "PY" || tag === "Y1") cur.year = v.match(/\d{4}/)?.[0] ?? v;
    else if (tag === "VL") cur.volume = v;
    else if (tag === "IS") cur.issue = v;
    else if (tag === "SP") cur.sp = v;
    else if (tag === "EP") cur.ep = v;
    else if (tag === "DO") cur.doi = v.replace(/^https?:\/\/doi\.org\//i, "");
    else if (tag === "AB" || tag === "N2") cur.abstract = cur.abstract ? `${cur.abstract} ${v}` : v;
    else if (tag === "KW") cur.keywords.push(v);
    else if (tag === "UR") cur.url = v;
  }
  flush();
  return out;
}
function parseCslJson(rawText) {
  const parsed = JSON.parse(rawText);
  const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
  const out = [];
  for (const row of arr) {
    const title = String(row.title ?? "").trim();
    if (!title) continue;
    const rawAuthors = row.author ?? [];
    const issued = row.issued?.["date-parts"]?.[0]?.[0];
    out.push({
      citekey: row.id ? String(row.id).replace(/_/g, "-") : void 0,
      title,
      itemType: String(row.type ?? "").includes("book") ? "book" : String(row.type ?? "").includes("conference") ? "conferencePaper" : "journalArticle",
      authors: rawAuthors.map(
        (a) => a.literal ? parseSingleAuthorName(a.literal) : { family: (a.family ?? "").trim(), given: (a.given ?? "").trim() }
      ),
      year: issued ? String(issued).slice(0, 4) : "",
      journal: String(row["container-title"] ?? ""),
      volume: row.volume ? String(row.volume) : void 0,
      issue: row.issue ? String(row.issue) : void 0,
      pages: row.page ? String(row.page) : void 0,
      doi: row.DOI ? String(row.DOI).replace(/^https?:\/\/doi\.org\//i, "") : void 0,
      url: row.URL ? String(row.URL) : void 0,
      abstract: row.abstract ? String(row.abstract) : void 0,
      keywords: []
    });
  }
  return out;
}
async function fetchZoteroLocalApi(baseUrl) {
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const colRes = await httpGetText(`${cleanBase}/api/users/0/collections?limit=200`, {
    "Zotero-API-Version": "3"
  });
  if (colRes.status < 200 || colRes.status >= 300) {
    throw new Error(
      `\u65E0\u6CD5\u8FDE\u63A5 Zotero \u672C\u5730\u63A5\u53E3\uFF08HTTP ${colRes.status}\uFF09\u3002\u8BF7\u786E\u8BA4 Zotero 7 \u5DF2\u542F\u52A8\u5E76\u5728 \u8BBE\u7F6E \u2192 \u9AD8\u7EA7 \u4E2D\u5F00\u542F\u201C\u5141\u8BB8\u6B64\u8BA1\u7B97\u673A\u4E0A\u7684\u5176\u4ED6\u5E94\u7528\u7A0B\u5E8F\u4E0E Zotero \u901A\u4FE1\u201D\u3002`
    );
  }
  const rawCols = JSON.parse(colRes.text);
  const colNameByKey = /* @__PURE__ */ new Map();
  const collections = rawCols.map((c) => {
    const name = c.data?.name || c.key;
    colNameByKey.set(c.key, name);
    return {
      id: `col-zot-${c.key}`,
      name,
      parentId: typeof c.data?.parentCollection === "string" && c.data.parentCollection ? `col-zot-${c.data.parentCollection}` : null
    };
  });
  const itemsRes = await httpGetText(`${cleanBase}/api/users/0/items/top?limit=200`, {
    "Zotero-API-Version": "3"
  });
  if (itemsRes.status < 200 || itemsRes.status >= 300) {
    throw new Error(`\u8BFB\u53D6 Zotero \u6761\u76EE\u5931\u8D25\uFF08HTTP ${itemsRes.status}\uFF09`);
  }
  const rawItems = JSON.parse(itemsRes.text);
  const entries = [];
  for (const row of rawItems) {
    const d = row.data;
    if (!d) continue;
    const zType = String(d.itemType ?? "");
    if (zType === "attachment" || zType === "note") continue;
    const title = String(d.title ?? "").trim();
    if (!title) continue;
    const creators = d.creators ?? [];
    const authors = creators.map(
      (c) => c.name ? parseSingleAuthorName(c.name) : { family: (c.lastName ?? "").trim(), given: (c.firstName ?? "").trim() }
    );
    const colKeys = d.collections ?? [];
    const tags = (d.tags ?? []).map((t) => t.tag ?? "").filter(Boolean);
    entries.push({
      title,
      itemType: zType === "conferencePaper" ? "conferencePaper" : zType === "book" || zType === "bookSection" ? "book" : zType === "thesis" ? "thesis" : zType === "preprint" ? "preprint" : zType === "report" ? "report" : "journalArticle",
      authors,
      year: String(d.date ?? "").match(/\d{4}/)?.[0] ?? "",
      journal: String(d.publicationTitle ?? d.proceedingsTitle ?? d.bookTitle ?? d.publisher ?? ""),
      volume: d.volume ? String(d.volume) : void 0,
      issue: d.issue ? String(d.issue) : void 0,
      pages: d.pages ? String(d.pages) : void 0,
      doi: d.DOI ? String(d.DOI).replace(/^https?:\/\/doi\.org\//i, "") : void 0,
      url: d.url ? String(d.url) : void 0,
      abstract: d.abstractNote ? String(d.abstractNote) : void 0,
      tags,
      zoteroKey: row.key,
      collectionNames: colKeys.map((k) => colNameByKey.get(k) ?? "").filter(Boolean)
    });
  }
  return { collections, entries };
}
function extractDoiFromPdfBytes(buffer) {
  const bytes = new Uint8Array(buffer.slice(0, Math.min(buffer.byteLength, 131072)));
  let text = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    text += b >= 32 && b <= 126 ? String.fromCharCode(b) : " ";
  }
  const match = text.match(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/);
  if (!match) return null;
  return match[1].replace(/[.,;)\]]+$/, "");
}
async function fetchOpenAlexRelatedPapers(doiOrTitle) {
  let workUrl = "";
  if (doiOrTitle.doi?.trim()) {
    const cleanDoi = doiOrTitle.doi.trim().replace(/^https?:\/\/doi\.org\//i, "");
    workUrl = `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`;
  } else if (doiOrTitle.title?.trim()) {
    workUrl = `https://api.openalex.org/works?search=${encodeURIComponent(doiOrTitle.title.trim())}&per-page=1`;
  } else {
    return { references: [], citations: [] };
  }
  const res = await httpGetText(workUrl, { Accept: "application/json" }, 12e3);
  if (res.status < 200 || res.status >= 300) return { references: [], citations: [] };
  const parsed = JSON.parse(res.text);
  const work = Array.isArray(parsed.results) ? parsed.results[0] ?? null : parsed;
  if (!work) return { references: [], citations: [] };
  const mapSimple = (w) => {
    const authorships = w.authorships ?? [];
    const authorNames = authorships.slice(0, 3).map((a) => a.author?.display_name ?? "").filter(Boolean).join(", ");
    const loc = w.primary_location;
    return {
      title: stripHtmlTags(String(w.display_name ?? w.title ?? "")),
      authors: authorNames || "Unknown",
      year: w.publication_year ? String(w.publication_year) : "",
      journal: loc?.source?.display_name ?? "",
      doi: w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, "") : "",
      citedByCount: Number(w.cited_by_count ?? 0),
      openAlexId: w.id ? String(w.id) : void 0
    };
  };
  let citations = [];
  const citedByUrl = typeof work.cited_by_api_url === "string" ? work.cited_by_api_url : "";
  if (citedByUrl) {
    try {
      const cRes = await httpGetText(
        `${citedByUrl}&per-page=15&sort=cited_by_count:desc`,
        { Accept: "application/json" },
        12e3
      );
      if (cRes.status >= 200 && cRes.status < 300) {
        const cj = JSON.parse(cRes.text);
        citations = (cj.results ?? []).map(mapSimple).filter((x) => x.title);
      }
    } catch {
    }
  }
  let references = [];
  const refIds = (work.referenced_works ?? []).slice(0, 20).map((id) => id.split("/").pop()).filter(Boolean);
  if (refIds.length > 0) {
    try {
      const filterStr = refIds.join("|");
      const rRes = await httpGetText(
        `https://api.openalex.org/works?filter=openalex:${encodeURIComponent(filterStr)}&per-page=20`,
        { Accept: "application/json" },
        12e3
      );
      if (rRes.status >= 200 && rRes.status < 300) {
        const rj = JSON.parse(rRes.text);
        references = (rj.results ?? []).map(mapSimple).filter((x) => x.title);
      }
    } catch {
    }
  }
  return { references, citations };
}

// src/modals.ts
var import_obsidian2 = require("obsidian");
var ImportLiteratureModal = class extends import_obsidian2.Modal {
  store;
  settings;
  defaultCollectionId;
  activeTab = "identifier";
  constructor(app, store, settings, initialTab = "identifier", defaultCollectionId) {
    super(app);
    this.store = store;
    this.settings = settings;
    this.activeTab = initialTab;
    this.defaultCollectionId = defaultCollectionId;
  }
  onOpen() {
    this.render();
  }
  render() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal");
    contentEl.createEl("h3", { cls: "sl-modal-title", text: "\u5BFC\u5165\u6587\u732E\u5230\u6587\u732E\u5E93" });
    const tabs = contentEl.createDiv({ cls: "sl-modal-tabs" });
    const tabDefs = [
      ["identifier", "DOI / arXiv / \u641C\u7D22"],
      ["paste", "\u7C98\u8D34 BibTeX / RIS / \u77E5\u7F51"],
      ["zotero", "\u540C\u6B65 Zotero"],
      ["scan-pdf", "\u626B\u63CF\u672C\u5730 PDF"]
    ];
    for (const [id, label] of tabDefs) {
      const btn = tabs.createEl("button", {
        cls: `sl-modal-tab ${this.activeTab === id ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" }
      });
      btn.addEventListener("click", () => {
        this.activeTab = id;
        this.render();
      });
    }
    const body = contentEl.createDiv({ cls: "sl-modal-body" });
    if (this.activeTab === "identifier") this.renderIdentifierTab(body);
    else if (this.activeTab === "paste") this.renderPasteTab(body);
    else if (this.activeTab === "zotero") this.renderZoteroTab(body);
    else this.renderScanPdfTab(body);
  }
  renderIdentifierTab(container) {
    container.createDiv({
      cls: "sl-hint",
      text: "\u8F93\u5165 DOI\uFF08\u5982 10.1037/bul0000380\uFF09\u3001arXiv \u7F16\u53F7\uFF08\u5982 2305.18290\uFF09\u3001PubMed PMID\uFF0C\u6216\u76F4\u63A5\u8F93\u5165\u8BBA\u6587\u6807\u9898\u641C\u7D22 OpenAlex\u3002"
    });
    const row = container.createDiv({ cls: "sl-input-row" });
    const input = row.createEl("input", {
      cls: "sl-input",
      attr: { type: "text", placeholder: "\u8F93\u5165 DOI / arXiv / PMID / \u8BBA\u6587\u6807\u9898\u2026" }
    });
    const goBtn = row.createEl("button", {
      cls: "mod-cta",
      text: "\u6293\u53D6 / \u641C\u7D22",
      attr: { type: "button" }
    });
    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const resultsEl = container.createDiv({ cls: "sl-search-results" });
    const runLookup = async () => {
      const q = input.value.trim();
      if (!q) return;
      goBtn.disabled = true;
      resultsEl.empty();
      statusEl.setText("\u6B63\u5728\u8054\u7F51\u68C0\u7D22\u5143\u6570\u636E\u4E0E\u671F\u520A\u5206\u533A\u2026");
      try {
        if (/^10\.\d{4,9}\//i.test(q) || /doi\.org\/10\./i.test(q)) {
          const entry = await fetchByDoi(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new import_obsidian2.Notice(created ? `\u5DF2\u5165\u5E93\uFF1A${item.title}` : `\u5DF2\u66F4\u65B0\u5DF2\u6709\u6587\u732E\uFF1A${item.title}`);
          this.close();
          return;
        }
        if (/arxiv/i.test(q) || /^\d{4}\.\d{4,5}(v\d+)?$/i.test(q)) {
          const entry = await fetchByArxivId(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new import_obsidian2.Notice(created ? `\u5DF2\u5165\u5E93 arXiv \u6587\u732E\uFF1A${item.title}` : `\u5DF2\u66F4\u65B0\u5DF2\u6709\u6587\u732E\uFF1A${item.title}`);
          this.close();
          return;
        }
        if (/^(?:pmid[:\s]*)?\d{6,9}$/i.test(q)) {
          const entry = await fetchByPmid(q);
          const { item, created } = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
          new import_obsidian2.Notice(created ? `\u5DF2\u5165\u5E93 PubMed \u6587\u732E\uFF1A${item.title}` : `\u5DF2\u66F4\u65B0\u5DF2\u6709\u6587\u732E\uFF1A${item.title}`);
          this.close();
          return;
        }
        const hits = await searchOpenAlexByQuery(q, 8);
        if (hits.length === 0) {
          statusEl.setText("\u672A\u641C\u7D22\u5230\u5339\u914D\u6587\u732E\uFF0C\u8BF7\u5C1D\u8BD5\u63D0\u4F9B\u5B8C\u6574 DOI \u6216\u82F1\u6587\u6807\u9898\u3002");
          return;
        }
        statusEl.setText(`\u627E\u5230 ${hits.length} \u6761\u7ED3\u679C\uFF0C\u70B9\u51FB\u53F3\u4FA7\u6309\u94AE\u76F4\u63A5\u5165\u5E93\uFF1A`);
        for (const hit of hits) {
          const card = resultsEl.createDiv({ cls: "sl-hit-card" });
          const info = card.createDiv({ cls: "sl-hit-info" });
          info.createDiv({ cls: "sl-hit-title", text: hit.title });
          info.createDiv({
            cls: "sl-hit-meta",
            text: `${formatShortAuthors(hit.authors)} \xB7 ${hit.year || "n.d."} \xB7 ${hit.journal || "\u672A\u77E5\u671F\u520A"}${hit.doi ? ` \xB7 DOI:${hit.doi}` : ""}`
          });
          const addBtn = card.createEl("button", {
            cls: "sl-btn sl-btn-primary",
            text: "\u5165\u5E93",
            attr: { type: "button" }
          });
          addBtn.addEventListener("click", async () => {
            addBtn.disabled = true;
            addBtn.textContent = "\u5904\u7406\u4E2D\u2026";
            const { created } = await this.store.addOrUpdateImportedEntry(hit, this.defaultCollectionId);
            addBtn.textContent = created ? "\u5DF2\u5165\u5E93" : "\u5DF2\u5B58\u5728";
          });
        }
      } catch (err) {
        statusEl.setText(`\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      } finally {
        goBtn.disabled = false;
      }
    };
    goBtn.addEventListener("click", () => void runLookup());
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        void runLookup();
      }
    });
    window.setTimeout(() => input.focus(), 30);
  }
  renderPasteTab(container) {
    container.createDiv({
      cls: "sl-hint",
      text: "\u81EA\u52A8\u8BC6\u522B BibTeX\uFF08@article...\uFF09\u3001RIS\uFF08TY - JOUR...\uFF09\u3001\u77E5\u7F51/EndNote\uFF08%T ...\uFF09\u4E0E Zotero CSL-JSON \u683C\u5F0F\uFF0C\u652F\u6301\u4E00\u6B21\u7C98\u8D34\u591A\u7BC7\u6587\u732E\u6279\u91CF\u5BFC\u5165\u3002"
    });
    const ta = container.createEl("textarea", {
      cls: "sl-textarea",
      attr: {
        rows: "10",
        placeholder: "\u76F4\u63A5\u7C98\u8D34 BibTeX / RIS / \u77E5\u7F51 .enw / CSL-JSON \u6587\u672C\u2026"
      }
    });
    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const footer = container.createDiv({ cls: "sl-modal-footer" });
    const importBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u89E3\u6790\u5E76\u6279\u91CF\u5165\u5E93",
      attr: { type: "button" }
    });
    importBtn.addEventListener("click", async () => {
      const raw = ta.value.trim();
      if (!raw) return;
      importBtn.disabled = true;
      statusEl.setText("\u6B63\u5728\u89E3\u6790\u6587\u732E\u6761\u76EE\u5E76\u5339\u914D\u671F\u520A\u5206\u533A\u2026");
      try {
        let entries = [];
        if (raw.startsWith("[") || raw.startsWith("{")) {
          entries = parseCslJson(raw);
        } else if (/@[a-zA-Z]+\s*[{(]/.test(raw)) {
          entries = parseBibTeX(raw);
        } else {
          entries = parseRisOrEnw(raw);
        }
        if (entries.length === 0) {
          statusEl.setText("\u672A\u80FD\u89E3\u6790\u51FA\u6709\u6548\u6587\u732E\uFF0C\u8BF7\u68C0\u67E5\u7C98\u8D34\u683C\u5F0F\u662F\u5426\u4E3A BibTeX / RIS / .enw / CSL-JSON\u3002");
          return;
        }
        let added = 0;
        let updated = 0;
        for (const e of entries) {
          const res = await this.store.addOrUpdateImportedEntry(e, this.defaultCollectionId);
          if (res.created) added++;
          else updated++;
        }
        new import_obsidian2.Notice(`\u5BFC\u5165\u5B8C\u6210\uFF1A\u65B0\u589E ${added} \u7BC7\uFF0C\u5408\u5E76\u66F4\u65B0 ${updated} \u7BC7\u3002`);
        this.close();
      } catch (err) {
        statusEl.setText(`\u89E3\u6790\u51FA\u9519\uFF1A${err instanceof Error ? err.message : String(err)}`);
      } finally {
        importBtn.disabled = false;
      }
    });
  }
  renderZoteroTab(container) {
    const sec1 = container.createDiv({ cls: "sl-box-section" });
    sec1.createEl("h4", { text: "\u65B9\u5F0F\u4E00\uFF1A\u76F4\u8FDE\u672C\u5730 Zotero 7 Local API\uFF08\u63A8\u8350\uFF09" });
    sec1.createDiv({
      cls: "sl-hint",
      text: `\u5F53\u524D\u914D\u7F6E\u5730\u5740\uFF1A${this.settings.zoteroLocalApiUrl}\uFF08\u9700\u542F\u52A8 Zotero 7 \u5E76\u5728 Zotero \u8BBE\u7F6E \u2192 \u9AD8\u7EA7 \u4E2D\u5F00\u542F\u672C\u5730\u901A\u4FE1\uFF09\u3002`
    });
    const apiStatus = sec1.createDiv({ cls: "sl-status-msg" });
    const syncApiBtn = sec1.createEl("button", {
      cls: "mod-cta",
      text: "\u4E00\u952E\u540C\u6B65 Zotero \u6536\u85CF\u5939\u4E0E\u6587\u732E",
      attr: { type: "button" }
    });
    syncApiBtn.addEventListener("click", async () => {
      syncApiBtn.disabled = true;
      apiStatus.setText("\u6B63\u5728\u8FDE\u63A5\u672C\u5730 Zotero 7 \u63A5\u53E3\u2026");
      try {
        const { collections, entries } = await fetchZoteroLocalApi(this.settings.zoteroLocalApiUrl);
        this.store.mergeCollections(collections);
        let added = 0;
        let updated = 0;
        for (const e of entries) {
          const res = await this.store.addOrUpdateImportedEntry(e);
          if (res.created) added++;
          else updated++;
        }
        new import_obsidian2.Notice(`Zotero \u540C\u6B65\u6210\u529F\uFF1A\u5206\u7C7B ${collections.length} \u4E2A\uFF0C\u65B0\u589E ${added} \u7BC7\uFF0C\u66F4\u65B0 ${updated} \u7BC7\u3002`);
        this.close();
      } catch (err) {
        apiStatus.setText(err instanceof Error ? err.message : String(err));
      } finally {
        syncApiBtn.disabled = false;
      }
    });
    const sec2 = container.createDiv({ cls: "sl-box-section" });
    sec2.createEl("h4", { text: "\u65B9\u5F0F\u4E8C\uFF1A\u4ECE\u5E93\u5185 Better BibTeX (.bib) \u6216 CSL-JSON (.json) \u6587\u4EF6\u5BFC\u5165" });
    const bibFiles = this.app.vault.getFiles().filter((f) => ["bib", "ris", "enw", "json"].includes(f.extension.toLowerCase()));
    const sel = sec2.createEl("select", { cls: "sl-select" });
    if (bibFiles.length === 0) {
      sel.createEl("option", { value: "", text: "\uFF08\u5F53\u524D\u5E93\u5185\u672A\u53D1\u73B0 .bib / .ris / .enw / .json \u9898\u5F55\u6587\u4EF6\uFF09" });
    } else {
      for (const f of bibFiles) {
        sel.createEl("option", { value: f.path, text: f.path });
      }
    }
    const fileStatus = sec2.createDiv({ cls: "sl-status-msg" });
    const importFileBtn = sec2.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "\u5BFC\u5165\u9009\u4E2D\u9898\u5F55\u6587\u4EF6",
      attr: { type: "button" }
    });
    importFileBtn.disabled = bibFiles.length === 0;
    importFileBtn.addEventListener("click", async () => {
      const f = this.app.vault.getAbstractFileByPath(sel.value);
      if (!(f instanceof import_obsidian2.TFile)) return;
      importFileBtn.disabled = true;
      fileStatus.setText("\u6B63\u5728\u8BFB\u53D6\u5E76\u5BFC\u5165\u2026");
      try {
        const raw = await this.app.vault.read(f);
        const ext = f.extension.toLowerCase();
        const entries = ext === "json" ? parseCslJson(raw) : ext === "bib" ? parseBibTeX(raw) : parseRisOrEnw(raw);
        let added = 0;
        for (const e of entries) {
          const r = await this.store.addOrUpdateImportedEntry(e, this.defaultCollectionId);
          if (r.created) added++;
        }
        new import_obsidian2.Notice(`\u5DF2\u4ECE ${f.name} \u5BFC\u5165 ${entries.length} \u7BC7\uFF08\u65B0\u589E ${added} \u7BC7\uFF09\u3002`);
        this.close();
      } catch (err) {
        fileStatus.setText(`\u5BFC\u5165\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      } finally {
        importFileBtn.disabled = false;
      }
    });
  }
  renderScanPdfTab(container) {
    container.createDiv({
      cls: "sl-hint",
      text: "\u626B\u63CF\u77E5\u8BC6\u5E93\u5185\u6307\u5B9A\u6587\u4EF6\u5939\uFF08\u7559\u7A7A\u5219\u626B\u63CF\u5168\u5E93\uFF09\u7684 PDF \u6587\u4EF6\uFF0C\u81EA\u52A8\u8BFB\u53D6\u524D 128KB \u63D0\u53D6 DOI \u5E76\u8054\u7F51\u8865\u5168\u4F5C\u8005/\u671F\u520A/\u5206\u533A\uFF1B\u65E0 DOI \u7684\u4E66\u7C4D\u6216\u8BB2\u4E49\u6309\u6587\u4EF6\u540D\u76F4\u63A5\u5EFA\u6863\u3002"
    });
    const folderInput = container.createEl("input", {
      cls: "sl-input",
      attr: { type: "text", placeholder: "\u8F93\u5165\u5E93\u5185\u76EE\u5F55\u8DEF\u5F84\uFF08\u4F8B\u5982 12 \u539F\u59CB\u6559\u6750\u4E0E\u8BB2\u4E49\uFF0C\u7559\u7A7A\u626B\u5168\u5E93\uFF09" }
    });
    const onlineCheckRow = container.createEl("label", { cls: "sl-checkbox-row" });
    const onlineCheck = onlineCheckRow.createEl("input", { attr: { type: "checkbox" } });
    onlineCheck.checked = true;
    onlineCheckRow.createSpan({ text: "\u63D0\u53D6\u5230 DOI \u65F6\u81EA\u52A8\u8054\u7F51\u8865\u5168\u5143\u6570\u636E\uFF08Crossref / OpenAlex\uFF09" });
    const statusEl = container.createDiv({ cls: "sl-status-msg" });
    const footer = container.createDiv({ cls: "sl-modal-footer" });
    const scanBtn = footer.createEl("button", {
      cls: "mod-cta",
      text: "\u5F00\u59CB\u626B\u63CF\u5E76\u5165\u5E93",
      attr: { type: "button" }
    });
    scanBtn.addEventListener("click", async () => {
      const prefix = folderInput.value.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
      const pdfs = this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "pdf").filter((f) => !prefix || f.path.startsWith(`${prefix}/`) || f.path === prefix);
      if (pdfs.length === 0) {
        statusEl.setText("\u8BE5\u76EE\u5F55\u4E0B\u672A\u627E\u5230 PDF \u6587\u4EF6\u3002");
        return;
      }
      scanBtn.disabled = true;
      let added = 0;
      let enriched = 0;
      for (let i = 0; i < pdfs.length; i++) {
        const pdf = pdfs[i];
        statusEl.setText(`\u6B63\u5728\u5904\u7406 (${i + 1}/${pdfs.length})\uFF1A${pdf.name}`);
        if (this.store.findItemByPdfPath(pdf.path)) {
          continue;
        }
        let entry = null;
        if (onlineCheck.checked) {
          try {
            const buf = await this.app.vault.readBinary(pdf);
            const doi = extractDoiFromPdfBytes(buf);
            if (doi) {
              entry = await fetchByDoi(doi);
              entry.pdfPath = pdf.path;
              enriched++;
            }
          } catch {
          }
        }
        if (!entry) {
          const yearMatch = pdf.basename.match(/\b(19\d{2}|20\d{2})\b/);
          entry = {
            title: pdf.basename,
            itemType: "journalArticle",
            authors: [],
            year: yearMatch?.[1] ?? "",
            journal: "",
            pdfPath: pdf.path
          };
        }
        const res = await this.store.addOrUpdateImportedEntry(entry, this.defaultCollectionId);
        if (res.created) {
          added++;
          if (this.settings.autoRenamePdf) {
            await this.store.archivePdfIfEnabled(res.item);
          }
        }
      }
      new import_obsidian2.Notice(`PDF \u626B\u63CF\u5B8C\u6210\uFF1A\u65B0\u589E ${added} \u7BC7\uFF08\u5176\u4E2D ${enriched} \u7BC7\u901A\u8FC7 DOI \u81EA\u52A8\u8865\u5168\u5143\u6570\u636E\uFF09\u3002`);
      this.close();
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var InsertCitationModal = class extends import_obsidian2.FuzzySuggestModal {
  items;
  onPick;
  constructor(app, items, onPick) {
    super(app);
    this.items = items;
    this.onPick = onPick;
    this.setPlaceholder("\u641C\u7D22\u6587\u732E\u6807\u9898\u3001\u4F5C\u8005\u3001\u5E74\u4EFD\u3001\u671F\u520A\u6216 CiteKey \u63D2\u5165\u5F15\u7528\u2026");
  }
  getItems() {
    return this.items;
  }
  getItemText(item) {
    return `${item.title} ${item.titleZh ?? ""} ${formatShortAuthors(item.authors)} ${item.year} ${item.journal} @${item.citekey}`;
  }
  onChooseItem(item) {
    this.onPick(item);
  }
};
var ReadingStatsModal = class extends import_obsidian2.Modal {
  items;
  constructor(app, items) {
    super(app);
    this.items = items;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal sl-stats-modal");
    contentEl.createEl("h3", { cls: "sl-modal-title", text: "\u6587\u732E\u5E93\u9605\u8BFB\u7EDF\u8BA1\u770B\u677F" });
    const total = this.items.length;
    const totalMinutes = Math.round(
      this.items.reduce((acc, i) => acc + (i.readingSeconds || 0), 0) / 60
    );
    const deepCount = this.items.filter((i) => i.status === "deep" || i.status === "synthesized").length;
    const topRankCount = this.items.filter(
      (i) => i.journalRank?.casTop || i.journalRank?.casMajor?.includes("1\u533A") || i.journalRank?.cssci || i.journalRank?.ccf === "CCF-A"
    ).length;
    const kpiGrid = contentEl.createDiv({ cls: "sl-kpi-grid" });
    const kpis = [
      ["\u603B\u6587\u732E\u6570", `${total} \u7BC7`],
      ["\u5DF2\u7CBE\u8BFB / \u5165\u5361", `${deepCount} \u7BC7`],
      ["\u9AD8\u5206\u533A / \u6838\u5FC3", `${topRankCount} \u7BC7`],
      ["\u7D2F\u8BA1\u7CBE\u8BFB\u65F6\u957F", `${totalMinutes} \u5206\u949F`]
    ];
    for (const [label, val] of kpis) {
      const box = kpiGrid.createDiv({ cls: "sl-kpi-card" });
      box.createDiv({ cls: "sl-kpi-val", text: val });
      box.createDiv({ cls: "sl-kpi-label", text: label });
    }
    contentEl.createEl("h4", { text: "\u9605\u8BFB\u72B6\u6001\u5206\u5E03" });
    const statusOrder = ["unread", "skimming", "reading", "deep", "synthesized"];
    const bars = contentEl.createDiv({ cls: "sl-stat-bars" });
    for (const st of statusOrder) {
      const cnt = this.items.filter((i) => i.status === st).length;
      const pct = total > 0 ? Math.round(cnt / total * 100) : 0;
      const row = bars.createDiv({ cls: "sl-stat-row" });
      row.createSpan({ cls: "sl-stat-name", text: READING_STATUS_LABELS[st] });
      const track = row.createDiv({ cls: "sl-stat-track" });
      const fill = track.createDiv({ cls: `sl-stat-fill sl-st-${st}` });
      fill.style.width = `${pct}%`;
      row.createSpan({ cls: "sl-stat-num", text: `${cnt} (${pct}%)` });
    }
    const yearMap = /* @__PURE__ */ new Map();
    for (const it of this.items) {
      const y = it.year || "\u672A\u77E5";
      yearMap.set(y, (yearMap.get(y) ?? 0) + 1);
    }
    const sortedYears = Array.from(yearMap.entries()).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 8);
    if (sortedYears.length > 0) {
      contentEl.createEl("h4", { text: "\u53D1\u8868\u5E74\u4EFD\u5206\u5E03\uFF08\u8FD1 8 \u4E2A\u5E74\u4EFD\uFF09" });
      const maxY = Math.max(...sortedYears.map((x) => x[1]), 1);
      const yBars = contentEl.createDiv({ cls: "sl-stat-bars" });
      for (const [yr, cnt] of sortedYears) {
        const row = yBars.createDiv({ cls: "sl-stat-row" });
        row.createSpan({ cls: "sl-stat-name", text: yr });
        const track = row.createDiv({ cls: "sl-stat-track" });
        const fill = track.createDiv({ cls: "sl-stat-fill sl-st-year" });
        fill.style.width = `${Math.round(cnt / maxY * 100)}%`;
        row.createSpan({ cls: "sl-stat-num", text: `${cnt} \u7BC7` });
      }
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};
var SimpleTextPromptModal = class extends import_obsidian2.Modal {
  titleText;
  placeholder;
  multiline;
  onSubmit;
  constructor(app, titleText, placeholder, onSubmit, multiline = false) {
    super(app);
    this.titleText = titleText;
    this.placeholder = placeholder;
    this.multiline = multiline;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-modal");
    contentEl.createEl("h3", { cls: "sl-modal-title", text: this.titleText });
    const field = this.multiline ? contentEl.createEl("textarea", {
      cls: "sl-textarea",
      attr: { rows: "8", placeholder: this.placeholder }
    }) : contentEl.createEl("input", {
      cls: "sl-input",
      attr: { type: "text", placeholder: this.placeholder }
    });
    const footer = contentEl.createDiv({ cls: "sl-modal-footer" });
    const cancelBtn = footer.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
    const okBtn = footer.createEl("button", { cls: "mod-cta", text: "\u786E\u5B9A", attr: { type: "button" } });
    const submit = async () => {
      const val = field.value.trim();
      if (!val) return;
      okBtn.disabled = true;
      try {
        await this.onSubmit(val);
        this.close();
      } finally {
        okBtn.disabled = false;
      }
    };
    cancelBtn.addEventListener("click", () => this.close());
    okBtn.addEventListener("click", () => void submit());
    if (!this.multiline) {
      field.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          void submit();
        }
      });
    }
    window.setTimeout(() => field.focus(), 30);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/library-view.ts
var SCHOLAR_LIBRARY_VIEW_TYPE = "scholar-library-view";
var ALL_COLUMN_DEFS = [
  { key: "title", label: "\u6807\u9898" },
  { key: "authors", label: "\u4F5C\u8005" },
  { key: "year", label: "\u5E74\u4EFD" },
  { key: "journal", label: "\u671F\u520A/\u4F1A\u8BAE" },
  { key: "rank", label: "\u5206\u533A\u4E0E IF" },
  { key: "status", label: "\u72B6\u6001" },
  { key: "progress", label: "\u8FDB\u5EA6" },
  { key: "rating", label: "\u661F\u7EA7" },
  { key: "citekey", label: "CiteKey" }
];
var ScholarLibraryView = class extends import_obsidian3.ItemView {
  actions;
  filterMode = { type: "all" };
  searchQuery = "";
  sortKey = "dateAdded";
  sortAsc = false;
  selectedId = null;
  checkedIds = /* @__PURE__ */ new Set();
  inspectorTab = "info";
  unsubscribe = null;
  leftEl;
  tableHostEl;
  batchBarEl;
  inspectorEl;
  countLabelEl;
  constructor(leaf, actions) {
    super(leaf);
    this.actions = actions;
  }
  getViewType() {
    return SCHOLAR_LIBRARY_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u6587\u732E\u7BA1\u7406\u53F0";
  }
  getIcon() {
    return "library";
  }
  async onOpen() {
    this.buildLayout();
    this.renderAll();
    this.unsubscribe = this.actions.getStore().onChange(() => this.renderAll());
  }
  async onClose() {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.contentEl.empty();
  }
  buildLayout() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-workbench-root");
    const topBar = contentEl.createDiv({ cls: "sl-topbar" });
    const searchWrap = topBar.createDiv({ cls: "sl-search-wrap" });
    const searchIcon = searchWrap.createSpan({ cls: "sl-icon" });
    (0, import_obsidian3.setIcon)(searchIcon, "search");
    const searchInput = searchWrap.createEl("input", {
      cls: "sl-search-input",
      attr: { type: "search", placeholder: "\u641C\u7D22\u6807\u9898\u3001\u4F5C\u8005\u3001\u671F\u520A\u3001DOI \u6216\u6807\u7B7E\u2026" }
    });
    searchInput.value = this.searchQuery;
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.trim().toLowerCase();
      this.renderCenterTable();
    });
    this.countLabelEl = topBar.createSpan({ cls: "sl-count-label", text: "0 \u7BC7" });
    const topRight = topBar.createDiv({ cls: "sl-topbar-actions" });
    const readerBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "\u6253\u5F00\u4F34\u8BFB\u4E0E\u53CC\u8BED\u7FFB\u8BD1\u9762\u677F" }
    });
    (0, import_obsidian3.setIcon)(readerBtn, "languages");
    readerBtn.addEventListener("click", () => {
      const cur = this.selectedId ? this.actions.getStore().getItemById(this.selectedId) : void 0;
      void this.actions.onOpenReaderPanel(cur);
    });
    const colsBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "\u914D\u7F6E\u8868\u683C\u663E\u793A\u5217" }
    });
    (0, import_obsidian3.setIcon)(colsBtn, "columns-3");
    colsBtn.addEventListener("click", (ev) => this.openColumnMenu(ev));
    const statsBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "\u9605\u8BFB\u7EDF\u8BA1" }
    });
    (0, import_obsidian3.setIcon)(statsBtn, "bar-chart-3");
    statsBtn.addEventListener("click", () => {
      new ReadingStatsModal(this.app, this.actions.getStore().getAllItems()).open();
    });
    const moreBtn = topRight.createEl("button", {
      cls: "sl-icon-ghost",
      attr: { type: "button", title: "\u66F4\u591A\u5165\u5E93\u4E0E\u540C\u6B65\u64CD\u4F5C" }
    });
    (0, import_obsidian3.setIcon)(moreBtn, "more-horizontal");
    moreBtn.addEventListener("click", (ev) => this.openTopMoreMenu(ev));
    const addBtn = this.makeBarBtn(topRight, "plus", "\u5BFC\u5165", "sl-btn-primary-mono");
    addBtn.addEventListener("click", () => {
      const colId = this.filterMode.type === "collection" ? this.filterMode.id : void 0;
      new ImportLiteratureModal(
        this.app,
        this.actions.getStore(),
        this.actions.getSettings(),
        "identifier",
        colId
      ).open();
    });
    const body = contentEl.createDiv({ cls: "sl-three-pane" });
    this.leftEl = body.createDiv({ cls: "sl-pane-left" });
    const centerPane = body.createDiv({ cls: "sl-pane-center" });
    this.batchBarEl = centerPane.createDiv({ cls: "sl-batch-bar is-hidden" });
    this.tableHostEl = centerPane.createDiv({ cls: "sl-table-host" });
    this.inspectorEl = body.createDiv({ cls: "sl-pane-right" });
  }
  makeBarBtn(parent, icon, text, extraCls = "") {
    const btn = parent.createEl("button", {
      cls: `sl-bar-btn ${extraCls}`.trim(),
      attr: { type: "button" }
    });
    const ic = btn.createSpan({ cls: "sl-icon" });
    (0, import_obsidian3.setIcon)(ic, icon);
    btn.createSpan({ text });
    return btn;
  }
  openTopMoreMenu(ev) {
    const menu = new import_obsidian3.Menu();
    menu.addItem((item) => {
      item.setTitle("\u540C\u6B65 Zotero \u6587\u732E\u5E93\u2026").setIcon("refresh-ccw").onClick(() => {
        new ImportLiteratureModal(
          this.app,
          this.actions.getStore(),
          this.actions.getSettings(),
          "zotero"
        ).open();
      });
    });
    menu.addItem((item) => {
      item.setTitle("\u626B\u63CF\u672C\u5730\u76EE\u5F55 PDF \u5165\u5E93\u2026").setIcon("folder-search").onClick(() => {
        new ImportLiteratureModal(
          this.app,
          this.actions.getStore(),
          this.actions.getSettings(),
          "scan-pdf"
        ).open();
      });
    });
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u6279\u91CF\u5237\u65B0\u5F53\u524D\u89C6\u56FE\u671F\u520A\u5206\u533A\u4E0E IF").setIcon("award").onClick(() => void this.batchRefreshRanks(this.getFilteredItems()));
    });
    menu.showAtMouseEvent(ev);
  }
  openColumnMenu(ev) {
    const menu = new import_obsidian3.Menu();
    const settings = this.actions.getSettings();
    for (const def of ALL_COLUMN_DEFS) {
      if (def.key === "title") continue;
      const visible = settings.visibleColumns.includes(def.key);
      menu.addItem((item) => {
        item.setTitle(def.label).setChecked(visible).onClick(async () => {
          if (visible) {
            settings.visibleColumns = settings.visibleColumns.filter((c) => c !== def.key);
          } else {
            settings.visibleColumns.push(def.key);
          }
          await this.actions.saveSettings();
          this.renderCenterTable();
        });
      });
    }
    menu.showAtMouseEvent(ev);
  }
  renderAll() {
    this.renderLeftSidebar();
    this.renderCenterTable();
    this.renderInspector();
  }
  renderLeftSidebar() {
    const store = this.actions.getStore();
    const items = store.getAllItems();
    const el = this.leftEl;
    el.empty();
    const navItem = (parent, iconName, label, count, active, onClick, extra) => {
      const row = parent.createDiv({ cls: `sl-nav-item ${active ? "is-active" : ""}` });
      const ic = row.createSpan({ cls: "sl-nav-icon" });
      if (extra?.color) ic.style.color = extra.color;
      (0, import_obsidian3.setIcon)(ic, iconName);
      row.createSpan({ cls: "sl-nav-label", text: label });
      row.createSpan({ cls: "sl-nav-count", text: String(count) });
      if (extra?.onDelete) {
        const del = row.createEl("button", {
          cls: "sl-nav-del",
          attr: { type: "button", title: "\u5220\u9664\u6536\u85CF\u5939" }
        });
        (0, import_obsidian3.setIcon)(del, "x");
        del.addEventListener("click", (ev) => {
          ev.stopPropagation();
          extra.onDelete();
        });
      }
      row.addEventListener("click", () => {
        onClick();
        this.renderAll();
      });
    };
    const secSmart = el.createDiv({ cls: "sl-nav-section" });
    secSmart.createDiv({ cls: "sl-nav-heading", text: "\u6587\u5E93\u89C6\u56FE" });
    navItem(secSmart, "layers", "\u5168\u90E8\u6587\u732E", items.length, this.filterMode.type === "all", () => {
      this.filterMode = { type: "all" };
    });
    navItem(
      secSmart,
      "star",
      "\u661F\u6807\u6536\u85CF",
      items.filter((i) => i.starred).length,
      this.filterMode.type === "starred",
      () => {
        this.filterMode = { type: "starred" };
      }
    );
    navItem(
      secSmart,
      "award",
      "\u9AD8\u5206\u533A / \u6838\u5FC3",
      items.filter((i) => this.isTopRankItem(i)).length,
      this.filterMode.type === "top-rank",
      () => {
        this.filterMode = { type: "top-rank" };
      }
    );
    const secStatus = el.createDiv({ cls: "sl-nav-section" });
    secStatus.createDiv({ cls: "sl-nav-heading", text: "\u9605\u8BFB\u72B6\u6001" });
    const statusOrder = ["unread", "skimming", "reading", "deep", "synthesized"];
    for (const st of statusOrder) {
      navItem(
        secStatus,
        "circle-dot",
        READING_STATUS_LABELS[st],
        items.filter((i) => i.status === st).length,
        this.filterMode.type === "status" && this.filterMode.status === st,
        () => {
          this.filterMode = { type: "status", status: st };
        }
      );
    }
    const secCols = el.createDiv({ cls: "sl-nav-section" });
    const colHead = secCols.createDiv({ cls: "sl-nav-heading-row" });
    colHead.createSpan({ cls: "sl-nav-heading", text: "\u6536\u85CF\u5939" });
    const addColBtn = colHead.createEl("button", {
      cls: "sl-tiny-icon-btn",
      attr: { type: "button", title: "\u65B0\u5EFA\u6536\u85CF\u5939" }
    });
    (0, import_obsidian3.setIcon)(addColBtn, "folder-plus");
    addColBtn.addEventListener("click", () => {
      new SimpleTextPromptModal(this.app, "\u65B0\u5EFA\u6587\u732E\u6536\u85CF\u5939", "\u8F93\u5165\u6536\u85CF\u5939\u540D\u79F0\uFF08\u5982 \u56E0\u679C\u63A8\u65AD / \u4F9D\u604B\u4E0E\u517B\u80B2\uFF09", (name) => {
        store.addCollection(name);
      }).open();
    });
    for (const col of store.getCollections()) {
      const cnt = items.filter((i) => i.collections.includes(col.id)).length;
      navItem(
        secCols,
        "folder",
        col.name,
        cnt,
        this.filterMode.type === "collection" && this.filterMode.id === col.id,
        () => {
          this.filterMode = { type: "collection", id: col.id };
        },
        {
          color: col.color,
          onDelete: () => {
            store.deleteCollection(col.id);
            if (this.filterMode.type === "collection" && this.filterMode.id === col.id) {
              this.filterMode = { type: "all" };
            }
          }
        }
      );
    }
    const tagCounts = /* @__PURE__ */ new Map();
    for (const it of items) {
      for (const tg of it.tags) {
        tagCounts.set(tg, (tagCounts.get(tg) ?? 0) + 1);
      }
    }
    if (tagCounts.size > 0) {
      const secTags = el.createDiv({ cls: "sl-nav-section" });
      secTags.createDiv({ cls: "sl-nav-heading", text: "\u6807\u7B7E" });
      const cloud = secTags.createDiv({ cls: "sl-tag-cloud" });
      for (const [tg, cnt] of Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 24)) {
        const chip = cloud.createEl("button", {
          cls: `sl-tag-chip ${this.filterMode.type === "tag" && this.filterMode.tag === tg ? "is-active" : ""}`,
          text: `#${tg} (${cnt})`,
          attr: { type: "button" }
        });
        chip.addEventListener("click", () => {
          this.filterMode = this.filterMode.type === "tag" && this.filterMode.tag === tg ? { type: "all" } : { type: "tag", tag: tg };
          this.renderAll();
        });
      }
    }
  }
  isTopRankItem(i) {
    const r = i.journalRank;
    if (!r) return false;
    return Boolean(
      r.casTop || r.casMajor?.includes("1\u533A") || r.jcr === "Q1" || r.cssci || r.ccf === "CCF-A" || r.ccf === "CCF-T1"
    );
  }
  getFilteredItems() {
    const items = this.actions.getStore().getAllItems();
    const filtered = items.filter((it) => {
      const m = this.filterMode;
      if (m.type === "starred" && !it.starred) return false;
      if (m.type === "top-rank" && !this.isTopRankItem(it)) return false;
      if (m.type === "status" && it.status !== m.status) return false;
      if (m.type === "collection" && !it.collections.includes(m.id)) return false;
      if (m.type === "tag" && !it.tags.includes(m.tag)) return false;
      if (this.searchQuery) {
        const hay = [
          it.title,
          it.titleZh ?? "",
          formatShortAuthors(it.authors),
          it.year,
          it.journal,
          it.doi ?? "",
          it.citekey,
          it.tags.join(" "),
          it.keywords.join(" "),
          it.journalRank?.casMajor ?? "",
          it.journalRank?.ccf ?? ""
        ].join(" ").toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });
    const dir = this.sortAsc ? 1 : -1;
    filtered.sort((a, b) => {
      switch (this.sortKey) {
        case "year":
          return a.year.localeCompare(b.year) * dir;
        case "title":
          return a.title.localeCompare(b.title, "zh-CN") * dir;
        case "authors":
          return formatShortAuthors(a.authors).localeCompare(formatShortAuthors(b.authors), "zh-CN") * dir;
        case "journal":
          return a.journal.localeCompare(b.journal, "zh-CN") * dir;
        case "rating":
          return (a.rating - b.rating) * dir;
        case "progress":
          return (a.readingProgress - b.readingProgress) * dir;
        case "dateAdded":
        default:
          return a.dateAdded.localeCompare(b.dateAdded) * dir;
      }
    });
    return filtered;
  }
  renderBatchBar() {
    const ids = Array.from(this.checkedIds);
    const bar = this.batchBarEl;
    bar.empty();
    if (ids.length === 0) {
      bar.addClass("is-hidden");
      return;
    }
    bar.removeClass("is-hidden");
    const store = this.actions.getStore();
    const selectedItems = ids.map((id) => store.getItemById(id)).filter((x) => !!x);
    bar.createSpan({ cls: "sl-batch-count", text: `\u5DF2\u9009 ${selectedItems.length} \u7BC7` });
    const colTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: "\u79FB\u5165\u6536\u85CF\u5939 \u25BE",
      attr: { type: "button" }
    });
    colTrigger.addEventListener("click", (ev) => {
      const cols = store.getCollections();
      if (cols.length === 0) {
        new import_obsidian3.Notice("\u8BF7\u5148\u5728\u5DE6\u4FA7\u680F\u65B0\u5EFA\u6536\u85CF\u5939\u3002");
        return;
      }
      const menu = new import_obsidian3.Menu();
      for (const c of cols) {
        menu.addItem((mi) => {
          mi.setTitle(c.name).onClick(() => {
            for (const it of selectedItems) {
              if (!it.collections.includes(c.id)) {
                store.updateItem(it.id, { collections: [...it.collections, c.id] });
              }
            }
            new import_obsidian3.Notice(`\u5DF2\u5C06 ${selectedItems.length} \u7BC7\u6587\u732E\u52A0\u5165\u300C${c.name}\u300D\u3002`);
          });
        });
      }
      menu.showAtMouseEvent(ev);
    });
    const stTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: "\u9605\u8BFB\u72B6\u6001 \u25BE",
      attr: { type: "button" }
    });
    stTrigger.addEventListener("click", (ev) => {
      const menu = new import_obsidian3.Menu();
      ["unread", "skimming", "reading", "deep", "synthesized"].forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(READING_STATUS_LABELS[st]).onClick(() => {
            for (const it of selectedItems) {
              store.updateItem(it.id, { status: st });
            }
            new import_obsidian3.Notice(`\u5DF2\u66F4\u65B0 ${selectedItems.length} \u7BC7\u6587\u732E\u9605\u8BFB\u72B6\u6001\u3002`);
          });
        });
      });
      menu.showAtMouseEvent(ev);
    });
    const copyApaBtn = bar.createEl("button", { cls: "sl-btn", text: "\u590D\u5236 APA7", attr: { type: "button" } });
    copyApaBtn.addEventListener("click", async () => {
      const txt = selectedItems.map((i) => formatCitation(i, "apa7")).join("\n\n");
      await navigator.clipboard.writeText(txt);
      new import_obsidian3.Notice(`\u5DF2\u590D\u5236 ${selectedItems.length} \u6761 APA 7th \u53C2\u8003\u6587\u732E\u3002`);
    });
    const copyBibBtn = bar.createEl("button", { cls: "sl-btn", text: "\u590D\u5236 BibTeX", attr: { type: "button" } });
    copyBibBtn.addEventListener("click", async () => {
      const txt = selectedItems.map((i) => formatBibTeX(i)).join("\n\n");
      await navigator.clipboard.writeText(txt);
      new import_obsidian3.Notice(`\u5DF2\u590D\u5236 ${selectedItems.length} \u6761 BibTeX\u3002`);
    });
    const rankBtn = bar.createEl("button", { cls: "sl-btn", text: "\u5237\u5206\u533A", attr: { type: "button" } });
    rankBtn.addEventListener("click", () => void this.batchRefreshRanks(selectedItems));
    const delBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-danger",
      text: "\u5220\u9664",
      attr: { type: "button" }
    });
    delBtn.addEventListener("click", () => {
      store.deleteItems(ids);
      this.checkedIds.clear();
      if (this.selectedId && ids.includes(this.selectedId)) this.selectedId = null;
      new import_obsidian3.Notice(`\u5DF2\u4ECE\u6587\u732E\u5E93\u79FB\u9664 ${ids.length} \u6761\u8BB0\u5F55\uFF08\u4E0D\u5220\u9664\u539F PDF \u4E0E\u7B14\u8BB0\u6587\u4EF6\uFF09\u3002`);
    });
    const clearBtn = bar.createEl("button", { cls: "sl-btn", text: "\u53D6\u6D88\u9009\u62E9", attr: { type: "button" } });
    clearBtn.addEventListener("click", () => {
      this.checkedIds.clear();
      this.renderCenterTable();
    });
  }
  renderCenterTable() {
    const items = this.getFilteredItems();
    this.countLabelEl.setText(`${items.length} \u7BC7`);
    this.renderBatchBar();
    const host = this.tableHostEl;
    host.empty();
    if (items.length === 0) {
      const empty = host.createDiv({ cls: "sl-empty" });
      const ic = empty.createDiv({ cls: "sl-empty-icon" });
      (0, import_obsidian3.setIcon)(ic, "book-open");
      empty.createDiv({ cls: "sl-empty-title", text: "\u5F53\u524D\u89C6\u56FE\u6682\u65E0\u6587\u732E" });
      empty.createDiv({
        cls: "sl-empty-desc",
        text: "\u70B9\u51FB\u9876\u90E8\u300C\u5BFC\u5165\u6587\u732E\u300D\u8F93\u5165 DOI / arXiv / BibTeX / \u77E5\u7F51 .enw\uFF0C\u6216\u300C\u540C\u6B65 Zotero\u300D/\u300C\u626B\u63CF PDF\u300D\u5FEB\u901F\u5EFA\u5E93\u3002"
      });
      return;
    }
    const cols = this.actions.getSettings().visibleColumns;
    const table = host.createEl("table", { cls: "sl-table" });
    const thead = table.createEl("thead");
    const htr = thead.createEl("tr");
    const chkTh = htr.createEl("th", { cls: "sl-col-check" });
    const masterChk = chkTh.createEl("input", { attr: { type: "checkbox" } });
    masterChk.checked = items.length > 0 && items.every((i) => this.checkedIds.has(i.id));
    masterChk.addEventListener("change", () => {
      if (masterChk.checked) items.forEach((i) => this.checkedIds.add(i.id));
      else this.checkedIds.clear();
      this.renderCenterTable();
    });
    htr.createEl("th", { cls: "sl-col-star", text: "\u2605" });
    const sortableCols = {
      title: "title",
      authors: "authors",
      year: "year",
      journal: "journal",
      progress: "progress",
      rating: "rating"
    };
    for (const def of ALL_COLUMN_DEFS) {
      if (def.key !== "title" && !cols.includes(def.key)) continue;
      const th = htr.createEl("th", { cls: `sl-col-${def.key}` });
      const sortField = sortableCols[def.key];
      const arrow = sortField && this.sortKey === sortField ? this.sortAsc ? " \u2191" : " \u2193" : "";
      th.setText(`${def.label}${arrow}`);
      if (sortField) {
        th.addClass("is-sortable");
        th.addEventListener("click", () => {
          if (this.sortKey === sortField) this.sortAsc = !this.sortAsc;
          else {
            this.sortKey = sortField;
            this.sortAsc = sortField === "title" || sortField === "authors";
          }
          this.renderCenterTable();
        });
      }
    }
    htr.createEl("th", { cls: "sl-col-actions", text: "\u5FEB\u6377" });
    const tbody = table.createEl("tbody");
    const store = this.actions.getStore();
    for (const item of items) {
      const tr = tbody.createEl("tr", {
        cls: `sl-row ${this.selectedId === item.id ? "is-selected" : ""}`
      });
      tr.addEventListener("click", () => {
        this.selectedId = item.id;
        this.renderCenterTable();
        this.renderInspector();
      });
      const tdChk = tr.createEl("td", { cls: "sl-col-check" });
      const chk = tdChk.createEl("input", { attr: { type: "checkbox" } });
      chk.checked = this.checkedIds.has(item.id);
      chk.addEventListener("click", (ev) => ev.stopPropagation());
      chk.addEventListener("change", () => {
        if (chk.checked) this.checkedIds.add(item.id);
        else this.checkedIds.delete(item.id);
        this.renderBatchBar();
      });
      const tdStar = tr.createEl("td", { cls: "sl-col-star" });
      const starBtn = tdStar.createEl("button", {
        cls: `sl-star-btn ${item.starred ? "is-starred" : ""}`,
        text: item.starred ? "\u2605" : "\u2606",
        attr: { type: "button" }
      });
      starBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        store.updateItem(item.id, { starred: !item.starred });
      });
      const tdTitle = tr.createEl("td", { cls: "sl-col-title" });
      tdTitle.createDiv({ cls: "sl-title-main", text: item.title });
      if (item.titleZh) {
        tdTitle.createDiv({ cls: "sl-title-sub", text: item.titleZh });
      }
      if (cols.includes("authors")) {
        tr.createEl("td", { cls: "sl-col-authors", text: formatShortAuthors(item.authors) });
      }
      if (cols.includes("year")) {
        tr.createEl("td", { cls: "sl-col-year", text: item.year || "\u2014" });
      }
      if (cols.includes("journal")) {
        tr.createEl("td", { cls: "sl-col-journal", text: item.journal || "\u2014" });
      }
      if (cols.includes("rank")) {
        const tdRank = tr.createEl("td", { cls: "sl-col-rank" });
        const badges = formatJournalRankBadges(item.journalRank);
        if (badges.length === 0) {
          tdRank.createSpan({ cls: "sl-muted", text: "\u2014" });
        } else {
          const wrap = tdRank.createDiv({ cls: "sl-rank-wrap" });
          for (const b of badges.slice(0, 3)) {
            wrap.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
          }
        }
      }
      if (cols.includes("status")) {
        const tdSt = tr.createEl("td", { cls: "sl-col-status" });
        tdSt.createSpan({
          cls: `sl-status-chip sl-st-${item.status}`,
          text: READING_STATUS_LABELS[item.status]
        });
      }
      if (cols.includes("progress")) {
        const tdProg = tr.createEl("td", { cls: "sl-col-progress" });
        const bar = tdProg.createDiv({ cls: "sl-mini-progress" });
        const fill = bar.createDiv({ cls: "sl-mini-progress-fill" });
        fill.style.width = `${item.readingProgress || 0}%`;
        tdProg.createSpan({ cls: "sl-prog-text", text: `${item.readingProgress || 0}%` });
      }
      if (cols.includes("rating")) {
        const tdRate = tr.createEl("td", { cls: "sl-col-rating" });
        const stars = tdRate.createDiv({ cls: "sl-rating-stars" });
        for (let r = 1; r <= 5; r++) {
          const s = stars.createSpan({
            cls: `sl-rate-star ${r <= item.rating ? "is-on" : ""}`,
            text: "\u2605"
          });
          s.addEventListener("click", (ev) => {
            ev.stopPropagation();
            store.updateItem(item.id, { rating: item.rating === r ? 0 : r });
          });
        }
      }
      if (cols.includes("citekey")) {
        tr.createEl("td", { cls: "sl-col-citekey", text: `@${item.citekey}` });
      }
      const tdAct = tr.createEl("td", { cls: "sl-col-actions" });
      const actWrap = tdAct.createDiv({ cls: "sl-row-actions" });
      if (item.pdfPath) {
        const pdfBtn = actWrap.createEl("button", {
          cls: "sl-tiny-icon-btn",
          attr: { type: "button", title: `\u6253\u5F00 PDF\uFF08\u7B2C ${item.lastPage || 1} \u9875\uFF09` }
        });
        (0, import_obsidian3.setIcon)(pdfBtn, "file-text");
        pdfBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          void this.actions.onOpenPdfForItem(item);
        });
      }
      const noteBtn = actWrap.createEl("button", {
        cls: `sl-tiny-icon-btn ${item.notePath ? "is-linked" : ""}`,
        attr: { type: "button", title: item.notePath ? "\u6253\u5F00\u8BBA\u6587\u7CBE\u8BFB\u5361" : "\u6309\u6A21\u677F\u751F\u6210\u8BBA\u6587\u7CBE\u8BFB\u8BC1\u636E\u5361" }
      });
      (0, import_obsidian3.setIcon)(noteBtn, "notebook-pen");
      noteBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void this.actions.onOpenNoteForItem(item);
      });
    }
  }
  renderInspector() {
    const el = this.inspectorEl;
    el.empty();
    const store = this.actions.getStore();
    const item = this.selectedId ? store.getItemById(this.selectedId) : null;
    if (!item) {
      const placeholder = el.createDiv({ cls: "sl-inspector-empty" });
      placeholder.setText("\u5728\u5DE6\u4FA7\u5217\u8868\u4E2D\u70B9\u51FB\u4E00\u7BC7\u6587\u732E\uFF0C\u5373\u53EF\u67E5\u770B\u6216\u7F16\u8F91\u5143\u6570\u636E\u3001\u8BD1\u6587\u6458\u8981\u3001\u5F15\u6587\u683C\u5F0F\u4E0E\u5F15\u6587\u7F51\u7EDC\u3002");
      return;
    }
    const head = el.createDiv({ cls: "sl-insp-head" });
    head.createDiv({ cls: "sl-insp-title", text: item.title });
    const rankRow = head.createDiv({ cls: "sl-rank-wrap" });
    const badges = formatJournalRankBadges(item.journalRank);
    for (const b of badges) {
      rankRow.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
    }
    const refreshRankBtn = rankRow.createEl("button", {
      cls: "sl-inline-link",
      text: "\u5237\u65B0\u5206\u533A",
      attr: { type: "button" }
    });
    refreshRankBtn.addEventListener("click", async () => {
      if (!item.journal) {
        new import_obsidian3.Notice("\u8BF7\u5148\u586B\u5199\u671F\u520A\u540D\u79F0\u3002");
        return;
      }
      refreshRankBtn.disabled = true;
      const rank = await store.lookupRankForJournal(item.journal, true);
      if (rank) {
        store.updateItem(item.id, { journalRank: rank });
        new import_obsidian3.Notice(`\u5DF2\u66F4\u65B0\u671F\u520A\u5206\u533A\uFF08\u6765\u6E90\uFF1A${rank.source}\uFF09\u3002`);
      } else {
        new import_obsidian3.Notice("\u672A\u67E5\u5230\u8BE5\u671F\u520A\u5206\u533A\uFF0C\u53EF\u5728\u8BBE\u7F6E\u4E2D\u914D\u7F6E EasyScholar Key \u6216\u5BFC\u5165\u81EA\u5B9A\u4E49\u5206\u533A\u8868\u3002");
      }
      refreshRankBtn.disabled = false;
    });
    const quickRow = el.createDiv({ cls: "sl-insp-quick" });
    const openPdfBtn = quickRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: item.pdfPath ? `\u6253\u5F00 PDF (p.${item.lastPage || 1})` : "\u7ED1\u5B9A\u672C\u5730 PDF",
      attr: { type: "button" }
    });
    openPdfBtn.addEventListener("click", () => {
      if (item.pdfPath) {
        void this.actions.onOpenPdfForItem(item);
      } else {
        this.openBindPdfPicker(item);
      }
    });
    const openNoteBtn = quickRow.createEl("button", {
      cls: "sl-btn",
      text: item.notePath ? "\u6253\u5F00\u7CBE\u8BFB\u5361" : "\u751F\u6210\u7CBE\u8BFB\u5361",
      attr: { type: "button" }
    });
    openNoteBtn.addEventListener("click", () => void this.actions.onOpenNoteForItem(item));
    const openReadBtn = quickRow.createEl("button", {
      cls: "sl-btn",
      text: "\u4F34\u8BFB\u9762\u677F",
      attr: { type: "button" }
    });
    openReadBtn.addEventListener("click", () => void this.actions.onOpenReaderPanel(item));
    const subTabs = el.createDiv({ cls: "sl-subtabs" });
    const defs = [
      ["info", "\u8BE6\u60C5\u4E0E\u6458\u8981"],
      ["cite", "\u5F15\u6587\u5BFC\u51FA"],
      ["network", "\u5F15\u6587\u7F51\u7EDC"]
    ];
    for (const [k, label] of defs) {
      const b = subTabs.createEl("button", {
        cls: `sl-subtab ${this.inspectorTab === k ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" }
      });
      b.addEventListener("click", () => {
        this.inspectorTab = k;
        this.renderInspector();
      });
    }
    const body = el.createDiv({ cls: "sl-insp-body" });
    if (this.inspectorTab === "info") this.renderInspectorInfo(body, item);
    else if (this.inspectorTab === "cite") this.renderInspectorCite(body, item);
    else this.renderInspectorNetwork(body, item);
  }
  renderInspectorInfo(body, item) {
    const store = this.actions.getStore();
    const field = (label, val, onBlur) => {
      const row = body.createDiv({ cls: "sl-field" });
      row.createSpan({ cls: "sl-field-label", text: label });
      const inp = row.createEl("input", { cls: "sl-field-input", attr: { type: "text", value: val } });
      inp.addEventListener("change", () => onBlur(inp.value.trim()));
    };
    field("\u4E2D\u6587\u9898", item.titleZh ?? "", (v) => store.updateItem(item.id, { titleZh: v || void 0 }));
    field("CiteKey", item.citekey, (v) => store.updateItem(item.id, { citekey: v.replace(/_/g, "-") || item.citekey }));
    field("\u5E74\u4EFD", item.year, (v) => store.updateItem(item.id, { year: v }));
    field("\u671F\u520A/\u4F1A\u8BAE", item.journal, (v) => store.updateItem(item.id, { journal: v }));
    field("DOI", item.doi ?? "", (v) => store.updateItem(item.id, { doi: v || void 0 }));
    field(
      "\u6807\u7B7E\uFF08\u9017\u53F7\u5206\u9694\uFF09",
      item.tags.join(", "),
      (v) => store.updateItem(item.id, {
        tags: v.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
      })
    );
    const stRow = body.createDiv({ cls: "sl-field" });
    stRow.createSpan({ cls: "sl-field-label", text: "\u9605\u8BFB\u72B6\u6001" });
    const stBtn = stRow.createEl("button", {
      cls: "sl-field-menu-btn",
      attr: { type: "button" }
    });
    stBtn.createSpan({ text: READING_STATUS_LABELS[item.status] });
    const stChev = stBtn.createSpan({ cls: "sl-chev" });
    (0, import_obsidian3.setIcon)(stChev, "chevron-down");
    stBtn.addEventListener("click", (ev) => {
      const menu = new import_obsidian3.Menu();
      ["unread", "skimming", "reading", "deep", "synthesized"].forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(READING_STATUS_LABELS[st]).setChecked(st === item.status).onClick(() => store.updateItem(item.id, { status: st }));
        });
      });
      menu.showAtMouseEvent(ev);
    });
    const absSection = body.createDiv({ cls: "sl-abs-section" });
    const absBar = absSection.createDiv({ cls: "sl-abs-bar" });
    absBar.createSpan({ cls: "sl-field-label", text: "\u6458\u8981\uFF08\u5212\u8BCD\u53EF\u76F4\u63A5\u6253\u6279\u6CE8\uFF09" });
    const transBtn = absBar.createEl("button", {
      cls: "sl-inline-link",
      text: item.abstractZh ? "\u91CD\u8BD1\u6458\u8981" : "AI \u7FFB\u8BD1\u6458\u8981",
      attr: { type: "button" }
    });
    transBtn.addEventListener("click", async () => {
      if (!item.abstract?.trim()) {
        new import_obsidian3.Notice("\u8BE5\u6587\u732E\u6682\u65E0\u539F\u6587\u6458\u8981\u3002");
        return;
      }
      transBtn.disabled = true;
      transBtn.textContent = "\u7FFB\u8BD1\u4E2D\u2026";
      try {
        const zh = await this.actions.getBridge().translateAcademicText(item.abstract, item.title);
        store.updateItem(item.id, { abstractZh: zh });
      } catch (err) {
        new import_obsidian3.Notice(`\u6458\u8981\u7FFB\u8BD1\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`, 6e3);
      } finally {
        transBtn.disabled = false;
        transBtn.textContent = "\u91CD\u8BD1\u6458\u8981";
      }
    });
    const absBox = absSection.createDiv({
      cls: "sl-annotatable-text",
      text: item.abstract || "\uFF08\u6682\u65E0\u6458\u8981\uFF09"
    });
    this.attachSelectionAnnotateButton(absBox, item, "\u8BBA\u6587\u6458\u8981\u539F\u6587");
    if (item.abstractZh) {
      absSection.createDiv({ cls: "sl-field-label", text: "\u6458\u8981\u8BD1\u6587\uFF08\u5212\u8BCD\u53EF\u76F4\u63A5\u6253\u6279\u6CE8\uFF09" });
      const zhBox = absSection.createDiv({
        cls: "sl-annotatable-text sl-zh-box",
        text: item.abstractZh
      });
      this.attachSelectionAnnotateButton(zhBox, item, "\u8BBA\u6587\u6458\u8981\u4E2D\u6587\u8BD1\u6587");
    }
  }
  /**
   * Enable direct text-selection annotation inside abstract/translation boxes -> bridges straight into collab-annotations!
   */
  attachSelectionAnnotateButton(box, item, sourceTag) {
    box.addEventListener("mouseup", () => {
      const sel = box.ownerDocument.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const quote = sel.toString().trim();
      if (quote.length < 2) return;
      if (!box.contains(sel.anchorNode)) return;
      const r = sel.getRangeAt(0).getBoundingClientRect();
      const anchorRect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      const existing = box.parentElement?.querySelector(".sl-inline-annotate-pill");
      existing?.remove();
      const pill = box.parentElement?.createEl("button", {
        cls: "sl-inline-annotate-pill",
        text: "+ \u5C31\u5730\u6279\u6CE8\u5BF9\u8BDD",
        attr: { type: "button" }
      });
      if (!pill) return;
      pill.addEventListener("mousedown", (ev) => ev.preventDefault());
      pill.addEventListener("click", async () => {
        pill.remove();
        let targetNotePath = item.notePath;
        if (!targetNotePath && !item.pdfPath) {
          const noteFile = await this.actions.getStore().ensureLiteratureNote(item);
          targetNotePath = noteFile.path;
        }
        await this.actions.getBridge().triggerAnnotationFromReader({
          targetFilePath: targetNotePath,
          pdfPath: item.pdfPath,
          pdfPage: item.lastPage || 1,
          quote,
          sourceLabel: `${item.title.slice(0, 36)} \xB7 ${sourceTag}`,
          sourceTag,
          extraContext: item.abstract ?? item.title,
          anchorRect
        });
      });
    });
  }
  renderInspectorCite(body, item) {
    const styles = ["apa7", "gbt7714", "ieee", "bibtex"];
    const keyRow = body.createDiv({ cls: "sl-cite-block" });
    keyRow.createDiv({ cls: "sl-field-label", text: "Markdown \u884C\u5185\u5F15\u6587\u952E" });
    const kCode = keyRow.createEl("code", { cls: "sl-cite-code", text: `[@${item.citekey}]` });
    const kBtn = keyRow.createEl("button", { cls: "sl-btn", text: "\u590D\u5236", attr: { type: "button" } });
    kBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(kCode.textContent ?? "");
      new import_obsidian3.Notice("\u5DF2\u590D\u5236\u884C\u5185\u5F15\u6587\u952E\u3002");
    });
    for (const st of styles) {
      const blk = body.createDiv({ cls: "sl-cite-block" });
      const top = blk.createDiv({ cls: "sl-abs-bar" });
      top.createSpan({ cls: "sl-field-label", text: CITATION_STYLE_LABELS[st] });
      const copyBtn = top.createEl("button", { cls: "sl-inline-link", text: "\u590D\u5236", attr: { type: "button" } });
      const formatted = formatCitation(item, st);
      blk.createDiv({ cls: "sl-cite-preview", text: formatted });
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(formatted);
        new import_obsidian3.Notice(`\u5DF2\u590D\u5236 ${CITATION_STYLE_LABELS[st]} \u683C\u5F0F\u5F15\u6587\u3002`);
      });
    }
  }
  renderInspectorNetwork(body, item) {
    const store = this.actions.getStore();
    const bar = body.createDiv({ cls: "sl-abs-bar" });
    bar.createSpan({ cls: "sl-field-label", text: "OpenAlex \u514D\u8D39\u5F15\u6587\u7F51\u7EDC" });
    const fetchBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "\u62C9\u53D6\u53C2\u8003\u6587\u732E\u4E0E\u65BD\u5F15\u6587\u732E",
      attr: { type: "button" }
    });
    fetchBtn.addEventListener("click", async () => {
      fetchBtn.disabled = true;
      fetchBtn.textContent = "\u68C0\u7D22\u4E2D\u2026";
      try {
        const res = await fetchOpenAlexRelatedPapers({ doi: item.doi, title: item.title });
        store.updateItem(item.id, {
          references: res.references,
          citations: res.citations
        });
        new import_obsidian3.Notice(`\u83B7\u53D6\u5230 ${res.references.length} \u7BC7\u53C2\u8003\u6587\u732E\u3001${res.citations.length} \u7BC7\u65BD\u5F15\u6587\u732E\u3002`);
      } catch (err) {
        new import_obsidian3.Notice(`\u5F15\u6587\u7F51\u7EDC\u67E5\u8BE2\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      } finally {
        fetchBtn.disabled = false;
        fetchBtn.textContent = "\u5237\u65B0\u5F15\u6587\u7F51\u7EDC";
      }
    });
    const renderGroup = (title, list) => {
      body.createEl("h5", { cls: "sl-net-heading", text: `${title}\uFF08${list?.length ?? 0}\uFF09` });
      if (!list || list.length === 0) {
        body.createDiv({ cls: "sl-muted", text: "\u6682\u65E0\u6570\u636E\uFF0C\u70B9\u51FB\u4E0A\u65B9\u6309\u94AE\u62C9\u53D6\u3002" });
        return;
      }
      for (const p of list) {
        const card = body.createDiv({ cls: "sl-net-card" });
        card.createDiv({ cls: "sl-net-title", text: p.title });
        card.createDiv({
          cls: "sl-net-meta",
          text: `${p.authors} (${p.year || "n.d."}) \xB7 ${p.journal || "\u2014"} \xB7 \u88AB\u5F15 ${p.citedByCount}`
        });
        const inLib = store.getAllItems().some(
          (x) => p.doi && x.doi?.toLowerCase() === p.doi.toLowerCase() || x.title.toLowerCase() === p.title.toLowerCase()
        );
        const addBtn = card.createEl("button", {
          cls: "sl-btn",
          text: inLib ? "\u5DF2\u5728\u5E93\u4E2D" : "+ \u52A0\u5165\u5F85\u8BFB",
          attr: { type: "button" }
        });
        addBtn.disabled = inLib;
        addBtn.addEventListener("click", async () => {
          addBtn.disabled = true;
          await store.addOrUpdateImportedEntry({
            title: p.title,
            itemType: "journalArticle",
            authors: p.authors.split(",").map((s) => ({ family: s.trim(), given: "" })),
            year: p.year,
            journal: p.journal,
            doi: p.doi || void 0
          });
          addBtn.textContent = "\u5DF2\u5165\u5E93";
          new import_obsidian3.Notice(`\u5DF2\u5C06\u76F8\u5173\u6587\u732E\u52A0\u5165\u6587\u732E\u5E93\uFF1A${p.title.slice(0, 30)}`);
        });
      }
    };
    renderGroup("\u65BD\u5F15\u6587\u732E\uFF08\u8C01\u5F15\u7528\u4E86\u8FD9\u7BC7\uFF09", item.citations);
    renderGroup("\u53C2\u8003\u6587\u732E\uFF08\u672C\u6587\u5F15\u7528\u4E86\u8C01\uFF09", item.references);
  }
  openBindPdfPicker(item) {
    const pdfs = this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "pdf");
    if (pdfs.length === 0) {
      new import_obsidian3.Notice("\u5F53\u524D\u77E5\u8BC6\u5E93\u5185\u6CA1\u6709 PDF \u6587\u4EF6\u3002");
      return;
    }
    const menu = new import_obsidian3.Menu();
    for (const pdf of pdfs.slice(0, 30)) {
      menu.addItem((mi) => {
        mi.setTitle(pdf.path).onClick(() => {
          this.actions.getStore().updateItem(item.id, { pdfPath: pdf.path });
          new import_obsidian3.Notice(`\u5DF2\u7ED1\u5B9A PDF\uFF1A${pdf.name}`);
        });
      });
    }
    menu.showAtPosition({ x: window.innerWidth - 360, y: 140 });
  }
  async batchRefreshRanks(items) {
    const store = this.actions.getStore();
    let updated = 0;
    new import_obsidian3.Notice(`\u6B63\u5728\u4E3A ${items.length} \u7BC7\u6587\u732E\u5237\u65B0\u671F\u520A\u5206\u533A\u4E0E\u6307\u6807\u2026`);
    for (const it of items) {
      if (!it.journal) continue;
      const rank = await store.lookupRankForJournal(it.journal, true);
      if (rank) {
        store.updateItem(it.id, { journalRank: rank });
        updated++;
      }
    }
    new import_obsidian3.Notice(`\u5206\u533A\u5237\u65B0\u5B8C\u6210\uFF1A\u547D\u4E2D\u66F4\u65B0 ${updated} \u7BC7\u6587\u732E\u3002`);
  }
};

// src/reader-panel.ts
var import_obsidian4 = require("obsidian");
var SCHOLAR_READER_VIEW_TYPE = "scholar-reader-view";
function extractActivePdfPageParagraphs(app) {
  const leaves = app.workspace.getLeavesOfType("pdf");
  const active = app.workspace.getMostRecentLeaf();
  const targetLeaf = active && active.view.getViewType() === "pdf" ? active : leaves[0];
  if (!targetLeaf) return null;
  const pdfFile = targetLeaf.view.file;
  if (!(pdfFile instanceof import_obsidian4.TFile)) return null;
  const container = targetLeaf.view.containerEl;
  const pages = Array.from(container.querySelectorAll(".page[data-page-number]"));
  if (pages.length === 0) {
    return { pdfFile, page: 1, paragraphs: [], item: null };
  }
  const cRect = container.getBoundingClientRect();
  let bestPage = pages[0];
  let bestOverlap = -1;
  for (const p of pages) {
    const r = p.getBoundingClientRect();
    const overlap = Math.max(0, Math.min(r.bottom, cRect.bottom) - Math.max(r.top, cRect.top));
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestPage = p;
    }
  }
  const pageNum = Math.max(1, parseInt(bestPage.getAttribute("data-page-number") ?? "1", 10) || 1);
  const textLayer = bestPage.querySelector(".textLayer");
  if (!textLayer) return { pdfFile, page: pageNum, paragraphs: [], item: null };
  const spans = Array.from(textLayer.querySelectorAll("span"));
  const lines = [];
  for (const sp of spans) {
    if (sp.childElementCount > 0) continue;
    const raw = (sp.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    const r = sp.getBoundingClientRect();
    if (r.height <= 0 || r.width <= 0) continue;
    const last = lines[lines.length - 1];
    if (last && Math.abs(r.top - last.top) <= Math.max(4, last.height * 0.45)) {
      last.text += ` ${raw}`;
    } else {
      lines.push({ top: r.top, height: r.height, text: raw });
    }
  }
  const paragraphs = [];
  let curPara = "";
  let prevBottom = -1;
  let prevHeight = 14;
  for (const ln of lines) {
    const gap = prevBottom >= 0 ? ln.top - prevBottom : 0;
    const isNewPara = prevBottom >= 0 && gap > Math.max(8, prevHeight * 0.85);
    if (isNewPara && curPara.trim()) {
      paragraphs.push(cleanJoinedParagraph(curPara));
      curPara = ln.text;
    } else {
      curPara = curPara ? `${curPara} ${ln.text}` : ln.text;
    }
    prevBottom = ln.top + ln.height;
    prevHeight = ln.height;
  }
  if (curPara.trim()) {
    paragraphs.push(cleanJoinedParagraph(curPara));
  }
  return {
    pdfFile,
    page: pageNum,
    paragraphs: paragraphs.filter((p) => p.length >= 12),
    item: null
  };
}
function cleanJoinedParagraph(raw) {
  return raw.replace(/\u00ad/g, "").replace(/([A-Za-z])-\s+([a-z])/g, "$1$2").replace(/\s+/g, " ").trim();
}
var ScholarReaderPanelView = class extends import_obsidian4.ItemView {
  actions;
  activeTab = "bilingual";
  selectedProfileId = "";
  focusedItem = null;
  busy = false;
  bodyEl;
  modelTriggerEl = null;
  floatingAnnotBtn = null;
  constructor(leaf, actions) {
    super(leaf);
    this.actions = actions;
  }
  getViewType() {
    return SCHOLAR_READER_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u6587\u732E\u4F34\u8BFB";
  }
  getIcon() {
    return "languages";
  }
  async onOpen() {
    this.buildShell();
    this.renderBody();
  }
  async onClose() {
    this.floatingAnnotBtn?.remove();
    this.floatingAnnotBtn = null;
    this.contentEl.empty();
  }
  setFocusedItem(item) {
    this.focusedItem = item;
    this.renderBody();
  }
  notifyWorkspaceChanged() {
    this.renderBody();
  }
  buildShell() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("sl-reader-sidebar");
    const header = contentEl.createDiv({ cls: "sl-reader-header" });
    const tabsEl = header.createDiv({ cls: "sl-reader-tabs" });
    const tabs = [
      ["bilingual", "\u53CC\u8BED"],
      ["breakdown", "\u7CBE\u8BFB"],
      ["bib", "\u5F15\u6587"]
    ];
    for (const [k, label] of tabs) {
      const btn = tabsEl.createEl("button", {
        cls: `sl-reader-tab ${this.activeTab === k ? "is-active" : ""}`,
        text: label,
        attr: { type: "button" }
      });
      btn.addEventListener("click", () => {
        if (this.activeTab === k) return;
        this.activeTab = k;
        this.buildShell();
        this.renderBody();
      });
    }
    const rightActs = header.createDiv({ cls: "sl-reader-header-right" });
    const profiles = this.actions.getBridge().getAvailableProfiles();
    if (!this.selectedProfileId && profiles[0]) {
      this.selectedProfileId = profiles[0].profile.id;
    }
    const activeEntry = profiles.find((e) => e.profile.id === this.selectedProfileId) ?? profiles[0];
    this.modelTriggerEl = rightActs.createEl("button", {
      cls: "sl-model-menu-btn",
      attr: { type: "button", title: "\u9009\u62E9\u7FFB\u8BD1\u4E0E\u7CBE\u8BFB\u6A21\u578B\u9884\u8BBE" }
    });
    this.modelTriggerEl.createSpan({
      text: activeEntry ? activeEntry.profile.name.length > 10 ? `${activeEntry.profile.name.slice(0, 10)}\u2026` : activeEntry.profile.name : "\u6A21\u578B"
    });
    const chev = this.modelTriggerEl.createSpan({ cls: "sl-chev" });
    (0, import_obsidian4.setIcon)(chev, "chevron-down");
    this.modelTriggerEl.addEventListener("click", (ev) => this.openModelMenu(ev));
    const libBtn = rightActs.createEl("button", {
      cls: "sl-icon-ghost sl-icon-sm",
      attr: { type: "button", title: "\u6253\u5F00\u6587\u732E\u7BA1\u7406\u53F0" }
    });
    (0, import_obsidian4.setIcon)(libBtn, "library");
    libBtn.addEventListener("click", () => void this.actions.onOpenLibrary());
    const cfgBtn = rightActs.createEl("button", {
      cls: "sl-icon-ghost sl-icon-sm",
      attr: { type: "button", title: "\u63D2\u4EF6\u4E0E\u5171\u4EAB\u6A21\u578B\u8BBE\u7F6E" }
    });
    (0, import_obsidian4.setIcon)(cfgBtn, "settings");
    cfgBtn.addEventListener("click", () => this.actions.onOpenSettings());
    this.bodyEl = contentEl.createDiv({ cls: "sl-reader-body" });
  }
  openModelMenu(ev) {
    const profiles = this.actions.getBridge().getAvailableProfiles();
    if (profiles.length === 0) {
      this.actions.onOpenSettings();
      return;
    }
    const menu = new import_obsidian4.Menu();
    for (const entry of profiles) {
      const tag = entry.source === "shared" ? "\u5171\u4EAB" : "\u672C\u5730";
      menu.addItem((item) => {
        item.setTitle(`${entry.profile.name} \xB7 ${tag}`).setChecked(entry.profile.id === this.selectedProfileId).onClick(() => {
          this.selectedProfileId = entry.profile.id;
          this.buildShell();
          this.renderBody();
        });
      });
    }
    menu.addSeparator();
    menu.addItem((item) => {
      item.setTitle("\u7BA1\u7406\u6A21\u578B\u9884\u8BBE\u2026").setIcon("settings").onClick(() => this.actions.onOpenSettings());
    });
    menu.showAtMouseEvent(ev);
  }
  renderBody() {
    if (!this.bodyEl) return;
    this.floatingAnnotBtn?.remove();
    this.floatingAnnotBtn = null;
    this.bodyEl.empty();
    if (this.activeTab === "bilingual") this.renderBilingualTab();
    else if (this.activeTab === "breakdown") this.renderBreakdownTab();
    else this.renderBibTab();
  }
  resolveCurrentPdfAndItem() {
    const store = this.actions.getStore();
    const pdfCtx = extractActivePdfPageParagraphs(this.app);
    if (pdfCtx) {
      const matched = store.findItemByPdfPath(pdfCtx.pdfFile.path) ?? this.focusedItem;
      pdfCtx.item = matched ?? null;
      return { pdfCtx, item: matched ?? null };
    }
    const activeMd = this.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
    if (activeMd?.file) {
      const matched = store.findItemByNotePath(activeMd.file.path);
      if (matched) return { pdfCtx: null, item: matched };
    }
    return { pdfCtx: null, item: this.focusedItem };
  }
  renderBilingualTab() {
    const body = this.bodyEl;
    const { pdfCtx, item } = this.resolveCurrentPdfAndItem();
    const store = this.actions.getStore();
    if (!pdfCtx) {
      const empty = body.createDiv({ cls: "sl-reader-empty" });
      empty.createDiv({ text: "\u8BF7\u5148\u6253\u5F00\u4E00\u7BC7 PDF \u8BBA\u6587\u6216\u6559\u6750\u3002" });
      empty.createDiv({
        cls: "sl-empty-desc",
        text: "\u6253\u5F00 PDF \u540E\uFF0C\u70B9\u51FB\u300C\u7FFB\u8BD1\u5F53\u524D\u9875\u300D\u5373\u53EF\u83B7\u5F97\u9010\u6BB5\u4E2D\u82F1\u5BF9\u7167\uFF1B\u5728\u4EFB\u610F\u8BD1\u6587\u6216\u82F1\u6587\u6BB5\u843D\u4E2D\u5212\u9009\u6587\u5B57\uFF0C\u53EF\u76F4\u63A5\u8C03\u7528\u534F\u4F5C\u6279\u6CE8\u63D2\u4EF6\u5199\u5165\u539F\u4F4D\u6279\u6CE8\u3002"
      });
      return;
    }
    const banner = body.createDiv({ cls: "sl-reader-banner" });
    banner.createDiv({ cls: "sl-reader-file", text: `${pdfCtx.pdfFile.basename} \xB7 \u7B2C ${pdfCtx.page} \u9875` });
    if (item?.journalRank) {
      const rRow = banner.createDiv({ cls: "sl-rank-wrap" });
      for (const b of formatJournalRankBadges(item.journalRank).slice(0, 3)) {
        rRow.createSpan({ cls: `sl-rank-badge sl-tone-${b.tone}`, text: b.label });
      }
    }
    const actionsRow = body.createDiv({ cls: "sl-reader-actions" });
    const cached = store.getBilingualCache(pdfCtx.pdfFile.path, pdfCtx.page);
    const transPageBtn = actionsRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: this.busy ? "\u7FFB\u8BD1\u4E2D\u2026" : cached ? `\u91CD\u65B0\u7FFB\u8BD1\u7B2C ${pdfCtx.page} \u9875` : `\u7FFB\u8BD1\u5F53\u524D\u7B2C ${pdfCtx.page} \u9875`,
      attr: { type: "button" }
    });
    transPageBtn.disabled = this.busy;
    transPageBtn.addEventListener("click", async () => {
      const freshCtx = extractActivePdfPageParagraphs(this.app);
      if (!freshCtx || freshCtx.paragraphs.length === 0) {
        new import_obsidian4.Notice("\u5F53\u524D PDF \u9875\u9762\u672A\u68C0\u6D4B\u5230\u53EF\u63D0\u53D6\u6587\u5B57\u5C42\uFF08\u82E5\u4E3A\u7EAF\u626B\u63CF\u9875\uFF0C\u8BF7\u4F7F\u7528 Alt+\u62D6\u62FD\u6846\u9009\u622A\u56FE\u4EA4\u7531\u89C6\u89C9\u6A21\u578B\uFF09\u3002", 6e3);
        return;
      }
      this.busy = true;
      this.renderBody();
      try {
        const pairs = await this.actions.getBridge().translateBilingualParagraphs(freshCtx.paragraphs.slice(0, 14), this.selectedProfileId || void 0);
        store.setBilingualCache(freshCtx.pdfFile.path, freshCtx.page, pairs);
        new import_obsidian4.Notice(`\u5DF2\u5B8C\u6210\u7B2C ${freshCtx.page} \u9875\u5171 ${pairs.length} \u6BB5\u53CC\u8BED\u5BF9\u7167\u7FFB\u8BD1\u3002`);
      } catch (err) {
        new import_obsidian4.Notice(`\u6574\u9875\u7FFB\u8BD1\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`, 7e3);
      } finally {
        this.busy = false;
        this.renderBody();
      }
    });
    const refreshBtn = actionsRow.createEl("button", {
      cls: "sl-btn",
      text: "\u5237\u65B0\u9875\u7801",
      attr: { type: "button" }
    });
    refreshBtn.addEventListener("click", () => this.renderBody());
    body.createDiv({
      cls: "sl-reader-tip",
      text: "\u63D0\u793A\uFF1A\u5728\u4E0B\u65B9\u4EFB\u610F\u4E2D\u6587\u8BD1\u6587\u6216\u82F1\u6587\u539F\u6BB5\u4E2D\u5212\u9009\u6587\u5B57\uFF0C\u53EF\u76F4\u63A5\u5F39\u51FA\u300C\u6279\u6CE8\u300D\u5199\u5165\u534F\u4F5C\u6279\u6CE8\u3002"
    });
    const listEl = body.createDiv({ cls: "sl-bilingual-list" });
    if (cached && cached.paragraphs.length > 0) {
      cached.paragraphs.forEach((pair, idx) => {
        const card = listEl.createDiv({ cls: "sl-para-card" });
        const head = card.createDiv({ cls: "sl-para-head" });
        head.createSpan({ cls: "sl-para-num", text: `P${idx + 1} \xB7 p.${pdfCtx.page}` });
        const quickAnnot = head.createEl("button", {
          cls: "sl-para-annot-btn",
          text: "+ \u6279\u6CE8",
          attr: { type: "button", title: "\u9488\u5BF9\u672C\u6BB5\u5C55\u5F00\u5C31\u5730\u6279\u6CE8\u5BF9\u8BDD" }
        });
        quickAnnot.addEventListener("click", () => {
          const r = quickAnnot.getBoundingClientRect();
          void this.openAnnotateFromBilingual(
            pdfCtx.pdfFile.path,
            pdfCtx.page,
            item,
            pair.zh,
            pair.en,
            void 0,
            { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
          );
        });
        const zhDiv = card.createDiv({ cls: "sl-para-zh", text: pair.zh });
        const enDetails = card.createEl("details", { cls: "sl-para-en-details" });
        enDetails.open = true;
        enDetails.createEl("summary", { text: "\u82F1\u6587\u539F\u6587" });
        const enDiv = enDetails.createDiv({ cls: "sl-para-en", text: pair.en });
        this.bindSelectionAnnotate(zhDiv, pdfCtx.pdfFile.path, pdfCtx.page, item, `PDF \u53CC\u8BED\u8BD1\u6587 \xB7 p.${pdfCtx.page}`, pair.en);
        this.bindSelectionAnnotate(enDiv, pdfCtx.pdfFile.path, pdfCtx.page, item, `PDF \u82F1\u6587\u539F\u6BB5 \xB7 p.${pdfCtx.page}`, pair.zh);
      });
    } else if (pdfCtx.paragraphs.length > 0) {
      listEl.createDiv({
        cls: "sl-muted",
        text: `\u5DF2\u8BC6\u522B\u7B2C ${pdfCtx.page} \u9875\u5171 ${pdfCtx.paragraphs.length} \u6BB5\u6587\u5B57\uFF0C\u70B9\u51FB\u4E0A\u65B9\u6309\u94AE\u5373\u53EF\u751F\u6210\u4E2D\u82F1\u53CC\u8BED\u5BF9\u7167\u3002`
      });
    } else {
      listEl.createDiv({
        cls: "sl-muted",
        text: "\u672A\u5728\u5F53\u524D\u9875\u68C0\u6D4B\u5230\u6587\u672C\u5C42\uFF0C\u53EF\u6EDA\u52A8 PDF \u540E\u70B9\u300C\u5237\u65B0\u9875\u7801\u300D\u3002"
      });
    }
  }
  renderBreakdownTab() {
    const body = this.bodyEl;
    const { pdfCtx, item } = this.resolveCurrentPdfAndItem();
    const store = this.actions.getStore();
    const cacheKey = item?.id ?? pdfCtx?.pdfFile.path ?? "";
    if (!item && !pdfCtx) {
      body.createDiv({
        cls: "sl-reader-empty",
        text: "\u8BF7\u5148\u6253\u5F00\u4E00\u7BC7 PDF \u8BBA\u6587\u6216\u5728\u6587\u732E\u7BA1\u7406\u53F0\u4E2D\u9009\u4E2D\u4E00\u7BC7\u6587\u732E\u3002"
      });
      return;
    }
    const title = item?.title ?? pdfCtx?.pdfFile.basename ?? "\u5F53\u524D\u8BBA\u6587";
    body.createDiv({ cls: "sl-reader-file", text: title });
    const cached = cacheKey ? store.getAiBreakdownCache(cacheKey) : void 0;
    const btnRow = body.createDiv({ cls: "sl-reader-actions" });
    const genBtn = btnRow.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: this.busy ? "\u5206\u6790\u4E2D\u2026" : cached ? "\u91CD\u65B0\u751F\u6210 AI \u5B9E\u8BC1\u62C6\u89E3" : "\u751F\u6210 AI \u5B9E\u8BC1\u7ED3\u6784\u62C6\u89E3",
      attr: { type: "button" }
    });
    genBtn.disabled = this.busy;
    genBtn.addEventListener("click", async () => {
      this.busy = true;
      this.renderBody();
      try {
        const excerpt = pdfCtx?.paragraphs.join("\n\n") ?? "";
        const md = await this.actions.getBridge().generateEmpiricalBreakdown(item, excerpt, this.selectedProfileId || void 0);
        if (cacheKey) store.setAiBreakdownCache(cacheKey, md);
        new import_obsidian4.Notice("\u5DF2\u5B8C\u6210\u7ED3\u6784\u5316\u5B9E\u8BC1\u62C6\u89E3\u3002");
      } catch (err) {
        new import_obsidian4.Notice(`AI \u62C6\u89E3\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`, 7e3);
      } finally {
        this.busy = false;
        this.renderBody();
      }
    });
    if (cached && item) {
      const writeBtn = btnRow.createEl("button", {
        cls: "sl-btn",
        text: "\u5199\u5165\u7CBE\u8BFB\u8BC1\u636E\u5361",
        attr: { type: "button" }
      });
      writeBtn.addEventListener("click", async () => {
        const file = await store.appendBreakdownToNote(item, cached.markdown);
        await this.app.workspace.getLeaf(false).openFile(file);
        new import_obsidian4.Notice(`\u5DF2\u5199\u5165\u7CBE\u8BFB\u8BC1\u636E\u5361\uFF1A${file.basename}`);
      });
    }
    if (cached) {
      body.createDiv({
        cls: "sl-reader-tip",
        text: "\u63D0\u793A\uFF1A\u5728\u4E0B\u65B9 AI \u62C6\u89E3\u5185\u5BB9\u4E2D\u5212\u9009\u4EFB\u610F\u53E5\u5B50\uFF0C\u53EF\u76F4\u63A5\u5F39\u51FA\u300C\u6279\u6CE8\u300D\u6838\u67E5\u8BC1\u636E\u3002"
      });
      const outEl = body.createDiv({ cls: "sl-breakdown-render" });
      void import_obsidian4.MarkdownRenderer.render(
        this.app,
        cached.markdown,
        outEl,
        item?.notePath ?? pdfCtx?.pdfFile.path ?? "",
        this
      );
      this.bindSelectionAnnotate(
        outEl,
        pdfCtx?.pdfFile.path ?? item?.pdfPath,
        pdfCtx?.page ?? item?.lastPage ?? 1,
        item,
        "AI \u7CBE\u8BFB\u62C6\u89E3",
        cached.markdown.slice(0, 1500)
      );
    } else {
      body.createDiv({
        cls: "sl-muted",
        text: "\u70B9\u51FB\u4E0A\u65B9\u6309\u94AE\uFF0C\u6309\u300C\u7814\u7A76\u95EE\u9898 \u2192 \u6837\u672C\u4E0E\u8BBE\u8BA1 \u2192 \u7EDF\u8BA1\u6A21\u578B \u2192 \u6838\u5FC3\u6548\u5E94\u91CF \u2192 \u8BC1\u636E\u8FB9\u754C\u300D\u4E94\u7EF4\u6846\u67B6\u62C6\u89E3\u5F53\u524D\u8BBA\u6587\u3002"
      });
    }
  }
  renderBibTab() {
    const body = this.bodyEl;
    const mdView = this.app.workspace.getActiveViewOfType(import_obsidian4.MarkdownView);
    const store = this.actions.getStore();
    if (!mdView?.file) {
      body.createDiv({
        cls: "sl-reader-empty",
        text: "\u6253\u5F00\u4EFB\u610F Markdown \u6587\u7A3F\uFF08\u542B [@citekey] \u5F15\u7528\uFF09\u540E\uFF0C\u8FD9\u91CC\u5C06\u81EA\u52A8\u751F\u6210\u5B9E\u65F6\u53C2\u8003\u6587\u732E\u5217\u8868\u3002"
      });
      return;
    }
    const content = mdView.editor?.getValue?.() ?? "";
    const keys = extractCitedKeysFromMarkdown(content);
    const matchedItems = [];
    const missingKeys = [];
    for (const k of keys) {
      const found = store.getItemByCitekey(k);
      if (found) matchedItems.push(found);
      else missingKeys.push(k);
    }
    body.createDiv({ cls: "sl-reader-file", text: `\u6587\u7A3F\uFF1A${mdView.file.basename}\uFF08\u8BC6\u522B ${keys.length} \u5904\u5F15\u6587\uFF09` });
    let style = this.actions.getSettings().defaultCitationStyle;
    const bar = body.createDiv({ cls: "sl-reader-actions" });
    const styleTrigger = bar.createEl("button", {
      cls: "sl-btn",
      text: `${CITATION_STYLE_LABELS[style]} \u25BE`,
      attr: { type: "button", title: "\u5207\u6362\u5F15\u6587\u683C\u5F0F" }
    });
    const copyAllBtn = bar.createEl("button", {
      cls: "sl-btn sl-btn-primary",
      text: "\u590D\u5236\u5168\u90E8",
      attr: { type: "button" }
    });
    const listEl = body.createDiv({ cls: "sl-bib-list" });
    const renderList = () => {
      listEl.empty();
      if (matchedItems.length === 0) {
        listEl.createDiv({
          cls: "sl-muted",
          text: "\u5F53\u524D\u6587\u7A3F\u5C1A\u672A\u5F15\u7528\u6587\u732E\u5E93\u6761\u76EE\u3002\u53EF\u4F7F\u7528\u547D\u4EE4\u300C\u63D2\u5165\u6587\u732E\u5F15\u6587 [@citekey]\u300D\u5FEB\u901F\u63D2\u5F15\u6587\u3002"
        });
      } else {
        matchedItems.forEach((it, idx) => {
          const row = listEl.createDiv({ cls: "sl-bib-item" });
          row.createDiv({ cls: "sl-bib-num", text: `[${idx + 1}] @${it.citekey}` });
          row.createDiv({ cls: "sl-bib-text", text: formatCitation(it, style) });
        });
      }
      if (missingKeys.length > 0) {
        listEl.createDiv({
          cls: "sl-bib-missing",
          text: `\u672A\u5728\u6587\u732E\u5E93\u5339\u914D\u7684 CiteKey\uFF1A${missingKeys.map((k) => `@${k}`).join(", ")}`
        });
      }
    };
    styleTrigger.addEventListener("click", (ev) => {
      const menu = new import_obsidian4.Menu();
      ["apa7", "gbt7714", "ieee", "bibtex"].forEach((st) => {
        menu.addItem((mi) => {
          mi.setTitle(CITATION_STYLE_LABELS[st]).setChecked(st === style).onClick(() => {
            style = st;
            styleTrigger.setText(`${CITATION_STYLE_LABELS[style]} \u25BE`);
            renderList();
          });
        });
      });
      menu.showAtMouseEvent(ev);
    });
    copyAllBtn.addEventListener("click", async () => {
      if (matchedItems.length === 0) return;
      const out = style === "bibtex" ? matchedItems.map((i) => formatBibTeX(i)).join("\n\n") : matchedItems.map((i, idx) => style === "apa7" ? formatCitation(i, style) : `[${idx + 1}] ${formatCitation(i, style)}`).join("\n\n");
      await navigator.clipboard.writeText(out);
      new import_obsidian4.Notice(`\u5DF2\u590D\u5236 ${matchedItems.length} \u6761 ${CITATION_STYLE_LABELS[style]} \u53C2\u8003\u6587\u732E\u3002`);
    });
    renderList();
  }
  bindSelectionAnnotate(container, pdfPath, page, item, sourceTag, extraContext) {
    container.addEventListener("mouseup", () => {
      const doc = container.ownerDocument;
      const sel = doc.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const quote = sel.toString().trim();
      if (quote.length < 2) return;
      if (!container.contains(sel.anchorNode)) return;
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      this.floatingAnnotBtn?.remove();
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "sl-reader-annot-float";
      btn.textContent = "+ \u6279\u6CE8\u5BF9\u8BDD";
      const capturedRect = {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom
      };
      btn.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      });
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        btn.remove();
        this.floatingAnnotBtn = null;
        void this.openAnnotateFromBilingual(
          pdfPath,
          page,
          item,
          quote,
          extraContext,
          sourceTag,
          capturedRect
        );
      });
      doc.body.appendChild(btn);
      const win = doc.defaultView ?? window;
      const w = btn.offsetWidth || 110;
      const h = btn.offsetHeight || 28;
      btn.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - w - 12))}px`;
      btn.style.top = `${Math.max(12, rect.top - h - 8)}px`;
      this.floatingAnnotBtn = btn;
    });
  }
  async openAnnotateFromBilingual(pdfPath, page, item, quote, extraContext, sourceTag, anchorRect) {
    let targetFilePath = item?.notePath;
    if (!targetFilePath && !pdfPath && item) {
      const f = await this.actions.getStore().ensureLiteratureNote(item);
      targetFilePath = f.path;
    }
    const label = `${item?.title?.slice(0, 32) ?? pdfPath?.split("/").pop() ?? "\u6587\u732E"} \xB7 ${sourceTag ?? `\u53CC\u8BED\u8BD1\u6587 p.${page}`}`;
    await this.actions.getBridge().triggerAnnotationFromReader({
      targetFilePath,
      pdfPath,
      pdfPage: page,
      quote,
      sourceLabel: label,
      sourceTag: sourceTag ?? `PDF \u53CC\u8BED\u8BD1\u6587 \xB7 p.${page}`,
      extraContext,
      anchorRect
    });
  }
};
var SelectionTranslateController = class {
  getSettings;
  bridge;
  getActivePdfInfo;
  triggerEl = null;
  popoverEl = null;
  timer = null;
  cleanups = [];
  constructor(getSettings, bridge, getActivePdfInfo) {
    this.getSettings = getSettings;
    this.bridge = bridge;
    this.getActivePdfInfo = getActivePdfInfo;
  }
  attachToDocument(doc) {
    const onMouseUp = (ev) => {
      if (ev.button !== 0) return;
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (targetEl?.closest(".sl-trans-trigger, .sl-trans-popover, .ca-floating-trigger, .ca-chat-popover")) return;
      if (!targetEl?.closest(".textLayer, .markdown-preview-view")) return;
      this.scheduleCheck(doc);
    };
    const onMouseDown = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : ev.target?.parentElement ?? null;
      if (!targetEl?.closest(".sl-trans-trigger, .sl-trans-popover")) {
        this.closeAll();
      }
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") this.closeAll();
    };
    const onScroll = (ev) => {
      const targetEl = ev.target instanceof Element ? ev.target : null;
      if (targetEl?.closest(".pdf-viewer-container, .markdown-preview-view")) {
        this.closeAll();
      }
    };
    doc.addEventListener("mouseup", onMouseUp, true);
    doc.addEventListener("mousedown", onMouseDown, true);
    doc.addEventListener("keydown", onKeyDown, true);
    doc.addEventListener("scroll", onScroll, true);
    this.cleanups.push(() => {
      doc.removeEventListener("mouseup", onMouseUp, true);
      doc.removeEventListener("mousedown", onMouseDown, true);
      doc.removeEventListener("keydown", onKeyDown, true);
      doc.removeEventListener("scroll", onScroll, true);
    });
  }
  scheduleCheck(doc) {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.timer = null;
      const mode = this.getSettings().translationTrigger;
      if (mode === "manual") return;
      const sel = doc.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const text = sel.toString().replace(/\s+/g, " ").trim();
      if (text.length < 2 || text.length > 3500) return;
      const range = sel.getRangeAt(0);
      const startEl = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
      if (!startEl) return;
      const inPdf = !!startEl.closest(".textLayer");
      const inPreview = !!startEl.closest(".markdown-preview-view");
      if (!inPdf && !inPreview) return;
      if (startEl.closest('.callout[data-callout="comment"], .sl-trans-popover')) return;
      if (inPreview && !/[A-Za-z]{3,}/.test(text)) return;
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const context = (startEl.closest(".textLayer, p, li")?.textContent ?? "").slice(0, 700);
      if (mode === "auto") {
        void this.openTranslatePopover(doc, rect, text, context);
      } else {
        this.showTrigger(doc, rect, text, context);
      }
    }, 210);
  }
  showTrigger(doc, rect, text, context) {
    this.closeAll();
    const win = doc.defaultView ?? window;
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "sl-trans-trigger";
    btn.textContent = "\u8BD1";
    btn.title = "\u5B66\u672F\u5212\u8BCD\u7FFB\u8BD1\uFF08\u590D\u7528\u5171\u4EAB\u591A\u6A21\u578B API \u4E0E\u672F\u8BED\u8BCD\u8868\uFF09";
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      void this.openTranslatePopover(doc, rect, text, context);
    });
    doc.body.appendChild(btn);
    const w = btn.offsetWidth || 32;
    const h = btn.offsetHeight || 26;
    btn.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - w - 12))}px`;
    btn.style.top = `${Math.min(win.innerHeight - h - 12, rect.bottom + 8)}px`;
    this.triggerEl = btn;
  }
  async openTranslatePopover(doc, rect, text, context) {
    this.closeAll();
    const win = doc.defaultView ?? window;
    const pop = doc.createElement("div");
    pop.className = "sl-trans-popover";
    const head = doc.createElement("div");
    head.className = "sl-trans-head";
    const title = doc.createElement("span");
    title.className = "sl-trans-title";
    title.textContent = "\u5B66\u672F\u7FFB\u8BD1";
    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sl-trans-close";
    closeBtn.textContent = "\xD7";
    closeBtn.addEventListener("click", () => this.closeAll());
    head.append(title, closeBtn);
    const out = doc.createElement("div");
    out.className = "sl-trans-output";
    out.textContent = "\u6B63\u5728\u7FFB\u8BD1\u2026";
    const foot = doc.createElement("div");
    foot.className = "sl-trans-foot";
    const copyBtn = doc.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "sl-btn";
    copyBtn.textContent = "\u590D\u5236\u8BD1\u6587";
    copyBtn.disabled = true;
    const annotBtn = doc.createElement("button");
    annotBtn.type = "button";
    annotBtn.className = "sl-btn sl-btn-primary";
    annotBtn.textContent = "+ \u5B58\u5165\u534F\u4F5C\u6279\u6CE8";
    annotBtn.disabled = true;
    foot.append(copyBtn, annotBtn);
    pop.append(head, out, foot);
    doc.body.appendChild(pop);
    const popW = pop.offsetWidth || 340;
    const popH = pop.offsetHeight || 150;
    pop.style.left = `${Math.max(12, Math.min(rect.left, win.innerWidth - popW - 12))}px`;
    const below = rect.bottom + 10;
    pop.style.top = `${below + popH <= win.innerHeight - 12 ? below : Math.max(12, rect.top - popH - 10)}px`;
    this.popoverEl = pop;
    try {
      const translated = await this.bridge.translateAcademicText(text, context);
      if (this.popoverEl !== pop) return;
      out.textContent = translated;
      copyBtn.disabled = false;
      annotBtn.disabled = false;
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(translated);
        copyBtn.textContent = "\u5DF2\u590D\u5236";
      });
      annotBtn.addEventListener("click", async () => {
        const pdfInfo = this.getActivePdfInfo();
        this.closeAll();
        await this.bridge.triggerAnnotationFromReader({
          pdfPath: pdfInfo.pdfPath,
          pdfPage: pdfInfo.page ?? 1,
          quote: `${text}
\u8BD1\u6587\uFF1A${translated}`,
          sourceLabel: pdfInfo.pdfPath ? `${pdfInfo.pdfPath.split("/").pop()} \xB7 \u5212\u8BCD\u8BD1\u6587 p.${pdfInfo.page ?? 1}` : "\u5212\u8BCD\u5B66\u672F\u8BD1\u6587",
          sourceTag: "\u5B66\u672F\u5212\u8BCD\u8BD1\u6587",
          extraContext: context,
          anchorRect: {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom
          }
        });
      });
    } catch (err) {
      if (this.popoverEl !== pop) return;
      out.textContent = `\u7FFB\u8BD1\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`;
      out.classList.add("is-error");
    }
  }
  closeAll() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.triggerEl?.remove();
    this.triggerEl = null;
    this.popoverEl?.remove();
    this.popoverEl = null;
  }
  destroy() {
    this.closeAll();
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
  }
};

// src/settings-tab.ts
var import_obsidian5 = require("obsidian");
function makeLocalProfileId() {
  return `sl-prof-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}
var ScholarLibrarySettingTab = class extends import_obsidian5.PluginSettingTab {
  plugin;
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("sl-settings");
    const s = this.plugin.settings;
    containerEl.createEl("h2", { text: "\u5168\u80FD\u6587\u732E\u7BA1\u7406\u4E0E\u6C89\u6D78\u9605\u8BFB\uFF08scholar-library v1.0\uFF09" });
    new import_obsidian5.Setting(containerEl).setName("\u6587\u732E\u5E93\u4E0E\u7CBE\u8BFB\u7B14\u8BB0").setHeading();
    new import_obsidian5.Setting(containerEl).setName("\u7CBE\u8BFB\u7B14\u8BB0\u5361\u5B58\u653E\u76EE\u5F55").setDesc("\u70B9\u51FB\u300C\u751F\u6210\u7CBE\u8BFB\u5361\u300D\u65F6\u521B\u5EFA\u7684 Markdown \u6587\u732E\u7B14\u8BB0\u76EE\u5F55\uFF08\u7981\u6B62\u4E0B\u5212\u7EBF\uFF09\u3002").addText(
      (t) => t.setPlaceholder("\u6587\u732E\u7CBE\u8BFB\u5E93").setValue(s.notesFolder).onChange(async (v) => {
        s.notesFolder = (v.trim() || "\u6587\u732E\u7CBE\u8BFB\u5E93").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u81EA\u5B9A\u4E49\u7CBE\u8BFB\u5361\u6A21\u677F\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09").setDesc("\u7559\u7A7A\u4F7F\u7528\u5185\u7F6E\u901A\u7528\u5B66\u672F\u6A21\u677F\uFF1B\u82E5\u586B\u5199\u5E93\u5185\u6A21\u677F\u8DEF\u5F84\uFF08\u5982 `\u6A21\u677F\u4E0E\u89C4\u8303/\u6A21\u677F \u8BBA\u6587\u7CBE\u8BFB\u8BC1\u636E\u5361.md`\uFF09\uFF0C\u5C06\u76F4\u63A5\u5957\u7528\u8BE5\u6A21\u677F\u3002").addText(
      (t) => t.setPlaceholder("\u6A21\u677F\u4E0E\u89C4\u8303/\u6A21\u677F \u8BBA\u6587\u7CBE\u8BFB\u8BC1\u636E\u5361.md").setValue(s.noteTemplatePath).onChange(async (v) => {
        s.noteTemplatePath = v.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u5165\u5E93\u65F6\u81EA\u52A8\u521B\u5EFA\u7CBE\u8BFB Markdown \u7B14\u8BB0").setDesc("\u9ED8\u8BA4\u5173\u95ED\uFF08\u63A8\u8350\uFF1A\u6309\u9700\u70B9\u51FB\u300C\u751F\u6210\u7CBE\u8BFB\u5361\u300D\u6216\u6253\u6279\u6CE8\u65F6\u81EA\u52A8\u5EFA\u5361\uFF0C\u907F\u514D\u6279\u91CF\u5BFC\u5165 Zotero \u65F6\u5806\u6EE1\u7A7A\u6587\u4EF6\uFF09\u3002").addToggle(
      (tg) => tg.setValue(s.autoCreateNoteOnImport).onChange(async (v) => {
        s.autoCreateNoteOnImport = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("PDF \u81EA\u52A8\u91CD\u547D\u540D\u5F52\u6863").setDesc("\u5F00\u542F\u540E\u626B\u63CF/\u5165\u5E93\u672C\u5730 PDF \u65F6\u6309\u300C\u5E74\u4EFD-\u7B2C\u4E00\u4F5C\u8005-\u7B80\u9898.pdf\u300D\uFF08\u96F6\u4E0B\u5212\u7EBF\uFF09\u81EA\u52A8\u5F52\u6863\u5230\u4E0B\u65B9\u76EE\u5F55\u3002").addToggle(
      (tg) => tg.setValue(s.autoRenamePdf).onChange(async (v) => {
        s.autoRenamePdf = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("PDF \u81EA\u52A8\u5F52\u6863\u76EE\u5F55").addText(
      (t) => t.setPlaceholder("\u6587\u732E\u7CBE\u8BFB\u5E93/PDF\u539F\u6587").setValue(s.pdfArchiveFolder).onChange(async (v) => {
        s.pdfArchiveFolder = (v.trim() || "\u6587\u732E\u7CBE\u8BFB\u5E93/PDF\u539F\u6587").replace(/_/g, "-");
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u751F\u6210\u7B14\u8BB0\u9644\u5E26\u77E5\u8BC6\u5E93 YAML \u5951\u7EA6\u5934").setDesc("\u786E\u4FDD\u65B0\u5EFA\u6587\u732E\u7B14\u8BB0\u6EE1\u8DB3\u5B8C\u6574 YAML Frontmatter \u4E0E Antigravity \u7F72\u540D\u89C4\u8303\u3002").addToggle(
      (tg) => tg.setValue(s.useVaultContractFrontmatter).onChange(async (v) => {
        s.useVaultContractFrontmatter = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u4E09\u5C42\u671F\u520A\u5206\u533A\u4E0E\u5F71\u54CD\u56E0\u5B50\u5F15\u64CE").setHeading();
    new import_obsidian5.Setting(containerEl).setName("EasyScholar SecretKey\uFF08\u53EF\u9009\uFF0C\u67E5\u5168\u91CF\u4E2D\u79D1\u9662/JCR/CSSCI/\u5317\u5927\u6838\u5FC3/CCF\uFF09").setDesc("\u4E0E Zotero \u7EFF\u9752\u86D9\u540C\u6E90\uFF1B\u7559\u7A7A\u65F6\u4ECD\u81EA\u52A8\u4F7F\u7528\u5185\u7F6E\u9AD8\u9891\u79BB\u7EBF\u5206\u533A\u8868 + OpenAlex \u514D\u8D39\u6307\u6807\u515C\u5E95\u3002").addText((t) => {
      t.inputEl.type = "password";
      t.inputEl.autocomplete = "off";
      t.setPlaceholder("\u53EF\u9009\u586B\u5199 EasyScholar SecretKey").setValue(s.easyScholarSecretKey).onChange(async (v) => {
        s.easyScholarSecretKey = v.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian5.Setting(containerEl).setName("\u542F\u7528 OpenAlex \u514D\u8D39\u516C\u5F00\u671F\u520A\u6307\u6807\u515C\u5E95").setDesc("\u79BB\u7EBF\u8868\u672A\u547D\u4E2D\u4E14\u672A\u914D\u7F6E EasyScholar \u65F6\uFF0C\u514D\u8D39\u67E5\u8BE2 2 \u5E74\u5E73\u5747\u88AB\u5F15\u4E0E H-index\u3002").addToggle(
      (tg) => tg.setValue(s.enableOpenAlexFallback).onChange(async (v) => {
        s.enableOpenAlexFallback = v;
        await this.plugin.saveSettings();
      })
    );
    const customCount = Object.keys(this.plugin.store.getDatabase().customJournalRanks).length;
    new import_obsidian5.Setting(containerEl).setName(`\u5BFC\u5165\u81EA\u5B9A\u4E49\u672C\u5730\u671F\u520A\u5206\u533A\u8868\uFF08\u5F53\u524D\u5DF2\u5BFC\u5165 ${customCount} \u6761\uFF09`).setDesc("\u652F\u6301\u7C98\u8D34 JSON \u6216 CSV\uFF08\u8868\u5934\u5982\uFF1Ajournal,casMajor,casTop,jcr,impactFactor,cssci,pkuCore,cscd,ccf\uFF09\uFF0C\u79BB\u7EBF\u79D2\u7EA7\u547D\u4E2D\u3002").addButton(
      (btn) => btn.setButtonText("\u7C98\u8D34\u5BFC\u5165 CSV / JSON").onClick(() => {
        new SimpleTextPromptModal(
          this.app,
          "\u5BFC\u5165\u81EA\u5B9A\u4E49\u671F\u520A\u5206\u533A\u8868\uFF08CSV \u6216 JSON\uFF09",
          "journal,casMajor,casTop,jcr,impactFactor,cssci,pkuCore,cscd,ccf\nPsychological Bulletin,\u4E2D\u79D1\u96621\u533A,true,Q1,17.3,false,false,false,",
          (raw) => {
            try {
              const parsed = parseCustomJournalRanks(raw);
              const cnt = this.plugin.store.importCustomRanks(parsed);
              new import_obsidian5.Notice(`\u6210\u529F\u5BFC\u5165 ${cnt} \u6761\u81EA\u5B9A\u4E49\u671F\u520A\u5206\u533A\u6620\u5C04\u5E76\u5DF2\u5E94\u7528\u81F3\u73B0\u6709\u6587\u732E\u3002`);
              this.display();
            } catch (err) {
              new import_obsidian5.Notice(`\u5BFC\u5165\u89E3\u6790\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
            }
          },
          true
        ).open();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("Zotero \u540C\u6B65\u4E0E\u5F15\u6587\u683C\u5F0F").setHeading();
    new import_obsidian5.Setting(containerEl).setName("Zotero 7 Local API \u5730\u5740").setDesc("\u9ED8\u8BA4 http://127.0.0.1:23119\uFF0C\u9700\u5728 Zotero 7 \u8BBE\u7F6E \u2192 \u9AD8\u7EA7 \u4E2D\u5F00\u542F\u672C\u5730\u901A\u4FE1\u3002").addText(
      (t) => t.setPlaceholder("http://127.0.0.1:23119").setValue(s.zoteroLocalApiUrl).onChange(async (v) => {
        s.zoteroLocalApiUrl = v.trim() || "http://127.0.0.1:23119";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u9ED8\u8BA4\u53C2\u8003\u6587\u732E\u683C\u5F0F").addDropdown(
      (dd) => dd.addOption("apa7", "APA 7th").addOption("gbt7714", "GB/T 7714-2015\uFF08\u56FD\u6807\uFF09").addOption("ieee", "IEEE").addOption("bibtex", "BibTeX").setValue(s.defaultCitationStyle).onChange(async (v) => {
        s.defaultCitationStyle = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u5B66\u672F\u7FFB\u8BD1\u3001\u53CC\u8BED\u4F34\u8BFB\u4E0E\u672F\u8BED\u8BCD\u8868").setHeading();
    new import_obsidian5.Setting(containerEl).setName("\u5212\u8BCD\u7FFB\u8BD1\u89E6\u53D1\u65B9\u5F0F").setDesc("\u6309\u94AE\u6A21\u5F0F\u4F1A\u5728\u9009\u533A\u4E0B\u65B9\u5C55\u793A\u7D27\u51D1\u300C\u8BD1\u300D\u5B57\u6D6E\u6807\uFF0C\u4E0E\u4E0A\u65B9\u300C\u6279\u6CE8\u300D\u6309\u94AE\u9519\u5F00\u65E0\u91CD\u53E0\u3002").addDropdown(
      (dd) => dd.addOption("button", "\u70B9\u51FB\u300C\u8BD1\u300D\u6D6E\u6807\u540E\u7FFB\u8BD1\uFF08\u63A8\u8350\uFF09").addOption("auto", "\u9009\u4E2D\u540E\u81EA\u52A8\u5F39\u7A97\u7FFB\u8BD1").addOption("manual", "\u4EC5\u4F7F\u7528\u547D\u4EE4 / \u4F34\u8BFB\u9762\u677F\u7FFB\u8BD1").setValue(s.translationTrigger).onChange(async (v) => {
        s.translationTrigger = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u76EE\u6807\u7FFB\u8BD1\u8BED\u8A00").addText(
      (t) => t.setPlaceholder("\u7B80\u4F53\u4E2D\u6587").setValue(s.targetLanguage).onChange(async (v) => {
        s.targetLanguage = v.trim() || "\u7B80\u4F53\u4E2D\u6587";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian5.Setting(containerEl).setName("\u4E13\u4E1A\u5B66\u672F\u672F\u8BED\u8BCD\u8868\uFF08\u6BCF\u884C\uFF1A\u82F1\u6587\u672F\u8BED = \u56FA\u5B9A\u4E2D\u6587\u8BD1\u6CD5\uFF09").setDesc("\u7FFB\u8BD1\u5212\u8BCD\u4E0E\u6574\u9875\u53CC\u8BED\u5BF9\u7167\u65F6\u81EA\u52A8\u6CE8\u5165\u63D0\u793A\u8BCD\uFF0C\u4FDD\u8BC1\u5168\u7BC7\u672F\u8BED\u4E00\u81F4\u3002").addTextArea((ta) => {
      ta.inputEl.rows = 6;
      ta.inputEl.addClass("sl-settings-textarea");
      ta.setValue(s.glossary.map((g) => `${g.source} = ${g.target}`).join("\n")).onChange(
        async (val) => {
          s.glossary = val.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
            const idx = line.indexOf("=");
            if (idx < 0) return { source: line, target: line };
            return { source: line.slice(0, idx).trim(), target: line.slice(idx + 1).trim() };
          }).filter((g) => g.source && g.target);
          await this.plugin.saveSettings();
        }
      );
    });
    new import_obsidian5.Setting(containerEl).setName("\u6A21\u578B API \u914D\u7F6E\uFF08\u81EA\u52A8\u5171\u4EAB\u534F\u4F5C\u6279\u6CE8\u9884\u8BBE\uFF09").setHeading();
    const collabApi = this.plugin.bridge.getCollabApi();
    const sharedCount = collabApi?.getApiProfiles().length ?? 0;
    new import_obsidian5.Setting(containerEl).setName("\u4F18\u5148\u5171\u4EAB\u300C\u534F\u4F5C\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u56DE\u590D\u300D\u63D2\u4EF6\u4E2D\u7684\u6A21\u578B\u9884\u8BBE").setDesc(
      collabApi ? `\u5DF2\u68C0\u6D4B\u5230\u534F\u4F5C\u6279\u6CE8\u63D2\u4EF6\uFF08\u5F53\u524D\u5171\u4EAB ${sharedCount} \u4E2A\u6A21\u578B\u9884\u8BBE\uFF09\uFF0C\u65E0\u9700\u5728\u6B64\u91CD\u590D\u586B\u5199 API Key\u3002` : "\u672A\u68C0\u6D4B\u5230\u542F\u7528\u7684\u534F\u4F5C\u6279\u6CE8\u63D2\u4EF6\uFF0C\u53EF\u5728\u4E0B\u65B9\u5355\u72EC\u6DFB\u52A0\u672C\u63D2\u4EF6\u7684\u6A21\u578B\u9884\u8BBE\u3002"
    ).addToggle(
      (tg) => tg.setValue(s.useSharedCollabApi).onChange(async (v) => {
        s.useSharedCollabApi = v;
        await this.plugin.saveSettings();
        this.display();
      })
    ).addButton(
      (btn) => btn.setButtonText("\u6253\u5F00\u534F\u4F5C\u6279\u6CE8 API \u8BBE\u7F6E").setDisabled(!collabApi).onClick(() => collabApi?.openSettingsTab())
    );
    new import_obsidian5.Setting(containerEl).setName("\u72EC\u7ACB\u6A21\u578B\u9884\u8BBE\uFF08\u4E0D\u4F9D\u8D56\u6279\u6CE8\u63D2\u4EF6\u65F6\u4F7F\u7528\uFF09").addButton(
      (btn) => btn.setButtonText("+ \u6DFB\u52A0 OpenAI \u517C\u5BB9 API").onClick(async () => {
        const p = {
          id: makeLocalProfileId(),
          name: `\u6587\u732E\u6A21\u578B ${s.localApiProfiles.length + 1}`,
          mode: "openai-api",
          baseUrl: "https://api.openai.com/v1",
          apiKey: "",
          model: "",
          sendImages: false,
          cliCommand: "",
          cliArgs: "",
          timeoutSeconds: 90
        };
        s.localApiProfiles.push(p);
        if (!s.activeLocalProfileId) s.activeLocalProfileId = p.id;
        await this.plugin.saveSettings();
        this.display();
      })
    );
    if (s.localApiProfiles.length > 0) {
      new import_obsidian5.Setting(containerEl).setName("\u5728\u78C1\u76D8\u4E2D\u8BB0\u4F4F\u72EC\u7ACB\u9884\u8BBE\u7684 API Key").addToggle(
        (tg) => tg.setValue(s.rememberApiKey).onChange(async (v) => {
          s.rememberApiKey = v;
          await this.plugin.saveSettings();
        })
      );
      s.localApiProfiles.forEach((prof, idx) => {
        const box = containerEl.createDiv({ cls: "sl-settings-profile-card" });
        new import_obsidian5.Setting(box).setName(`\u72EC\u7ACB\u9884\u8BBE\uFF1A${prof.name}`).addButton(
          (b) => b.setButtonText("\u5220\u9664").setWarning().onClick(async () => {
            s.localApiProfiles.splice(idx, 1);
            await this.plugin.saveSettings();
            this.display();
          })
        );
        new import_obsidian5.Setting(box).setName("\u540D\u79F0").addText(
          (t) => t.setValue(prof.name).onChange(async (v) => {
            prof.name = v.trim() || `\u9884\u8BBE ${idx + 1}`;
            await this.plugin.saveSettings();
          })
        );
        new import_obsidian5.Setting(box).setName("Base URL").addText(
          (t) => t.setValue(prof.baseUrl).onChange(async (v) => {
            prof.baseUrl = v.trim();
            await this.plugin.saveSettings();
          })
        );
        new import_obsidian5.Setting(box).setName("API Key").addText((t) => {
          t.inputEl.type = "password";
          t.setValue(prof.apiKey).onChange(async (v) => {
            prof.apiKey = v.trim();
            await this.plugin.saveSettings();
          });
        });
        new import_obsidian5.Setting(box).setName("Model ID").addText(
          (t) => t.setValue(prof.model).onChange(async (v) => {
            prof.model = v.trim();
            await this.plugin.saveSettings();
          })
        );
      });
    }
  }
};

// src/shared-api-bridge.ts
var import_obsidian6 = require("obsidian");
var http3 = __toESM(require("node:http"));
var https3 = __toESM(require("node:https"));
var import_node_child_process = require("node:child_process");
var SharedApiAndAnnotationBridge = class {
  app;
  getSettings;
  translationCache = /* @__PURE__ */ new Map();
  constructor(app, getSettings) {
    this.app = app;
    this.getSettings = getSettings;
  }
  getCollabApi() {
    const plugins = this.app.plugins?.plugins;
    return plugins?.["collab-annotations"]?.api ?? null;
  }
  getAvailableProfiles() {
    const settings = this.getSettings();
    const out = [];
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
  async runPrompt(systemPrompt, userText, preferredProfileId) {
    const settings = this.getSettings();
    const all = this.getAvailableProfiles();
    if (all.length === 0) {
      throw new Error(
        "\u5C1A\u672A\u914D\u7F6E\u6A21\u578B API \u9884\u8BBE\u3002\u8BF7\u5728\u300C\u534F\u4F5C\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u56DE\u590D\u300D\u6216\u672C\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u6DFB\u52A0 OpenAI \u517C\u5BB9 API / \u672C\u5730 CLI\u3002"
      );
    }
    const picked = (preferredProfileId ? all.find((x) => x.profile.id === preferredProfileId) : void 0) ?? (settings.useSharedCollabApi ? all.find((x) => x.source === "shared" && x.profile.id === this.getCollabApi()?.getActiveApiProfile()?.id) : void 0) ?? all.find((x) => x.profile.id === settings.activeLocalProfileId) ?? all[0];
    if (picked.source === "shared") {
      const collab = this.getCollabApi();
      if (collab) {
        return collab.runPromptWithProfile(picked.profile.id, systemPrompt, userText, null);
      }
    }
    return this.executeLocalProfile(picked.profile, systemPrompt, userText);
  }
  async translateAcademicText(text, nearbyContext = "", preferredProfileId) {
    const clean = text.trim();
    if (!clean) throw new Error("\u6CA1\u6709\u9009\u4E2D\u7684\u53EF\u7FFB\u8BD1\u6587\u5B57\u3002");
    const settings = this.getSettings();
    const cacheKey = `${preferredProfileId ?? "default"}::${settings.targetLanguage}::${clean}`;
    const hit = this.translationCache.get(cacheKey);
    if (hit) return hit;
    const glossaryHint = formatGlossaryForPrompt(settings.glossary);
    const systemPrompt = [
      `\u4F60\u662F\u4E25\u8C28\u7684\u5B66\u672F\u6587\u732E\u7FFB\u8BD1\u52A9\u624B\uFF0C\u8BF7\u5C06\u9009\u4E2D\u7684\u5B66\u672F\u6587\u672C\u5FE0\u5B9E\u3001\u51C6\u786E\u3001\u901A\u987A\u5730\u7FFB\u8BD1\u4E3A${settings.targetLanguage || "\u7B80\u4F53\u4E2D\u6587"}\u3002`,
      "\u8981\u6C42\uFF1A",
      "1. \u4FDD\u7559\u6570\u5B66\u516C\u5F0F\uFF08\u4F7F\u7528 Obsidian $...$ \u8BED\u6CD5\uFF09\u3001\u7EDF\u8BA1\u7B26\u53F7\uFF08\u5982 p, t, F, CI, \u03B2, \u03C9\uFF09\u3001\u4EBA\u540D\u5E74\u4EFD\u4E0E\u5F15\u6587\u7F16\u53F7\uFF1B",
      "2. \u82E5\u4E3A\u5355\u4E2A\u672F\u8BED\u6216\u77ED\u8BED\uFF1A\u5148\u7ED9\u6700\u7B26\u5408\u4E0A\u4E0B\u6587\u7684\u4E13\u4E1A\u8BD1\u6CD5\uFF0C\u518D\u7528\u4E00\u53E5\u8BDD\u89E3\u91CA\u5176\u5728\u5B66\u672F\u8BED\u5883\u4E2D\u7684\u542B\u4E49\uFF1B",
      "3. \u82E5\u4E3A\u5B8C\u6574\u53E5\u5B50\u6216\u6BB5\u843D\uFF1A\u76F4\u63A5\u8F93\u51FA\u51C6\u786E\u6D41\u7545\u7684\u5B66\u672F\u8BD1\u6587\uFF0C\u4E0D\u52A0\u591A\u4F59\u5BA2\u5957\u6216\u5F00\u573A\u767D\u3002",
      glossaryHint
    ].filter(Boolean).join("\n");
    const userText = nearbyContext ? `\u3010\u90BB\u8FD1\u4E0A\u4E0B\u6587\uFF08\u4EC5\u7528\u4E8E\u6D88\u6B67\uFF0C\u4E0D\u8981\u9010\u53E5\u7FFB\u8BD1\uFF09\u3011
${nearbyContext.slice(0, 900)}

\u3010\u5F85\u7FFB\u8BD1\u5185\u5BB9\u3011
${clean}` : clean;
    const result = await this.runPrompt(systemPrompt, userText, preferredProfileId);
    this.translationCache.set(cacheKey, result);
    if (this.translationCache.size > 200) {
      const firstKey = this.translationCache.keys().next().value;
      if (firstKey) this.translationCache.delete(firstKey);
    }
    return result;
  }
  async translateBilingualParagraphs(paragraphs, preferredProfileId) {
    const cleanList = paragraphs.map((p) => p.trim()).filter((p) => p.length > 0);
    if (cleanList.length === 0) return [];
    const settings = this.getSettings();
    const glossaryHint = formatGlossaryForPrompt(settings.glossary);
    const systemPrompt = [
      `\u4F60\u662F\u5B66\u672F\u8BBA\u6587\u53CC\u8BED\u5BF9\u7167\u7FFB\u8BD1\u4E13\u5BB6\u3002\u8F93\u5165\u662F\u5E26\u7F16\u53F7 [P1]..[Pn] \u7684\u8BBA\u6587\u6BB5\u843D\uFF0C\u8BF7\u9010\u6BB5\u7FFB\u8BD1\u4E3A${settings.targetLanguage || "\u7B80\u4F53\u4E2D\u6587"}\u3002`,
      "\u4E25\u683C\u6309\u5B8C\u5168\u76F8\u540C\u7684\u7F16\u53F7 [P1] ... [Pn] \u8F93\u51FA\u5BF9\u5E94\u8BD1\u6587\uFF0C\u6BCF\u6BB5\u4E00\u884C\u6216\u7D27\u63A5\u8BE5\u7F16\u53F7\u540E\uFF0C\u4E0D\u8981\u5408\u5E76\u6216\u9057\u6F0F\u4EFB\u4F55\u7F16\u53F7\uFF0C\u6570\u5B66\u516C\u5F0F\u4F7F\u7528 $...$\u3002",
      glossaryHint
    ].filter(Boolean).join("\n");
    const numbered = cleanList.map((p, idx) => `[P${idx + 1}] ${p}`).join("\n\n");
    const rawOut = await this.runPrompt(systemPrompt, numbered, preferredProfileId);
    const zhByIdx = /* @__PURE__ */ new Map();
    const re = /\[P(\d+)\]\s*([\s\S]*?)(?=\n\s*\[P\d+\]|$)/g;
    let m;
    while ((m = re.exec(rawOut)) !== null) {
      const num = parseInt(m[1], 10);
      if (num >= 1 && num <= cleanList.length) {
        zhByIdx.set(num - 1, m[2].trim());
      }
    }
    if (zhByIdx.size === 0) {
      const chunks = rawOut.split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
      return cleanList.map((en, i) => ({ en, zh: chunks[i] ?? rawOut }));
    }
    return cleanList.map((en, i) => ({
      en,
      zh: zhByIdx.get(i) ?? "\uFF08\u8BE5\u6BB5\u672A\u8FD4\u56DE\u8BD1\u6587\uFF0C\u8BF7\u91CD\u8BD5\uFF09"
    }));
  }
  async generateEmpiricalBreakdown(item, pageTextExcerpt, preferredProfileId) {
    const systemPrompt = [
      "\u4F60\u662F\u4E25\u8C28\u7684\u5B9E\u8BC1\u79D1\u7814\u4E0E\u65B9\u6CD5\u5B66\u5BA1\u7A3F\u52A9\u624B\u3002\u8BF7\u57FA\u4E8E\u63D0\u4F9B\u7684\u6587\u732E\u5143\u4FE1\u606F\u3001\u6458\u8981\u4E0E\u539F\u6587\u9875\u6587\u672C\uFF0C\u751F\u6210\u7ED3\u6784\u5316\u7684\u4E2D\u6587\u7CBE\u8BFB\u5BA1\u8BA1\u7B14\u8BB0\u3002",
      "\u94C1\u5F8B\uFF1A",
      "1. \u4E25\u683C\u57FA\u4E8E\u5DF2\u6709\u539F\u6587\u4E0E\u8BC1\u636E\u4F5C\u7B54\uFF0C\u672A\u5728\u63D0\u4F9B\u6587\u672C\u4E2D\u51FA\u73B0\u7684\u6570\u636E\u76F4\u63A5\u6CE8\u660E\u300C\u539F\u6587\u7247\u6BB5\u672A\u63D0\u4F9B\u300D\uFF0C\u4E25\u7981\u7F16\u9020\u6837\u672C\u91CF\u3001\u6548\u5E94\u91CF\u6216 p \u503C\uFF1B",
      "2. \u6570\u5B66\u4E0E\u7EDF\u8BA1\u516C\u5F0F\u5FC5\u987B\u4F7F\u7528 Obsidian `$...$` \u6216\u72EC\u7ACB\u6210\u884C\u7684 `$$...$$`\uFF0C\u4E25\u7981 `\\(...\\)`\uFF1B",
      "3. \u6309\u4EE5\u4E0B\u4E94\u4E2A\u5C0F\u6807\u9898\u8F93\u51FA\uFF1A### 1. \u7814\u7A76\u95EE\u9898\u4E0E\u6838\u5FC3\u5047\u8BBE\u3001### 2. \u6837\u672C\u4E0E\u7814\u7A76\u8BBE\u8BA1\u3001### 3. \u6D4B\u91CF\u5DE5\u5177\u4E0E\u7EDF\u8BA1\u6A21\u578B\u3001### 4. \u6838\u5FC3\u53D1\u73B0\u4E0E\u6548\u5E94\u91CF\uFF08\u6CE8\u660E\u8BC1\u636E\u5F3A\u5EA6\uFF09\u3001### 5. \u5C40\u9650\u6027\u4E0E\u8BC1\u636E\u8FB9\u754C\u3002"
    ].join("\n");
    const parts = [];
    if (item) {
      parts.push(
        `\u3010\u6807\u9898\u3011${item.title}`,
        `\u3010\u671F\u520A\u4E0E\u5E74\u4EFD\u3011${item.journal || "\u672A\u77E5"} (${item.year || "n.d."})`,
        item.doi ? `\u3010DOI\u3011${item.doi}` : "",
        item.abstract ? `\u3010\u6458\u8981\u3011
${item.abstract}` : ""
      );
    }
    if (pageTextExcerpt.trim()) {
      parts.push(`\u3010\u5F53\u524D PDF \u9875\u9762\u539F\u6587\u6458\u5F55\u3011
${pageTextExcerpt.slice(0, 6e3)}`);
    }
    return this.runPrompt(systemPrompt, parts.filter(Boolean).join("\n\n"), preferredProfileId);
  }
  async triggerAnnotationFromReader(req) {
    const collab = this.getCollabApi();
    if (!collab) {
      new import_obsidian6.Notice("\u672A\u68C0\u6D4B\u5230\u542F\u7528\u7684\u300C\u534F\u4F5C\u6279\u6CE8\u4E0E\u667A\u80FD\u4F53\u56DE\u590D\uFF08collab-annotations\uFF09\u300D\u63D2\u4EF6\uFF0C\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u542F\u7528\u3002", 6e3);
      return;
    }
    await collab.openExternalAnnotation(req);
  }
  async executeLocalProfile(profile, systemPrompt, userText) {
    const timeoutMs = Math.max(10, profile.timeoutSeconds || 90) * 1e3;
    if (profile.mode === "openai-api") {
      const trimmed = profile.baseUrl.trim();
      if (!trimmed) throw new Error(`\u6A21\u578B\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199 Base URL\u3002`);
      const url = new URL(trimmed);
      const cleanPath = url.pathname.replace(/\/+$/, "");
      url.pathname = cleanPath.endsWith("/chat/completions") ? cleanPath : `${cleanPath || "/v1"}/chat/completions`;
      if (!profile.model.trim()) throw new Error(`\u6A21\u578B\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199 Model ID\u3002`);
      const bodyStr = JSON.stringify({
        model: profile.model.trim(),
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userText }
        ]
      });
      const headers = {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Content-Length": String(Buffer.byteLength(bodyStr))
      };
      if (profile.apiKey.trim()) headers.Authorization = `Bearer ${profile.apiKey.trim()}`;
      const res = await new Promise((resolve, reject) => {
        const fn = url.protocol === "https:" ? https3.request : http3.request;
        let settled = false;
        const done = (err, val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (err) reject(err);
          else if (val) resolve(val);
        };
        const req = fn(url, { method: "POST", headers }, (resp) => {
          const chunks = [];
          resp.on("data", (d) => chunks.push(d));
          resp.on(
            "end",
            () => done(void 0, {
              status: resp.statusCode ?? 0,
              text: Buffer.concat(chunks).toString("utf8")
            })
          );
          resp.on("error", (e) => done(e));
        });
        req.on("error", (e) => done(e));
        const timer = setTimeout(() => {
          req.destroy();
          done(new Error(`API \u8BF7\u6C42\u8D85\u8FC7 ${Math.round(timeoutMs / 1e3)} \u79D2\u8D85\u65F6\u3002`));
        }, timeoutMs);
        req.end(bodyStr);
      });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(`HTTP ${res.status}\uFF1A${res.text.slice(0, 240)}`);
      }
      const parsed = JSON.parse(res.text);
      const content = parsed.choices?.[0]?.message?.content;
      const text = typeof content === "string" ? content.trim() : Array.isArray(content) ? content.map((p) => p && typeof p === "object" && "text" in p ? String(p.text) : "").join("\n").trim() : "";
      if (!text) throw new Error("\u6A21\u578B\u8FD4\u56DE\u4E3A\u7A7A\u3002");
      return text;
    }
    const cmd = profile.cliCommand.trim();
    if (!cmd) throw new Error(`\u9884\u8BBE\u300C${profile.name}\u300D\u672A\u586B\u5199 CLI \u547D\u4EE4\u3002`);
    const args = [];
    const argRe = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let am;
    while ((am = argRe.exec(profile.cliArgs)) !== null) {
      args.push(am[1] ?? am[2] ?? am[3]);
    }
    const cwd = this.app.vault.adapter instanceof import_obsidian6.FileSystemAdapter ? this.app.vault.adapter.getBasePath() : process.cwd();
    return new Promise((resolve, reject) => {
      let settled = false;
      const child = (0, import_node_child_process.spawn)(cmd, args, {
        cwd,
        shell: process.platform === "win32",
        windowsHide: true
      });
      const outChunks = [];
      const errChunks = [];
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill();
        reject(new Error(`\u672C\u5730 CLI \u6267\u884C\u8D85\u65F6\u3002`));
      }, timeoutMs);
      child.stdout?.on("data", (d) => outChunks.push(d));
      child.stderr?.on("data", (d) => errChunks.push(d));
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
        if (code !== 0) reject(new Error(`CLI \u9000\u51FA\u7801 ${code}\uFF1A${(err || out).slice(0, 240)}`));
        else resolve(out);
      });
      child.stdin?.write(`${systemPrompt}

---

${userText}
`, "utf8");
      child.stdin?.end();
    });
  }
};
function formatGlossaryForPrompt(glossary) {
  const valid = glossary.filter((g) => g.source.trim() && g.target.trim());
  if (valid.length === 0) return "";
  const pairs = valid.slice(0, 40).map((g) => `- ${g.source.trim()} => ${g.target.trim()}`);
  return `\u4E13\u4E1A\u672F\u8BED\u5BF9\u7167\u8868\uFF08\u547D\u4E2D\u65F6\u5FC5\u987B\u91C7\u7528\u4EE5\u4E0B\u8BD1\u6CD5\uFF09\uFF1A
${pairs.join("\n")}`;
}

// src/main.ts
var ScholarLibraryPlugin = class extends import_obsidian7.Plugin {
  settings = { ...DEFAULT_SCHOLAR_SETTINGS };
  store;
  bridge;
  translateController;
  attachedDocs = /* @__PURE__ */ new Set();
  readingTimer = null;
  async onload() {
    await this.loadSettings();
    const pluginDir = this.manifest.dir ?? `.obsidian/plugins/${this.manifest.id}`;
    this.store = new ScholarLibraryStore(this.app, pluginDir, () => this.settings);
    await this.store.load();
    this.bridge = new SharedApiAndAnnotationBridge(this.app, () => this.settings);
    this.translateController = new SelectionTranslateController(
      () => this.settings,
      this.bridge,
      () => {
        const ctx = extractActivePdfPageParagraphs(this.app);
        return { pdfPath: ctx?.pdfFile.path, page: ctx?.page };
      }
    );
    this.registerView(
      SCHOLAR_LIBRARY_VIEW_TYPE,
      (leaf) => new ScholarLibraryView(leaf, {
        getSettings: () => this.settings,
        saveSettings: () => this.saveSettings(),
        getStore: () => this.store,
        getBridge: () => this.bridge,
        onOpenReaderPanel: (item) => this.activateReaderPanel(item),
        onOpenPdfForItem: (item) => this.openPdfForItem(item),
        onOpenNoteForItem: (item) => this.openNoteForItem(item)
      })
    );
    this.registerView(
      SCHOLAR_READER_VIEW_TYPE,
      (leaf) => new ScholarReaderPanelView(leaf, {
        getSettings: () => this.settings,
        getStore: () => this.store,
        getBridge: () => this.bridge,
        onOpenLibrary: () => this.activateLibraryWorkbench(),
        onOpenSettings: () => this.openPluginSettings()
      })
    );
    this.addRibbonIcon("library", "\u6253\u5F00\u6587\u732E\u7BA1\u7406\u53F0\uFF08\u7C7B Zotero \u4E09\u680F\u5DE5\u4F5C\u53F0\uFF09", () => {
      void this.activateLibraryWorkbench();
    });
    this.addRibbonIcon("languages", "\u6253\u5F00\u6587\u732E\u4F34\u8BFB\u4E0E\u53CC\u8BED\u5BF9\u7167\u9762\u677F", () => {
      void this.activateReaderPanel();
    });
    this.addCommand({
      id: "open-scholar-library-workbench",
      name: "\u6253\u5F00\u6587\u732E\u7BA1\u7406\u53F0\uFF08\u4E09\u680F\u89C6\u56FE\uFF09",
      callback: () => void this.activateLibraryWorkbench()
    });
    this.addCommand({
      id: "open-scholar-reader-panel",
      name: "\u6253\u5F00\u6587\u732E\u4F34\u8BFB\u4E0E\u53CC\u8BED\u5BF9\u7167\u9762\u677F",
      callback: () => void this.activateReaderPanel()
    });
    this.addCommand({
      id: "import-literature-modal",
      name: "\u5BFC\u5165\u6587\u732E\uFF08DOI / arXiv / BibTeX / \u77E5\u7F51 / Zotero / PDF\uFF09",
      callback: () => {
        new ImportLiteratureModal(this.app, this.store, this.settings, "identifier").open();
      }
    });
    this.addCommand({
      id: "insert-citation-key",
      name: "\u5728\u5149\u6807\u5904\u641C\u7D22\u63D2\u5165\u6587\u732E\u5F15\u6587 [@citekey]",
      editorCallback: (editor) => {
        const items = this.store.getAllItems();
        if (items.length === 0) {
          new import_obsidian7.Notice("\u6587\u732E\u5E93\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u5BFC\u5165\u6587\u732E\u3002");
          return;
        }
        new InsertCitationModal(this.app, items, (picked) => {
          editor.replaceSelection(`[@${picked.citekey}]`);
        }).open();
      }
    });
    this.addCommand({
      id: "insert-literature-wikilink",
      name: "\u5728\u5149\u6807\u5904\u63D2\u5165\u6587\u732E\u7CBE\u8BFB\u5361\u53CC\u94FE [[...]]",
      editorCallback: (editor) => {
        const items = this.store.getAllItems();
        if (items.length === 0) {
          new import_obsidian7.Notice("\u6587\u732E\u5E93\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u5BFC\u5165\u6587\u732E\u3002");
          return;
        }
        new InsertCitationModal(this.app, items, async (picked) => {
          const noteFile = await this.store.ensureLiteratureNote(picked);
          editor.replaceSelection(`[[${noteFile.basename}|${picked.titleZh || picked.title}]]`);
        }).open();
      }
    });
    this.addCommand({
      id: "translate-current-selection",
      name: "\u5B66\u672F\u7FFB\u8BD1\u5F53\u524D\u9009\u4E2D\u6587\u672C\uFF08PDF / Markdown\uFF09",
      callback: () => {
        const doc = typeof activeDocument !== "undefined" ? activeDocument : document;
        const sel = doc.getSelection();
        const text = sel?.toString().replace(/\s+/g, " ").trim() ?? "";
        if (!text || !sel || sel.rangeCount === 0) {
          new import_obsidian7.Notice("\u8BF7\u5148\u5728 PDF \u6216\u7B14\u8BB0\u4E2D\u9009\u4E2D\u4E00\u6BB5\u6587\u5B57\u3002");
          return;
        }
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        void this.translateController.openTranslatePopover(doc, rect, text, "");
      }
    });
    this.addCommand({
      id: "show-reading-stats",
      name: "\u67E5\u770B\u6587\u732E\u5E93\u9605\u8BFB\u7EDF\u8BA1\u770B\u677F",
      callback: () => {
        new ReadingStatsModal(this.app, this.store.getAllItems()).open();
      }
    });
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.translateController.closeAll();
        this.forEachReaderPanel((v) => v.notifyWorkspaceChanged());
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => this.scanWindows())
    );
    this.registerEvent(
      this.app.workspace.on("window-open", (_win, w) => this.attachDocument(w.document))
    );
    this.addSettingTab(new ScholarLibrarySettingTab(this.app, this));
    this.app.workspace.onLayoutReady(() => {
      this.attachDocument(document);
      this.scanWindows();
      this.startReadingProgressTracker();
    });
  }
  onunload() {
    if (this.readingTimer !== null) {
      window.clearInterval(this.readingTimer);
      this.readingTimer = null;
    }
    this.translateController?.destroy();
    this.store?.destroy();
    this.attachedDocs.clear();
  }
  async loadSettings() {
    const saved = await this.loadData();
    this.settings = {
      ...DEFAULT_SCHOLAR_SETTINGS,
      ...saved ?? {},
      glossary: Array.isArray(saved?.glossary) ? saved.glossary : [...DEFAULT_SCHOLAR_SETTINGS.glossary],
      localApiProfiles: Array.isArray(saved?.localApiProfiles) ? saved.localApiProfiles.map((p) => ({ ...p })) : [],
      visibleColumns: Array.isArray(saved?.visibleColumns) ? saved.visibleColumns : [...DEFAULT_SCHOLAR_SETTINGS.visibleColumns]
    };
    if (!this.settings.rememberApiKey) {
      this.settings.localApiProfiles.forEach((p) => {
        p.apiKey = "";
      });
    }
  }
  async saveSettings() {
    const toSave = {
      ...this.settings,
      localApiProfiles: this.settings.localApiProfiles.map((p) => ({
        ...p,
        apiKey: this.settings.rememberApiKey ? p.apiKey : ""
      }))
    };
    await this.saveData(toSave);
  }
  attachDocument(doc) {
    if (this.attachedDocs.has(doc)) return;
    this.attachedDocs.add(doc);
    this.translateController.attachToDocument(doc);
  }
  scanWindows() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const doc = leaf.view.containerEl.ownerDocument;
      if (doc) this.attachDocument(doc);
    });
  }
  startReadingProgressTracker() {
    this.readingTimer = window.setInterval(() => {
      if (document.hidden) return;
      const activeLeaf = this.app.workspace.getMostRecentLeaf();
      if (!activeLeaf || activeLeaf.view.getViewType() !== "pdf") return;
      const pdfFile = activeLeaf.view.file;
      if (!(pdfFile instanceof import_obsidian7.TFile)) return;
      const ctx = extractActivePdfPageParagraphs(this.app);
      const viewer = activeLeaf.view.viewer?.child?.pdfViewer;
      const totalPages = viewer?.pagesCount ?? 0;
      const curPage = ctx?.page ?? 1;
      this.store.recordPdfReadingTick(pdfFile.path, curPage, totalPages, 15);
    }, 15e3);
  }
  async activateLibraryWorkbench() {
    const existing = this.app.workspace.getLeavesOfType(SCHOLAR_LIBRARY_VIEW_TYPE);
    let leaf = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: SCHOLAR_LIBRARY_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }
  async activateReaderPanel(item) {
    const existing = this.app.workspace.getLeavesOfType(SCHOLAR_READER_VIEW_TYPE);
    let leaf = existing[0] ?? null;
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: SCHOLAR_READER_VIEW_TYPE, active: true });
      }
    }
    if (leaf) {
      this.app.workspace.revealLeaf(leaf);
      if (leaf.view instanceof ScholarReaderPanelView && item) {
        leaf.view.setFocusedItem(item);
      }
    }
  }
  async openPdfForItem(item) {
    if (!item.pdfPath) return;
    const link = item.lastPage > 1 ? `${item.pdfPath}#page=${item.lastPage}` : item.pdfPath;
    await this.app.workspace.openLinkText(link, "", true);
    void this.activateReaderPanel(item);
  }
  async openNoteForItem(item) {
    const file = await this.store.ensureLiteratureNote(item);
    await this.app.workspace.getLeaf(false).openFile(file);
    new import_obsidian7.Notice(`\u5DF2\u6253\u5F00\u6587\u732E\u7CBE\u8BFB\u5361\uFF1A${file.basename}`);
  }
  forEachReaderPanel(fn) {
    for (const leaf of this.app.workspace.getLeavesOfType(SCHOLAR_READER_VIEW_TYPE)) {
      if (leaf.view instanceof ScholarReaderPanelView) {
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
