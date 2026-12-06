// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import * as http from "node:http";
import * as https from "node:https";
import { AuthorName, CollectionNode, LiteratureItemType, RelatedPaper } from "./types";

export interface RawImportedEntry {
  title: string;
  titleZh?: string;
  itemType: LiteratureItemType;
  authors: AuthorName[];
  year: string;
  journal: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  arxivId?: string;
  pmid?: string;
  isbn?: string;
  url?: string;
  abstract?: string;
  keywords?: string[];
  tags?: string[];
  citekey?: string;
  pdfPath?: string;
  zoteroKey?: string;
  collectionNames?: string[];
}

export function httpGetText(
  urlStr: string,
  headers: Record<string, string> = {},
  timeoutMs = 14000,
  redirectsLeft = 3
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const fn = url.protocol === "https:" ? https.request : http.request;
    let settled = false;
    const finish = (err?: Error, val?: { status: number; text: string }) => {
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
          ...headers,
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (
          redirectsLeft > 0 &&
          [301, 302, 303, 307, 308].includes(status) &&
          res.headers.location
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          clearTimeout(timer);
          settled = true;
          httpGetText(nextUrl, headers, timeoutMs, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (d: Buffer) => chunks.push(d));
        res.on("end", () =>
          finish(undefined, { status, text: Buffer.concat(chunks).toString("utf8") })
        );
        res.on("error", (e) => finish(e));
      }
    );
    req.on("error", (e) => finish(e));
    const timer = setTimeout(() => {
      req.destroy();
      finish(new Error(`请求超时：${url.hostname}`));
    }, timeoutMs);
    req.end();
  });
}

export function parseSingleAuthorName(raw: string): AuthorName {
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
    given: parts.slice(0, -1).join(" "),
  };
}

export function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Reconstruct OpenAlex abstract from inverted index map.
 */
function reconstructOpenAlexAbstract(inv: Record<string, number[]> | null | undefined): string {
  if (!inv || typeof inv !== "object") return "";
  const pairs: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(inv)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      pairs.push([pos, word]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((p) => p[1]).join(" ").trim();
}

/**
 * Fetch paper metadata by DOI (Crossref primary + OpenAlex fallback).
 */
export async function fetchByDoi(rawDoi: string): Promise<RawImportedEntry> {
  const doi = rawDoi
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim();
  if (!doi) throw new Error("DOI 不能为空。");

  // 1. Try Crossref
  try {
    const res = await httpGetText(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}`,
      { Accept: "application/json" }
    );
    if (res.status >= 200 && res.status < 300) {
      const json = JSON.parse(res.text) as { message?: Record<string, unknown> };
      const msg = json.message;
      if (msg) {
        const titleArr = msg.title as string[] | undefined;
        const containerArr = msg["container-title"] as string[] | undefined;
        const authorArr = (msg.author as Array<{ family?: string; given?: string; name?: string }>) ?? [];
        const issued = (msg.issued as { "date-parts"?: number[][] })?.["date-parts"]?.[0]?.[0];
        const created = (msg.created as { "date-parts"?: number[][] })?.["date-parts"]?.[0]?.[0];
        const crType = String(msg.type ?? "");
        const itemType: LiteratureItemType =
          crType.includes("proceedings")
            ? "conferencePaper"
            : crType.includes("book")
              ? "book"
              : crType.includes("dissertation")
                ? "thesis"
                : crType.includes("posted-content")
                  ? "preprint"
                  : "journalArticle";

        return {
          title: stripHtmlTags(titleArr?.[0] ?? doi),
          itemType,
          authors: authorArr.map((a) => ({
            family: (a.family ?? a.name ?? "").trim(),
            given: (a.given ?? "").trim(),
          })),
          year: String(issued ?? created ?? ""),
          journal: stripHtmlTags(containerArr?.[0] ?? ""),
          volume: msg.volume ? String(msg.volume) : undefined,
          issue: msg.issue ? String(msg.issue) : undefined,
          pages: msg.page ? String(msg.page) : undefined,
          doi,
          url: msg.URL ? String(msg.URL) : `https://doi.org/${doi}`,
          abstract: msg.abstract ? stripHtmlTags(String(msg.abstract)) : undefined,
          keywords: Array.isArray(msg.subject) ? (msg.subject as string[]).slice(0, 8) : [],
        };
      }
    }
  } catch {
    // fall through to OpenAlex
  }

  // 2. Fallback: OpenAlex Works API
  const oaRes = await httpGetText(
    `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`,
    { Accept: "application/json" }
  );
  if (oaRes.status < 200 || oaRes.status >= 300) {
    throw new Error(`无法通过 Crossref 或 OpenAlex 查询到 DOI：${doi}`);
  }
  const w = JSON.parse(oaRes.text) as Record<string, unknown>;
  return mapOpenAlexWorkToEntry(w, doi);
}

