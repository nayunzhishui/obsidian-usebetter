// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const toolchainDir = process.env.OBSIDIAN_TOOLCHAIN_DIR
  ? path.resolve(process.env.OBSIDIAN_TOOLCHAIN_DIR)
  : projectDir;
const require = createRequire(path.join(toolchainDir, "package.json"));
const esbuild = require("esbuild");

const built = await esbuild.build({
  entryPoints: [path.join(projectDir, "src", "parser.ts")],
  bundle: true,
  write: false,
  format: "cjs",
  target: "es2022",
});

const moduleObj = { exports: {} };
const fn = new Function("exports", "require", "module", built.outputFiles[0].text);
fn(moduleObj.exports, require, moduleObj);
const parser = moduleObj.exports;

const settings = {
  authorName: "我",
  defaultCollapsed: true,
  defaultCategory: "question",
  wrapMarkdownHighlight: false,
  pdfCompanionSuffix: " 批注",
  pdfCompanionFolder: "",
  useVaultContractFrontmatter: true,
};

const sampleDoc = [
  "# 线性代数示例",
  "",
  "2. **为什么要把向量竖着写？**：",
  "   - 在线性代数里，我们习惯把向量竖着写成一列。",
  "   - 但是在正文段落里竖着写太占行高，为了省纸，数学家会把竖着的列向量“躺平”写成行，再贴上标 $^\\top$。",
  "3. **求和号**",
].join("\n");

// 1. Insert with category "rewrite" inside nested list item
const ins = parser.insertMarkdownAnnotation(
  sampleDoc,
  {
    filePath: "线01.md",
    targetLine: 4,
    quote: "为了省纸，数学家会把竖着的列向量“躺平”写成行，",
    comment: "建议补充矩阵右乘列向量的直观解释。",
    category: "rewrite",
  },
  settings,
  "2026-12-06 22:00",
  "ca-v201"
);

const parsed1 = parser.parseThreadsFromMarkdown(ins.content, "线01.md");
assert.equal(parsed1.length, 1);
assert.equal(parsed1[0].category, "rewrite");
assert.equal(parsed1[0].indent, "     ");
assert.ok(ins.content.includes("批注 · 待回复 · 待改写 · 我 · 〔ca-v201〕"));

// 2. Append Agent reply + edit single reply + delete single reply
const replied = parser.appendReplyToThread(
  ins.content,
  "线01.md",
  "ca-v201",
  "Agent",
  "为了省纸，数学家将列向量写作转置行向量 $[1, 2]^\\top$，同时保持 $y = Ax$ 右乘约定不变，",
  "replied",
  "2026-12-06 22:02"
);
assert.equal(replied.updated, true);

const edited = parser.editReplyInContent(
  replied.content,
  "线01.md",
  "ca-v201",
  1,
  "为了节省行高，数学家常把列向量写成转置行向量 $[1,2]^\\top$，",
);
assert.equal(edited.updated, true);
const parsedEdited = parser.parseThreadsFromMarkdown(edited.content, "线01.md");
assert.equal(parsedEdited[0].replies[1].body, "为了节省行高，数学家常把列向量写成转置行向量 $[1,2]^\\top$，");

// 3. Adopt Agent reply directly into original prose (replace-quote + auto resolve)
const adopted = parser.adoptReplyIntoContent(
  edited.content,
  "线01.md",
  "ca-v201",
  parsedEdited[0].replies[1].body,
  "replace-quote",
  true
);
assert.equal(adopted.adopted, true);
assert.ok(adopted.content.includes("为了节省行高，数学家常把列向量写成转置行向量 $[1,2]^\\top$，再贴上标"));
const parsedAdopted = parser.parseThreadsFromMarkdown(adopted.content, "线01.md");
assert.equal(parsedAdopted[0].status, "resolved");

// 4. Delete single reply cleanly
const delReply = parser.deleteReplyFromContent(adopted.content, "线01.md", "ca-v201", 1);
assert.equal(delReply.deleted, true);
assert.equal(delReply.remainingCount, 1);
assert.equal(parser.parseThreadsFromMarkdown(delReply.content, "线01.md")[0].replies.length, 1);

// 5. Category change in-place
const catChanged = parser.updateThreadCategoryInContent(delReply.content, "线01.md", "ca-v201", "evidence");
assert.equal(catChanged.updated, true);
assert.equal(parser.parseThreadsFromMarkdown(catChanged.content, "线01.md")[0].category, "evidence");

