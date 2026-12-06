// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const toolchainDir = process.env.OBSIDIAN_TOOLCHAIN_DIR
  ? path.resolve(process.env.OBSIDIAN_TOOLCHAIN_DIR)
  : projectDir;
const require = createRequire(path.join(toolchainDir, "package.json"));
const esbuild = require("esbuild");

async function loadTsModule(relPath) {
  const built = await esbuild.build({
    entryPoints: [path.join(projectDir, relPath)],
    bundle: true,
    write: false,
    format: "cjs",
    target: "es2022",
    external: ["node:http", "node:https", "obsidian"],
  });
  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", built.outputFiles[0].text);
  fn(mod.exports, require, mod);
  return mod.exports;
}

const ranks = await loadTsModule("src/journal-ranks.ts");
const cites = await loadTsModule("src/citation-formatter.ts");
const fetcher = await loadTsModule("src/metadata-fetcher.ts");

// 1. Offline journal rank lookup (English psychology, Chinese CSSCI, CS CCF)
const r1 = ranks.lookupOfflineJournalRank("Psychological Bulletin");
assert.equal(r1.casMajor, "中科院1区");
assert.equal(r1.casTop, true);
assert.equal(r1.jcr, "Q1");

const r2 = ranks.lookupOfflineJournalRank("心理学报");
assert.equal(r2.cssci, true);
assert.equal(r2.pkuCore, true);

const r3 = ranks.lookupOfflineJournalRank("Proceedings of NeurIPS 2025");
assert.equal(r3.ccf, "CCF-A");

// 2. Custom CSV & JSON journal rank import
const csvRanks = ranks.parseCustomJournalRanks(
  "journal,casMajor,casTop,jcr,impactFactor,cssci,pkuCore,cscd,ccf\nMy Custom Journal,中科院1区,true,Q1,12.5,false,false,false,CCF-B"
);
const rCustom = ranks.lookupOfflineJournalRank("My Custom Journal", csvRanks);
assert.equal(rCustom.impactFactor, "12.5");
assert.equal(rCustom.ccf, "CCF-B");

const badges = ranks.formatJournalRankBadges(rCustom);
assert.ok(badges.some((b) => b.label.includes("中科院1区")));
assert.ok(badges.some((b) => b.label === "IF 12.5"));
assert.ok(badges.some((b) => b.label === "CCF-B"));

// 3. BibTeX parsing (including Zotero BBT file path)
const bibSample = `
@article{Sharp2022LPFS,
  title = {Personality Functioning in Adolescence: A Longitudinal Review},
  author = {Sharp, Carla and Wall, Kiana},
  journal = {Clinical Psychology Review},
  year = {2022},
  volume = {91},
  pages = {102--118},
  doi = {10.1016/j.cpr.2021.102118},
  keywords = {adolescence, LPFS, longitudinal},
  file = {Full Text:papers/Sharp2022.pdf:application/pdf}
}
`;
const bibEntries = fetcher.parseBibTeX(bibSample);
assert.equal(bibEntries.length, 1);
assert.equal(bibEntries[0].authors.length, 2);
assert.equal(bibEntries[0].pages, "102-118");
assert.equal(bibEntries[0].pdfPath, "papers/Sharp2022.pdf");
assert.deepEqual(bibEntries[0].keywords, ["adolescence", "LPFS", "longitudinal"]);

// 4. CNKI .enw & RIS parsing
const enwSample = [
  "%0 Journal Article",
  "%T 父母养育完美主义对青少年抑郁的纵向交叉滞后分析",
  "%A 张三",
  "%A 李四",
  "%J 心理学报",
  "%D 2025",
  "%V 57",
  "%N 3",
  "%P 401-415",
  "%K 养育完美主义; 青少年抑郁; RI-CLPM",
].join("\n");
const enwEntries = fetcher.parseRisOrEnw(enwSample);
assert.equal(enwEntries.length, 1);
assert.equal(enwEntries[0].journal, "心理学报");
assert.equal(enwEntries[0].authors.length, 2);
assert.equal(enwEntries[0].keywords.length, 3);

// 5. PDF binary DOI extraction
const fakePdfBytes = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n(Published online doi:10.1037/met0000456.)\nendobj");
assert.equal(fetcher.extractDoiFromPdfBytes(fakePdfBytes.buffer), "10.1037/met0000456");

// 6. Citation formatting (APA 7, GB/T 7714, IEEE, BibTeX) + zero-underscore CiteKey + Markdown cite extractor
const item = {
  id: "lit-1",
  citekey: cites.makeCitekey(bibEntries[0].authors, bibEntries[0].year, bibEntries[0].title),
  ...bibEntries[0],
  keywords: bibEntries[0].keywords ?? [],
  collections: [],
  tags: [],
  status: "deep",
  rating: 5,
  starred: true,
  readingProgress: 80,
  lastPage: 12,
  totalPages: 15,
  readingSeconds: 1800,
  dateAdded: "2026-12-06",
  dateModified: "2026-12-06",
};
assert.ok(!item.citekey.includes("_"), "Citekey must not contain underscores");
const apa = cites.formatCitation(item, "apa7");
assert.ok(apa.includes("Sharp, C., & Wall, K. (2022)."));
assert.ok(apa.includes("*Clinical Psychology Review*"));
const gbt = cites.formatCitation(item, "gbt7714");
assert.ok(gbt.includes("[J]. Clinical Psychology Review, 2022"));
const ieee = cites.formatCitation(item, "ieee");
assert.ok(ieee.includes("C. Sharp, K. Wall"));

const extractedKeys = cites.extractCitedKeysFromMarkdown(
  "正如先前研究所示 [@Sharp2022Personality; @Zhang2025]，以及 [@Sharp2022Personality] 进一步证实。"
);
assert.deepEqual(extractedKeys, ["Sharp2022Personality", "Zhang2025"]);

console.log("ALL 6 SCHOLAR-LIBRARY CORE TESTS PASSED!");