function mapOpenAlexWorkToEntry(w: Record<string, unknown>, fallbackDoi?: string): RawImportedEntry {
  const authorships = (w.authorships as Array<{ author?: { display_name?: string } }>) ?? [];
  const primaryLoc = w.primary_location as { source?: { display_name?: string } } | undefined;
  const biblio = w.biblio as { volume?: string; issue?: string; first_page?: string; last_page?: string } | undefined;
  const pages =
    biblio?.first_page && biblio?.last_page
      ? `${biblio.first_page}-${biblio.last_page}`
      : biblio?.first_page ?? undefined;
  const doiRaw = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, "") : fallbackDoi;
  const keywordsRaw = (w.keywords as Array<{ display_name?: string }>) ?? [];

  return {
    title: stripHtmlTags(String(w.display_name ?? w.title ?? fallbackDoi ?? "Untitled")),
    itemType: String(w.type ?? "").includes("book") ? "book" : "journalArticle",
    authors: authorships
      .map((a) => parseSingleAuthorName(a.author?.display_name ?? ""))
      .filter((a) => a.family || a.given),
    year: w.publication_year ? String(w.publication_year) : "",
    journal: primaryLoc?.source?.display_name ?? "",
    volume: biblio?.volume ?? undefined,
    issue: biblio?.issue ?? undefined,
    pages,
    doi: doiRaw,
    url: doiRaw ? `https://doi.org/${doiRaw}` : undefined,
    abstract: reconstructOpenAlexAbstract(w.abstract_inverted_index as Record<string, number[]> | undefined),
    keywords: keywordsRaw.map((k) => k.display_name ?? "").filter(Boolean).slice(0, 8),
  };
}

/**
 * Fetch paper metadata by arXiv ID (e.g. 2305.18290 or https://arxiv.org/abs/2305.18290).
 */
export async function fetchByArxivId(rawId: string): Promise<RawImportedEntry> {
  const idMatch = rawId.trim().match(/(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+\/\d{7}(?:v\d+)?)/i);
  if (!idMatch) throw new Error(`无效的 arXiv 编号：${rawId}`);
  const arxivId = idMatch[1];

  const res = await httpGetText(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`);
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`arXiv 接口请求失败（HTTP ${res.status}）`);
  }
  const entryMatch = res.text.match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entryMatch) throw new Error(`未在 arXiv 找到编号 ${arxivId}`);
  const block = entryMatch[1];

  const getTag = (tag: string) =>
    stripHtmlTags(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`))?.[1] ?? "");

  const authors: AuthorName[] = [];
  const authorRe = /<author>\s*<name>([\s\S]*?)<\/name>/g;
  let am: RegExpExecArray | null;
  while ((am = authorRe.exec(block)) !== null) {
    authors.push(parseSingleAuthorName(stripHtmlTags(am[1])));
  }

  const published = getTag("published");
  const year = published.slice(0, 4);
  const doi = getTag("arxiv:doi") || undefined;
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
    keywords: [],
  };
}

/**
 * Fetch paper metadata by PubMed PMID.
 */
export async function fetchByPmid(rawPmid: string): Promise<RawImportedEntry> {
  const pmid = rawPmid.replace(/[^\d]/g, "");
  if (!pmid) throw new Error(`无效的 PubMed PMID：${rawPmid}`);

  const sumRes = await httpGetText(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmid}&retmode=json`
  );
  if (sumRes.status < 200 || sumRes.status >= 300) {
    throw new Error(`PubMed 接口失败（HTTP ${sumRes.status}）`);
  }
  const sumJson = JSON.parse(sumRes.text) as { result?: Record<string, Record<string, unknown>> };
  const rec = sumJson.result?.[pmid];
  if (!rec) throw new Error(`未找到 PMID: ${pmid}`);

  const authorsRaw = (rec.authors as Array<{ name?: string }>) ?? [];
  const articleIds = (rec.articleids as Array<{ idtype?: string; value?: string }>) ?? [];
  const doi = articleIds.find((x) => x.idtype === "doi")?.value;
  const pubdate = String(rec.pubdate ?? "");
  const year = pubdate.match(/\d{4}/)?.[0] ?? "";

  let abstract = "";
  try {
    const absRes = await httpGetText(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${pmid}&retmode=xml`
    );
    const parts = Array.from(absRes.text.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)).map((m) =>
      stripHtmlTags(m[1])
    );
    abstract = parts.join(" ");
  } catch {
    // optional abstract
  }

  return {
    title: stripHtmlTags(String(rec.title ?? pmid)).replace(/\.$/, ""),
    itemType: "journalArticle",
    authors: authorsRaw.map((a) => parseSingleAuthorName(a.name ?? "")),
    year,
    journal: stripHtmlTags(String(rec.fulljournalname ?? rec.source ?? "")),
    volume: rec.volume ? String(rec.volume) : undefined,
    issue: rec.issue ? String(rec.issue) : undefined,
    pages: rec.pages ? String(rec.pages) : undefined,
    doi,
    pmid,
    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    abstract: abstract || undefined,
  };
}