// 6. Export digest report + backward compatibility with v1 Callout header (no category segment)
const v1LegacyDoc = [
  "正文段落。",
  "",
  "> [!comment]- 批注 · 待回复 · 我 · 〔ca-old01〕",
  "> **选文**：正文段落。",
  "> - **我 (2026-11-30 20:00)**：兼容旧版头部解析测试。",
].join("\n");
const legacyParsed = parser.parseThreadsFromMarkdown(v1LegacyDoc, "旧笔记.md");
assert.equal(legacyParsed.length, 1);
assert.equal(legacyParsed[0].category, "question");
assert.equal(legacyParsed[0].creator, "我");

const exported = parser.exportThreadsToMarkdown([...parsedAdopted, ...legacyParsed], "复盘汇总", true);
assert.ok(exported.startsWith("---\n") && exported.includes("Antigravity"));
assert.ok(exported.includes("# 复盘汇总") && exported.includes("〔ca-v201〕") && exported.includes("〔ca-old01〕"));

// 7. External sourceTag support (PDF translation panel annotation)
const extPdf = parser.appendPdfAnnotationToCompanion(
  "",
  {
    pdfPath: "12 原始教材与讲义/线性代数 斯特朗.pdf",
    page: 26,
    quote: "线性组合是最核心的运算",
    comment: "对照原书英文验证这句话是否准确。",
    category: "evidence",
    sourceTag: "PDF 双语译文 · p.26",
  },
  undefined,
  settings,
  "2026-12-06 22:10",
  "ca-ext01"
);
const parsedExt = parser.parseThreadsFromMarkdown(extPdf.content, "线性代数 斯特朗 批注.md");
assert.equal(parsedExt.length, 1);
assert.equal(parsedExt[0].sourceTag, "PDF 双语译文 · p.26");
assert.equal(parsedExt[0].category, "evidence");

// 8. v2.1 Sanitization of LaTeX delimiters + clean single-line reference tail roundtrip
const sanitized = parser.sanitizeReplyMarkdown(
  "证明过程如下：\n\\[A^\\top A x = A^\\top b\\]\n其中 \\(x \\in \\mathbb{R}^n\\)。"
);
assert.ok(!sanitized.includes("\\[") && !sanitized.includes("\\("));
assert.ok(sanitized.includes("$$\nA^\\top A x = A^\\top b\n$$") || sanitized.includes("$$"));
assert.ok(sanitized.includes("$x \\in \\mathbb{R}^n$"));

const withSourceTail = `${sanitized}\n\n*参考来源：[[线02 向量点积]] · [OpenAlex](https://openalex.org/W123)*`;
const repliedWithSrc = parser.appendReplyToThread(
  extPdf.content,
  "线性代数 斯特朗 批注.md",
  "ca-ext01",
  "Agent",
  withSourceTail,
  "replied",
  "2026-12-07 10:30"
);
assert.equal(repliedWithSrc.updated, true);
const reparsedSrc = parser.parseThreadsFromMarkdown(repliedWithSrc.content, "线性代数 斯特朗 批注.md");
assert.equal(reparsedSrc[0].replies.length, 2);
assert.ok(reparsedSrc[0].replies[1].body.includes("*参考来源：[[线02 向量点积]]"));

// 9. v2.1 Bilingual Vault Search tokenizer (vault-web-tools.ts)
const builtTools = await esbuild.build({
  entryPoints: [path.join(projectDir, "src", "vault-web-tools.ts")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  target: "es2022",
  external: ["obsidian"],
});
const toolsMod = { exports: {} };
const toolsRequire = (id) => (id === "obsidian" ? {} : require(id));
new Function("exports", "require", "module", builtTools.outputFiles[0].text)(
  toolsMod.exports,
  toolsRequire,
  toolsMod
);
const tokens = toolsMod.exports.tokenizeSearchQuery("Gram-Schmidt 正交投影与 QR 分解");
assert.ok(tokens.includes("gram-schmidt") || tokens.includes("gram"));
assert.ok(tokens.includes("正交"));
assert.ok(tokens.includes("投影"));

console.log("ALL 9 COLLAB-ANNOTATIONS V2.1 TESTS PASSED!");
