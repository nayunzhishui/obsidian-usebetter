// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity

import * as http from "node:http";
import * as https from "node:https";
import { JournalRankInfo } from "./types";

export interface RankBadge {
  label: string;
  tone: "gold" | "blue" | "teal" | "purple" | "neutral";
}

export function normalizeJournalKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/&/g, " and ")
    .replace(/^the\s+/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const BUILTIN_DATE = "2026-01";

function mk(
  casMajor: string | undefined,
  casTop: boolean,
  jcr: string | undefined,
  impactFactor: string | undefined,
  extra?: Partial<JournalRankInfo>
): JournalRankInfo {
  return {
    casMajor,
    casTop,
    jcr,
    impactFactor,
    ...extra,
    source: "builtin",
    updatedAt: BUILTIN_DATE,
  };
}

/**
 * Curated offline L1 journal ranking dictionary covering high-frequency Psychology,
 * Clinical Psychiatry, Quantitative Methods, ML/AI, Multidisciplinary, and Chinese Core journals.
 * Users can import/override with custom CSV/JSON tables or live EasyScholar API.
 */
const BUILTIN_JOURNAL_ENTRIES: Array<[string[], JournalRankInfo]> = [
  // Multidisciplinary
  [["nature"], mk("中科院1区", true, "Q1", "50.5")],
  [["science"], mk("中科院1区", true, "Q1", "44.7")],
  [["proceedings of the national academy of sciences", "pnas"], mk("中科院1区", true, "Q1", "9.4")],
  [["nature communications"], mk("中科院1区", true, "Q1", "14.7")],
  [["science advances"], mk("中科院1区", true, "Q1", "11.7")],
  [["nature human behaviour", "nature human behavior"], mk("中科院1区", true, "Q1", "21.4")],
  [["nature reviews psychology"], mk("中科院1区", true, "Q1", "16.8")],
  [["nature neuroscience"], mk("中科院1区", true, "Q1", "21.2")],
  [["trends in cognitive sciences"], mk("中科院1区", true, "Q1", "16.7")],
  [["annual review of psychology"], mk("中科院1区", true, "Q1", "24.8")],
  [["annual review of clinical psychology"], mk("中科院1区", true, "Q1", "15.8")],

  // Psychology & Clinical Psychology
  [["psychological bulletin"], mk("中科院1区", true, "Q1", "17.3")],
  [["psychological review"], mk("中科院1区", true, "Q1", "7.0")],
  [["american psychologist"], mk("中科院1区", true, "Q1", "12.3")],
  [["perspectives on psychological science"], mk("中科院1区", true, "Q1", "8.2")],
  [["psychological science"], mk("中科院1区", true, "Q1", "4.8")],
  [["clinical psychology review"], mk("中科院1区", true, "Q1", "13.7")],
  [["clinical psychological science"], mk("中科院1区", true, "Q1", "4.8")],
  [["journal of personality and social psychology", "jpsp"], mk("中科院1区", true, "Q1", "6.4")],
  [["personality and social psychology review"], mk("中科院1区", true, "Q1", "10.1")],
  [["journal of consulting and clinical psychology"], mk("中科院1区", true, "Q1", "4.5")],
  [["journal of psychopathology and clinical science", "journal of abnormal psychology"], mk("中科院1区", true, "Q1", "5.3")],
  [["development and psychopathology"], mk("中科院1区", true, "Q1", "4.0")],
  [["child development"], mk("中科院1区", true, "Q1", "3.9")],
  [["developmental psychology"], mk("中科院2区", false, "Q1", "3.4")],
  [["journal of child psychology and psychiatry"], mk("中科院1区", true, "Q1", "6.5")],
  [["journal of the american academy of child and adolescent psychiatry", "jaacap"], mk("中科院1区", true, "Q1", "9.2")],
  [["european child and adolescent psychiatry"], mk("中科院2区", false, "Q1", "6.0")],
  [["journal of youth and adolescence"], mk("中科院1区", true, "Q1", "3.7")],
  [["journal of family psychology"], mk("中科院2区", false, "Q1", "2.6")],
  [["parenting science and practice", "parenting"], mk("中科院3区", false, "Q2", "1.9")],
  [["personality disorders theory research and treatment"], mk("中科院2区", false, "Q1", "3.2")],
  [["journal of personality disorders"], mk("中科院3区", false, "Q2", "2.3")],
  [["journal of personality"], mk("中科院2区", false, "Q1", "3.4")],
  [["journal of personality assessment"], mk("中科院2区", false, "Q1", "3.0")],
  [["assessment"], mk("中科院2区", false, "Q1", "3.6")],
  [["psychological assessment"], mk("中科院2区", false, "Q1", "3.5")],
  [["emotion"], mk("中科院2区", false, "Q1", "3.3")],
  [["behaviour research and therapy"], mk("中科院1区", true, "Q1", "4.2")],
  [["journal of affective disorders"], mk("中科院2区", true, "Q1", "4.9")],
  [["journal of behavior therapy and experimental psychiatry"], mk("中科院3区", false, "Q2", "2.5")],
  [["cognitive therapy and research"], mk("中科院3区", false, "Q2", "2.3")],
  [["journal of research in personality"], mk("中科院3区", false, "Q2", "2.6")],
  [["personality and individual differences"], mk("中科院3区", false, "Q1", "3.5")],
  [["frontiers in psychology"], mk("中科院3区", false, "Q2", "2.6")],
  [["plos one"], mk("中科院3区", false, "Q1", "2.9")],
  [["scientific reports"], mk("中科院2区", false, "Q1", "3.8")],

  // Psychiatry & Neuroscience
  [["world psychiatry"], mk("中科院1区", true, "Q1", "60.5")],
  [["lancet psychiatry", "the lancet psychiatry"], mk("中科院1区", true, "Q1", "30.8")],
  [["jama psychiatry"], mk("中科院1区", true, "Q1", "22.5")],
  [["american journal of psychiatry"], mk("中科院1区", true, "Q1", "15.1")],
  [["molecular psychiatry"], mk("中科院1区", true, "Q1", "9.6")],
  [["biological psychiatry"], mk("中科院1区", true, "Q1", "9.6")],
  [["psychological medicine"], mk("中科院1区", true, "Q1", "5.9")],
  [["psychotherapy and psychosomatics"], mk("中科院1区", true, "Q1", "16.3")],

  // Quantitative Psychology, Psychometrics & Statistics
  [["psychological methods"], mk("中科院1区", true, "Q1", "9.0")],
  [["structural equation modeling", "structural equation modeling a multidisciplinary journal"], mk("中科院2区", false, "Q1", "4.9")],
  [["multivariate behavioral research"], mk("中科院2区", false, "Q1", "3.4")],
  [["behavior research methods"], mk("中科院1区", true, "Q1", "4.6")],
  [["psychometrika"], mk("中科院2区", false, "Q1", "2.8")],
  [["british journal of mathematical and statistical psychology"], mk("中科院2区", false, "Q1", "2.6")],
  [["advances in methods and practices in psychological science", "ampps"], mk("中科院1区", true, "Q1", "11.5")],
  [["annals of statistics"], mk("中科院1区", true, "Q1", "3.7")],
  [["journal of the american statistical association", "jasa"], mk("中科院1区", true, "Q1", "3.4")],
  [["biometrika"], mk("中科院1区", true, "Q1", "2.7")],
  [["journal of the royal statistical society series b"], mk("中科院1区", true, "Q1", "5.8")],
  [["journal of statistical software"], mk("中科院1区", true, "Q1", "6.0")],

  // Machine Learning, AI & Computer Science
  [["journal of machine learning research", "jmlr"], mk("中科院2区", false, "Q1", "4.3", { ccf: "CCF-A" })],
  [["ieee transactions on pattern analysis and machine intelligence", "tpami"], mk("中科院1区", true, "Q1", "20.8", { ccf: "CCF-A" })],
  [["artificial intelligence"], mk("中科院1区", true, "Q1", "5.1", { ccf: "CCF-A" })],
  [["neural computation"], mk("中科院3区", false, "Q2", "2.2", { ccf: "CCF-B" })],
  [["advances in neural information processing systems", "neurips"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["international conference on machine learning", "icml"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["international conference on learning representations", "iclr"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["annual meeting of the association for computational linguistics", "acl"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["conference on empirical methods in natural language processing", "emnlp"], mk(undefined, false, undefined, undefined, { ccf: "CCF-B" })],
  [["ieee cvf conference on computer vision and pattern recognition", "cvpr"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["aaai conference on artificial intelligence", "aaai"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],
  [["international joint conference on artificial intelligence", "ijcai"], mk(undefined, true, undefined, undefined, { ccf: "CCF-A" })],

  // Chinese Core Journals (CSSCI / 北大核心 / CSCD)
  [["心理学报", "acta psychologica sinica"], mk("CSSCI顶刊", true, undefined, undefined, { cssci: true, pkuCore: true, cscd: true })],
  [["心理科学进展", "advances in psychological science"], mk("CSSCI权威", true, undefined, undefined, { cssci: true, pkuCore: true, cscd: true })],
  [["心理发展与教育", "psychological development and education"], mk("CSSCI", false, undefined, undefined, { cssci: true, pkuCore: true })],
  [["心理科学", "journal of psychological science"], mk("CSSCI", false, undefined, undefined, { cssci: true, pkuCore: true })],
  [["中国临床心理学杂志", "chinese journal of clinical psychology"], mk("CSSCI", false, undefined, undefined, { cssci: true, pkuCore: true, cscd: true })],
  [["中国心理卫生杂志", "chinese mental health journal"], mk("CSCD核心", false, undefined, undefined, { pkuCore: true, cscd: true })],
  [["应用心理学"], mk("CSSCI扩展", false, undefined, undefined, { cssci: true, pkuCore: true })],
  [["心理学探新"], mk("CSSCI", false, undefined, undefined, { cssci: true, pkuCore: true })],
  [["心理与行为研究"], mk("CSSCI", false, undefined, undefined, { cssci: true, pkuCore: true })],
  [["社会学研究"], mk("CSSCI顶刊", true, undefined, undefined, { cssci: true, pkuCore: true })],
  [["教育研究"], mk("CSSCI顶刊", true, undefined, undefined, { cssci: true, pkuCore: true })],
  [["管理世界"], mk("CSSCI顶刊", true, undefined, undefined, { cssci: true, pkuCore: true })],
  [["统计研究"], mk("CSSCI顶刊", true, undefined, undefined, { cssci: true, pkuCore: true })],
  [["计算机学报"], mk("中文顶刊", true, undefined, undefined, { pkuCore: true, cscd: true, ccf: "CCF-T1" })],
  [["软件学报"], mk("中文顶刊", true, undefined, undefined, { pkuCore: true, cscd: true, ccf: "CCF-T1" })],
  [["自动化学报"], mk("中文顶刊", true, undefined, undefined, { pkuCore: true, cscd: true, ccf: "CCF-T1" })],
];

const BUILTIN_MAP: Map<string, JournalRankInfo> = (() => {
  const m = new Map<string, JournalRankInfo>();
  for (const [names, info] of BUILTIN_JOURNAL_ENTRIES) {
    for (const n of names) {
      m.set(normalizeJournalKey(n), info);
    }
  }
  return m;
})();

export function lookupOfflineJournalRank(
  journalName: string,
  customMap: Record<string, JournalRankInfo> = {}
): JournalRankInfo | undefined {
  const key = normalizeJournalKey(journalName);
  if (!key) return undefined;
  if (customMap[key]) return customMap[key];
  if (BUILTIN_MAP.has(key)) return BUILTIN_MAP.get(key);

  // Prefix / substring match for conference proceedings like "Proceedings of NeurIPS 2024"
  for (const [k, info] of BUILTIN_MAP.entries()) {
    if (k.length >= 4 && (key === k || key.includes(` ${k} `) || key.startsWith(`${k} `) || key.endsWith(` ${k}`))) {
      return info;
    }
  }
  return undefined;
}

/**
 * Parse user-imported custom journal rank table in JSON or CSV format.
 * CSV headers supported: journal, casMajor, casTop, jcr, impactFactor, cssci, pkuCore, cscd, ccf
 */
export function parseCustomJournalRanks(rawText: string): Record<string, JournalRankInfo> {
  const trimmed = rawText.trim();
  const out: Record<string, JournalRankInfo> = {};
  const now = new Date().toISOString().slice(0, 10);
  if (!trimmed) return out;

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    const list: Array<Record<string, unknown>> = Array.isArray(parsed)
      ? parsed
      : Object.entries(parsed).map(([k, v]) => ({
          journal: k,
          ...(typeof v === "object" && v ? (v as Record<string, unknown>) : {}),
        }));
    for (const row of list) {
      const name = String(row.journal ?? row.name ?? row.publicationName ?? "").trim();
      const key = normalizeJournalKey(name);
      if (!key) continue;
      out[key] = {
        casMajor: row.casMajor ? String(row.casMajor) : row.cas ? String(row.cas) : undefined,
        casTop: Boolean(row.casTop ?? row.top),
        jcr: row.jcr ? String(row.jcr) : undefined,
        impactFactor: row.impactFactor ? String(row.impactFactor) : row.if ? String(row.if) : undefined,
        cssci: Boolean(row.cssci),
        pkuCore: Boolean(row.pkuCore ?? row.pku),
        cscd: Boolean(row.cscd),
        ccf: row.ccf ? String(row.ccf) : undefined,
        source: "custom",
        updatedAt: now,
      };
    }
    return out;
  }

  // CSV format
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return out;
  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idxOf = (...aliases: string[]) => headers.findIndex((h) => aliases.includes(h));
  const iJournal = idxOf("journal", "name", "期刊", "期刊名");
  if (iJournal < 0) return out;
  const iCas = idxOf("casmajor", "cas", "中科院", "中科院分区");
  const iTop = idxOf("castop", "top");
  const iJcr = idxOf("jcr", "jcr分区");
  const iIf = idxOf("impactfactor", "if", "影响因子");
  const iCssci = idxOf("cssci");
  const iPku = idxOf("pkucore", "pku", "北大核心");
  const iCscd = idxOf("cscd");
  const iCcf = idxOf("ccf");

  const truthy = (v?: string) => !!v && /^(1|true|yes|y|是)$/i.test(v.trim());

  for (let r = 1; r < lines.length; r++) {
    const cols = splitCsvLine(lines[r]);
    const name = (cols[iJournal] ?? "").trim();
    const key = normalizeJournalKey(name);
    if (!key) continue;
    out[key] = {
      casMajor: iCas >= 0 && cols[iCas]?.trim() ? cols[iCas].trim() : undefined,
      casTop: iTop >= 0 ? truthy(cols[iTop]) : false,
      jcr: iJcr >= 0 && cols[iJcr]?.trim() ? cols[iJcr].trim() : undefined,
      impactFactor: iIf >= 0 && cols[iIf]?.trim() ? cols[iIf].trim() : undefined,
      cssci: iCssci >= 0 ? truthy(cols[iCssci]) : false,
      pkuCore: iPku >= 0 ? truthy(cols[iPku]) : false,
      cscd: iCscd >= 0 ? truthy(cols[iCscd]) : false,
      ccf: iCcf >= 0 && cols[iCcf]?.trim() ? cols[iCcf].trim() : undefined,
      source: "custom",
      updatedAt: now,
    };
  }
  return out;
}

function splitCsvLine(line: string): string[] {
  const res: string[] = [];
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

function simpleHttpsGet(urlStr: string, timeoutMs = 10000): Promise<{ status: number; text: string }> {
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
          Accept: "application/json",
          "User-Agent": "Obsidian-Scholar-Library/1.0 (mailto:scholar-library@users.noreply.github.com)",
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (d: Buffer) => chunks.push(d));
        res.on("end", () =>
          finish(undefined, { status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") })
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

/**
 * L2 EasyScholar API lookup (same endpoint used by Zotero Green Frog / Ethereal Style).
 */
export async function fetchEasyScholarRank(
  journalName: string,
  secretKey: string
): Promise<JournalRankInfo | null> {
  const key = secretKey.trim();
  const cleanName = journalName.trim();
  if (!key || !cleanName) return null;

  const url = `https://www.easyscholar.cc/open/getPublicationRank?secretKey=${encodeURIComponent(
    key
  )}&publicationName=${encodeURIComponent(cleanName)}`;
  const res = await simpleHttpsGet(url, 12000);
  if (res.status < 200 || res.status >= 300) return null;

  const json = JSON.parse(res.text) as {
    code?: number;
    data?: { officialRank?: { all?: Record<string, string>; select?: Record<string, string> } };
  };
  const all = json?.data?.officialRank?.all ?? json?.data?.officialRank?.select;
  if (!all || Object.keys(all).length === 0) return null;

  const casRaw = all.sciUp ?? all.sciBase ?? all.sciUpSmall ?? "";
  const casTop = Boolean(all.sciUpTop && all.sciUpTop !== "否") || /top/i.test(casRaw);
  const jcr = all.sci ?? all.ssci ?? all.jcr ?? undefined;
  const impactFactor = all.sciif ?? all.ssciif ?? undefined;
  const cssci = Boolean(all.cssci);
  const pkuCore = Boolean(all.pku);
  const cscd = Boolean(all.cscd);
  const ccf = all.ccf ? (all.ccf.startsWith("CCF") ? all.ccf : `CCF-${all.ccf}`) : undefined;

  return {
    casMajor: casRaw || undefined,
    casTop,
    jcr: jcr ? String(jcr) : undefined,
    impactFactor: impactFactor ? String(impactFactor) : undefined,
    cssci,
    pkuCore,
    cscd,
    ccf,
    source: "easyscholar",
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * L3 Free keyless OpenAlex Sources API fallback (provides 2-year mean citedness & h-index).
 */
export async function fetchOpenAlexJournalMetrics(journalName: string): Promise<JournalRankInfo | null> {
  const clean = journalName.trim();
  if (!clean || clean.length < 3) return null;
  const url = `https://api.openalex.org/sources?search=${encodeURIComponent(clean)}&per-page=3`;
  const res = await simpleHttpsGet(url, 10000);
  if (res.status < 200 || res.status >= 300) return null;

  const json = JSON.parse(res.text) as {
    results?: Array<{
      display_name?: string;
      summary_stats?: { "2yr_mean_citedness"?: number; h_index?: number };
    }>;
  };
  const results = json.results ?? [];
  if (results.length === 0) return null;

  const normTarget = normalizeJournalKey(clean);
  const best =
    results.find((r) => normalizeJournalKey(r.display_name ?? "") === normTarget) ?? results[0];
  const stats = best.summary_stats;
  if (!stats) return null;

  const cited2y = typeof stats["2yr_mean_citedness"] === "number" ? Number(stats["2yr_mean_citedness"].toFixed(2)) : undefined;
  const hIdx = typeof stats.h_index === "number" ? stats.h_index : undefined;
  if (cited2y === undefined && hIdx === undefined) return null;

  return {
    openAlexCitedness: cited2y,
    hIndex: hIdx,
    source: "openalex",
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Three-tier unified journal rank resolution:
 * L1 Custom/Builtin offline -> L2 EasyScholar API -> L3 OpenAlex keyless metrics.
 */
export async function resolveJournalRank(
  journalName: string,
  opts: {
    customMap: Record<string, JournalRankInfo>;
    cache: Record<string, JournalRankInfo>;
    easyScholarSecretKey: string;
    enableOpenAlexFallback: boolean;
    forceRefresh?: boolean;
  }
): Promise<JournalRankInfo | undefined> {
  const key = normalizeJournalKey(journalName);
  if (!key) return undefined;

  if (!opts.forceRefresh && opts.cache[key]) {
    return opts.cache[key];
  }

  // L2 takes priority over builtin if EasyScholar key is explicitly supplied and forceRefresh or not in customMap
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
      // gracefully fall through to L1 / L3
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
      // ignore network error
    }
  }

  return undefined;
}

/**
 * Render Ethereal-Style colored badge chips for a journal rank record.
 */
export function formatJournalRankBadges(rank?: JournalRankInfo): RankBadge[] {
  if (!rank) return [];
  const badges: RankBadge[] = [];

  if (rank.casMajor) {
    const isTop = rank.casTop || /1区|顶刊/.test(rank.casMajor);
    badges.push({
      label: rank.casTop && !/top/i.test(rank.casMajor) ? `${rank.casMajor} Top` : rank.casMajor,
      tone: isTop ? "gold" : "blue",
    });
  }
  if (rank.jcr) {
    badges.push({
      label: rank.jcr.startsWith("Q") ? `JCR ${rank.jcr}` : rank.jcr,
      tone: /Q1/i.test(rank.jcr) ? "teal" : "neutral",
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
    badges.push({ label: "北大核心", tone: "teal" });
  }
  if (rank.cscd) {
    badges.push({ label: "CSCD", tone: "blue" });
  }
  if (badges.length === 0 && rank.openAlexCitedness !== undefined) {
    badges.push({ label: `2Y被引 ${rank.openAlexCitedness}`, tone: "neutral" });
  }
  if (badges.length === 0 && rank.hIndex !== undefined) {
    badges.push({ label: `H-${rank.hIndex}`, tone: "neutral" });
  }
  return badges;
}