/**
 * Search OpenAlex by fuzzy paper title or query string.
 */
export async function searchOpenAlexByQuery(query: string, limit = 8): Promise<RawImportedEntry[]> {
  const clean = query.trim();
  if (!clean) return [];
  const res = await httpGetText(
    `https://api.openalex.org/works?search=${encodeURIComponent(clean)}&per-page=${limit}`,
    { Accept: "application/json" }
  );
  if (res.status < 200 || res.status >= 300) return [];
  const json = JSON.parse(res.text) as { results?: Array<Record<string, unknown>> };
  return (json.results ?? []).map((w) => mapOpenAlexWorkToEntry(w));
}

/**
 * Pure TypeScript BibTeX parser supporting Zotero / Better BibTeX / Google Scholar / CNKI exports.
 */
export function parseBibTeX(rawText: string): RawImportedEntry[] {
  const entries: RawImportedEntry[] = [];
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

    const itemType: LiteratureItemType =
      rawType === "inproceedings" || rawType === "conference"
        ? "conferencePaper"
        : rawType === "book" || rawType === "incollection"
          ? "book"
          : rawType === "phdthesis" || rawType === "mastersthesis"
            ? "thesis"
            : rawType === "techreport"
              ? "report"
              : rawType === "misc"
                ? "preprint"
                : "journalArticle";

    const authorRaw = fields.author ?? fields.editor ?? "";
    const authors = authorRaw
      ? authorRaw
          .split(/\s+and\s+/i)
          .map((a) => parseSingleAuthorName(a))
          .filter((a) => a.family || a.given)
      : [];

    // Parse Better BibTeX `file = {Title:path/to/paper.pdf:application/pdf}`
    let pdfPath: string | undefined;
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

    const keywords = fields.keywords
      ? fields.keywords
          .split(/[,;，；]/)
          .map((k) => k.trim())
          .filter(Boolean)
      : [];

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
      volume: fields.volume ? cleanBibValue(fields.volume) : undefined,
      issue: fields.number ? cleanBibValue(fields.number) : undefined,
      pages: fields.pages ? cleanBibValue(fields.pages).replace(/--/g, "-") : undefined,
      doi: fields.doi ? cleanBibValue(fields.doi).replace(/^https?:\/\/doi\.org\//i, "") : undefined,
      arxivId: fields.eprint ? cleanBibValue(fields.eprint) : undefined,
      isbn: fields.isbn ? cleanBibValue(fields.isbn) : undefined,
      url: fields.url ? cleanBibValue(fields.url) : undefined,
      abstract: fields.abstract ? cleanBibValue(fields.abstract) : undefined,
      keywords,
      pdfPath,
    });
  }

  return entries;
}

