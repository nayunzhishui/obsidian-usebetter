// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import { AuthorName, CitationStyle, LiteratureItem } from "./types";

/**
 * Generate a clean, zero-underscore CiteKey such as `Strang2023Linear` or `Zhang2025Parenting`.
 */
export function makeCitekey(
  authors: AuthorName[],
  year: string,
  title: string,
  existingKeys: Set<string> = new Set()
): string {
  const firstAuthor = authors[0]?.family || authors[0]?.given || "Anon";
  const authorToken = firstAuthor
    .replace(/[^\p{L}\p{N}]/gu, "")
    .slice(0, 16) || "Anon";
  const yearToken = (year.match(/\d{4}/)?.[0] ?? "nd");
  const stopWords = new Set(["the", "a", "an", "of", "in", "on", "for", "and", "to", "with", "from", "by"]);
  const words = title
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !stopWords.has(w.toLowerCase()));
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

export function formatShortAuthors(authors: AuthorName[]): string {
  if (!authors || authors.length === 0) return "未知作者";
  const fmt = (a: AuthorName) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) {
      return `${a.family}${a.given}`.trim();
    }
    return a.family || a.given;
  };
  if (authors.length === 1) return fmt(authors[0]);
  if (authors.length === 2) return `${fmt(authors[0])} & ${fmt(authors[1])}`;
  return `${fmt(authors[0])} et al.`;
}

function formatApaAuthor(a: AuthorName): string {
  const isCjk = /[\u4e00-\u9fff]/.test(a.family + a.given);
  if (isCjk) return `${a.family}${a.given}`.trim();
  if (!a.given) return a.family;
  const initials = a.given
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((p) => `${p[0].toUpperCase()}.`)
    .join(" ");
  return `${a.family}, ${initials}`;
}

export function formatApa7(item: LiteratureItem): string {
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

export function formatGbt7714(item: LiteratureItem): string {
  const fmtOne = (a: AuthorName) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) {
      return `${a.family}${a.given}`.trim();
    }
    const initials = a.given
      ? " " +
        a.given
          .split(/[\s-]+/)
          .filter(Boolean)
          .map((p) => p[0].toUpperCase())
          .join(" ")
      : "";
    return `${a.family.toUpperCase()}${initials}`.trim();
  };

  const isCjk = /[\u4e00-\u9fff]/.test(item.title + item.journal);
  const etAl = isCjk ? "等" : "et al";
  const authorsStr =
    item.authors.length === 0
      ? "佚名"
      : item.authors.length <= 3
        ? item.authors.map(fmtOne).join(", ")
        : `${item.authors.slice(0, 3).map(fmtOne).join(", ")}, ${etAl}`;

  const typeCode =
    item.itemType === "book"
      ? "M"
      : item.itemType === "conferencePaper"
        ? "C"
        : item.itemType === "thesis"
          ? "D"
          : item.itemType === "report"
            ? "R"
            : "J";
  const volIssue = item.volume
    ? `${item.volume}${item.issue ? `(${item.issue})` : ""}`
    : item.issue
      ? `(${item.issue})`
      : "";
  const pages = item.pages ? `: ${item.pages}` : "";
  const venue = item.journal ? `${item.journal}, ${item.year || "n.d."}${volIssue ? `, ${volIssue}` : ""}${pages}.` : `${item.year || "n.d."}.`;
  const doi = item.doi ? ` DOI: ${item.doi.replace(/^https?:\/\/doi\.org\//i, "")}.` : "";
  return `${authorsStr}. ${item.title}[${typeCode}]. ${venue}${doi}`.trim();
}

export function formatIeee(item: LiteratureItem): string {
  const fmtOne = (a: AuthorName) => {
    if (/[\u4e00-\u9fff]/.test(a.family + a.given)) return `${a.family}${a.given}`.trim();
    const initials = a.given
      ? a.given
          .split(/[\s-]+/)
          .filter(Boolean)
          .map((p) => `${p[0].toUpperCase()}.`)
          .join(" ") + " "
      : "";
    return `${initials}${a.family}`.trim();
  };
  const authors =
    item.authors.length === 0
      ? "Unknown"
      : item.authors.length > 6
        ? `${fmtOne(item.authors[0])} et al.`
        : item.authors.map(fmtOne).join(", ");
  const parts = [`${authors}, "${item.title},"`];
  if (item.journal) parts.push(`*${item.journal}*,`);
  if (item.volume) parts.push(`vol. ${item.volume},`);
  if (item.issue) parts.push(`no. ${item.issue},`);
  if (item.pages) parts.push(`pp. ${item.pages},`);
  if (item.year) parts.push(`${item.year}.`);
  if (item.doi) parts.push(`doi: ${item.doi.replace(/^https?:\/\/doi\.org\//i, "")}.`);
  return parts.join(" ");
}

export function formatBibTeX(item: LiteratureItem): string {
  const entryType =
    item.itemType === "conferencePaper"
      ? "inproceedings"
      : item.itemType === "book"
        ? "book"
        : item.itemType === "thesis"
          ? "phdthesis"
          : item.itemType === "preprint"
            ? "misc"
            : "article";
  const authorsBib = item.authors
    .map((a) => (a.given ? `${a.family}, ${a.given}` : a.family))
    .join(" and ");
  const fields: Array<[string, string | undefined]> = [
    ["title", item.title],
    ["author", authorsBib || undefined],
    [entryType === "inproceedings" ? "booktitle" : "journal", item.journal || undefined],
    ["year", item.year || undefined],
    ["volume", item.volume],
    ["number", item.issue],
    ["pages", item.pages],
    ["doi", item.doi],
    ["url", item.url],
    ["abstract", item.abstract],
    ["keywords", item.keywords.length > 0 ? item.keywords.join(", ") : undefined],
  ];
  const body = fields
    .filter(([, v]) => !!v && v.trim().length > 0)
    .map(([k, v]) => `  ${k} = {${v!.replace(/[{}]/g, "")}}`)
    .join(",\n");
  return `@${entryType}{${item.citekey},\n${body}\n}`;
}

export function formatCitation(item: LiteratureItem, style: CitationStyle): string {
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

/**
 * Extract unique citation keys referenced in a Markdown manuscript (`[@Key]` or `@Key` inside brackets).
 */
export function extractCitedKeysFromMarkdown(markdown: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const re = /\[[^\]]*@([A-Za-z\u4e00-\u9fff0-9-]+)[^\]]*\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown)) !== null) {
    // Capture all @keys inside the same bracket group like [@Key1; @Key2]
    const innerRe = /@([A-Za-z\u4e00-\u9fff0-9-]+)/g;
    let im: RegExpExecArray | null;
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