function parseBibFields(str: string): Record<string, string> {
  const out: Record<string, string> = {};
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
    i++; // skip '='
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

function cleanBibValue(v: string): string {
  return v.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Parse RIS or EndNote / CNKI (.enw) bibliographic exports.
 */
export function parseRisOrEnw(rawText: string): RawImportedEntry[] {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const isEnw = lines.some((l) => /^%[0TAJDVNPRXKU]\s+/.test(l));
  return isEnw ? parseEnw(lines) : parseRis(lines);
}

function parseEnw(lines: string[]): RawImportedEntry[] {
  const out: RawImportedEntry[] = [];
  let cur: Partial<RawImportedEntry> & { authors: AuthorName[]; keywords: string[] } = {
    authors: [],
    keywords: [],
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
      keywords: cur.keywords,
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
      cur.itemType = /book/i.test(v)
        ? "book"
        : /thesis/i.test(v)
          ? "thesis"
          : /conf/i.test(v)
            ? "conferencePaper"
            : "journalArticle";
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

function parseRis(lines: string[]): RawImportedEntry[] {
  const out: RawImportedEntry[] = [];
  let cur: Partial<RawImportedEntry> & { authors: AuthorName[]; keywords: string[]; sp?: string; ep?: string } = {
    authors: [],
    keywords: [],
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
      keywords: cur.keywords,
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

/**
 * Parse CSL-JSON exported from Zotero / Better BibTeX.
 */
export function parseCslJson(rawText: string): RawImportedEntry[] {
  const parsed = JSON.parse(rawText);
  const arr: Array<Record<string, unknown>> = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.items)
      ? parsed.items
      : [];
  const out: RawImportedEntry[] = [];

  for (const row of arr) {
    const title = String(row.title ?? "").trim();
    if (!title) continue;
    const rawAuthors = (row.author as Array<{ family?: string; given?: string; literal?: string }>) ?? [];
    const issued = (row.issued as { "date-parts"?: Array<Array<number | string>> })?.["date-parts"]?.[0]?.[0];
    out.push({
      citekey: row.id ? String(row.id).replace(/_/g, "-") : undefined,
      title,
      itemType: String(row.type ?? "").includes("book")
        ? "book"
        : String(row.type ?? "").includes("conference")
          ? "conferencePaper"
          : "journalArticle",
      authors: rawAuthors.map((a) =>
        a.literal
          ? parseSingleAuthorName(a.literal)
          : { family: (a.family ?? "").trim(), given: (a.given ?? "").trim() }
      ),
      year: issued ? String(issued).slice(0, 4) : "",
      journal: String(row["container-title"] ?? ""),
      volume: row.volume ? String(row.volume) : undefined,
      issue: row.issue ? String(row.issue) : undefined,
      pages: row.page ? String(row.page) : undefined,
      doi: row.DOI ? String(row.DOI).replace(/^https?:\/\/doi\.org\//i, "") : undefined,
      url: row.URL ? String(row.URL) : undefined,
      abstract: row.abstract ? String(row.abstract) : undefined,
      keywords: [],
    });
  }
  return out;
}

/**
 * Connect to Zotero 7 Local HTTP API (read-only) to sync collections and literature items.
 */
export async function fetchZoteroLocalApi(
  baseUrl: string
): Promise<{ collections: CollectionNode[]; entries: RawImportedEntry[] }> {
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const colRes = await httpGetText(`${cleanBase}/api/users/0/collections?limit=200`, {
    "Zotero-API-Version": "3",
  });
  if (colRes.status < 200 || colRes.status >= 300) {
    throw new Error(
      `无法连接 Zotero 本地接口（HTTP ${colRes.status}）。请确认 Zotero 7 已启动并在 设置 → 高级 中开启“允许此计算机上的其他应用程序与 Zotero 通信”。`
    );
  }
  const rawCols = JSON.parse(colRes.text) as Array<{
    key: string;
    data?: { name?: string; parentCollection?: string | false };
  }>;
  const colNameByKey = new Map<string, string>();
  const collections: CollectionNode[] = rawCols.map((c) => {
    const name = c.data?.name || c.key;
    colNameByKey.set(c.key, name);
    return {
      id: `col-zot-${c.key}`,
      name,
      parentId:
        typeof c.data?.parentCollection === "string" && c.data.parentCollection
          ? `col-zot-${c.data.parentCollection}`
          : null,
    };
  });

  const itemsRes = await httpGetText(`${cleanBase}/api/users/0/items/top?limit=200`, {
    "Zotero-API-Version": "3",
  });
  if (itemsRes.status < 200 || itemsRes.status >= 300) {
    throw new Error(`读取 Zotero 条目失败（HTTP ${itemsRes.status}）`);
  }
  const rawItems = JSON.parse(itemsRes.text) as Array<{
    key: string;
    data?: Record<string, unknown>;
  }>;

  const entries: RawImportedEntry[] = [];
  for (const row of rawItems) {
    const d = row.data;
    if (!d) continue;
    const zType = String(d.itemType ?? "");
    if (zType === "attachment" || zType === "note") continue;
    const title = String(d.title ?? "").trim();
    if (!title) continue;

    const creators = (d.creators as Array<{ firstName?: string; lastName?: string; name?: string }>) ?? [];
    const authors: AuthorName[] = creators.map((c) =>
      c.name
        ? parseSingleAuthorName(c.name)
        : { family: (c.lastName ?? "").trim(), given: (c.firstName ?? "").trim() }
    );
    const colKeys = (d.collections as string[]) ?? [];
    const tags = ((d.tags as Array<{ tag?: string }>) ?? []).map((t) => t.tag ?? "").filter(Boolean);

    entries.push({
      title,
      itemType:
        zType === "conferencePaper"
          ? "conferencePaper"
          : zType === "book" || zType === "bookSection"
            ? "book"
            : zType === "thesis"
              ? "thesis"
              : zType === "preprint"
                ? "preprint"
                : zType === "report"
                  ? "report"
                  : "journalArticle",
      authors,
      year: String(d.date ?? "").match(/\d{4}/)?.[0] ?? "",
      journal: String(d.publicationTitle ?? d.proceedingsTitle ?? d.bookTitle ?? d.publisher ?? ""),
      volume: d.volume ? String(d.volume) : undefined,
      issue: d.issue ? String(d.issue) : undefined,
      pages: d.pages ? String(d.pages) : undefined,
      doi: d.DOI ? String(d.DOI).replace(/^https?:\/\/doi\.org\//i, "") : undefined,
      url: d.url ? String(d.url) : undefined,
      abstract: d.abstractNote ? String(d.abstractNote) : undefined,
      tags,
      zoteroKey: row.key,
      collectionNames: colKeys.map((k) => colNameByKey.get(k) ?? "").filter(Boolean),
    });
  }

  return { collections, entries };
}

/**
 * Scan raw PDF bytes (first 128 KB) for a DOI string to auto-enrich local PDFs.
 */
export function extractDoiFromPdfBytes(buffer: ArrayBuffer): string | null {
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

/**
 * Fetch free keyless References (cited works) and Citations (citing works) from OpenAlex.
 */
export async function fetchOpenAlexRelatedPapers(
  doiOrTitle: { doi?: string; title?: string }
): Promise<{ references: RelatedPaper[]; citations: RelatedPaper[] }> {
  let workUrl = "";
  if (doiOrTitle.doi?.trim()) {
    const cleanDoi = doiOrTitle.doi.trim().replace(/^https?:\/\/doi\.org\//i, "");
    workUrl = `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`;
  } else if (doiOrTitle.title?.trim()) {
    workUrl = `https://api.openalex.org/works?search=${encodeURIComponent(doiOrTitle.title.trim())}&per-page=1`;
  } else {
    return { references: [], citations: [] };
  }

  const res = await httpGetText(workUrl, { Accept: "application/json" }, 12000);
  if (res.status < 200 || res.status >= 300) return { references: [], citations: [] };
  const parsed = JSON.parse(res.text) as Record<string, unknown>;
  const work = Array.isArray(parsed.results)
    ? ((parsed.results as Array<Record<string, unknown>>)[0] ?? null)
    : parsed;
  if (!work) return { references: [], citations: [] };

  const mapSimple = (w: Record<string, unknown>): RelatedPaper => {
    const authorships = (w.authorships as Array<{ author?: { display_name?: string } }>) ?? [];
    const authorNames = authorships
      .slice(0, 3)
      .map((a) => a.author?.display_name ?? "")
      .filter(Boolean)
      .join(", ");
    const loc = w.primary_location as { source?: { display_name?: string } } | undefined;
    return {
      title: stripHtmlTags(String(w.display_name ?? w.title ?? "")),
      authors: authorNames || "Unknown",
      year: w.publication_year ? String(w.publication_year) : "",
      journal: loc?.source?.display_name ?? "",
      doi: w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, "") : "",
      citedByCount: Number(w.cited_by_count ?? 0),
      openAlexId: w.id ? String(w.id) : undefined,
    };
  };

  let citations: RelatedPaper[] = [];
  const citedByUrl = typeof work.cited_by_api_url === "string" ? work.cited_by_api_url : "";
  if (citedByUrl) {
    try {
      const cRes = await httpGetText(
        `${citedByUrl}&per-page=15&sort=cited_by_count:desc`,
        { Accept: "application/json" },
        12000
      );
      if (cRes.status >= 200 && cRes.status < 300) {
        const cj = JSON.parse(cRes.text) as { results?: Array<Record<string, unknown>> };
        citations = (cj.results ?? []).map(mapSimple).filter((x) => x.title);
      }
    } catch {
      // ignore
    }
  }

  let references: RelatedPaper[] = [];
  const refIds = ((work.referenced_works as string[]) ?? [])
    .slice(0, 20)
    .map((id) => id.split("/").pop())
    .filter(Boolean);
  if (refIds.length > 0) {
    try {
      const filterStr = refIds.join("|");
      const rRes = await httpGetText(
        `https://api.openalex.org/works?filter=openalex:${encodeURIComponent(filterStr)}&per-page=20`,
        { Accept: "application/json" },
        12000
      );
      if (rRes.status >= 200 && rRes.status < 300) {
        const rj = JSON.parse(rRes.text) as { results?: Array<Record<string, unknown>> };
        references = (rj.results ?? []).map(mapSimple).filter((x) => x.title);
      }
    } catch {
      // ignore
    }
  }

  return { references, citations };
}
