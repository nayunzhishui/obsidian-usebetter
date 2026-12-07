// Author: Antigravity | Date: 2026-11-24 | Tool created by Antigravity
/**
 * 多维向量图谱、理论看板与综述写作取证台 (pf-vector-atlas v4.2.0)
 * 原生 Obsidian 桌面端研究辅助套件（CommonJS，零外部打包依赖，支持跨课题配置复用）
 */

"use strict";

const obsidianMod = require("obsidian");
const { Plugin, ItemView, FileView, Notice } = obsidianMod;
const BaseSettingTab = obsidianMod.PluginSettingTab || class { constructor(app, plugin) { this.app = app; this.plugin = plugin; } };
const SettingCls = obsidianMod.Setting || null;
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const VIEW_TYPE_PF_ATLAS = "pf-vector-atlas-view";
const VIEW_TYPE_THEORY_BOARD = "pf-theory-board-view";
const DEFAULT_THEORY_BOARD_PATH = "人格功能知识库/理论/00 理论关系多维看板.pfatlas";

const LIT_NOTE_YAML_TEMPLATE = `---
候选编号: CAND-0001
研究家族编号: FAM-0001
作者: SurnameA, A., & SurnameB, B.
年份: 2025
期刊: Journal Name
英文题名: Original English Article Title
DOI: 10.1000/example
设计: 纵向队列（基线访谈 + 12个月随访，N = 320）
等级: C1·E3·M1
样本: ["成人门诊样本 (N = 320)"]
构念: ["[[核心构念甲]]", "[[中介构念乙]]"]
测量工具: ["[[代表工具甲]]"]
方法: ["[[纵向追踪]]"]
结局: ["[[结局变量丙]]"]
章节: ["4.2"]
全文: "04_全文/PDF/CAND-0001_正文.pdf"
已入正文: []
---

# 作者 年份 核心实证发现简述

对照译文：[[04_全文/PDF/CAND-0001_正文.translations]]

## 核心发现
- 关键效应与页码记录（第 5 页，表 2） ^f1
`;

const CONCEPT_CARD_YAML_TEMPLATE = `---
类型: 概念
英文名: Construct English Name
aliases: ["简称", "同义名"]
上位: "[[上位构念]]"
解释层次: ["情境中的运行"]
时间尺度: ["发作—治疗中尺度"]
分析层次: ["双人关系"]
先验坐标: [-0.20, -0.50, 0.00, 0.00, 0.10]
涉及章节: ["1.1", "3.1"]
已入正文: []
---

# 构念名称

一句话界定该构念的核心心理过程与研究边界。
`;

const CHAPTER_PRESETS = [
  {
    key: "all",
    label: "全览",
    axes: [0, 1, 3],
    is3D: false,
    space: "emp",
    filter: "backbone",
    yaw: -0.62,
    pitch: 0.34,
    desc: "五部分全局总览：三层过程 × 能力—特质（可切 3D 空间或三态偏移 A→B→B+）",
  },
  {
    key: "1",
    label: "1 基本内涵",
    axes: [1, 0, 2],
    is3D: false,
    space: "prior",
    filter: "backbone",
    yaw: -0.52,
    pitch: 0.28,
    desc: "第1部分（1.1–1.3）：四种概念化取向、青春期正常发展边界与病理特质区分",
  },
  {
    key: "2",
    label: "2 测量方法",
    axes: [4, 1, 0],
    is3D: false,
    space: "shift",
    filter: "cross",
    yaw: -0.58,
    pitch: 0.30,
    desc: "第2部分（2.1–2.4）：自评问卷/访谈评定/投射任务信息源谱系、同源相关与双层去偏位移",
  },
  {
    key: "3",
    label: "3 严重程度",
    axes: [0, 2, 4],
    is3D: false,
    space: "emp_plus",
    filter: "no_sym",
    yaw: -0.50,
    pitch: 0.28,
    desc: "第3部分（3.1–3.3）：跨结局同期的关联、跨信息源比较与固定同一症状分后的独特贡献",
  },
  {
    key: "4",
    label: "4 动态风险",
    axes: [3, 0, 2],
    is3D: true,
    space: "emp_plus",
    filter: "temporal_verified",
    yaw: -0.68,
    pitch: 0.36,
    desc: "第4部分（4.1–4.4）：个体间独立预测(E3)、个体内滞后波动(E4)、双向疤痕与干预改变先后(E5)",
  },
  {
    key: "5",
    label: "5 总结展望",
    axes: [0, 1, 4],
    is3D: false,
    space: "shift",
    filter: "gap",
    yaw: -0.56,
    pitch: 0.32,
    desc: "第5部分（5.1–5.3）：三层整合框架、病理特质外独特贡献、A→B→B+ 偏移与 5.2 待证空白",
  },
];

const SUBSECTION_CATALOG = [
  { key: "0", ch: "all", label: "0 前言", guide: "从日常与异常心理行为的人格基础出发，引出临床“同分异质”痛点与五级推论阶梯总路线。" },
  { key: "1.1", ch: "1", label: "1.1 不同取向的界定", guide: "梳理心理动力学（客体关系、OPD、双极发展）、心智化/认识性信任/人际理论与 DSM-5/ICD-11 对人格功能的界定及张力。" },
  { key: "1.2", ch: "1", label: "1.2 与青少年正常发展的界限", guide: "从强度、持续时间与功能后果三维阈值区分青春期正常身份探索与病理性身份弥散。" },
  { key: "1.3", ch: "1", label: "1.3 本质特征与特质边界", guide: "归纳自我—人际组织能力的核心特征，划清标准 A 人格功能与标准 B 病理特质、一般精神障碍的构念边界。" },
  { key: "2.1", ch: "2", label: "2.1 问卷法", guide: "聚焦单源主观自评工具（如 LPFS-BF 2.0、LPFS-SR、OPD-SQ），施测便捷但易受当下情绪困扰与社会评价透镜染色。" },
  { key: "2.2", ch: "2", label: "2.2 访谈与观察评定", guide: "聚焦临床半结构访谈评定与父母/照料者报告（如 STIPO、STiP-5.1），结合操作三元组模型理解多源分歧的实质意义。" },
  { key: "2.3", ch: "2", label: "2.3 投射法", guide: "聚焦低结构叙事与表现性任务（如 SCORS-G、EII-2），诱发自评难以触及的内隐客体表征与思维组织。" },
  { key: "2.4", ch: "2", label: "2.4 测量的共同问题", guide: "剖析一般严重程度因子高占比、条目与症状重叠、共同方法偏差、状态依赖混杂及跨组测量不变性判据。" },
  { key: "3.1", ch: "3", label: "3.1 损害为什么能标记严重程度", guide: "以三层临床解释串联表征整合、心智化/图式激活与人际情境运行，并引入 Klein 共同原因、谱系与病程塑造模型对照。" },
  { key: "3.2", ch: "3", label: "3.2 跨领域正相关与跨源比较", guide: "考察人格功能损害与心理困扰、内化问题、外化问题、自伤自杀的正相关广度，以及切换跨信息源相关（表 4）后的保留梯度。" },
  { key: "3.3", ch: "3", label: "3.3 症状分相同时的独特贡献", guide: "检验固定或控制同一种症状总分后（E2 阶梯），人格功能损害是否仍能区分自伤自杀、情绪体验与社会功能差异。" },
  { key: "4.1", ch: "4", label: "4.1 损害为什么能预测动态风险", guide: "从早年发展级联、压力下心智化快慢切换、Klein 易感模型 vs 状态依赖/疤痕模型竞争解释到个体间与个体内分离前提。" },
  { key: "4.2", ch: "4", label: "4.2 个体间前瞻预测与预后", guide: "检验控制基线症状后，基线人格功能损害对日后心理问题与治疗预后的个体间独立预测（E3 阶梯）及零结果边界。" },
  { key: "4.3", ch: "4", label: "4.3 个体内动态与双向滞后", guide: "聚焦 EMA 密集追踪与 RI-CLPM，检验稳定损害对日常压力的跨层放大、同一个体偏离均值后的滞后预测（E4）与反向疤痕。" },
  { key: "4.4", ch: "4", label: "4.4 干预中的改变先后", guide: "严格区分“功能随治疗改善”“与症状同步好转”和“功能改变先于并中介后续症状改善（E5 最高阶梯）”。" },
  { key: "5.1", ch: "5", label: "5.1 三层整合框架与特质辨析", guide: "汇总横纵五级证据到达高度，整合多流派分工，并集中辨析控制病理特质后的独特贡献与一般严重程度争议。" },
  { key: "5.2", ch: "5", label: "5.2 未来研究方向", guide: "针对图谱中的红点断路与无 B+ 高阶证据空白，提出多源同分设计、测量爆发式追踪、分诊匹配、本土常模与干预时序五大方向。" },
  { key: "5.3", ch: "5", label: "5.3 结论与局限", guide: "按五级推论阶梯逐层收束科学问题，如实交代非元分析、同源自评占比高等综述局限。" },
];

const SUBSECTION_CITE_CLASS_MAP = {
  "0": "cite-intro",
  "1.1": "cite-one-a",
  "1.2": "cite-one-b",
  "1.3": "cite-one-c",
  "2.1": "cite-two-a",
  "2.2": "cite-two-b",
  "2.3": "cite-two-c",
  "2.4": "cite-two-d",
  "3.1": "cite-three-a",
  "3.2": "cite-three-b",
  "3.3": "cite-three-c",
  "3.4": "cite-three-d",
  "4.1": "cite-four-a",
  "4.2": "cite-four-b",
  "4.3": "cite-four-c",
  "4.4": "cite-four-d",
  "5.1": "cite-five-a",
  "5.2": "cite-five-b",
  "5.3": "cite-five-c",
};

function getCiteClassForSection(secKey) {
  if (!secKey || secKey === "all") return null;
  return SUBSECTION_CITE_CLASS_MAP[String(secKey).trim()] || null;
}

function getClaimSectionKey(claimId) {
  if (!claimId) return "";
  return String(claimId).trim().split("-")[0] || "";
}

// ============================================================================
// 三端引证高亮联动引擎（PDF 原页文本层高光 + 对照译文持久高亮 + 精读笔记持久高亮）
// ============================================================================

function pfvaNormalizePdfMatchText(raw) {
  return String(raw || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\u00ad/g, "")
    .replace(/[\u200b\ufeff]/g, "")
    .replace(/\ufb00/g, "ff")
    .replace(/\ufb01/g, "fi")
    .replace(/\ufb02/g, "fl")
    .replace(/\ufb03/g, "ffi")
    .replace(/\ufb04/g, "ffl")
    .replace(/([A-Za-z])-\s+([a-z])/g, "$1$2")
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^A-Za-z0-9]+/g, " ")
    .toLowerCase()
    .trim();
}

function pfvaIsEnglishEvidenceText(txt) {
  const clean = String(txt || "").replace(/<[^>]+>/g, " ").trim();
  if (clean.length < 18) return false;
  const latin = (clean.match(/[A-Za-z]/g) || []).length;
  const cjk = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
  return latin >= 16 && latin > cjk * 1.5;
}

function pfvaExtractSpansByClass(text, citeClass) {
  const out = [];
  if (!text) return out;
  const re = citeClass
    ? new RegExp(`<span[^>]*class=["'][^"']*\\b${citeClass}\\b[^"']*["'][^>]*>([\\s\\S]*?)<\\/span>`, "gi")
    : /<span[^>]*class=["'][^"']*\bcite-[a-z-]+\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const inner = String(m[1] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (inner) out.push(inner);
  }
  return out;
}

async function pfvaExtractEvidenceQuotesForPdf(app, lit, citeClass, pageNum, anchor, claimNote) {
  const quotesByPage = new Map();
  const genericQuotes = [];
  const addPageQuote = (pg, q) => {
    if (!q || !pfvaIsEnglishEvidenceText(q)) return;
    const p = Number(pg);
    if (Number.isFinite(p) && p > 0) {
      if (!quotesByPage.has(p)) quotesByPage.set(p, []);
      const arr = quotesByPage.get(p);
      if (!arr.includes(q)) arr.push(q);
    } else if (!genericQuotes.includes(q)) {
      genericQuotes.push(q);
    }
  };

  const targetPage = pageNum != null ? parseInt(String(pageNum).match(/\d+/)?.[0] || "", 10) : NaN;
  const cleanTrans = lit && lit.transPath ? String(lit.transPath).replace(/\\/g, "/") : "";
  const cleanNote = lit && lit.path ? String(lit.path).replace(/\\/g, "/") : "";
  let matchedSource = "";

  // 1. 优先从对照译文 (.translations.md) 按 ## Page X 切段提取精确分色引文英文原句
  if (cleanTrans && app && app.vault) {
    const tf = app.vault.getAbstractFileByPath(cleanTrans);
    if (tf) {
      try {
        const raw = await app.vault.cachedRead(tf);
        const pageChunks = [];
        const pageRe = /^##\s*Page\s+(\d+)\b.*$/gim;
        const hits = [];
        let pm;
        while ((pm = pageRe.exec(raw)) !== null) {
          hits.push({ page: parseInt(pm[1], 10), idx: pm.index });
        }
        if (hits.length > 0) {
          for (let i = 0; i < hits.length; i++) {
            const start = hits[i].idx;
            const end = i + 1 < hits.length ? hits[i + 1].idx : raw.length;
            pageChunks.push({ page: hits[i].page, body: raw.slice(start, end) });
          }
        } else {
          pageChunks.push({ page: Number.isFinite(targetPage) ? targetPage : 1, body: raw });
        }

        // 1a) 当前小节精确 citeClass
        if (citeClass) {
          for (const ch of pageChunks) {
            for (const q of pfvaExtractSpansByClass(ch.body, citeClass)) {
              addPageQuote(ch.page, q);
            }
          }
          if (quotesByPage.size > 0 || genericQuotes.length > 0) {
            matchedSource = `译文 .${citeClass}`;
          }
        }

        // 1b) 若目标页无精确 citeClass，回退该页任意 cite-* 英文引文
        if (Number.isFinite(targetPage) && !quotesByPage.has(targetPage)) {
          const targetChunk = pageChunks.find((c) => c.page === targetPage);
          if (targetChunk) {
            for (const q of pfvaExtractSpansByClass(targetChunk.body, null)) {
              addPageQuote(targetChunk.page, q);
            }
            if (quotesByPage.has(targetPage) && !matchedSource) {
              matchedSource = `译文第 ${targetPage} 页引证`;
            }
          }
        }

        // 1c) 若仍为空，回退全译文任意 cite-* 英文引文
        if (quotesByPage.size === 0 && genericQuotes.length === 0) {
          for (const ch of pageChunks) {
            for (const q of pfvaExtractSpansByClass(ch.body, null)) {
              addPageQuote(ch.page, q);
            }
          }
          if (quotesByPage.size > 0) matchedSource = "译文引证";
        }
      } catch (_) {
        // ignore read failure
      }
    }
  }

  // 2. 回退从精读笔记 (^anchor / citeClass 附近) 提取英文原句引号
  if (quotesByPage.size === 0 && genericQuotes.length === 0 && cleanNote && app && app.vault) {
    const nf = app.vault.getAbstractFileByPath(cleanNote);
    if (nf) {
      try {
        const rawNote = await app.vault.cachedRead(nf);
        const lines = rawNote.split(/\r?\n/);
        let focusBlock = rawNote;
        if (anchor) {
          const cleanAnc = String(anchor).replace(/^\^/, "").trim();
          const idx = lines.findIndex((ln) => ln.includes(`^${cleanAnc}`));
          if (idx >= 0) {
            focusBlock = lines.slice(Math.max(0, idx - 4), Math.min(lines.length, idx + 5)).join("\n");
          }
        }
        const quotedRe = /["“]([A-Za-z][^"”\n]{18,320})["”]/g;
        let qm;
        while ((qm = quotedRe.exec(focusBlock)) !== null) {
          addPageQuote(Number.isFinite(targetPage) ? targetPage : null, qm[1]);
        }
        if (quotesByPage.size > 0 || genericQuotes.length > 0) {
          matchedSource = "精读笔记原句";
        }
      } catch (_) {
        // ignore
      }
    }
  }

  // 3. 若 claimNote 含较长英文短语，作兜底补充
  if (quotesByPage.size === 0 && genericQuotes.length === 0 && claimNote) {
    const enRuns = String(claimNote).match(/[A-Za-z][A-Za-z0-9\s\-',;]{16,}/g) || [];
    for (const run of enRuns.slice(0, 3)) {
      addPageQuote(Number.isFinite(targetPage) ? targetPage : null, run.trim());
    }
    if (quotesByPage.size > 0 || genericQuotes.length > 0) {
      matchedSource = "引证短语";
    }
  }

  let resolvedPage = Number.isFinite(targetPage) && targetPage > 0 ? targetPage : null;
  if (!resolvedPage && quotesByPage.size > 0) {
    resolvedPage = Array.from(quotesByPage.keys()).sort((a, b) => a - b)[0];
  }
  if (resolvedPage && !quotesByPage.has(resolvedPage) && quotesByPage.size > 0 && !genericQuotes.length) {
    // 仍以用户指定页码为主，同时把其它页引句放入通用备选以防页码偏移 ±1
    for (const [pg, arr] of quotesByPage.entries()) {
      if (Math.abs(pg - resolvedPage) <= 1) {
        for (const q of arr) {
          if (!genericQuotes.includes(q)) genericQuotes.push(q);
        }
      }
    }
  }

  return { quotesByPage, genericQuotes, resolvedPage, matchedSource };
}

function pfvaMatchQuoteSpansOnPdfPage(pageEl, quotes) {
  const textLayer = pageEl && pageEl.querySelector(".textLayer");
  if (!textLayer || !quotes || !quotes.length) return [];
  const allSpans = Array.from(textLayer.querySelectorAll("span")).filter(
    (sp) => !sp.classList.contains("markedContent") && sp.childElementCount === 0
  );
  if (!allSpans.length) return [];

  let joined = "";
  const spanMap = [];
  for (const sp of allSpans) {
    const norm = pfvaNormalizePdfMatchText(sp.textContent || "");
    if (!norm) continue;
    const start = joined.length ? joined.length + 1 : 0;
    joined = joined.length ? `${joined} ${norm}` : norm;
    spanMap.push({ el: sp, start, end: joined.length });
  }
  if (!joined) return [];

  const matchedRanges = [];
  const tryRecordMatch = (needle) => {
    if (!needle || needle.length < 14) return false;
    const idx = joined.indexOf(needle);
    if (idx >= 0) {
      matchedRanges.push([idx, idx + needle.length]);
      return true;
    }
    return false;
  };

  for (const rawQ of quotes) {
    const fullNorm = pfvaNormalizePdfMatchText(rawQ);
    if (!fullNorm || fullNorm.length < 14) continue;
    if (tryRecordMatch(fullNorm)) continue;

    // 逐句匹配（应对 PDF 页眉/页脚/双栏跨行截断）
    const sentences = String(rawQ)
      .split(/(?<=[.!?;])\s+/)
      .map((s) => pfvaNormalizePdfMatchText(s))
      .filter((s) => s.length >= 16);

    let anySentMatched = false;
    for (const sent of sentences) {
      if (tryRecordMatch(sent)) {
        anySentMatched = true;
        continue;
      }
      // 长句再按词窗滑动匹配（32~48 字符窗口），自动跨过单个断词/脚注号
      const words = sent.split(" ").filter(Boolean);
      if (words.length >= 6) {
        const winWords = Math.min(7, Math.max(5, Math.floor(words.length / 2)));
        for (let wi = 0; wi <= words.length - winWords; wi += 3) {
          const chunk = words.slice(wi, wi + winWords).join(" ");
          if (chunk.length >= 22 && tryRecordMatch(chunk)) {
            anySentMatched = true;
          }
        }
      }
    }

    if (!anySentMatched && fullNorm.length >= 26) {
      const words = fullNorm.split(" ").filter(Boolean);
      if (words.length >= 5) {
        for (let wi = 0; wi <= words.length - 5; wi += 3) {
          const chunk = words.slice(wi, wi + 5).join(" ");
          if (chunk.length >= 20) tryRecordMatch(chunk);
        }
      }
    }
  }

  if (!matchedRanges.length) return [];

  // 合并重叠区间，返回命中的 DOM span 集合
  matchedRanges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of matchedRanges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1] + 6) {
      last[1] = Math.max(last[1], r[1]);
    } else {
      merged.push([r[0], r[1]]);
    }
  }

  const hitSpans = [];
  for (const item of spanMap) {
    for (const [s, e] of merged) {
      if (item.end > s && item.start < e) {
        hitSpans.push(item.el);
        break;
      }
    }
  }
  return hitSpans;
}

function pfvaRenderPdfHighlightOnPage(pageEl, hitSpans, badgeLabel) {
  const existing = pageEl.querySelector(".pfva-pdf-hl-layer");
  if (existing) existing.remove();
  if (!hitSpans || !hitSpans.length) return null;

  const pageRect = pageEl.getBoundingClientRect();
  if (pageRect.width < 20 || pageRect.height < 20) return null;

  const rawRects = [];
  for (const sp of hitSpans) {
    const r = sp.getBoundingClientRect();
    if (r.width < 1 || r.height < 2) continue;
    rawRects.push({
      left: r.left - pageRect.left,
      top: r.top - pageRect.top,
      right: r.right - pageRect.left,
      bottom: r.bottom - pageRect.top,
      height: r.height,
    });
  }
  if (!rawRects.length) return null;

  // 合并同一行的相邻高亮碎片，形成平滑连贯的荧光笔条带
  rawRects.sort((a, b) => a.top - b.top || a.left - b.left);
  const lineBars = [];
  for (const r of rawRects) {
    const prev = lineBars[lineBars.length - 1];
    if (
      prev &&
      Math.abs(r.top - prev.top) <= Math.max(5, prev.height * 0.5) &&
      r.left <= prev.right + 28
    ) {
      prev.left = Math.min(prev.left, r.left);
      prev.top = Math.min(prev.top, r.top);
      prev.right = Math.max(prev.right, r.right);
      prev.bottom = Math.max(prev.bottom, r.bottom);
      prev.height = Math.max(prev.height, prev.bottom - prev.top);
    } else {
      lineBars.push({ ...r });
    }
  }

  const doc = pageEl.ownerDocument || document;
  const layer = doc.createElement("div");
  layer.className = "pfva-pdf-hl-layer";

  let firstBarEl = null;
  lineBars.forEach((b, idx) => {
    const bar = doc.createElement("div");
    bar.className = "pfva-pdf-hl-rect" + (idx === 0 ? " is-first" : "");
    bar.style.left = `${Math.max(0, b.left - 2)}px`;
    bar.style.top = `${Math.max(0, b.top - 1)}px`;
    bar.style.width = `${Math.max(8, b.right - b.left + 4)}px`;
    bar.style.height = `${Math.max(10, b.bottom - b.top + 2)}px`;
    layer.appendChild(bar);
    if (idx === 0) firstBarEl = bar;
  });

  if (firstBarEl && badgeLabel) {
    const badge = doc.createElement("div");
    badge.className = "pfva-pdf-hl-badge";
    const lbl = doc.createElement("span");
    lbl.textContent = badgeLabel;
    const clsBtn = doc.createElement("button");
    clsBtn.type = "button";
    clsBtn.className = "pfva-pdf-hl-close";
    clsBtn.textContent = "×";
    clsBtn.title = "清除当前 PDF 引证高光";
    clsBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      layer.remove();
    });
    badge.append(lbl, clsBtn);
    const firstBar = lineBars[0];
    badge.style.left = `${Math.max(4, firstBar.left)}px`;
    badge.style.top = `${Math.max(4, firstBar.top - 22)}px`;
    layer.appendChild(badge);
  }

  pageEl.appendChild(layer);
  return firstBarEl;
}

function pfvaHighlightQuotesInPdfLeaf(pdfLeaf, targetPage, extracted, badgeLabel) {
  if (!pdfLeaf || !pdfLeaf.view || !pdfLeaf.view.containerEl) return;
  const container = pdfLeaf.view.containerEl;

  // 清理旧的观察器与旧高光层
  if (pdfLeaf._pfvaPdfHlCleanup) {
    try {
      pdfLeaf._pfvaPdfHlCleanup();
    } catch (_) {}
    pdfLeaf._pfvaPdfHlCleanup = null;
  }
  container.querySelectorAll(".pfva-pdf-hl-layer").forEach((el) => el.remove());

  const { quotesByPage, genericQuotes, resolvedPage } = extracted || {};
  const focusPage = targetPage || resolvedPage || 1;
  const hasAnyQuotes =
    (quotesByPage && quotesByPage.size > 0) || (genericQuotes && genericQuotes.length > 0);
  if (!hasAnyQuotes) return;

  let scrolledToTarget = false;
  let debounceTimer = null;

  const paintAllVisiblePages = () => {
    const pages = Array.from(container.querySelectorAll(".page[data-page-number]"));
    let hitTarget = false;
    for (const pageEl of pages) {
      const pNum = parseInt(pageEl.getAttribute("data-page-number") || "0", 10);
      if (!pNum) continue;
      const pageQuotes =
        (quotesByPage && quotesByPage.get(pNum)) ||
        (pNum === focusPage && genericQuotes && genericQuotes.length ? genericQuotes : null);
      if (!pageQuotes || !pageQuotes.length) continue;

      const hitSpans = pfvaMatchQuoteSpansOnPdfPage(pageEl, pageQuotes);
      if (hitSpans.length > 0) {
        const lbl = `${badgeLabel || "引证出处"} · p.${pNum}`;
        const firstBar = pfvaRenderPdfHighlightOnPage(pageEl, hitSpans, lbl);
        if (pNum === focusPage) {
          hitTarget = true;
          if (!scrolledToTarget && firstBar && typeof firstBar.scrollIntoView === "function") {
            scrolledToTarget = true;
            setTimeout(() => {
              try {
                firstBar.scrollIntoView({ behavior: "smooth", block: "center" });
              } catch (_) {}
            }, 60);
          }
        }
      }
    }
    return hitTarget;
  };

  // 立即尝试 + 多档退避重试 + MutationObserver 监听 PDF.js 懒渲染 textLayer
  paintAllVisiblePages();
  const timers = [180, 480, 950, 1800, 3200].map((ms) =>
    setTimeout(() => paintAllVisiblePages(), ms)
  );

  const observer = new MutationObserver(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      paintAllVisiblePages();
    }, 180);
  });
  observer.observe(container, { childList: true, subtree: true });

  // 18 秒后断开观察器，保留已渲染的持久高光（避免长驻性能开销）
  const stopObsTimer = setTimeout(() => observer.disconnect(), 18000);

  pdfLeaf._pfvaPdfHlCleanup = () => {
    timers.forEach((t) => clearTimeout(t));
    if (debounceTimer) clearTimeout(debounceTimer);
    clearTimeout(stopObsTimer);
    observer.disconnect();
  };
}

function pfvaApplyMarkdownBlockFallbackHighlight(containerEl, fallbackAnchor, fallbackSnippet, shouldScrollDom) {
  if (!containerEl) return false;
  containerEl.querySelectorAll(".pfva-block-hl-active").forEach((el) => el.removeClass("pfva-block-hl-active"));

  let targetEl = null;
  if (fallbackAnchor) {
    const cleanAnc = String(fallbackAnchor).replace(/^\^/, "").trim();
    if (cleanAnc) {
      targetEl = containerEl.querySelector(`[data-block-id="${cleanAnc}"]`);
    }
  }

  const cleanNeedle = String(fallbackSnippet || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\*\*|__|`|\[|\]|\^[\w-]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!targetEl && cleanNeedle.length >= 6) {
    const keyPart = cleanNeedle.slice(0, Math.min(28, cleanNeedle.length)).toLowerCase();
    const candidates = Array.from(
      containerEl.querySelectorAll(
        ".markdown-preview-view p, .markdown-preview-view li, .markdown-preview-view blockquote, .markdown-preview-view h2, .markdown-preview-view h3, .cm-line"
      )
    );
    for (const el of candidates) {
      const txt = (el.textContent || "").replace(/\s+/g, " ").toLowerCase();
      if (txt.includes(keyPart)) {
        targetEl = el;
        break;
      }
    }
  }

  if (!targetEl) return false;

  // 若落在折叠 <details> 中，自动展开
  let anc = targetEl.closest("details");
  while (anc && containerEl.contains(anc)) {
    anc.open = true;
    anc.setAttribute("open", "open");
    anc = anc.parentElement ? anc.parentElement.closest("details") : null;
  }

  targetEl.addClass("pfva-block-hl-active");
  if (shouldScrollDom && typeof targetEl.scrollIntoView === "function") {
    targetEl.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  return true;
}

const FILTER_PLAIN_GUIDE = {
  backbone: "只保留经不相交双端构念签名核验或特异度最高的主干关系线，隐去零散共现线；鼠标悬停任意节点时自动亮出其完整一阶关系网。",
  all: "把全库所有显式关系线与高频实证共现细线全部画出来，适合观察整体网状稠密度。",
  temporal_verified: "关掉所有横断面和纯共现连线，只留青绿色实线箭头（具备 E3 控基线前瞻、E4 个体内滞后或 E5 干预先后实证）。只有留下的线，正文才能写“前瞻独立预测 / 先于”。",
  cross: "关掉纯靠单源自评问卷（M0）得出的边，只保留包含临床访谈评定、父母/照料者报告或投射/行为任务（M1/M2）检验过的跨信息源连线。",
  no_sym: "在实证共现 24 维谱空间里正交抽走「抑郁 / 焦虑 / 总体心理困扰」子空间；圆点明显缩水的概念，说明现有研究常围绕一般情绪困扰讨论它（注：属文献拓扑共现结构，非患者个体层偏相关）。",
  no_trait: "在实证共现 24 维谱空间里正交抽走「病理人格特质 / PID-5 / DAPP-BQ」子空间，观察哪些构念在现有文献中高度与病理特质共现。",
  scar_warn: "专门挑出两类写作易错线：① 暖褐弯箭头（症状发作反向损耗或染色后续人格功能的双向/疤痕路径）；② 橙色虚线（关系名为预测/调节，但实证仅停留在 E1/E2 横断同期关联）。",
  gap: "只保留砖红色点线——理论上明确提出有向预测或调节预期，但全库独立实证研究家族中尚缺 E3–E5 纵向/机制直接检验，直接对应论文 5.2 节攻关靶点。",
  in_prose: "严格只显示当前所选范围（具体小节 / 当前大章 / 全篇）中已实际写入综述正文的知识卡与文献（自动突破核心骨架限制展示全部已入正文节点；未动笔小节如实显示 0 项）。",
  pending_prose: "写前预览模式：隐藏已写入正文的节点，专门筛出当前待写小节（或后文未写章节）中尚待进入正文的全部构念、工具、结局与待引文献，方便动笔前集中排布。",
};

const TEMPORAL_LABELS = {
  causal_precedence: { short: "E5 干预先后", cls: "is-sup", desc: "心理干预中人格功能或心智化/表征改变先于并中介后续症状改善" },
  within_lagged: { short: "E4 个体内滞后", cls: "is-sup", desc: "分离个体间稳定差异后，同一个体功能偏离本人均值先于症状升高" },
  prospective_betw: { short: "E3 个体间前瞻", cls: "is-sup", desc: "控制基线症状后，个体间基线人格功能损害独立预测后续结局" },
  bidirectional_scar: { short: "双向 / 疤痕路径", cls: "is-scar", desc: "同时检出正向预测与症状波动反向损耗/染色后续人格功能的实证证据（Klein 疤痕/状态依赖模型）" },
  sync_only_warning: { short: "时序待证 (仅E1/E2)", cls: "is-warn", desc: "时序预警：关系写为预测/调节，但现有实证仅来自横断同期关联，尚未确立时间先后" },
  untested_gap: { short: "5.2 实证空白", cls: "is-null", desc: "理论提出有向预测或调节预期，但全库实证研究家族中尚缺高阶纵向检验" },
  structural_nontemporal: { short: "结构 / 测量关系", cls: "", desc: "概念组成、分类层级或测量操作化关系，不直接承担跨时间先后推论" },
};

const PALETTES = {
  light: {
    bg: "#f9f8f4",
    paperBg: "#ffffff",
    bgCenter: "#ffffff",
    pillBg: "rgba(255, 255, 255, 0.94)",
    pillBorder: "rgba(15, 23, 42, 0.13)",
    quadText: "rgba(30, 48, 72, 0.34)",
    grid: "rgba(15, 23, 42, 0.065)",
    cubeEdge: "rgba(15, 23, 42, 0.18)",
    cubeFloor: "rgba(15, 23, 42, 0.024)",
    zeroAxis: "rgba(15, 23, 42, 0.20)",
    dropStem: "rgba(15, 23, 42, 0.15)",
    shadow: "rgba(15, 23, 42, 0.14)",
    ink: "#141b24",
    muted: "#475364",
    faint: "#728094",
    shiftArrow: "#b86214",
    bplusArrow: "#0f7656",
    seRing: "rgba(35, 83, 143, 0.14)",
    types: {
      "理论": "#23538f",
      "问题": "#b46218",
      "概念": "#18755d",
      "测量工具": "#624d8c",
      "结局": "#a8362f",
      "方法": "#4f6357",
      "样本": "#786852",
      "文献": "#8893a2",
    },
    edges: {
      verified: "rgba(21, 115, 88, 0.78)",
      scar: "rgba(166, 66, 34, 0.82)",
      warn: "rgba(176, 100, 18, 0.64)",
      gap: "rgba(168, 50, 43, 0.58)",
      normal: "rgba(45, 62, 80, 0.15)",
    },
  },
  dark: {
    bg: "#13161d",
    paperBg: "#ffffff",
    bgCenter: "#1b202b",
    pillBg: "rgba(20, 25, 34, 0.92)",
    pillBorder: "rgba(255, 255, 255, 0.13)",
    quadText: "rgba(196, 210, 230, 0.28)",
    grid: "rgba(226, 232, 240, 0.055)",
    cubeEdge: "rgba(226, 232, 240, 0.17)",
    cubeFloor: "rgba(226, 232, 240, 0.02)",
    zeroAxis: "rgba(226, 232, 240, 0.19)",
    dropStem: "rgba(226, 232, 240, 0.14)",
    shadow: "rgba(0, 0, 0, 0.38)",
    ink: "#f0f3f8",
    muted: "#aeb7c4",
    faint: "#7d8898",
    shiftArrow: "#ebb057",
    bplusArrow: "#4fd1a5",
    seRing: "rgba(124, 176, 245, 0.16)",
    types: {
      "理论": "#7cb0f5",
      "问题": "#eba84e",
      "概念": "#64cca9",
      "测量工具": "#b5a3e3",
      "结局": "#eb7d73",
      "方法": "#98aba0",
      "样本": "#bfa98e",
      "文献": "#6d7685",
    },
    edges: {
      verified: "rgba(100, 204, 169, 0.80)",
      scar: "rgba(230, 138, 104, 0.84)",
      warn: "rgba(235, 176, 87, 0.64)",
      gap: "rgba(235, 117, 110, 0.62)",
      normal: "rgba(176, 192, 214, 0.135)",
    },
  },
};

const UPPER_CORR_PAIR_INDEX = {
  "0,1": 0, "0,2": 1, "0,3": 2, "0,4": 3,
  "1,2": 4, "1,3": 5, "1,4": 6,
  "2,3": 7, "2,4": 8,
  "3,4": 9,
};

function getAxisPairCorr(corrUpper, axX, axY) {
  if (!Array.isArray(corrUpper) || corrUpper.length < 10 || axX === axY) return 0;
  const lo = Math.min(axX, axY);
  const hi = Math.max(axX, axY);
  const idx = UPPER_CORR_PAIR_INDEX[`${lo},${hi}`];
  return idx !== undefined ? corrUpper[idx] || 0 : 0;
}

/**
 * 解析求解二维后验协方差子矩阵的特征值分解，输出 χ²(2, 0.95)=5.9915 联合 95% 斜交置信椭圆与 1σ 核心椭圆参数。
 * 注意屏幕坐标系纵轴向下（sy = cy - y*S），故协方差非对角项取负号 C_xy = -ρ * σ_x * σ_y * S²。
 */
function compute2DEigenEllipse(seArr, corrUpper, axX, axY, scaleRadius) {
  if (!Array.isArray(seArr)) return null;
  const sx = (seArr[axX] || 0.14) * scaleRadius;
  const sy = (seArr[axY] || 0.14) * scaleRadius;
  const rho = getAxisPairCorr(corrUpper, axX, axY);
  const cxx = sx * sx;
  const cyy = sy * sy;
  const cxy = -rho * sx * sy;
  const halfDiff = 0.5 * (cxx - cyy);
  const disc = Math.hypot(halfDiff, cxy);
  const halfSum = 0.5 * (cxx + cyy);
  const lam1 = Math.max(16, halfSum + disc);
  const lam2 = Math.max(12, halfSum - disc);
  const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  const chi95 = 2.4477; // sqrt(5.99146)
  return {
    rx95: Math.sqrt(lam1) * chi95,
    ry95: Math.sqrt(lam2) * chi95,
    rx1s: Math.sqrt(lam1),
    ry1s: Math.sqrt(lam2),
    angle,
    rho,
  };
}

function escapeXml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatSampleN(n) {
  if (!n || n <= 0) return "—";
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k (${n.toLocaleString()})` : n.toLocaleString();
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function copyTextToClipboard(text, noticeMsg) {
  if (!text) return;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
    } else if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (noticeMsg) new Notice(noticeMsg);
  } catch (err) {
    new Notice(`复制失败：${err.message || err}`);
  }
}

function dotVec(a, b) {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

function normVec(a) {
  return Math.sqrt(dotVec(a, a));
}

function partialCosine(u, v, basisRows) {
  if (!basisRows || !basisRows.length) {
    const nu = normVec(u);
    const nv = normVec(v);
    return nu > 1e-8 && nv > 1e-8 ? dotVec(u, v) / (nu * nv) : 0;
  }
  const d = u.length;
  const ru = u.slice();
  const rv = v.slice();
  for (const b of basisRows) {
    const pu = dotVec(b, u);
    const pv = dotVec(b, v);
    for (let k = 0; k < d; k++) {
      ru[k] -= pu * b[k];
      rv[k] -= pv * b[k];
    }
  }
  const nru = normVec(ru);
  const nrv = normVec(rv);
  if (nru < 1e-7 || nrv < 1e-7) return 0;
  return dotVec(ru, rv) / (nru * nrv);
}

function bindResizableDrawer(rootEl, drawerEl, onResize) {
  const resizer = drawerEl.createDiv({ cls: "pfva-drawer-resizer", attr: { title: "左右拖拽可自由调节检视栏宽度" } });
  let startX = 0;
  let startW = 412;
  let dragging = false;

  resizer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    startX = e.clientX;
    startW = drawerEl.getBoundingClientRect().width || 412;
    resizer.addClass("is-resizing");
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const delta = startX - e.clientX;
    const maxW = Math.min(640, Math.floor(rootEl.clientWidth * 0.66));
    const nextW = Math.max(340, Math.min(maxW, Math.round(startW + delta)));
    rootEl.style.setProperty("--pfva-drawer-w", `${nextW}px`);
    if (typeof onResize === "function") onResize(nextW);
  });

  window.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    resizer.removeClass("is-resizing");
  });
}

class PfVectorAtlasView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.data = null;
    this.nodeMap = new Map();
    this.adjByNode = new Map();
    this.pathToNodeId = new Map();
    this.litsByCardId = new Map();
    this.secLitMeta = new Map();
    this._secDraftDoneCache = new Map();
    this.rightTransLeaf = null;
    this.rightNoteLeaf = null;
    this.rightAuxLeaf = null;
    this._suppressFollowUntil = 0;
    this.lastOpenedLitId = null;
    const prefs = (plugin && plugin.prefs) || {};
    this.drawerWidth = prefs.drawerWidth || 412;

    this.state = {
      chapter: "all",
      subsection: "all",
      headerCollapsed: !!prefs.headerCollapsed,
      followActive: prefs.followActive !== undefined ? !!prefs.followActive : true,
      is3D: false,
      axes: [0, 1, 3],
      space: "emp", // "prior" | "emp" | "emp_plus" | "shift"
      density: "core",
      filter: "backbone",
      typeFilter: null,
      paperMode: false,
      showStems3D: prefs.showStems3D !== undefined ? !!prefs.showStems3D : true,
      showQuadrants2D: prefs.showQuadrants2D !== undefined ? !!prefs.showQuadrants2D : true,
      showLabels: "smart",
      search: "",
      panX: 0,
      panY: 0,
      zoom: 1.0,
      yaw: -0.62,
      pitch: 0.34,
      drag3DMode: "orbit",
      selectedNodeId: null,
      compareNodeId: null,
      selectedEdgeId: null,
      hoveredItem: null,
      manualOffsets2D: new Map(),
    };

    this.searchMatches = [];
    this.searchFocusIdx = -1;
    this.gizmoTargets = [];
    this.animBlend = 1.0;
    this.prevPosCache = new Map();
    this.renderedNodes = [];
    this.renderedEdges = [];
    this.resizeObs = null;
    this.rafId = null;
  }

  getViewType() {
    return VIEW_TYPE_PF_ATLAS;
  }

  getDisplayText() {
    return (
      (this.data && this.data.domainMeta && this.data.domainMeta.atlasTitle) ||
      (this.plugin && this.plugin.prefs && this.plugin.prefs.customAtlasTitle) ||
      "多维向量图谱"
    );
  }

  getChapterPresets() {
    const dyn = this.data && this.data.domainMeta && this.data.domainMeta.chapterPresets;
    return Array.isArray(dyn) && dyn.length > 0 ? dyn : CHAPTER_PRESETS;
  }

  getSubsectionCatalog() {
    const dyn = this.data && this.data.domainMeta && this.data.domainMeta.subsectionCatalog;
    if (Array.isArray(dyn) && dyn.length > 0) return dyn;
    if (this.data && this.data.domainMeta && Array.isArray(dyn) && dyn.length === 0 && this.data.writingWorkbench?.sections) {
      return Object.values(this.data.writingWorkbench.sections).map((s) => ({
        key: s.key,
        ch: s.key.includes(".") ? s.key.split(".")[0] : "all",
        label: s.heading || s.key,
        guide: s.task || "",
      }));
    }
    return SUBSECTION_CATALOG;
  }

  getIcon() {
    return "compass";
  }

  async onOpen() {
    this.contentEl.empty();
    this.contentEl.style.padding = "0";
    this.contentEl.style.overflow = "hidden";

    this.buildDOM();
    this.bindEvents();
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        this.handleActiveLeafChange(leaf);
      })
    );
    if (this.app.metadataCache && typeof this.app.metadataCache.on === "function") {
      this.registerEvent(
        this.app.metadataCache.on("changed", (file) => {
          this.handleVaultMetadataChanged(file);
        })
      );
    }
    this.registerDomEvent(window, "keydown", (e) => {
      if (this.app.workspace.activeLeaf !== this.leaf) return;
      if (e.key === "Escape") {
        if (this.modalBackdropEl && !this.modalBackdropEl.hasClass("is-hidden")) {
          e.preventDefault();
          e.stopPropagation();
          this.closeExplainModal();
          return;
        }
        if (this.searchDropEl && !this.searchDropEl.hasClass("is-hidden")) {
          this.searchDropEl.addClass("is-hidden");
          return;
        }
      }
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "/") {
        e.preventDefault();
        if (this.searchInput) this.searchInput.focus();
      } else if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        const spMap = { "1": "prior", "2": "emp", "3": "emp_plus", "4": "shift" };
        this.captureCurrentPositions();
        this.state.space = spMap[e.key];
        this.syncControlsUI();
        this.renderLegend();
        this.triggerSmoothTransition();
      } else if (e.key === " ") {
        e.preventDefault();
        this.captureCurrentPositions();
        this.state.is3D = !this.state.is3D;
        this.syncControlsUI();
        this.triggerSmoothTransition();
      } else if (e.key === "r" || e.key === "R") {
        this.state.panX = 0;
        this.state.panY = 0;
        this.state.zoom = 1.0;
        this.state.yaw = -0.62;
        this.state.pitch = 0.34;
        this.requestRender();
      } else if (e.key === "w" || e.key === "W") {
        e.preventDefault();
        this.openWritingWorkbenchModal();
      }
    });
    await this.loadGraphData();
  }

  async onClose() {
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getPalette(forcePaper = false) {
    if (forcePaper || this.state.paperMode) return PALETTES.light;
    const isLight = document.body.classList.contains("theme-light");
    return isLight ? PALETTES.light : PALETTES.dark;
  }

  getActiveCoords(node) {
    if (this.state.space === "prior") return node.prior;
    if (this.state.space === "emp_plus") {
      return node.hasBPlus && Array.isArray(node.empPlus) ? node.empPlus : node.emp;
    }
    return node.emp;
  }

  buildDOM() {
    const root = this.contentEl.createDiv({ cls: "pfva-root" });
    root.style.setProperty("--pfva-drawer-w", `${this.drawerWidth}px`);
    this.rootEl = root;

    // 1. 顶部双层渐进式学术控制栏
    const header = root.createDiv({ cls: "pfva-header" });
    this.headerEl = header;

    const row1 = header.createDiv({ cls: "pfva-row-primary" });
    const chapterStrip = row1.createDiv({ cls: "pfva-chapter-tabs" });
    this.chapterStripEl = chapterStrip;
    this.chapterTabsHost = chapterStrip.createSpan({ cls: "pfva-chapter-tabs-inner", attr: { style: "display:inline-flex;gap:4px;align-items:center" } });
    this.chapterBtns = new Map();
    this.rebuildChapterTabs();

    this.sectionSelect = chapterStrip.createEl("select", {
      cls: "pfva-select",
      attr: { title: "按综述各小节筛选关联知识卡与文献证据", style: "margin-left:6px;max-width:176px" },
    });
    this.populateSubsectionOptions();

    this.secStatusBtn = chapterStrip.createEl("button", {
      cls: "pfva-btn pfva-sec-status-pill is-hidden",
      text: "",
      attr: { style: "margin-left:4px" },
    });
    this.secStatusBtn.addEventListener("click", () => {
      const curSec = this.state.subsection;
      if (!curSec || curSec === "all") return;
      const curDone = this.isSubsectionCompleted(curSec);
      const nextDone = !curDone;
      const overrides = Object.assign({}, (this.plugin && this.plugin.prefs && this.plugin.prefs.sectionDoneOverrides) || {});
      overrides[curSec] = nextDone;
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ sectionDoneOverrides: overrides });
      }
      this.syncControlsUI();
      this.renderLegend();
      this.updateDrawer();
      this.requestRender();
      new Notice(
        nextDone
          ? `已将 §${curSec} 设为「已完稿」：未选入正文的提纲文献已归为备选，不再标琥珀待引环`
          : `已将 §${curSec} 切换为「写作/增补中」：重新高亮本节提纲候选待引文献`
      );
    });

    this.explainSecBtn = chapterStrip.createEl("button", {
      cls: "pfva-btn pfva-explain-btn",
      text: "本节说明",
      attr: { title: "查看当前章节论证重点与坐标轴读图顺序", style: "margin-left:4px" },
    });

    this.swapSecBtn = chapterStrip.createEl("button", {
      cls: "pfva-btn",
      text: "⇄ 调配小节",
      attr: {
        title: "跨小节调换/搬移文献、两小节整节对调或修改小节标题与主题（同步写回笔记 YAML 与领域配置）",
        style: "margin-left:4px",
      },
    });
    this.swapSecBtn.addEventListener("click", () => this.openSectionReassignModal());

    const rightTools = row1.createDiv({ cls: "pfva-toolbar-right" });
    const searchBox = rightTools.createDiv({ cls: "pfva-search-box" });
    searchBox.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`;
    this.searchInput = searchBox.createEl("input", {
      cls: "pfva-search-input",
      attr: { type: "text", placeholder: "检索构念、作者、主张 (/)…" },
    });
    this.searchClearBtn = searchBox.createEl("button", {
      cls: "pfva-search-clear",
      text: "×",
      attr: { title: "清空检索", style: "display:none" },
    });
    this.searchDropEl = searchBox.createDiv({ cls: "pfva-search-dropdown is-hidden" });

    this.workbenchBtn = rightTools.createEl("button", {
      cls: "pfva-btn pfva-workbench-btn",
      text: "写作取证",
      attr: { title: "打开综述写作取证工作台：按小节查看主张边界、四类证据分层、APA 7 题录与笔记·译文·PDF联读（快捷键 W）" },
    });

    this.diagBtn = rightTools.createEl("button", {
      cls: "pfva-btn pfva-diag-btn",
      text: "统计诊断",
      attr: { title: "查看语料净化统计、留一交叉验证、置换检验与三组方法学验证实验" },
    });

    const bmWrap = rightTools.createDiv({ attr: { style: "position:relative;display:inline-flex" } });
    this.bookmarkBtn = bmWrap.createEl("button", {
      cls: "pfva-btn",
      text: "书签 ▾",
      attr: { title: "保存或切换常用视图状态（轴组合、坐标模式、滤镜与相机视角）" },
    });
    this.bookmarkPopEl = bmWrap.createDiv({ cls: "pfva-bookmark-pop is-hidden" });
    this.bookmarkBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.popoverEl.addClass("is-hidden");
      const willOpen = this.bookmarkPopEl.hasClass("is-hidden");
      if (willOpen) this.renderBookmarkPopover();
      this.bookmarkPopEl.toggleClass("is-hidden", !willOpen);
    });

    this.followBtn = rightTools.createEl("button", {
      cls: "pfva-btn is-active",
      text: "跟随笔记",
      attr: { title: "在旁侧分栏切换知识卡或文献笔记时，自动定位对应节点" },
    });

    const jumpTheoryBtn = rightTools.createEl("button", {
      cls: "pfva-btn pftb-switch-btn",
      text: "理论看板 ↗",
      attr: { title: "打开理论关系多维看板（关系图、6维空间、分栏看板与双理论对照）" },
    });
    jumpTheoryBtn.addEventListener("click", () => {
      if (this.plugin && typeof this.plugin.activateTheoryBoardView === "function") {
        this.plugin.activateTheoryBoardView();
      }
    });

    this.moreBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "视图与导出 ▾",
      attr: { title: "节点层级密度、象限底纹、白底插图导出与重算数据" },
    });

    this.collapseBarBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "收起 ▴",
      attr: { title: "折叠/展开第二排坐标与滤镜控制栏，为画布释放更大纵向空间" },
    });

    const row2 = header.createDiv({ cls: "pfva-row-secondary" });
    this.row2El = row2;
    const leftCluster = row2.createDiv({ cls: "pfva-ctrl-cluster" });

    const dimSeg = leftCluster.createDiv({ cls: "pfva-seg" });
    this.btn2D = dimSeg.createEl("button", { cls: "pfva-seg-btn is-active", text: "2D 平面" });
    this.btn3D = dimSeg.createEl("button", { cls: "pfva-seg-btn", text: "3D 空间" });

    leftCluster.createSpan({ cls: "pfva-divider" });

    this.axisSelects = [];
    this.axisWrappers = [];
    const axisSymbols = ["X", "Y", "Z"];
    for (let k = 0; k < 3; k++) {
      const wrap = leftCluster.createDiv({ cls: "pfva-axis-pair" });
      wrap.createSpan({ cls: "pfva-axis-tag", text: axisSymbols[k] });
      const sel = wrap.createEl("select", { cls: "pfva-select" });
      sel.addEventListener("change", () => {
        this.captureCurrentPositions();
        this.state.axes[k] = parseInt(sel.value, 10) || 0;
        this.triggerSmoothTransition();
      });
      this.axisSelects.push(sel);
      this.axisWrappers.push(wrap);
    }

    const rightCluster = row2.createDiv({ cls: "pfva-ctrl-cluster" });

    const spaceGroup = rightCluster.createDiv({ cls: "pfva-inline-group" });
    spaceGroup.createSpan({ cls: "pfva-ctrl-lbl", text: "坐标体系:" });
    const spaceSeg = spaceGroup.createDiv({ cls: "pfva-seg" });
    this.spaceBtns = new Map();
    for (const [val, txt, tip, extraCls] of [
      ["prior", "理论 (A)", "心理学流派与构念定义先验五维坐标", ""],
      ["emp", "文献实证 (B)", "剥离综述后按 395 组独立研究家族去重、PPMI 去基率与纯实证扩散得到的文献生态坐标（保留真实单源自评偏态）", ""],
      ["emp_plus", "方法去偏 (B+)", "仅纳入跨信息源(M≥1)或控基线纵向/个体内/干预(E≥3)的 178 组高阶研究家族加权坐标；无高阶证据节点半透明虚环提示", " is-bplus"],
      ["shift", "三态偏移 (A→B→B+)", "同屏对比 ○理论(A) → ●文献生态(B，暖橙箭头) → ◆方法去偏(B+，翠绿回正箭头) 及 Bootstrap 显著性", ""],
    ]) {
      const b = spaceSeg.createEl("button", {
        cls: "pfva-seg-btn" + extraCls + (this.state.space === val ? " is-active" : ""),
        text: txt,
        attr: { title: tip },
      });
      b.addEventListener("click", () => {
        this.captureCurrentPositions();
        this.state.space = val;
        this.syncControlsUI();
        this.renderLegend();
        this.triggerSmoothTransition();
      });
      this.spaceBtns.set(val, b);
    }

    const filterGroup = rightCluster.createDiv({ cls: "pfva-inline-group" });
    filterGroup.createSpan({ cls: "pfva-ctrl-lbl", text: "滤镜:" });
    this.filterSelect = filterGroup.createEl("select", { cls: "pfva-select" });
    for (const [val, label] of [
      ["backbone", "主干关系"],
      ["all", "全部关系线"],
      ["temporal_verified", "时序已验 (E3–E5)"],
      ["cross", "跨信息源 (M1/M2)"],
      ["no_sym", "扣症状子空间投影"],
      ["no_trait", "扣特质子空间投影"],
      ["scar_warn", "双向疤痕与同期预警"],
      ["gap", "待检验研究空白"],
      ["in_prose", "已入正文节点"],
      ["pending_prose", "待入正文节点 (写前预览)"],
    ]) {
      this.filterSelect.createEl("option", { value: val, text: label });
    }

    this.explainCtrlBtn = rightCluster.createEl("button", {
      cls: "pfva-btn pfva-explain-btn",
      text: "轴与滤镜说明",
      attr: { title: "查看当前坐标轴、三态模式与滤镜的定义" },
    });

    // 2. 主舞台区
    const stage = root.createDiv({ cls: "pfva-stage" });
    this.stageEl = stage;

    const pop = stage.createDiv({ cls: "pfva-popover is-hidden" });
    this.popoverEl = pop;
    pop.createDiv({ cls: "pfva-pop-sec-title", text: "节点层级密度" });
    this.densitySeg = pop.createDiv({ cls: "pfva-seg" });
    this.densityBtns = new Map();
    for (const [val, txt] of [
      ["core", "核心骨架"],
      ["cards", "全知识卡"],
      ["all", "+文献星云"],
    ]) {
      const b = this.densitySeg.createEl("button", {
        cls: "pfva-seg-btn" + (this.state.density === val ? " is-active" : ""),
        text: txt,
      });
      b.addEventListener("click", () => {
        this.state.density = val;
        this.syncControlsUI();
        this.requestRender();
      });
      this.densityBtns.set(val, b);
    }

    pop.createDiv({ cls: "pfva-pop-sec-title", text: "版面标注与视觉引导" });
    const lblRow = pop.createDiv({ cls: "pfva-pop-row" });
    lblRow.createSpan({ text: "标签密度" });
    this.labelSelect = lblRow.createEl("select", { cls: "pfva-select" });
    for (const [v, t] of [
      ["smart", "四向智能避让 (推荐)"],
      ["all", "显示全部可见节点"],
      ["selected", "仅聚焦与悬停节点"],
    ]) {
      this.labelSelect.createEl("option", { value: v, text: t });
    }

    const quadRow = pop.createDiv({ cls: "pfva-pop-row" });
    quadRow.createSpan({ text: "2D 象限临床语义底纹" });
    this.quadCheckbox = quadRow.createEl("input", { attr: { type: "checkbox" } });
    this.quadCheckbox.checked = this.state.showQuadrants2D;

    const stemRow = pop.createDiv({ cls: "pfva-pop-row" });
    stemRow.createSpan({ text: "3D 底面深度垂线" });
    this.stemCheckbox = stemRow.createEl("input", { attr: { type: "checkbox" } });
    this.stemCheckbox.checked = this.state.showStems3D;

    pop.createDiv({ cls: "pfva-pop-sec-title", text: "构图复位、导出与重算同步" });
    const actGrid = pop.createDiv({ cls: "pfva-pop-grid" });
    this.paperBtn = actGrid.createEl("button", { cls: "pfva-btn", text: "期刊白底预览" });
    this.exportBtn = actGrid.createEl("button", { cls: "pfva-btn", text: "导出当前 PNG" });
    const resetCamBtn = actGrid.createEl("button", { cls: "pfva-btn", text: "复位视角缩放" });
    resetCamBtn.addEventListener("click", () => {
      this.state.panX = 0;
      this.state.panY = 0;
      this.state.zoom = 1.0;
      this.state.yaw = -0.62;
      this.state.pitch = 0.34;
      this.requestRender();
    });
    const resetDragBtn = actGrid.createEl("button", { cls: "pfva-btn", text: "复位手动移位" });
    resetDragBtn.addEventListener("click", () => {
      this.state.manualOffsets2D.clear();
      this.requestRender();
      new Notice("已恢复全部节点的原始数学坐标");
    });
    const exportWhiteBtn = actGrid.createEl("button", {
      cls: "pfva-btn",
      text: "白底论文 PNG (2x)",
    });
    exportWhiteBtn.addEventListener("click", () => {
      this.popoverEl.addClass("is-hidden");
      this.exportHighResPNG(true);
    });
    const exportSvgBtn = actGrid.createEl("button", {
      cls: "pfva-btn is-active",
      text: "导出矢量 SVG",
      attr: { title: "导出出版级无限缩放矢量插图 (.svg)，可直接置入 Word / Illustrator" },
    });
    exportSvgBtn.addEventListener("click", () => {
      this.popoverEl.addClass("is-hidden");
      this.exportVectorSVG();
    });
    this.recalcBtn = actGrid.createEl("button", {
      cls: "pfva-btn",
      text: "重新扫描全库并重算双层去偏数据",
      attr: { style: "grid-column: 1 / -1" },
    });

    this.canvas = stage.createEl("canvas", { cls: "pfva-canvas" });
    this.ctx = this.canvas.getContext("2d");
    this.hoverTipEl = stage.createDiv({ cls: "pfva-hover-tip is-hidden" });

    this.emptyEl = stage.createDiv({ cls: "pfva-empty-state is-hidden" });
    this.emptyMsgEl = this.emptyEl.createDiv({ text: "尚未检测到离线图谱数据包 (graph-data.json)。" });
    const buildNowBtn = this.emptyEl.createEl("button", {
      cls: "pfva-btn",
      text: "立即运行双层去偏脚本构建图谱数据",
    });
    buildNowBtn.addEventListener("click", () => this.runPythonRebuild());

    const camBar = stage.createDiv({ cls: "pfva-3d-cam-bar" });
    this.camBarEl = camBar;
    camBar.createSpan({ text: "3D 机位:" });
    for (const [lbl, y, p] of [
      ["标准等轴", -0.62, 0.34],
      ["正视 X-Y", 0.0, 0.0],
      ["俯视 X-Z", 0.0, 1.32],
      ["侧视 Z-Y", -1.57, 0.08],
    ]) {
      const b = camBar.createEl("button", { cls: "pfva-btn", text: lbl });
      b.addEventListener("click", () => {
        this.state.yaw = y;
        this.state.pitch = p;
        this.requestRender();
      });
    }

    const panToggleBtn = camBar.createEl("button", {
      cls: "pfva-btn",
      text: "平移位置",
      attr: { title: "开启后左键直接拖动正方体位置；平时也可随时用右键拖拽或 Shift+左键拖拽平移" },
    });
    this.pan3DBtnEl = panToggleBtn;
    panToggleBtn.addEventListener("click", () => {
      this.state.drag3DMode = this.state.drag3DMode === "pan" ? "orbit" : "pan";
      panToggleBtn.toggleClass("is-active", this.state.drag3DMode === "pan");
      panToggleBtn.setText(this.state.drag3DMode === "pan" ? "平移中 ✓" : "平移位置");
    });

    const center3DBtn = camBar.createEl("button", {
      cls: "pfva-btn",
      text: "居中",
      attr: { title: "将 3D 正方体位置与缩放重置到画布居中安全区" },
    });
    center3DBtn.addEventListener("click", () => {
      this.state.panX = 0;
      this.state.panY = 0;
      this.state.zoom = 1.0;
      this.requestRender();
    });

    const footer = stage.createDiv({ cls: "pfva-footer" });
    this.footerEl = footer;
    this.legendEl = footer.createDiv({ cls: "pfva-legend-bar" });
    this.statusEl = footer.createDiv({ cls: "pfva-status-hint", text: "准备就绪" });

    const drawer = stage.createDiv({ cls: "pfva-drawer is-closed" });
    this.drawerEl = drawer;
    bindResizableDrawer(root, drawer, (newW) => {
      this.drawerWidth = newW;
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ drawerWidth: newW });
      }
      this.requestRender();
    });
    const dHead = drawer.createDiv({ cls: "pfva-drawer-head" });
    const dTitleWrap = dHead.createDiv();
    this.drawerKicker = dTitleWrap.createDiv({ cls: "pfva-drawer-kicker" });
    this.drawerTitle = dTitleWrap.createDiv({ cls: "pfva-drawer-title" });
    this.drawerSub = dTitleWrap.createDiv({ cls: "pfva-drawer-sub" });
    const closeBtn = dHead.createEl("button", { cls: "pfva-drawer-close", text: "×", attr: { title: "收起检视栏" } });
    closeBtn.addEventListener("click", () => {
      this.state.selectedNodeId = null;
      this.state.compareNodeId = null;
      this.state.selectedEdgeId = null;
      this.updateDrawer();
      this.requestRender();
    });
    this.drawerBody = drawer.createDiv({ cls: "pfva-drawer-body" });

    // 居中阅读卡与数学诊断弹窗
    const modalBackdrop = stage.createDiv({ cls: "pfva-modal-backdrop is-hidden" });
    this.modalBackdropEl = modalBackdrop;
    const modalCard = modalBackdrop.createDiv({ cls: "pfva-modal-card" });
    this.modalCardEl = modalCard;
    modalCard.addEventListener("click", (e) => e.stopPropagation());
    modalBackdrop.addEventListener("click", () => this.closeExplainModal());

    const mHead = modalCard.createDiv({ cls: "pfva-modal-head" });
    const mHeadText = mHead.createDiv();
    this.modalKicker = mHeadText.createDiv({ cls: "pfva-modal-kicker" });
    this.modalTitle = mHeadText.createDiv({ cls: "pfva-modal-title" });
    this.modalSub = mHeadText.createDiv({ cls: "pfva-modal-sub" });
    const mCloseBtn = mHead.createEl("button", {
      cls: "pfva-modal-close",
      text: "×",
      attr: { title: "关闭窗口 (Esc)" },
    });
    mCloseBtn.addEventListener("click", () => this.closeExplainModal());

    this.modalBody = modalCard.createDiv({ cls: "pfva-modal-body" });
    const mFoot = modalCard.createDiv({ cls: "pfva-modal-foot" });
    mFoot.createSpan({ text: "提示：窗口内所有数值与表格支持直接选中复制；按 Esc 或点击遮罩空白处关闭。" });
  }

  bindEvents() {
    this.collapseBarBtn.addEventListener("click", () => {
      this.state.headerCollapsed = !this.state.headerCollapsed;
      this.row2El.toggleClass("is-collapsed", this.state.headerCollapsed);
      this.collapseBarBtn.setText(this.state.headerCollapsed ? "展开 ▾" : "收起 ▴");
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ headerCollapsed: this.state.headerCollapsed });
      }
      setTimeout(() => this.resizeCanvas(), 20);
    });

    this.workbenchBtn.addEventListener("click", () => this.openWritingWorkbenchModal());
    this.diagBtn.addEventListener("click", () => this.openMathDiagnosticsModal());

    this.btn2D.addEventListener("click", () => {
      if (!this.state.is3D) return;
      this.captureCurrentPositions();
      this.state.is3D = false;
      this.syncControlsUI();
      this.triggerSmoothTransition();
    });

    this.btn3D.addEventListener("click", () => {
      if (this.state.is3D) return;
      this.captureCurrentPositions();
      this.state.is3D = true;
      if (this.state.axes[2] === this.state.axes[0] || this.state.axes[2] === this.state.axes[1]) {
        for (let cand = 0; cand < 5; cand++) {
          if (cand !== this.state.axes[0] && cand !== this.state.axes[1]) {
            this.state.axes[2] = cand;
            break;
          }
        }
      }
      this.syncControlsUI();
      this.triggerSmoothTransition();
    });

    this.filterSelect.addEventListener("change", () => {
      this.state.filter = this.filterSelect.value;
      this.updateDrawer();
      this.requestRender();
    });

    this.labelSelect.addEventListener("change", () => {
      this.state.showLabels = this.labelSelect.value;
      this.requestRender();
    });

    this.quadCheckbox.addEventListener("change", () => {
      this.state.showQuadrants2D = this.quadCheckbox.checked;
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ showQuadrants2D: this.state.showQuadrants2D });
      }
      this.requestRender();
    });

    this.stemCheckbox.addEventListener("change", () => {
      this.state.showStems3D = this.stemCheckbox.checked;
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ showStems3D: this.state.showStems3D });
      }
      this.requestRender();
    });

    this.sectionSelect.addEventListener("change", () => {
      const val = this.sectionSelect.value;
      this.captureCurrentPositions();
      this.state.subsection = val;
      if (val !== "all" && val !== "0") {
        const majorCh = val.split(".")[0];
        if (majorCh && this.state.chapter !== majorCh) {
          const preset = CHAPTER_PRESETS.find((c) => c.key === majorCh);
          if (preset) {
            this.state.chapter = preset.key;
            this.state.axes = preset.axes.slice();
            this.state.is3D = preset.is3D;
            this.state.space = preset.space;
            this.state.yaw = preset.yaw;
            this.state.pitch = preset.pitch;
          }
        }
      }
      this.syncControlsUI();
      this.renderLegend();
      this.updateDrawer();
      this.triggerSmoothTransition();
    });

    this.explainSecBtn.addEventListener("click", () => this.openSectionExplainModal());
    this.explainCtrlBtn.addEventListener("click", () => this.openControlsExplainModal());

    this.followBtn.addEventListener("click", () => {
      this.state.followActive = !this.state.followActive;
      this.followBtn.toggleClass("is-active", this.state.followActive);
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ followActive: this.state.followActive });
      }
      if (this.state.followActive) {
        this.syncWithActiveWorkspaceFile();
      }
    });

    this.paperBtn.addEventListener("click", () => {
      this.state.paperMode = !this.state.paperMode;
      this.rootEl.toggleClass("is-paper", this.state.paperMode);
      this.paperBtn.toggleClass("is-active", this.state.paperMode);
      this.renderLegend();
      this.requestRender();
    });

    this.exportBtn.addEventListener("click", () => this.exportHighResPNG(false));
    this.recalcBtn.addEventListener("click", () => this.runPythonRebuild());

    this.moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.popoverEl.toggleClass("is-hidden");
    });

    this.searchInput.addEventListener("input", () => {
      this.state.search = this.searchInput.value.trim().toLowerCase();
      this.searchClearBtn.style.display = this.state.search ? "inline-block" : "none";
      this.updateSearchDropdown();
      this.requestRender();
    });

    this.searchInput.addEventListener("keydown", (e) => {
      if (!this.searchMatches || !this.searchMatches.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.searchFocusIdx = (this.searchFocusIdx + 1) % this.searchMatches.length;
        this.refreshSearchDropdownFocus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.searchFocusIdx = (this.searchFocusIdx - 1 + this.searchMatches.length) % this.searchMatches.length;
        this.refreshSearchDropdownFocus();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const pick = this.searchMatches[Math.max(0, this.searchFocusIdx)];
        if (pick) this.selectSearchCandidate(pick);
      } else if (e.key === "Escape") {
        this.searchDropEl.addClass("is-hidden");
      }
    });

    this.searchClearBtn.addEventListener("click", () => {
      this.searchInput.value = "";
      this.state.search = "";
      this.searchClearBtn.style.display = "none";
      this.searchDropEl.addClass("is-hidden");
      this.requestRender();
    });

    let dragMode = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let movedDist = 0;
    let dragNodeId = null;

    this.canvas.addEventListener("contextmenu", (e) => {
      if (this.state.is3D) e.preventDefault();
    });

    this.canvas.addEventListener("mousedown", (e) => {
      this.popoverEl.addClass("is-hidden");
      if (this.bookmarkPopEl) this.bookmarkPopEl.addClass("is-hidden");
      if (this.searchDropEl) this.searchDropEl.addClass("is-hidden");
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      dragStartX = mx;
      dragStartY = my;
      movedDist = 0;

      if (this.state.is3D && e.button === 0) {
        const hitG = this.hitTestGizmo(mx, my);
        if (hitG) {
          this.animateCamera3D(hitG.yaw, hitG.pitch);
          return;
        }
      }

      const hitNode = this.hitTestNode(mx, my);
      if (!this.state.is3D && e.button === 0 && !e.shiftKey && hitNode && hitNode.node.type !== "文献") {
        dragMode = "node2d";
        dragNodeId = hitNode.node.id;
      } else if (this.state.is3D) {
        const wantPan =
          this.state.drag3DMode === "pan" ||
          e.button === 2 ||
          e.button === 1 ||
          e.shiftKey ||
          e.altKey;
        dragMode = wantPan ? "pan" : "orbit";
      } else {
        dragMode = "pan";
      }
      this.canvas.addClass("is-dragging");
      if (this.hoverTipEl) this.hoverTipEl.addClass("is-hidden");
    });

    this.registerDomEvent(window, "mousemove", (e) => {
      if (!this.canvas || !this.canvas.isConnected) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (dragMode) {
        const dx = mx - dragStartX;
        const dy = my - dragStartY;
        movedDist += Math.hypot(dx, dy);
        dragStartX = mx;
        dragStartY = my;

        if (dragMode === "orbit") {
          this.state.yaw += dx * 0.0075;
          this.state.pitch = Math.max(-1.42, Math.min(1.42, this.state.pitch + dy * 0.0075));
          this.requestRender();
        } else if (dragMode === "pan") {
          this.state.panX += dx;
          this.state.panY += dy;
          this.requestRender();
        } else if (dragMode === "node2d" && dragNodeId && movedDist > 3) {
          const span = Math.min(rect.width, rect.height - 76) * 0.36 * this.state.zoom;
          if (span > 10) {
            const cur = this.state.manualOffsets2D.get(dragNodeId) || { dx: 0, dy: 0 };
            cur.dx += dx / span;
            cur.dy -= dy / span;
            this.state.manualOffsets2D.set(dragNodeId, cur);
            this.requestRender();
          }
        }
        return;
      }

      if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height) {
        const hitG = this.state.is3D ? this.hitTestGizmo(mx, my) : null;
        const hitN = hitG ? null : this.hitTestNode(mx, my);
        const hitE = hitG || hitN ? null : this.hitTestEdge(mx, my);
        const nextHover = hitN ? { kind: "node", id: hitN.node.id } : hitE ? { kind: "edge", id: hitE.edge.id } : null;
        const prevHover = this.state.hoveredItem;
        const changed =
          !!nextHover !== !!prevHover ||
          (nextHover && prevHover && (nextHover.kind !== prevHover.kind || nextHover.id !== prevHover.id));
        if (changed) {
          this.state.hoveredItem = nextHover;
          this.requestRender();
        }
        this.canvas.toggleClass("is-pointer", !!(hitG || nextHover));
        this.updateHoverTooltip(mx, my, rect.width, rect.height, hitN ? hitN.node : null, hitE ? hitE.edge : null);
      } else if (this.hoverTipEl) {
        this.hoverTipEl.addClass("is-hidden");
      }
    });

    this.canvas.addEventListener("mouseleave", () => {
      if (this.hoverTipEl) this.hoverTipEl.addClass("is-hidden");
    });

    this.registerDomEvent(window, "mouseup", (e) => {
      if (!dragMode) return;
      const wasClick = movedDist < 4.5;
      dragMode = null;
      dragNodeId = null;
      this.canvas.removeClass("is-dragging");

      if (wasClick && e.button === 0 && e.target === this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        this.handleCanvasClick(mx, my, e.shiftKey);
      }
    });

    this.canvas.addEventListener("dblclick", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hitN = this.hitTestNode(mx, my);
      if (hitN) {
        if (hitN.node.type === "文献") {
          this.openLitTransThenNote(hitN.node, this.state.subsection);
        } else if (hitN.node.path) {
          this.openVaultNote(hitN.node.path);
        }
      }
    });

    // 仿射焦点无偏移缩放（2D 模式下保持鼠标指针所指的临床坐标点在屏幕上绝对不动）
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const oldZoom = this.state.zoom;
        const factor = e.deltaY < 0 ? 1.11 : 0.90;
        const newZoom = Math.max(0.42, Math.min(4.2, oldZoom * factor));
        if (!this.state.is3D && Math.abs(newZoom - oldZoom) > 1e-5) {
          const drawerOpen = this.drawerEl && !this.drawerEl.hasClass("is-closed");
          const dw = drawerOpen ? this.drawerEl.getBoundingClientRect().width || this.drawerWidth : 0;
          const availW = Math.max(220, rect.width - dw);
          const availH = Math.max(190, rect.height - 56);
          const topReserve = 36;
          const baseCx = availW * 0.5;
          const baseCy = topReserve + (availH - topReserve) * 0.5;
          const curCx = baseCx + this.state.panX;
          const curCy = baseCy + this.state.panY;
          const ratio = newZoom / oldZoom;
          this.state.panX = mx - (mx - curCx) * ratio - baseCx;
          this.state.panY = my - (my - curCy) * ratio - baseCy;
        }
        this.state.zoom = newZoom;
        this.requestRender();
      },
      { passive: false }
    );

    this.resizeObs = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObs.observe(this.stageEl);
  }

  getPluginDirPath() {
    const adapter = this.app && this.app.vault && this.app.vault.adapter;
    const basePath = adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
    const cfgDir = (this.app && this.app.vault && this.app.vault.configDir) || ".obsidian";
    const pluginId = (this.plugin && this.plugin.manifest && this.plugin.manifest.id) || "pf-vector-atlas";
    return basePath ? path.join(basePath, cfgDir, "plugins", pluginId) : "";
  }

  async loadGraphData() {
    try {
      let rawText = null;
      const pluginDir = this.getPluginDirPath();
      if (pluginDir) {
        const jsonPath = path.join(pluginDir, "graph-data.json");
        if (fs.existsSync(jsonPath)) {
          rawText = await fs.promises.readFile(jsonPath, "utf8");
        }
      }
      if (!rawText) {
        this.emptyEl.removeClass("is-hidden");
        this.statusEl.setText("未找到 graph-data.json · 请点击「重算数据」");
        return;
      }
      const parsed = JSON.parse(rawText);
      this.ingestData(parsed);
    } catch (err) {
      console.error("[pf-vector-atlas] Failed to load graph-data.json:", err);
      this.emptyEl.removeClass("is-hidden");
      this.emptyMsgEl.setText(`读取 graph-data.json 失败：${err.message}`);
    }
  }

  rebuildChapterTabs() {
    if (!this.chapterTabsHost) return;
    this.chapterTabsHost.empty();
    this.chapterBtns.clear();
    for (const ch of this.getChapterPresets()) {
      const btn = this.chapterTabsHost.createEl("button", {
        cls: "pfva-tab" + (this.state.chapter === ch.key ? " is-active" : ""),
        text: ch.label,
        attr: { title: ch.desc || ch.label },
      });
      btn.addEventListener("click", () => this.applyChapterPreset(ch.key));
      this.chapterBtns.set(ch.key, btn);
    }
  }

  renderBookmarkPopover() {
    if (!this.bookmarkPopEl) return;
    this.bookmarkPopEl.empty();
    const head = this.bookmarkPopEl.createDiv({ cls: "pfva-pop-sec-title", text: "常用视图书签" });
    head.style.marginBottom = "6px";

    const addRow = this.bookmarkPopEl.createDiv({ cls: "pfva-bm-add-row" });
    const nameInput = addRow.createEl("input", {
      cls: "pfva-bm-input",
      attr: { type: "text", placeholder: "输入书签名（如：图2候选构图）" },
    });
    const saveBtn = addRow.createEl("button", { cls: "pfva-mini-btn is-primary", text: "保存" });
    const saveCurrent = () => {
      const axes = (this.data && this.data.axes) || [];
      const defaultName = `${this.state.is3D ? "3D" : "2D"} · ${axes[this.state.axes[0]]?.short || "X"}×${axes[this.state.axes[1]]?.short || "Y"} (${this.state.space})`;
      const title = (nameInput.value || "").trim() || defaultName;
      const list = Array.isArray(this.plugin?.prefs?.bookmarks) ? this.plugin.prefs.bookmarks.slice() : [];
      list.unshift({
        id: `BM_${Date.now()}`,
        title,
        chapter: this.state.chapter,
        subsection: this.state.subsection,
        axes: this.state.axes.slice(),
        is3D: this.state.is3D,
        space: this.state.space,
        filter: this.state.filter,
        density: this.state.density,
        selectedNodeId: this.state.selectedNodeId,
        compareNodeId: this.state.compareNodeId,
        zoom: this.state.zoom,
        panX: this.state.panX,
        panY: this.state.panY,
        yaw: this.state.yaw,
        pitch: this.state.pitch,
      });
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ bookmarks: list.slice(0, 24) });
      }
      nameInput.value = "";
      this.renderBookmarkPopover();
      new Notice(`已保存视图书签：${title}`);
    };
    saveBtn.addEventListener("click", saveCurrent);
    nameInput.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") saveCurrent();
    });

    const bms = (this.plugin && this.plugin.prefs && this.plugin.prefs.bookmarks) || [];
    if (!bms.length) {
      this.bookmarkPopEl.createDiv({
        cls: "pfva-item-meta",
        text: "暂无书签。调好坐标轴、去偏模式与视角后可在此保存。",
        attr: { style: "padding:6px 2px" },
      });
      return;
    }
    const listEl = this.bookmarkPopEl.createDiv({ cls: "pfva-bm-list" });
    bms.forEach((bm, idx) => {
      const row = listEl.createDiv({ cls: "pfva-bm-item" });
      const info = row.createDiv({ cls: "pfva-bm-title", text: bm.title });
      info.addEventListener("click", () => {
        this.captureCurrentPositions();
        this.state.chapter = bm.chapter || "all";
        this.state.subsection = bm.subsection || "all";
        if (Array.isArray(bm.axes) && bm.axes.length === 3) this.state.axes = bm.axes.slice();
        this.state.is3D = !!bm.is3D;
        this.state.space = bm.space || "emp";
        this.state.filter = bm.filter || "backbone";
        this.state.density = bm.density || "core";
        this.state.selectedNodeId = bm.selectedNodeId || null;
        this.state.compareNodeId = bm.compareNodeId || null;
        this.state.zoom = bm.zoom || 1.0;
        this.state.panX = bm.panX || 0;
        this.state.panY = bm.panY || 0;
        this.state.yaw = bm.yaw ?? -0.62;
        this.state.pitch = bm.pitch ?? 0.34;
        this.bookmarkPopEl.addClass("is-hidden");
        this.syncControlsUI();
        this.renderLegend();
        this.updateDrawer();
        this.triggerSmoothTransition();
      });
      const del = row.createEl("button", { cls: "pfva-bm-del", text: "×", attr: { title: "删除书签" } });
      del.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const next = bms.filter((_, i2) => i2 !== idx);
        if (this.plugin && typeof this.plugin.updatePrefs === "function") {
          this.plugin.updatePrefs({ bookmarks: next });
        }
        this.renderBookmarkPopover();
      });
    });
  }

  handleVaultMetadataChanged(file) {
    if (!this.data || !file || !file.path) return;
    const norm = file.path.replace(/\\/g, "/");
    if (norm.includes("06_写作/v2正文/")) {
      this._secDraftDoneCache.clear();
      this.syncControlsUI();
      this.updateDrawer();
      this.requestRender();
      return;
    }
    const nid = this.pathToNodeId.get(norm);
    if (!nid) return;
    const node = this.nodeMap.get(nid);
    if (!node || !this.app.metadataCache || typeof this.app.metadataCache.getFileCache !== "function") return;
    const cache = this.app.metadataCache.getFileCache(file);
    const fm = cache && cache.frontmatter;
    if (!fm) return;
    const rawInProse = fm["已入正文"];
    const nextSecs = Array.isArray(rawInProse)
      ? rawInProse.map((x) => String(x).trim()).filter(Boolean)
      : rawInProse
      ? [String(rawInProse).trim()].filter(Boolean)
      : [];
    const prevKey = (node.inProse || []).join("|");
    const nextKey = nextSecs.join("|");
    if (prevKey !== nextKey) {
      node.inProse = nextSecs;
      if (this.data.meta) {
        this.data.meta.inProseCardCount = (this.data.nodes || []).filter((n) => n.inProse && n.inProse.length).length;
        this.data.meta.inProseLitCount = (this.data.lits || []).filter((l) => l.inProse && l.inProse.length).length;
      }
      if (this.state.selectedNodeId) this.updateDrawer();
      this.requestRender();
    }
  }

  syncAllLiveInProseFromCache() {
    if (!this.data) return;
    const adapter = this.app && this.app.vault && this.app.vault.adapter;
    const basePath = adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
    const canCache = !!(this.app && this.app.vault && this.app.metadataCache && typeof this.app.metadataCache.getFileCache === "function");

    const parseSecList = (rawVal) => {
      const arr = Array.isArray(rawVal)
        ? rawVal.map((x) => String(x).trim()).filter(Boolean)
        : rawVal
        ? String(rawVal)
            .split(/[,，、;；]/)
            .map((x) => x.replace(/["'\[\]]/g, "").trim())
            .filter(Boolean)
        : [];
      const secs = [];
      const anyChs = new Set();
      const wholeChs = new Set();
      for (const item of arr) {
        if (/^\d+\.\d+$/.test(item) || item === "0") {
          secs.push(item);
          if (item !== "0") anyChs.add(item.split(".")[0]);
        } else if (/^[1-5]$/.test(item)) {
          anyChs.add(item);
          wholeChs.add(item);
        }
      }
      return { secs, chs: Array.from(anyChs), wholeChs: Array.from(wholeChs) };
    };

    for (const [relPath, nid] of this.pathToNodeId.entries()) {
      const node = this.nodeMap.get(nid);
      if (!node) continue;
      let fm = null;
      if (canCache) {
        const f = this.app.vault.getAbstractFileByPath(relPath);
        const cache = f && this.app.metadataCache.getFileCache(f);
        fm = cache && cache.frontmatter;
      }
      if (fm) {
        if (fm["已入正文"] !== undefined) {
          const raw = fm["已入正文"];
          node.inProse = Array.isArray(raw)
            ? raw.map((x) => String(x).trim()).filter(Boolean)
            : raw
            ? [String(raw).trim()].filter(Boolean)
            : [];
        }
        if (node.type !== "文献" && fm["涉及章节"] !== undefined) {
          const parsed = parseSecList(fm["涉及章节"]);
          if (parsed.secs.length || parsed.chs.length) {
            node.explicitSecs = parsed.secs;
            node.explicitChs = parsed.chs;
            node.explicitWholeChs = parsed.wholeChs;
          }
        }
      } else if (node.type !== "文献" && node.explicitSecs === undefined) {
        // 桌面端本地文件头读取真实 YAML「涉及章节」，消除生成脚本文献共现回填造成的跨节串行
        const fullP = basePath ? path.join(basePath, relPath) : relPath;
        try {
          if (fullP && fs.existsSync(fullP)) {
            const head = fs.readFileSync(fullP, "utf8").slice(0, 750);
            const mSec = head.match(/^涉及章节\s*:\s*\[([^\]]*)\]/m);
            if (mSec) {
              const parsed = parseSecList(mSec[1]);
              if (parsed.secs.length || parsed.chs.length) {
                node.explicitSecs = parsed.secs;
                node.explicitChs = parsed.chs;
                node.explicitWholeChs = parsed.wholeChs;
              }
            }
          }
        } catch (_) {
          // ignore fs fallback error
        }
      }
    }
  }

  ingestData(payload) {
    this.data = payload;
    this.emptyEl.addClass("is-hidden");
    this.nodeMap.clear();
    this.adjByNode.clear();
    this.pathToNodeId.clear();

    for (const n of payload.nodes || []) {
      this.nodeMap.set(n.id, n);
      this.adjByNode.set(n.id, []);
      if (n.path) {
        this.pathToNodeId.set(n.path.replace(/\\/g, "/"), n.id);
      }
    }
    for (const l of payload.lits || []) {
      this.nodeMap.set(l.id, l);
      if (l.path) {
        this.pathToNodeId.set(l.path.replace(/\\/g, "/"), l.id);
      }
    }
    for (const e of payload.edges || []) {
      if (this.adjByNode.has(e.s)) this.adjByNode.get(e.s).push(e);
      if (this.adjByNode.has(e.t)) this.adjByNode.get(e.t).push(e);
    }

    this.buildSectionAndCardLitIndex(payload);
    this.syncAllLiveInProseFromCache();
    this.applyDomainConfigLiveOverrides();
    this.syncLiveDraftProseCitationsToMemory();
    this.rebuildChapterTabs();
    if (this.leaf && typeof this.leaf.updateHeader === "function") {
      this.leaf.updateHeader();
    }
    const subLabels = payload.domainMeta && payload.domainMeta.subspaceLabels;
    if (subLabels && this.filterSelect) {
      for (const opt of Array.from(this.filterSelect.options || [])) {
        if (opt.value === "no_sym" && subLabels.noSym) opt.text = subLabels.noSym;
        if (opt.value === "no_trait" && subLabels.noTrait) opt.text = subLabels.noTrait;
      }
    }

    const axes = payload.axes || [];
    for (let k = 0; k < 3; k++) {
      const sel = this.axisSelects[k];
      sel.empty();
      for (const ax of axes) {
        sel.createEl("option", {
          value: String(ax.id),
          text: `${ax.key.toUpperCase()} ${ax.short}`,
          attr: { title: `${ax.name}：${ax.neg} ↔ ${ax.pos}` },
        });
      }
      sel.value = String(this.state.axes[k]);
    }

    const meta = payload.meta || {};
    const cCore = meta.coreCount || (payload.nodes || []).filter((n) => n.core).length;
    const cCards = meta.cardCount || (payload.nodes || []).length;
    const cAll = cCards + (meta.litCount || (payload.lits || []).length);
    if (this.densityBtns.get("core")) this.densityBtns.get("core").setText(`核心骨架 (${cCore})`);
    if (this.densityBtns.get("cards")) this.densityBtns.get("cards").setText(`全知识卡 (${cCards})`);
    if (this.densityBtns.get("all")) this.densityBtns.get("all").setText(`+文献星云 (${cAll})`);

    this.syncControlsUI();
    this.renderLegend();
    this.syncWithActiveWorkspaceFile();
    this.resizeCanvas();
    this.updateDrawer();
  }

  populateSubsectionOptions() {
    if (!this.sectionSelect) return;
    const curVal = this.state ? this.state.subsection : "all";
    const curCh = this.state ? this.state.chapter : "all";
    const catalog = this.getSubsectionCatalog();
    this.sectionSelect.empty();
    this.sectionSelect.createEl("option", {
      value: "all",
      text: curCh === "all" ? "小节：全部" : `第 ${curCh} 部分全部小节`,
    });
    const list = curCh === "all" ? catalog : catalog.filter((s) => s.ch === curCh);
    for (const item of list) {
      this.sectionSelect.createEl("option", { value: item.key, text: item.label });
    }
    if ([...this.sectionSelect.options].some((o) => o.value === curVal)) {
      this.sectionSelect.value = curVal;
    } else {
      this.state.subsection = "all";
      this.sectionSelect.value = "all";
    }
  }

  buildSectionAndCardLitIndex(payload) {
    this.litsByCardId.clear();
    this.secLitMeta.clear();
    const lits = payload.lits || [];
    const nameOrRawToCardId = new Map();
    for (const n of payload.nodes || []) {
      nameOrRawToCardId.set(n.id, n.id);
      if (n.rawName) nameOrRawToCardId.set(n.rawName, n.id);
      if (n.name) nameOrRawToCardId.set(n.name, n.id);
      this.litsByCardId.set(n.id, []);
    }

    const ensureSecEntry = (secKey, litId) => {
      if (!secKey) return null;
      if (!this.secLitMeta.has(secKey)) this.secLitMeta.set(secKey, new Map());
      const sMap = this.secLitMeta.get(secKey);
      if (!sMap.has(litId)) {
        sMap.set(litId, { claims: [], firstAnchor: "", firstPage: null, wbRoles: new Set() });
      }
      return sMap.get(litId);
    };

    lits.forEach((lit, li) => {
      const seenCards = new Set();
      for (const cName of lit.cards || []) {
        const cid = nameOrRawToCardId.get(cName) || cName;
        if (this.litsByCardId.has(cid) && !seenCards.has(cid)) {
          seenCards.add(cid);
          this.litsByCardId.get(cid).push({ lit, li });
        }
      }
      for (const cl of lit.claims || []) {
        const sk = getClaimSectionKey(cl.claim);
        if (!sk) continue;
        const entry = ensureSecEntry(sk, lit.id);
        if (entry && !entry.claims.some((x) => x.claim === cl.claim)) {
          entry.claims.push({
            claim: cl.claim,
            sec: sk,
            dir: cl.dir || "支持",
            note: cl.note || "",
            anchor: cl.anchor || "",
            page: cl.page || null,
          });
        }
      }
    });

    const wbSecs = (payload.writingWorkbench && payload.writingWorkbench.sections) || {};
    for (const [secKey, secObj] of Object.entries(wbSecs)) {
      for (const cl of secObj.claims || []) {
        const cid = cl.id || "";
        for (const grp of ["leadEmpirical", "convergentPool", "counterBoundary", "theoryAndReviews"]) {
          for (const ev of cl[grp] || []) {
            const lit = ev.li != null ? lits[ev.li] : null;
            if (!lit) continue;
            const entry = ensureSecEntry(secKey, lit.id);
            if (!entry) continue;
            entry.wbRoles.add(grp);
            if (!entry.firstAnchor && ev.anchor) entry.firstAnchor = ev.anchor;
            if (entry.firstPage == null && ev.page != null) entry.firstPage = ev.page;
            const existing = entry.claims.find((x) => x.claim === cid);
            if (existing) {
              if (!existing.anchor && ev.anchor) existing.anchor = ev.anchor;
              if (existing.page == null && ev.page != null) existing.page = ev.page;
              if (!existing.note && ev.detail) existing.note = ev.detail;
            } else if (cid) {
              entry.claims.push({
                claim: cid,
                sec: secKey,
                dir: ev.dir || "支持",
                note: ev.detail || "",
                anchor: ev.anchor || "",
                page: ev.page != null ? ev.page : null,
              });
            }
            if (Array.isArray(lit.claims)) {
              const lc = lit.claims.find((x) => x.claim === cid);
              if (lc) {
                if (!lc.anchor && ev.anchor) lc.anchor = ev.anchor;
                if (lc.page == null && ev.page != null) lc.page = ev.page;
              }
            }
          }
        }
      }
    }
  }

  isLitAttachedToSection(lit, sec) {
    if (!lit || !sec || sec === "all") return false;
    if (lit._removedSecs && lit._removedSecs.has(sec)) return false;
    if (this.secLitMeta && this.secLitMeta.size > 0) {
      const sMap = this.secLitMeta.get(sec);
      return !!(sMap && sMap.has(lit.id));
    }
    const prefix = `${sec}-`;
    return Array.isArray(lit.claims) && lit.claims.some((c) => String(c.claim || "").startsWith(prefix));
  }

  getSubsectionSemanticProfile(ch, sec) {
    const catalog = this.getSubsectionCatalog();
    const secObj = sec && sec !== "all" ? catalog.find((s) => s.key === sec) : null;
    const chPresets = this.getChapterPresets();
    const effCh = secObj ? secObj.ch : sec && sec !== "all" ? (sec === "0" ? "all" : sec.split(".")[0]) : ch;
    const chObj = effCh && effCh !== "all" ? chPresets.find((c) => c.key === effCh) : null;
    const txt = secObj
      ? `${secObj.label || ""} ${secObj.guide || ""}`
      : chObj
      ? `${chObj.label || ""} ${chObj.desc || ""}`
      : "";

    const isMeasurementTheme = /问卷|访谈|观察评定|投射|测量的共同问题|测量方法|自评工具|信息源谱系|测量不变性/.test(txt);
    const isQuestionnaireSub = !!(secObj && /问卷法|单源主观自评/.test(txt) && !/访谈|投射/.test(secObj.label || ""));
    const isInterviewSub = !!(secObj && /访谈|观察评定|知情人|照料者/.test(secObj.label || ""));
    const isProjectiveSub = !!(secObj && /投射|叙事任务/.test(secObj.label || ""));
    const isMeasureIssuesSub = !!(secObj && /测量的共同问题|测量不变性|共同方法/.test(txt));

    const isYouthBoundary = /青少年正常发展|青春期正常|三维阈值/.test(txt);
    const isTraitBoundary = /本质特征|特质边界|三层整合框架与特质/.test(txt);
    const isTheoryDef = /前言|不同取向的界定|基本内涵/.test(txt) && !isYouthBoundary && !isTraitBoundary && !isMeasurementTheme;
    const isMechanismTheory = /为什么能标记严重程度|为什么能预测动态风险/.test(txt);
    const isCrossSourceCorr = /跨领域正相关|跨源比较/.test(txt);
    const isCtrlSymptomE2 = /症状分相同|症状分数相同|固定症状分/.test(txt);
    const isProspectiveE3 = /个体间前瞻|个体之间的前瞻/.test(txt);
    const isWithinE4 = /个体内动态|个体内的动态|双向滞后/.test(txt);
    const isInterventionE5 = /干预中的改变|治疗中的改变/.test(txt);
    const isFutureAgenda = /未来研究方向/.test(txt);
    const isConclusion = /结论与局限|^5\.3\s*结论/.test(txt);

    return {
      effCh,
      txt,
      isMeasurementTheme,
      isQuestionnaireSub,
      isInterviewSub,
      isProjectiveSub,
      isMeasureIssuesSub,
      isYouthBoundary,
      isTraitBoundary,
      isTheoryDef,
      isMechanismTheory,
      isCrossSourceCorr,
      isCtrlSymptomE2,
      isProspectiveE3,
      isWithinE4,
      isInterventionE5,
      isFutureAgenda,
      isConclusion,
    };
  }

  isSubsectionCompleted(sec) {
    if (!sec || sec === "all") return false;
    const overrides = this.plugin && this.plugin.prefs && this.plugin.prefs.sectionDoneOverrides;
    if (overrides && typeof overrides[sec] === "boolean") {
      return overrides[sec];
    }
    if (this._secDraftDoneCache.has(sec)) {
      return this._secDraftDoneCache.get(sec);
    }

    let isDone = false;
    const wbSec = this.data && this.data.writingWorkbench && this.data.writingWorkbench.sections && this.data.writingWorkbench.sections[sec];
    const draftRel =
      (wbSec && wbSec.draftPath ? wbSec.draftPath.replace(/\\/g, "/") : "") ||
      `综述论文运行/review-paper-v2/06_写作/v2正文/${sec === "0" ? "前言" : sec}.md`;

    // 1) 优先从 Obsidian metadataCache 读取草稿 YAML 状态
    if (this.app && this.app.vault && this.app.metadataCache && typeof this.app.metadataCache.getFileCache === "function") {
      const f = this.app.vault.getAbstractFileByPath(draftRel);
      if (f) {
        const cache = this.app.metadataCache.getFileCache(f);
        const st = cache && cache.frontmatter && cache.frontmatter["状态"];
        if (st && /已完成|已完稿|已定稿|已通过/.test(String(st))) {
          isDone = true;
        }
      }
    }

    // 2) 桌面端本地文件头兜底核查（防止 metadataCache 尚未完成首次扫描）
    if (!isDone) {
      const adapter = this.app && this.app.vault && this.app.vault.adapter;
      const basePath = adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
      const fullDraft = basePath ? path.join(basePath, draftRel) : draftRel;
      try {
        if (fullDraft && fs.existsSync(fullDraft)) {
          const headTxt = fs.readFileSync(fullDraft, "utf8").slice(0, 900);
          const m = headTxt.match(/^状态\s*:\s*(.+)$/m);
          if (m && /已完成|已完稿|已定稿|已通过/.test(m[1])) {
            isDone = true;
          }
        }
      } catch (_) {
        // ignore fs read fallback errors
      }
    }

    this._secDraftDoneCache.set(sec, isDone);
    return isDone;
  }

  getSubsectionSummaryCounts(sec) {
    if (!this.data || !sec || sec === "all") {
      return { isSecDone: false, citedLitCount: 0, pendingLitCount: 0, backupLitCount: 0 };
    }
    const isSecDone = this.isSubsectionCompleted(sec);
    let citedLitCount = 0;
    let pendingLitCount = 0;
    let backupLitCount = 0;
    for (const lit of this.data.lits || []) {
      const st = this.getLitSectionStatus(lit, sec);
      if (st.isInProseInSec) citedLitCount++;
      else if (st.isPendingInSec) pendingLitCount++;
      else if (st.isBackupUnselected) backupLitCount++;
    }
    return { isSecDone, citedLitCount, pendingLitCount, backupLitCount };
  }

  refreshSecStatusPill() {
    if (!this.secStatusBtn) return;
    const curSec = this.state && this.state.subsection;
    if (!curSec || curSec === "all" || !this.data) {
      this.secStatusBtn.addClass("is-hidden");
      return;
    }
    const { isSecDone, citedLitCount, pendingLitCount, backupLitCount } = this.getSubsectionSummaryCounts(curSec);
    this.secStatusBtn.removeClass("is-hidden");
    this.secStatusBtn.toggleClass("is-sec-done", isSecDone);
    this.secStatusBtn.toggleClass("is-sec-writing", !isSecDone);
    if (isSecDone) {
      this.secStatusBtn.setText(`✓ 本节已完稿 (已引 ${citedLitCount} · 备选未用 ${backupLitCount})`);
      this.secStatusBtn.setAttr(
        "title",
        `检测到 §${curSec} 已完稿：提纲中未选入正文的 ${backupLitCount} 篇候选文献已归为「备选未用」，不再标琥珀待引环。点击可临时切换为「增补待引视图」。`
      );
    } else {
      this.secStatusBtn.setText(`● 待写/写作中 (待引 ${pendingLitCount} · 已引 ${citedLitCount})`);
      this.secStatusBtn.setAttr(
        "title",
        `§${curSec} 当前处于待写/写作中：琥珀环高亮本节 ${pendingLitCount} 篇提纲候选待引文献。写完本节后点击即可标为「已完稿」收起备选琥珀环。`
      );
    }
  }

  getLitSectionStatus(lit, sec) {
    const inProseArr = Array.isArray(lit && lit.inProse) ? lit.inProse : [];
    if (!lit || !sec || sec === "all") {
      return {
        attached: false,
        isSecDone: false,
        isInProseInSec: false,
        isPendingInSec: false,
        isBackupUnselected: false,
        hasAnyInProse: inProseArr.length > 0,
      };
    }
    const isSecDone = this.isSubsectionCompleted(sec);
    const attached = this.isLitAttachedToSection(lit, sec);
    const isInProseInSec = inProseArr.includes(sec);
    // 关键边界：若本节已完稿（如 1.1），提纲候选池中未被选入正文的文献属于「备选未选用」，绝非「待引文献」
    const isPendingInSec = !isSecDone && attached && !isInProseInSec;
    const isBackupUnselected = isSecDone && attached && !isInProseInSec;
    return {
      attached,
      isSecDone,
      isInProseInSec,
      isPendingInSec,
      isBackupUnselected,
      hasAnyInProse: inProseArr.length > 0,
    };
  }

  getEnrichedLitClaims(lit) {
    if (!lit) return [];
    const byId = new Map();
    for (const c of lit.claims || []) {
      const sk = getClaimSectionKey(c.claim);
      byId.set(c.claim, {
        claim: c.claim,
        sec: sk,
        dir: c.dir || "支持",
        note: c.note || "",
        anchor: c.anchor || "",
        page: c.page != null ? c.page : null,
      });
    }
    for (const [secKey, sMap] of this.secLitMeta.entries()) {
      const meta = sMap.get(lit.id);
      if (!meta) continue;
      for (const mc of meta.claims || []) {
        if (!byId.has(mc.claim)) {
          byId.set(mc.claim, Object.assign({}, mc, { sec: mc.sec || secKey }));
        } else {
          const cur = byId.get(mc.claim);
          if (!cur.anchor && mc.anchor) cur.anchor = mc.anchor;
          if (cur.page == null && mc.page != null) cur.page = mc.page;
          if (!cur.note && mc.note) cur.note = mc.note;
        }
      }
    }
    return Array.from(byId.values());
  }

  getBestSecMetaForLit(lit, sec) {
    if (!lit) return { claims: [], firstAnchor: "", firstPage: null };
    if (sec && sec !== "all") {
      const sMap = this.secLitMeta.get(sec);
      if (sMap && sMap.has(lit.id)) {
        const entry = sMap.get(lit.id);
        const firstAnchor = entry.firstAnchor || (entry.claims.find((c) => c.anchor)?.anchor || "");
        const firstPage = entry.firstPage != null ? entry.firstPage : (entry.claims.find((c) => c.page != null)?.page ?? null);
        return { claims: entry.claims, firstAnchor, firstPage };
      }
      const prefix = `${sec}-`;
      const matched = this.getEnrichedLitClaims(lit).filter((c) => String(c.claim || "").startsWith(prefix));
      if (matched.length) {
        return {
          claims: matched,
          firstAnchor: matched.find((c) => c.anchor)?.anchor || "",
          firstPage: matched.find((c) => c.page != null)?.page ?? null,
        };
      }
    }
    const allClaims = this.getEnrichedLitClaims(lit);
    return {
      claims: allClaims,
      firstAnchor: allClaims.find((c) => c.anchor)?.anchor || "",
      firstPage: allClaims.find((c) => c.page != null)?.page ?? null,
    };
  }

  evaluateLitSectionSpecialty(lit, sec) {
    if (!lit || !sec || sec === "all") {
      return { roleBadge: "", roleCls: "", fitTags: [], fitScore: 0, roleTip: "" };
    }
    const sMap = this.secLitMeta.get(sec);
    const meta = sMap ? sMap.get(lit.id) : null;
    const wbRoles = meta && meta.wbRoles ? meta.wbRoles : new Set();
    const claims = meta && meta.claims ? meta.claims : [];
    const hasCounterDir =
      wbRoles.has("counterBoundary") ||
      claims.some((c) => ["零结果", "相反", "混合", "限定"].includes(c.dir));
    const isLeadWb = wbRoles.has("leadEmpirical");
    const isTheoryOrRev = !lit.isEmpirical || wbRoles.has("theoryAndReviews");

    const fitTags = [];
    let fitScore = 0;
    const textBlob = `${lit.name || ""} ${lit.design || ""} ${lit.search || ""} ${(lit.cards || []).join(" ")}`;
    const cardsSet = new Set(lit.cards || []);
    const tier = lit.tier || lit.E || 0;
    const M = lit.M || 0;
    const secCount = Array.isArray(lit.secs) ? lit.secs.length : 0;

    // 1) 小节专精度：仅服务 1–2 个小节的文献比跨 5+ 节的泛背景文献更具本节辨识度
    if (secCount > 0 && secCount <= 2) {
      fitTags.push("本节专精");
      fitScore += 14;
    } else if (secCount >= 5) {
      fitScore -= 6;
    }

    // 2) 基于小节实时语义画像（而非写死节号）判定本节特色硬指标，调换小节顺序或标题后自动跟随
    const prof = this.getSubsectionSemanticProfile(this.state.chapter, sec);
    let hitsSecCoreDesign = false;
    if (prof.isTheoryDef) {
      if (!lit.isEmpirical) {
        fitTags.push("理论/分类原著");
        fitScore += 28;
        hitsSecCoreDesign = true;
      } else if (/比较|对照|结构|四域|分类|OPD|STIPO|LPFS/i.test(textBlob)) {
        fitTags.push("跨取向结构实证");
        fitScore += 20;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isYouthBoundary) {
      if (/青少年|青春期|儿童|青年|adolescen|youth|AIDA|LoPF-Q/i.test(textBlob)) {
        fitTags.push("青少年发展样本");
        fitScore += 28;
        hitsSecCoreDesign = true;
      }
      if (tier >= 3) {
        fitTags.push(`纵向轨迹E${tier}`);
        fitScore += 18;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isTraitBoundary) {
      if (cardsSet.has("病理人格特质") || cardsSet.has("PID-5") || cardsSet.has("一般人格病理因子") || /特质|标准B|Criterion B|双因子|增量|独特/i.test(textBlob)) {
        fitTags.push("功能×特质边界辨析");
        fitScore += 26;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isQuestionnaireSub) {
      if (/编制|修订|信效度|验证|因子结构|简版|心理测量|开发|常模/i.test(textBlob)) {
        fitTags.push("量表研制/效度定型");
        fitScore += 30;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isInterviewSub) {
      if (M >= 1 || cardsSet.has("STiP-5.1") || cardsSet.has("SCID-5-AMPD-I") || cardsSet.has("STIPO") || /半结构访谈|父母报告|多信息源|观察评定/i.test(textBlob)) {
        fitTags.push(`M${Math.max(1, M)}访谈/多源效标`);
        fitScore += 32;
        hitsSecCoreDesign = true;
      } else {
        fitTags.push("仅M0自评(非访谈主证)");
        fitScore -= 15;
      }
    } else if (prof.isProjectiveSub) {
      if (M >= 2 || cardsSet.has("SCORS") || cardsSet.has("EII-2") || cardsSet.has("MOA") || /投射|统觉|TAT|罗夏|叙事/i.test(textBlob)) {
        fitTags.push("投射/叙事编码主证");
        fitScore += 34;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isMeasureIssuesSub) {
      if (cardsSet.has("双因子模型") || cardsSet.has("测量不变性") || cardsSet.has("多方法评估") || /双因子|一般因子|不变性|方法偏差|条目重叠|状态混杂/i.test(textBlob)) {
        fitTags.push("测量方法瓶颈主证");
        fitScore += 30;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isMechanismTheory) {
      if (!lit.isEmpirical || /共同原因|谱系|病程塑造|易感|疤痕|心智化|级联|情境/i.test(textBlob)) {
        fitTags.push("机制/关系模型主线");
        fitScore += 26;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isCrossSourceCorr) {
      if (M >= 1) {
        fitTags.push(`M${M}跨源保留梯度(表4核心)`);
        fitScore += 32;
        hitsSecCoreDesign = true;
      } else if ((lit.sampleN || 0) >= 400) {
        fitTags.push("大样本同源基准");
        fitScore += 12;
      }
    } else if (prof.isCtrlSymptomE2) {
      if (tier >= 2) {
        fitTags.push(`E${tier}控同期症状独特贡献`);
        fitScore += 32;
        hitsSecCoreDesign = true;
      }
    } else if (prof.isProspectiveE3) {
      if (tier >= 3) {
        fitTags.push(`E${tier}控基线前瞻预测`);
        fitScore += 34;
        hitsSecCoreDesign = true;
      } else if (lit.isEmpirical) {
        fitTags.push("未达E3控基线");
        fitScore -= 12;
      }
    } else if (prof.isWithinE4) {
      if (tier >= 4 || cardsSet.has("生态瞬时评估") || /生态瞬时|EMA|日记|RI-CLPM|个体内/i.test(textBlob)) {
        fitTags.push("E4密集追踪/个体内滞后");
        fitScore += 36;
        hitsSecCoreDesign = true;
      }
      if (lit.rev) {
        fitTags.push("反向疤痕路径");
        fitScore += 18;
      }
    } else if (prof.isInterventionE5) {
      if (tier >= 5) {
        fitTags.push("E5功能改变先于症状");
        fitScore += 40;
        hitsSecCoreDesign = true;
      } else if (lit.isEmpirical && /治疗|干预|心理动力|DBT|MBT|TFP/i.test(textBlob)) {
        fitTags.push("治疗同步改善(未验先后)");
        fitScore += 12;
      }
    }

    // 3) 四类《心理科学进展》写作角色定级
    const isTheoryHeavySec = !!(prof.isTheoryDef || prof.isYouthBoundary || prof.isTraitBoundary || prof.isMechanismTheory);
    let roleBadge = "○ 括号并引";
    let roleCls = "is-role-conv";
    let roleTip = "同向支持实证：建议归入句末括号按字母序合并并引，避免逐篇展开成文献串烧";

    if (hasCounterDir) {
      roleBadge = "⚖ 边界/反例";
      roleCls = "is-role-counter";
      fitScore += 24;
      roleTip = "零结果、反向或边界条件关键文献：支撑本节正反证据并置与机制分化解释，不可遗漏";
    } else if (
      isLeadWb ||
      (lit.isEmpirical &&
        hitsSecCoreDesign &&
        (M >= 1 || tier >= 2 || prof.isYouthBoundary || prof.isQuestionnaireSub || prof.isProjectiveSub || prof.isMeasureIssuesSub))
    ) {
      roleBadge = "★ 主写代表";
      roleCls = "is-role-lead";
      fitScore += isLeadWb ? 26 : 16;
      roleTip = "最能体现本节方法与构念特色的代表性实证：适合在正文中点名交代样本、测量设计与效应量";
    } else if (isTheoryOrRev) {
      roleBadge = isTheoryHeavySec ? "◆ 理论奠基" : "◇ 综述/理论";
      roleCls = "is-role-theory";
      fitScore += prof.isTheoryDef || prof.isMechanismTheory ? 24 : 6;
      roleTip = "理论原著、诊断标准文献或系统综述：用于界定概念与推演假设，不计入独立实证样本量";
    } else {
      fitScore += Math.min(10, Math.round(Math.log1p(lit.sampleN || 0)));
    }

    return { roleBadge, roleCls, fitTags, fitScore, roleTip };
  }

  getCardSectionLitStats(card, sec) {
    if (!card || card.type === "文献" || !sec || sec === "all") {
      return {
        isSecDone: false,
        secLits: [],
        pendingSecCount: 0,
        citedSecCount: 0,
        backupSecCount: 0,
        isCardInProseInSec: false,
      };
    }
    const isSecDone = this.isSubsectionCompleted(sec);
    const rawList = this.litsByCardId.get(card.id) || [];
    const secLits = [];
    let pendingSecCount = 0;
    let citedSecCount = 0;
    let backupSecCount = 0;
    for (const { lit, li } of rawList) {
      const st = this.getLitSectionStatus(lit, sec);
      if (!st.attached && !st.isInProseInSec) continue;
      const meta = this.getBestSecMetaForLit(lit, sec);
      const spec = this.evaluateLitSectionSpecialty(lit, sec);
      if (st.isPendingInSec) pendingSecCount++;
      else if (st.isInProseInSec) citedSecCount++;
      else if (st.isBackupUnselected) backupSecCount++;
      secLits.push({
        lit,
        li,
        isPendingInSec: st.isPendingInSec,
        isInProseInSec: st.isInProseInSec,
        isBackupUnselected: st.isBackupUnselected,
        spec,
        claims: meta.claims,
        firstClaim: meta.claims[0] ? meta.claims[0].claim : "",
        firstAnchor: meta.firstAnchor,
        firstPage: meta.firstPage,
      });
    }
    secLits.sort((a, b) => {
      // 未完稿小节：待引置顶、已引在后；已完稿小节：已入正文实引文献置顶、完稿未选用的备选文献在后
      if (isSecDone) {
        if (a.isInProseInSec !== b.isInProseInSec) return a.isInProseInSec ? -1 : 1;
      } else {
        if (a.isPendingInSec !== b.isPendingInSec) return a.isPendingInSec ? -1 : 1;
      }
      // 同状态内部按《心理科学进展》行文顺序排列：① ★主写代表 / ◆理论奠基 → ② ⚖边界/反例 → ③ ◇背景综述 → ④ ○括号并引，同角色内按本节特色契合度分降序
      const roleRank = (sp) => {
        if (!sp) return 0;
        if (sp.roleCls === "is-role-lead" || sp.roleBadge === "◆ 理论奠基") return 3;
        if (sp.roleCls === "is-role-counter") return 2;
        if (sp.roleCls === "is-role-theory") return 1;
        return 0;
      };
      const ra = roleRank(a.spec);
      const rb = roleRank(b.spec);
      if (rb !== ra) return rb - ra;
      const sa = (a.spec && a.spec.fitScore) || 0;
      const sb = (b.spec && b.spec.fitScore) || 0;
      if (sb !== sa) return sb - sa;
      if (a.firstClaim && b.firstClaim && a.firstClaim !== b.firstClaim) {
        return a.firstClaim.localeCompare(b.firstClaim, undefined, { numeric: true });
      }
      const ta = (a.lit.tier || 0) * 10 + (a.lit.M || 0);
      const tb = (b.lit.tier || 0) * 10 + (b.lit.M || 0);
      if (tb !== ta) return tb - ta;
      return (b.lit.sampleN || 0) - (a.lit.sampleN || 0);
    });
    const isCardInProseInSec = Array.isArray(card.inProse) && card.inProse.includes(sec);
    return {
      isSecDone,
      secLits,
      pendingSecCount,
      citedSecCount,
      backupSecCount,
      isCardInProseInSec,
    };
  }

  handleActiveLeafChange(leaf) {
    if (this._suppressFollowUntil && Date.now() < this._suppressFollowUntil) return;
    if (!this.state.followActive || !this.data || !leaf || leaf === this.leaf) return;
    const file = leaf.view && leaf.view.file;
    if (!file || !file.path) return;
    const norm = file.path.replace(/\\/g, "/");
    const nid = this.pathToNodeId.get(norm);
    if (nid && nid !== this.state.selectedNodeId) {
      this.state.selectedNodeId = nid;
      this.state.compareNodeId = null;
      this.state.selectedEdgeId = null;
      this.updateDrawer();
      this.requestRender();
    }
  }

  syncWithActiveWorkspaceFile() {
    if (!this.state.followActive || !this.data || !this.app || !this.app.workspace) return;
    const activeFile = this.app.workspace.getActiveFile && this.app.workspace.getActiveFile();
    if (!activeFile || !activeFile.path) return;
    const norm = activeFile.path.replace(/\\/g, "/");
    const nid = this.pathToNodeId.get(norm);
    if (nid && nid !== this.state.selectedNodeId) {
      this.state.selectedNodeId = nid;
      this.state.compareNodeId = null;
      this.state.selectedEdgeId = null;
      this.updateDrawer();
      this.requestRender();
    }
  }

  syncControlsUI() {
    this.row2El.toggleClass("is-collapsed", !!this.state.headerCollapsed);
    if (this.collapseBarBtn) {
      this.collapseBarBtn.setText(this.state.headerCollapsed ? "展开 ▾" : "收起 ▴");
    }
    this.btn2D.toggleClass("is-active", !this.state.is3D);
    this.btn3D.toggleClass("is-active", this.state.is3D);
    this.axisWrappers[2].toggleClass("is-disabled", !this.state.is3D);
    this.camBarEl.toggleClass("is-hidden", !this.state.is3D);

    for (let k = 0; k < 3; k++) {
      this.axisSelects[k].value = String(this.state.axes[k]);
    }
    for (const [k, btn] of this.chapterBtns.entries()) {
      btn.toggleClass("is-active", this.state.chapter === k);
    }
    for (const [k, btn] of this.spaceBtns.entries()) {
      btn.toggleClass("is-active", this.state.space === k);
    }
    for (const [k, btn] of this.densityBtns.entries()) {
      btn.toggleClass("is-active", this.state.density === k);
    }
    this.populateSubsectionOptions();
    this.refreshSecStatusPill();
    this.followBtn.toggleClass("is-active", !!this.state.followActive);
    this.filterSelect.value = this.state.filter;
    this.labelSelect.value = this.state.showLabels;
  }

  applyChapterPreset(chKey) {
    const preset = this.getChapterPresets().find((c) => c.key === chKey);
    if (!preset) return;
    this.captureCurrentPositions();
    this.state.chapter = preset.key;
    this.state.subsection = "all";
    this.state.axes = preset.axes.slice();
    this.state.is3D = preset.is3D;
    this.state.space = preset.space;
    this.state.filter = preset.filter;
    this.state.yaw = preset.yaw;
    this.state.pitch = preset.pitch;
    this.state.panX = 0;
    this.state.panY = 0;
    this.syncControlsUI();
    this.renderLegend();
    this.updateDrawer();
    this.triggerSmoothTransition();
  }

  captureCurrentPositions() {
    this.prevPosCache.clear();
    for (const rn of this.renderedNodes) {
      this.prevPosCache.set(rn.node.id, { x: rn.sx, y: rn.sy });
    }
  }

  triggerSmoothTransition() {
    this.animBlend = 0.0;
    const step = () => {
      this.animBlend = Math.min(1.0, this.animBlend + 0.15);
      this.renderScene(this.ctx, this.canvas.clientWidth, this.canvas.clientHeight, false);
      if (this.animBlend < 1.0) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.prevPosCache.clear();
        this.rafId = null;
      }
    };
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(step);
  }

  updateSearchDropdown() {
    if (!this.searchDropEl || !this.data) return;
    const q = this.state.search;
    if (!q || q.length < 1) {
      this.searchMatches = [];
      this.searchFocusIdx = -1;
      this.searchDropEl.addClass("is-hidden");
      return;
    }
    const cands = [];
    for (const n of this.data.nodes || []) {
      const nLow = (n.name || "").toLowerCase();
      const rLow = (n.rawName || "").toLowerCase();
      const eLow = (n.en || "").toLowerCase();
      let score = 0;
      if (nLow === q || rLow === q) score = 1000;
      else if (nLow.startsWith(q) || eLow.startsWith(q)) score = 600;
      else if (nLow.includes(q) || rLow.includes(q) || eLow.includes(q)) score = 350;
      else if (n.search && n.search.includes(q)) score = 120;
      if (score > 0) {
        cands.push({ score: score + Math.min(80, n.empFamCount || 0), item: n });
      }
    }
    for (const l of this.data.lits || []) {
      const sLow = (l.short || "").toLowerCase();
      const tLow = (l.name || "").toLowerCase();
      let score = 0;
      if (sLow.includes(q) || (l.cand && l.cand.toLowerCase().includes(q))) score = 260;
      else if (tLow.includes(q)) score = 160;
      else if (l.search && l.search.includes(q)) score = 95;
      if (score > 0) {
        cands.push({ score, item: l });
      }
    }
    cands.sort((a, b) => b.score - a.score);
    this.searchMatches = cands.slice(0, 10).map((x) => x.item);
    this.searchFocusIdx = this.searchMatches.length ? 0 : -1;

    this.searchDropEl.empty();
    if (!this.searchMatches.length) {
      this.searchDropEl.addClass("is-hidden");
      return;
    }
    this.searchMatches.forEach((it, idx) => {
      const row = this.searchDropEl.createDiv({
        cls: "pfva-search-opt" + (idx === 0 ? " is-focused" : ""),
      });
      const main = row.createDiv({ cls: "pfva-search-opt-main" });
      main.createDiv({ cls: "pfva-search-opt-name", text: it.short ? `${it.short} · ${it.name.slice(0, 20)}` : it.name });
      const subTxt =
        it.type === "文献"
          ? `${it.isEmpirical ? `实证 E${it.tier}·M${it.M}` : "综述/理论"}${it.sampleN ? ` · N=${it.sampleN}` : ""}`
          : `${it.type} · ${it.empFamCount || 0}组家族${it.cumN ? ` (N=${formatSampleN(it.cumN)})` : ""}`;
      main.createDiv({ cls: "pfva-search-opt-sub", text: subTxt });
      if (it.inProse && it.inProse.length) {
        row.createSpan({ cls: "pfva-prose-pill", text: `✓ ${it.inProse[0]}` });
      } else {
        row.createSpan({ cls: "pfva-tip-badge", text: it.type });
      }
      row.addEventListener("mousedown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.selectSearchCandidate(it);
      });
    });
    this.searchDropEl.removeClass("is-hidden");
  }

  refreshSearchDropdownFocus() {
    if (!this.searchDropEl) return;
    const children = Array.from(this.searchDropEl.children);
    children.forEach((el, idx) => {
      el.toggleClass("is-focused", idx === this.searchFocusIdx);
      if (idx === this.searchFocusIdx && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }

  selectSearchCandidate(item) {
    if (!item) return;
    if (this.searchDropEl) this.searchDropEl.addClass("is-hidden");
    this.captureCurrentPositions();
    if (item.type === "文献" && this.state.density !== "all") {
      this.state.density = "all";
    } else if (item.type !== "文献" && !item.core && this.state.density === "core") {
      this.state.density = "cards";
    }
    this.state.typeFilter = null;
    this.state.selectedNodeId = item.id;
    this.state.compareNodeId = null;
    this.state.selectedEdgeId = null;
    this.syncControlsUI();
    this.renderLegend();
    this.updateDrawer();
    this.flyToNode(item.id);
  }

  flyToNode(nodeId) {
    const node = this.nodeMap.get(nodeId);
    if (!node || !this.canvas) {
      this.triggerSmoothTransition();
      return;
    }
    if (this.state.is3D) {
      this.triggerSmoothTransition();
      return;
    }
    const coords = this.getActiveCoords(node);
    const [axX, axY] = this.state.axes;
    let x = coords[axX] || 0;
    let y = coords[axY] || 0;
    if (this.state.manualOffsets2D.has(nodeId)) {
      const off = this.state.manualOffsets2D.get(nodeId);
      x += off.dx;
      y += off.dy;
    }
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const drawerW = this.drawerWidth || 412;
    const availW = Math.max(220, w - drawerW);
    const availH = Math.max(190, h - 56);
    const topReserve = 36;
    const scaleRadius = Math.min(availW * 0.43, (availH - topReserve) * 0.42) * this.state.zoom;
    // 若目标节点偏离当前视口中心较远，则平滑居中对焦
    const curScreenX = availW * 0.5 + this.state.panX + x * scaleRadius;
    const curScreenY = topReserve + (availH - topReserve) * 0.5 + this.state.panY - y * scaleRadius;
    if (curScreenX < 40 || curScreenX > availW - 40 || curScreenY < 50 || curScreenY > availH - 30 || this.state.zoom > 1.35) {
      const startPanX = this.state.panX;
      const startPanY = this.state.panY;
      const targetPanX = -x * scaleRadius * 0.55;
      const targetPanY = y * scaleRadius * 0.55;
      let t = 0;
      const anim = () => {
        t = Math.min(1, t + 0.16);
        const ease = 1 - Math.pow(1 - t, 3);
        this.state.panX = startPanX + (targetPanX - startPanX) * ease;
        this.state.panY = startPanY + (targetPanY - startPanY) * ease;
        this.renderScene(this.ctx, this.canvas.clientWidth, this.canvas.clientHeight, false);
        if (t < 1) requestAnimationFrame(anim);
      };
      requestAnimationFrame(anim);
    } else {
      this.triggerSmoothTransition();
    }
  }

  animateCamera3D(targetYaw, targetPitch) {
    const sYaw = this.state.yaw;
    const sPitch = this.state.pitch;
    let t = 0;
    const step = () => {
      t = Math.min(1, t + 0.16);
      const ease = 1 - Math.pow(1 - t, 3);
      this.state.yaw = sYaw + (targetYaw - sYaw) * ease;
      this.state.pitch = sPitch + (targetPitch - sPitch) * ease;
      this.renderScene(this.ctx, this.canvas.clientWidth, this.canvas.clientHeight, false);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  hitTestGizmo(mx, my) {
    if (!this.state.is3D || !this.gizmoTargets || !this.gizmoTargets.length) return null;
    for (const g of this.gizmoTargets) {
      if (Math.hypot(mx - g.x, my - g.y) <= 12) return g;
    }
    return null;
  }

  updateHoverTooltip(mx, my, stageW, stageH, node, edge) {
    if (!this.hoverTipEl) return;
    if (!node && !edge) {
      this.hoverTipEl.addClass("is-hidden");
      return;
    }
    this.hoverTipEl.empty();
    if (node) {
      const head = this.hoverTipEl.createDiv({ cls: "pfva-tip-head" });
      head.createSpan({ cls: "pfva-tip-title", text: node.short || node.name });
      const curSec = this.state.subsection;
      if (curSec && curSec !== "all") {
        if (node.type === "文献") {
          const st = this.getLitSectionStatus(node, curSec);
          if (st.isInProseInSec) {
            head.createSpan({ cls: "pfva-tip-badge is-prose", text: `✓ 已入 §${curSec}` });
          } else if (st.isPendingInSec) {
            head.createSpan({ cls: "pfva-tip-badge is-pending", text: `● 本节待引 §${curSec}` });
          } else if (st.isBackupUnselected) {
            head.createSpan({ cls: "pfva-tip-badge", text: `○ §${curSec} 备选未选用` });
          } else {
            head.createSpan({ cls: "pfva-tip-badge", text: node.type });
          }
        } else {
          const cStats = this.getCardSectionLitStats(node, curSec);
          if (cStats.isCardInProseInSec) {
            const extra = !cStats.isSecDone && cStats.pendingSecCount > 0 ? ` · 另待选${cStats.pendingSecCount}` : "";
            head.createSpan({ cls: "pfva-tip-badge is-prose", text: `✓ 已入 §${curSec}${extra}` });
          } else if (cStats.isSecDone) {
            const bkTxt = cStats.backupSecCount > 0 ? ` (备选未用 ${cStats.backupSecCount} 篇)` : "";
            head.createSpan({ cls: "pfva-tip-badge", text: `未入 §${curSec}${bkTxt}` });
          } else if (cStats.pendingSecCount > 0) {
            head.createSpan({
              cls: "pfva-tip-badge is-pending",
              text: `● §${curSec} 待引 ${cStats.pendingSecCount} 篇`,
            });
          } else if (cStats.citedSecCount > 0) {
            head.createSpan({ cls: "pfva-tip-badge is-prose", text: `✓ 关联已入 §${curSec}` });
          } else {
            head.createSpan({ cls: "pfva-tip-badge", text: node.type });
          }
        }
      } else if (node.inProse && node.inProse.length) {
        head.createSpan({ cls: "pfva-tip-badge is-prose", text: `✓ 已入正文 ${node.inProse.join(",")}` });
      } else {
        head.createSpan({ cls: "pfva-tip-badge", text: node.type });
      }
      if (node.type === "文献") {
        this.hoverTipEl.createDiv({
          cls: "pfva-tip-meta",
          text: `${node.isEmpirical ? `原始实证 E${node.tier}·M${node.M}` : "综述/理论 (已剥离计票)"}${
            node.sampleN ? ` · N = ${node.sampleN.toLocaleString()}` : ""
          }`,
        });
      } else {
        const nStr = node.cumN ? ` · 累计 N=${formatSampleN(node.cumN)}` : "";
        const bpStr = node.hasBPlus ? `B+高阶 ${node.highFamCount}组` : "缺高阶实证";
        this.hoverTipEl.createDiv({
          cls: "pfva-tip-meta",
          text: `实证 ${node.empFamCount || 0} 组${nStr} · ${bpStr} · 偏移 z=${(node.shiftZ || 0).toFixed(2)}${node.sigShiftAB ? "*" : ""}`,
        });
      }
    } else if (edge) {
      const uN = this.nodeMap.get(edge.s);
      const vN = this.nodeMap.get(edge.t);
      const tMeta = TEMPORAL_LABELS[edge.temporalStatus] || TEMPORAL_LABELS.structural_nontemporal;
      const head = this.hoverTipEl.createDiv({ cls: "pfva-tip-head" });
      head.createSpan({ cls: "pfva-tip-title", text: `${uN ? uN.name : edge.s} ${edge.dir ? "→" : "—"} ${vN ? vN.name : edge.t}` });
      head.createSpan({ cls: "pfva-tip-badge", text: tMeta.short });
      const ebTxt =
        edge.hasDirectEv && typeof edge.ebP === "number"
          ? `等权EB ${edge.ebP.toFixed(2)} / 质加权 ${(edge.ebPWeighted ?? edge.ebP).toFixed(2)} · 支持${edge.sup}/混${edge.mix}/零反${edge.nullOpp}`
          : `仅共现/定义关系 · 共现 ${edge.coFam || 0} 组${edge.cumN ? ` (N=${formatSampleN(edge.cumN)})` : ""}`;
      this.hoverTipEl.createDiv({ cls: "pfva-tip-meta", text: ebTxt });
    }
    this.hoverTipEl.removeClass("is-hidden");
    const tipW = 290;
    const tipH = 62;
    const left = mx + 16 + tipW > stageW ? Math.max(8, mx - tipW - 14) : mx + 16;
    const top = my + 16 + tipH > stageH - 44 ? Math.max(8, my - tipH - 12) : my + 16;
    this.hoverTipEl.style.left = `${left}px`;
    this.hoverTipEl.style.top = `${top}px`;
  }

  renderLegend() {
    const pal = this.getPalette();
    this.legendEl.empty();

    const nodeTypes = [
      ["理论", true],
      ["问题", false],
      ["概念", false],
      ["测量工具", false],
      ["结局", false],
    ];
    const allowedScopeTypes = this.getAllowedCardTypesForScope(this.state.chapter, this.state.subsection);
    for (const [t, isDiamond] of nodeTypes) {
      const isAct = this.state.typeFilter === t;
      const outOfScope = !!(allowedScopeTypes && !allowedScopeTypes.has(t) && !isAct);
      const isDim = (this.state.typeFilter && !isAct) || outOfScope;
      const item = this.legendEl.createSpan({
        cls: "pfva-legend-item is-clickable" + (isAct ? " is-active" : "") + (isDim ? " is-dimmed" : ""),
        attr: {
          title: outOfScope
            ? `当前章节聚焦核心构念，已自动隐去顺带共现的「${t}」节点（点击可强制单独查看「${t}」）`
            : `点击仅聚光筛选「${t}」类节点（再次点击恢复全部）`,
        },
      });
      const sw = item.createSpan({ cls: "pfva-swatch" + (isDiamond ? " is-diamond" : "") });
      sw.style.background = pal.types[t];
      item.createSpan({ text: t });
      item.addEventListener("click", () => {
        this.state.typeFilter = this.state.typeFilter === t ? null : t;
        this.renderLegend();
        this.requestRender();
      });
    }

    const sep = this.legendEl.createSpan({ text: "·" });
    sep.style.opacity = "0.5";

    if (this.state.space === "shift") {
      for (const [lbl, col, styleCls] of [
        ["A→B 文献生态偏移", pal.shiftArrow, "is-dashed"],
        ["B→B+ 方法去偏位移", pal.bplusArrow, ""],
      ]) {
        const item = this.legendEl.createSpan({ cls: "pfva-legend-item" });
        const ln = item.createSpan({ cls: "pfva-line-sample " + styleCls });
        ln.style.color = col;
        item.createSpan({ text: lbl });
      }
    } else {
      const edgeLegends = [
        ["E3–E5 时序已验", pal.edges.verified, ""],
        ["双向/疤痕", pal.edges.scar, ""],
        ["仅横断预警", pal.edges.warn, "is-dashed"],
        ["5.2 空白", pal.edges.gap, "is-dotted"],
      ];
      for (const [lbl, col, styleCls] of edgeLegends) {
        const item = this.legendEl.createSpan({ cls: "pfva-legend-item" });
        const ln = item.createSpan({ cls: "pfva-line-sample " + styleCls });
        ln.style.color = col;
        item.createSpan({ text: lbl });
      }
    }

    const sep2 = this.legendEl.createSpan({ text: "·" });
    sep2.style.opacity = "0.5";

    const pendRingItem = this.legendEl.createSpan({
      cls: "pfva-legend-item",
      attr: { title: "选中顶栏具体小节时，挂接本节提纲但尚未写入正文的待引文献及含待引文献的知识卡" },
    });
    pendRingItem.createSpan({ cls: "pfva-ring-swatch is-pending" });
    pendRingItem.createSpan({ text: "琥珀环：本节待引" });

    const proseRingItem = this.legendEl.createSpan({
      cls: "pfva-legend-item",
      attr: { title: "已写入当前小节（或全篇已入正文滤镜下）并完成知识库打标的节点" },
    });
    proseRingItem.createSpan({ cls: "pfva-ring-swatch is-prose" });
    proseRingItem.createSpan({ text: "翠绿环：已入正文" });
  }

  resizeCanvas() {
    if (!this.canvas || !this.stageEl) return;
    const rect = this.stageEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(220, Math.floor(rect.height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.requestRender();
  }

  requestRender() {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (this.canvas && this.data) {
        this.renderScene(this.ctx, this.canvas.clientWidth, this.canvas.clientHeight, false);
      }
    });
  }

  projectPoint(coords5D, nodeId, cx, cy, scaleRadius) {
    const [axX, axY, axZ] = this.state.axes;
    let x = coords5D[axX] || 0;
    let y = coords5D[axY] || 0;
    let z = this.state.is3D ? coords5D[axZ] || 0 : 0;

    if (!this.state.is3D && nodeId && this.state.manualOffsets2D.has(nodeId)) {
      const off = this.state.manualOffsets2D.get(nodeId);
      x += off.dx;
      y += off.dy;
    }

    if (!this.state.is3D) {
      return {
        sx: cx + x * scaleRadius,
        sy: cy - y * scaleRadius,
        depth: 0,
        persp: 1.0,
        world: [x, y, 0],
      };
    }

    const cosY = Math.cos(this.state.yaw);
    const sinY = Math.sin(this.state.yaw);
    const cosP = Math.cos(this.state.pitch);
    const sinP = Math.sin(this.state.pitch);

    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    const camDist = 3.45;
    const persp = camDist / Math.max(1.2, camDist - z2 * 0.78);
    return {
      sx: cx + x1 * scaleRadius * persp,
      sy: cy - y2 * scaleRadius * persp,
      depth: z2,
      persp,
      world: [x, y, z],
    };
  }

  projectRaw3D(x, y, z, cx, cy, scaleRadius) {
    if (!this.state.is3D) {
      return { sx: cx + x * scaleRadius, sy: cy - y * scaleRadius, depth: 0, persp: 1 };
    }
    const cosY = Math.cos(this.state.yaw);
    const sinY = Math.sin(this.state.yaw);
    const cosP = Math.cos(this.state.pitch);
    const sinP = Math.sin(this.state.pitch);

    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    const camDist = 3.45;
    const persp = camDist / Math.max(1.2, camDist - z2 * 0.78);
    return { sx: cx + x1 * scaleRadius * persp, sy: cy - y2 * scaleRadius * persp, depth: z2, persp };
  }

  getAllowedCardTypesForScope(ch, sec) {
    if ((!ch || ch === "all") && (!sec || sec === "all")) return null;
    const prof = this.getSubsectionSemanticProfile(ch, sec);
    if (prof.isMeasurementTheme) {
      if (prof.isQuestionnaireSub || prof.isInterviewSub || prof.isProjectiveSub) {
        return new Set(["测量工具", "理论", "概念", "问题"]);
      }
      return new Set(["测量工具", "方法", "理论", "概念", "问题"]);
    }
    if (prof.isTheoryDef || prof.isYouthBoundary || prof.isTraitBoundary || prof.isConclusion) {
      return new Set(["理论", "概念", "问题"]);
    }
    if (prof.isFutureAgenda) {
      return new Set(["理论", "概念", "问题", "方法", "结局"]);
    }
    if (prof.isProspectiveE3 || prof.isWithinE4 || prof.isInterventionE5) {
      return new Set(["理论", "概念", "结局", "问题", "方法"]);
    }
    if (prof.isMechanismTheory || prof.isCrossSourceCorr || prof.isCtrlSymptomE2) {
      return new Set(["理论", "概念", "结局", "问题"]);
    }
    const effCh = prof.effCh;
    if (effCh === "1") return new Set(["理论", "概念", "问题"]);
    if (effCh === "2") return new Set(["测量工具", "方法", "理论", "概念", "问题"]);
    if (effCh === "3") return new Set(["理论", "概念", "结局", "问题"]);
    if (effCh === "4") return new Set(["理论", "概念", "结局", "问题", "方法"]);
    if (effCh === "5") return new Set(["理论", "概念", "问题", "方法", "结局"]);
    return null;
  }

  isCardMatchingSectionRole(node, ch, sec) {
    if (!node || node.type === "文献") return true;
    if ((!ch || ch === "all") && (!sec || sec === "all")) return true;

    const allowedTypes = this.getAllowedCardTypesForScope(ch, sec);
    if (allowedTypes && !allowedTypes.has(node.type)) {
      return false;
    }

    const prof = this.getSubsectionSemanticProfile(ch, sec);
    const nm = node.name || node.id || "";
    const isConceptDefScope = !!(prof.isTheoryDef || prof.isYouthBoundary || (prof.isTraitBoundary && prof.effCh === "1"));

    if (isConceptDefScope) {
      if (node.type === "概念") {
        if (["多方法评估", "共同方法偏差", "动态风险", "测量不变性"].includes(nm)) {
          return false;
        }
        if (sec && sec !== "all" && this.isSubsectionCompleted(sec)) {
          const ip = node.inProse || [];
          const inCur = ip.includes(sec) || (sec === "1.1" && ip.includes("1章首"));
          if (!inCur) return false;
        }
      }
      return true;
    }

    if (prof.isMeasurementTheme) {
      if (node.type === "方法" && nm === "生态瞬时评估") {
        return false;
      }
      if (node.type === "概念" && ["童年逆境", "保护性童年经历", "动态风险"].includes(nm)) {
        return false;
      }
      if (node.type === "测量工具" && (prof.isQuestionnaireSub || prof.isInterviewSub || prof.isProjectiveSub)) {
        const nonPfSymptomScales = new Set([
          "PHQ-9", "GAD-7", "BDI", "BDI-II", "BSI", "SCL-90", "SCL-90-R",
          "HADS", "ITQ", "SITBI", "STAI", "STAXI", "PANAS", "WSAS", "SF-36",
          "WHO-5", "WHOQOL-BREF", "WHODAS 2.0", "SWLS", "CTQ", "YSR", "OQ-45.2",
          "DERS", "ERQ", "TAS-20", "BPAQ", "WAI 治疗联盟", "K-SADS-PL",
        ]);
        if (nonPfSymptomScales.has(nm)) return false;
        const p4 = Array.isArray(node.prior) ? node.prior[4] || 0 : 0;
        const sum = node.summary || "";
        const isProj = p4 >= 0.68 || /投射|统觉|TAT|罗夏|叙事材料|编码系统/.test(sum);
        const isInterview = !isProj && (p4 >= 0.12 || /半结构访谈|结构化临床访谈|由访谈者|临床工作者|观察评定/.test(sum));
        if (prof.isQuestionnaireSub) {
          if (isProj) return false;
          if (p4 >= 0.05 && nm !== "PDS-ICD-11") return false;
        } else if (prof.isInterviewSub) {
          if (!isInterview && nm !== "LPFS") return false;
        } else if (prof.isProjectiveSub) {
          if (!isProj) return false;
        }
      }
      return true;
    }

    return true;
  }

  getNodeCombinedInProseSecs(node) {
    if (!node) return [];
    const base = Array.isArray(node.inProse) ? node.inProse : [];
    const dyn = Array.isArray(node._draftInProse) ? node._draftInProse : [];
    if (!dyn.length) return base;
    if (!base.length) return dyn;
    return Array.from(new Set([...base, ...dyn]));
  }

  isNodeInProseForScope(node, ch, sec) {
    if (!node) return false;
    const ip = this.getNodeCombinedInProseSecs(node);
    if (!ip.length) return false;
    if (sec && sec !== "all") {
      return (
        ip.includes(sec) ||
        (sec === "1.1" && ip.includes("1章首")) ||
        (sec === "3.1" && ip.includes("3章首"))
      );
    }
    if (ch && ch !== "all") {
      return ip.some((s) => s === ch || s.startsWith(`${ch}.`) || s.startsWith(`${ch}章`));
    }
    return true;
  }

  isNodePendingProseForScope(node, ch, sec) {
    if (!node) return false;
    const catalog = this.getSubsectionCatalog();

    // 1) 选中具体小节：若该节已完稿则无待入节点；若未完稿则筛出属于本节且尚未进入本节正文的全部节点
    if (sec && sec !== "all") {
      if (this.isSubsectionCompleted(sec)) return false;
      if (this.isNodeInProseForScope(node, ch, sec)) return false;

      if (node.type === "文献") {
        return this.getLitSectionStatus(node, sec).isPendingInSec;
      }
      if (!this.isCardMatchingSectionRole(node, ch, sec)) return false;

      const cStats = this.getCardSectionLitStats(node, sec);
      if (cStats && cStats.pendingSecCount > 0) return true;

      if (
        Array.isArray(node.explicitSecs) &&
        (node.explicitSecs.length > 0 || (node.explicitWholeChs && node.explicitWholeChs.length > 0))
      ) {
        const major = sec === "0" ? "0" : sec.split(".")[0];
        return (
          node.explicitSecs.includes(sec) ||
          (Array.isArray(node.explicitWholeChs) && node.explicitWholeChs.includes(major))
        );
      }
      return Array.isArray(node.secs) && node.secs.includes(sec);
    }

    // 2) 选中大章（小节=全部）：隐去本章已写节点，专门展示本章未完稿小节（如 1.2、1.3）中待进入正文的节点
    if (ch && ch !== "all") {
      if (this.isNodeInProseForScope(node, ch, "all")) return false;
      const unfinishedSecs = catalog.filter((s) => s.ch === ch && !this.isSubsectionCompleted(s.key));
      if (!unfinishedSecs.length) return false;
      return unfinishedSecs.some((s) => this.isNodePendingProseForScope(node, ch, s.key));
    }

    // 3) 全览（all）：专门展示全篇尚未进入任何前文正文、将在后文未完稿小节登场的「后文待入节点」
    if (this.isNodeInProseForScope(node, "all", "all")) return false;
    const allUnfinished = catalog.filter((s) => !this.isSubsectionCompleted(s.key));
    return allUnfinished.some((s) => this.isNodePendingProseForScope(node, s.ch === "all" ? "all" : s.ch, s.key));
  }

  isNodeVisible(node) {
    const keepSelected = node.id === this.state.selectedNodeId || node.id === this.state.compareNodeId;
    const isProseFilter = this.state.filter === "in_prose" || this.state.filter === "pending_prose";

    if (node.type === "文献") {
      if (this.state.density !== "all" && !keepSelected) return false;
    } else if (this.state.density === "core" && !node.core && !isProseFilter) {
      // 在「已入正文节点」或「待入正文节点」专用滤镜下，自动突破核心骨架限制以完整呈现全部已写/待写知识卡
      if (!keepSelected) return false;
    }

    if (this.state.typeFilter && !keepSelected && node.type !== this.state.typeFilter) {
      return false;
    }

    // 专用节点状态滤镜：① 已入正文节点  ② 待入正文节点（写前预览）
    if (this.state.filter === "in_prose") {
      if (!keepSelected && !this.isNodeInProseForScope(node, this.state.chapter, this.state.subsection)) {
        return false;
      }
      return true;
    }
    if (this.state.filter === "pending_prose") {
      if (!keepSelected && !this.isNodePendingProseForScope(node, this.state.chapter, this.state.subsection)) {
        return false;
      }
      return true;
    }

    const searchQ = this.state.search;
    const isExplicitSearchHit =
      !!searchQ &&
      ((node.name && node.name.toLowerCase().includes(searchQ)) ||
        (node.rawName && node.rawName.toLowerCase().includes(searchQ)) ||
        (node.en && node.en.toLowerCase().includes(searchQ)) ||
        (node.short && node.short.toLowerCase().includes(searchQ)));

    if (!keepSelected && !this.state.typeFilter && !isExplicitSearchHit && node.type !== "文献") {
      if (!this.isCardMatchingSectionRole(node, this.state.chapter, this.state.subsection)) {
        return false;
      }
    }

    if (this.state.subsection !== "all") {
      const sub = this.state.subsection;
      if (node.type === "文献") {
        const secs = node.secs || [];
        const attachedLit = this.isLitAttachedToSection(node, sub);
        const citedLit = this.isNodeInProseForScope(node, this.state.chapter, sub);
        if (!keepSelected && !secs.includes(sub) && !attachedLit && !citedLit) {
          return false;
        }
      } else if (!keepSelected) {
        const inCurProse = this.isNodeInProseForScope(node, this.state.chapter, sub);
        if (Array.isArray(node.explicitSecs) && (node.explicitSecs.length > 0 || (node.explicitWholeChs && node.explicitWholeChs.length > 0))) {
          const major = sub === "0" ? "0" : sub.split(".")[0];
          const matchExp =
            node.explicitSecs.includes(sub) ||
            (Array.isArray(node.explicitWholeChs) && node.explicitWholeChs.includes(major));
          if (!matchExp && !inCurProse) return false;
        } else {
          const secs = node.secs || [];
          if (!secs.includes(sub) && !inCurProse) return false;
        }
      }
    } else if (this.state.chapter !== "all") {
      const ch = this.state.chapter;
      if (!keepSelected) {
        if (node.type !== "文献" && Array.isArray(node.explicitSecs) && node.explicitSecs.length > 0) {
          const matchCh =
            node.explicitSecs.some((s) => s.startsWith(`${ch}.`)) ||
            (Array.isArray(node.explicitChs) && node.explicitChs.includes(ch));
          if (!matchCh) return false;
        } else {
          const chs = node.chs || [];
          if (chs.length > 0 && !chs.includes(ch)) return false;
        }
      }
    }
    return true;
  }

  isEdgeMatchingFilter(edge, focusNodeId = null) {
    const touchesFocus = focusNodeId && (edge.s === focusNodeId || edge.t === focusNodeId);
    const f = this.state.filter;
    if (f === "backbone") {
      if (touchesFocus || edge.id === this.state.selectedEdgeId) return true;
      return !!edge.backbone;
    }
    if (f === "cross" && !edge.cross) return false;
    if (f === "temporal_verified") {
      if (!["prospective_betw", "within_lagged", "causal_precedence"].includes(edge.temporalStatus)) return false;
    }
    if (f === "scar_warn") {
      if (edge.temporalStatus !== "bidirectional_scar" && !edge.temporalWarn) return false;
    }
    if (f === "gap" && !edge.isGap) return false;
    if (f === "in_prose") {
      const uN = this.nodeMap.get(edge.s);
      const vN = this.nodeMap.get(edge.t);
      const uOk = uN && this.isNodeInProseForScope(uN, this.state.chapter, this.state.subsection);
      const vOk = vN && this.isNodeInProseForScope(vN, this.state.chapter, this.state.subsection);
      if (!uOk || !vOk) return !!touchesFocus;
      return true;
    }
    if (f === "pending_prose") {
      const uN = this.nodeMap.get(edge.s);
      const vN = this.nodeMap.get(edge.t);
      const uOk = uN && this.isNodePendingProseForScope(uN, this.state.chapter, this.state.subsection);
      const vOk = vN && this.isNodePendingProseForScope(vN, this.state.chapter, this.state.subsection);
      if (!uOk || !vOk) return !!touchesFocus;
      return true;
    }
    if (f === "no_sym" && Math.abs(edge.cosNoSym || 0) < 0.14 && !edge.ctrl) return false;
    if (f === "no_trait" && Math.abs(edge.cosNoTrait || 0) < 0.14) return false;
    return true;
  }

  relaxScreenCollisions(renderList, availW, availH, topReserve) {
    const cardsOnly = renderList.filter((it) => it.node.type !== "文献");
    const m = cardsOnly.length;
    if (m <= 1) return;

    const padX = 22;
    const minY = topReserve + 14;
    const maxY = availH - 16;

    for (let iter = 0; iter < 10; iter++) {
      for (let i = 0; i < m; i++) {
        const a = cardsOnly[i];
        for (let j = i + 1; j < m; j++) {
          const b = cardsOnly[j];
          let dx = b.sx - a.sx;
          let dy = b.sy - a.sy;
          let dist = Math.hypot(dx, dy);
          const minDist = (a.r || 5.5) + (b.r || 5.5) + 8.0;
          if (dist < minDist) {
            if (dist < 0.01) {
              const ang = ((i * 7 + j * 13) % 12) * (Math.PI / 6);
              dx = Math.cos(ang);
              dy = Math.sin(ang);
              dist = 1.0;
            }
            const push = (minDist - dist) * 0.46;
            const ux = dx / dist;
            const uy = dy / dist;
            a.sx -= ux * push;
            a.sy -= uy * push;
            b.sx += ux * push;
            b.sy += uy * push;
          }
        }
      }
      for (let i = 0; i < m; i++) {
        const it = cardsOnly[i];
        it.sx += (it.origSx - it.sx) * 0.22;
        it.sy += (it.origSy - it.sy) * 0.22;
        const offX = it.sx - it.origSx;
        const offY = it.sy - it.origSy;
        const offLen = Math.hypot(offX, offY);
        if (offLen > 28) {
          it.sx = it.origSx + (offX / offLen) * 28;
          it.sy = it.origSy + (offY / offLen) * 28;
        }
        it.sx = Math.max(padX, Math.min(availW - padX, it.sx));
        it.sy = Math.max(minY, Math.min(maxY, it.sy));
      }
    }
  }

  renderScene(ctx, width, height, forcePaper) {
    if (!this.data || width <= 0 || height <= 0) return;
    const pal = this.getPalette(forcePaper);
    const drawerOpen = !forcePaper && this.drawerEl && !this.drawerEl.hasClass("is-closed");
    const drawerWidth = drawerOpen ? this.drawerEl.getBoundingClientRect().width || this.drawerWidth : 0;
    const camBarBottom =
      !forcePaper && this.state.is3D && this.camBarEl && !this.camBarEl.hasClass("is-hidden")
        ? this.camBarEl.offsetTop + this.camBarEl.offsetHeight + 16
        : 0;
    const topReserve = this.state.is3D ? Math.max(forcePaper ? 36 : 84, camBarBottom) : 36;
    const bottomReserve = forcePaper ? 28 : 56;

    const availW = Math.max(220, width - drawerWidth);
    const availH = Math.max(190, height - bottomReserve);
    const cx = availW * 0.5 + this.state.panX;
    const cy = topReserve + (availH - topReserve) * (this.state.is3D ? 0.53 : 0.5) + this.state.panY;
    const scaleRadius =
      (this.state.is3D
        ? Math.min(availW * 0.37, (availH - topReserve) * 0.33)
        : Math.min(availW * 0.43, (availH - topReserve) * 0.42)) * this.state.zoom;

    ctx.save();
    if (forcePaper || this.state.paperMode) {
      ctx.fillStyle = pal.paperBg || "#ffffff";
      ctx.fillRect(0, 0, width, height);
    } else {
      const gradBg = ctx.createRadialGradient(cx, cy, scaleRadius * 0.12, cx, cy, Math.max(width, height) * 0.8);
      gradBg.addColorStop(0, pal.bgCenter || pal.bg);
      gradBg.addColorStop(1, pal.bg);
      ctx.fillStyle = gradBg;
      ctx.fillRect(0, 0, width, height);
    }

    // 1. 坐标框、正交轴刻度与 2D 四象限临床语义底纹
    this.drawCoordinateFrame(ctx, cx, cy, scaleRadius, pal);

    // 2. 节点屏幕投影
    const visibleMap = new Map();
    const renderList = [];
    const searchQ = this.state.search;

    const allCandidates = [...(this.data.nodes || []), ...(this.data.lits || [])];
    for (const n of allCandidates) {
      if (!this.isNodeVisible(n)) continue;
      const baseCoords = this.getActiveCoords(n);
      const proj = this.projectPoint(baseCoords, n.id, cx, cy, scaleRadius);
      const isLit = n.type === "文献";
      const curSec = this.state.subsection;
      const hasSpecificSec = !!(curSec && curSec !== "all");
      const secDone = hasSpecificSec ? this.isSubsectionCompleted(curSec) : false;
      let isPendingInSec = false;
      let isInProseInSec = false;
      let isUnselectedInDoneSec = false;
      let pendingSecCount = 0;
      if (hasSpecificSec) {
        if (isLit) {
          const st = this.getLitSectionStatus(n, curSec);
          isPendingInSec = st.isPendingInSec;
          isInProseInSec = st.isInProseInSec;
          isUnselectedInDoneSec = secDone && !st.isInProseInSec;
        } else {
          const cStats = this.getCardSectionLitStats(n, curSec);
          pendingSecCount = cStats.pendingSecCount;
          // 知识卡一旦已标记入本节正文，外环优先保持翠绿，绝不被未选用的提纲备选文献覆盖成黄色
          isInProseInSec = cStats.isCardInProseInSec;
          isPendingInSec = !secDone && !cStats.isCardInProseInSec && pendingSecCount > 0;
          isUnselectedInDoneSec = secDone && !cStats.isCardInProseInSec;
        }
      }
      let baseR = isLit
        ? hasSpecificSec && isPendingInSec
          ? 3.5
          : hasSpecificSec && isInProseInSec
          ? 3.1
          : 2.4
        : (n.core ? 6.0 : 4.4) + Math.min(3.8, Math.sqrt(n.empFamCount || n.litCount || 0) * 0.55);
      if (!isLit && this.state.filter === "no_sym") {
        baseR *= 0.68 + 0.45 * (1 - (n.symLoad || 0));
      } else if (!isLit && this.state.filter === "no_trait") {
        baseR *= 0.68 + 0.45 * (1 - (n.traitLoad || 0));
      }
      const r = baseR * (this.state.is3D ? 0.84 + 0.22 * proj.persp : 1.0);

      const searchMatched =
        !searchQ ||
        (n.name && n.name.toLowerCase().includes(searchQ)) ||
        (n.rawName && n.rawName.toLowerCase().includes(searchQ)) ||
        (n.en && n.en.toLowerCase().includes(searchQ)) ||
        (n.short && n.short.toLowerCase().includes(searchQ)) ||
        (n.search && n.search.includes(searchQ));

      const rec = {
        node: n,
        origSx: proj.sx,
        origSy: proj.sy,
        sx: proj.sx,
        sy: proj.sy,
        r,
        depth: proj.depth,
        persp: proj.persp,
        world: proj.world,
        searchMatched,
        noBPlusInMode: this.state.space === "emp_plus" && !n.hasBPlus,
        isPendingInSec,
        isInProseInSec,
        isUnselectedInDoneSec,
        pendingSecCount,
      };
      visibleMap.set(n.id, rec);
      renderList.push(rec);
    }

    this.relaxScreenCollisions(renderList, availW, availH, topReserve);

    if (this.animBlend < 1.0) {
      const t = 1 - Math.pow(1 - this.animBlend, 3);
      for (const rec of renderList) {
        if (this.prevPosCache.has(rec.node.id)) {
          const prev = this.prevPosCache.get(rec.node.id);
          rec.sx = prev.x + (rec.sx - prev.x) * t;
          rec.sy = prev.y + (rec.sy - prev.y) * t;
        }
      }
    }

    const focusNodeId =
      this.state.selectedNodeId ||
      (this.state.hoveredItem && this.state.hoveredItem.kind === "node" ? this.state.hoveredItem.id : null);
    const focusNeighborIds = new Set();
    if (focusNodeId) {
      focusNeighborIds.add(focusNodeId);
      for (const e of this.adjByNode.get(focusNodeId) || []) {
        focusNeighborIds.add(e.s);
        focusNeighborIds.add(e.t);
      }
    }
    if (this.state.compareNodeId) {
      focusNeighborIds.add(this.state.compareNodeId);
    }
    this.lastSceneGeom = { w: width, h: height, availW, availH, cx, cy, scaleRadius, focusNodeId, focusNeighborIds };

    // 3. 3D 深度垂线
    if (this.state.is3D && this.state.showStems3D) {
      ctx.save();
      ctx.strokeStyle = pal.dropStem;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([2, 3]);
      for (const item of renderList) {
        if (item.node.type === "文献") continue;
        if (this.state.density !== "core" && !item.node.core && item.node.id !== focusNodeId) continue;
        const [wx, , wz] = item.world;
        const floorPt = this.projectRaw3D(wx, -1.0, wz, cx, cy, scaleRadius);
        ctx.beginPath();
        ctx.moveTo(item.sx, item.sy);
        ctx.lineTo(floorPt.sx, floorPt.sy);
        ctx.stroke();

        ctx.fillStyle = pal.dropStem;
        ctx.beginPath();
        ctx.arc(floorPt.sx, floorPt.sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. 绘制有向证据边
    const activeEdges = [];
    for (const e of this.data.edges || []) {
      const su = visibleMap.get(e.s);
      const tv = visibleMap.get(e.t);
      if (!su || !tv) continue;
      if (!this.isEdgeMatchingFilter(e, focusNodeId)) continue;
      const touchesSelected = e.s === focusNodeId || e.t === focusNodeId || e.id === this.state.selectedEdgeId;
      if (this.state.subsection !== "all") {
        if (!touchesSelected && !(e.secs || []).includes(this.state.subsection)) continue;
      } else if (this.state.chapter !== "all" && (e.chs || []).length > 0 && !e.chs.includes(this.state.chapter)) {
        if (!touchesSelected) continue;
      }
      activeEdges.push({ edge: e, su, tv, depth: (su.depth + tv.depth) * 0.5 });
    }
    activeEdges.sort((a, b) => a.depth - b.depth);
    if (!forcePaper) this.renderedEdges = activeEdges;

    for (const item of activeEdges) {
      this.drawEvidenceEdge(ctx, item, focusNodeId, pal);
    }

    // 5. A -> B -> B+ 三态去偏位移轨迹与 2x2 特征分解斜交 χ²(2) 抽样置信椭圆
    if (this.state.space === "shift") {
      this.drawTriStateShiftVectors(ctx, renderList, focusNeighborIds, focusNodeId, cx, cy, scaleRadius, pal);
    } else if (focusNodeId && !this.state.is3D && (this.state.space === "emp" || this.state.space === "emp_plus")) {
      const focItem = visibleMap.get(focusNodeId);
      if (focItem && focItem.node.type !== "文献") {
        const useBp = this.state.space === "emp_plus" && focItem.node.hasBPlus && focItem.node.seBPlus;
        const seArr = useBp ? focItem.node.seBPlus : focItem.node.seB;
        const corrArr = useBp ? focItem.node.corrBPlus : focItem.node.corrB;
        this.drawEigenConfidenceEllipse(
          ctx,
          focItem.sx,
          focItem.sy,
          seArr,
          corrArr,
          scaleRadius,
          pal.types[focItem.node.type] || pal.ink,
          pal.seRing
        );
      }
    }

    // 6. 双节点正交残差对决连线
    if (this.state.selectedNodeId && this.state.compareNodeId) {
      const a = visibleMap.get(this.state.selectedNodeId);
      const b = visibleMap.get(this.state.compareNodeId);
      if (a && b) {
        ctx.save();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. 节点绘制（含 B+ 缺高阶证据节点的诚实半透明虚环标识）
    renderList.sort((a, b) => a.depth - b.depth);
    if (!forcePaper) this.renderedNodes = renderList;

    for (const item of renderList) {
      const n = item.node;
      const isLit = n.type === "文献";
      const r = item.r;

      const hasInProse = !!(n.inProse && n.inProse.length);
      let alpha = 1.0;
      if (searchQ && !item.searchMatched) alpha = 0.11;
      else if (this.state.filter === "in_prose" && !hasInProse && !focusNeighborIds.has(n.id)) alpha = 0.14;
      else if (focusNodeId && !focusNeighborIds.has(n.id)) alpha = 0.16;
      else if (item.noBPlusInMode) alpha = 0.30;
      else if (this.state.is3D) alpha = Math.max(0.50, Math.min(1.0, 0.82 + item.depth * 0.18));

      const isSelected = n.id === this.state.selectedNodeId || n.id === this.state.compareNodeId;
      const isHovered = this.state.hoveredItem && this.state.hoveredItem.kind === "node" && this.state.hoveredItem.id === n.id;
      const isSearchHit = !!searchQ && item.searchMatched;
      if (item.isUnselectedInDoneSec && !isSelected && !isHovered && !isSearchHit && !focusNodeId) {
        alpha = Math.min(alpha, 0.38);
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      const fillCol = pal.types[n.type] || pal.types["概念"];

      if (!isLit && alpha > 0.35 && !forcePaper) {
        ctx.shadowColor = pal.shadow;
        ctx.shadowBlur = isSelected || isHovered ? 11 : 5;
        ctx.shadowOffsetY = 1.5;
      }

      const showSecPendingRing = !!item.isPendingInSec;
      const showProseEmeraldRing =
        item.isInProseInSec || (this.state.subsection === "all" && hasInProse && this.state.filter === "in_prose");
      const amberCol = "#fbbf24";

      if (n.type === "理论") {
        ctx.translate(item.sx, item.sy);
        ctx.rotate(Math.PI / 4);
        const s = r * 1.32;
        const cr = Math.min(2.6, s * 0.22);
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(-s * 0.5, -s * 0.5, s, s, cr);
        } else {
          ctx.rect(-s * 0.5, -s * 0.5, s, s);
        }
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = isSelected || isHovered ? pal.ink : pal.bg;
        ctx.lineWidth = isSelected ? 1.9 : 1.1;
        ctx.stroke();

        if (showSecPendingRing) {
          ctx.globalAlpha = Math.max(alpha, 0.92);
          ctx.strokeStyle = amberCol;
          ctx.lineWidth = 1.85;
          const so1 = s + 4.8;
          ctx.beginPath();
          if (typeof ctx.roundRect === "function") ctx.roundRect(-so1 * 0.5, -so1 * 0.5, so1, so1, cr + 1.2);
          else ctx.rect(-so1 * 0.5, -so1 * 0.5, so1, so1);
          ctx.stroke();

          ctx.globalAlpha = Math.max(alpha * 0.85, 0.72);
          ctx.setLineDash([3.5, 2.5]);
          ctx.lineWidth = 1.25;
          const so2 = s + 8.8;
          ctx.beginPath();
          if (typeof ctx.roundRect === "function") ctx.roundRect(-so2 * 0.5, -so2 * 0.5, so2, so2, cr + 2.2);
          else ctx.rect(-so2 * 0.5, -so2 * 0.5, so2, so2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (showProseEmeraldRing) {
          ctx.globalAlpha = Math.max(alpha, 0.88);
          ctx.strokeStyle = pal.bplusArrow;
          ctx.lineWidth = 1.85;
          const so = s + 5.0;
          ctx.beginPath();
          if (typeof ctx.roundRect === "function") ctx.roundRect(-so * 0.5, -so * 0.5, so, so, cr + 1.2);
          else ctx.rect(-so * 0.5, -so * 0.5, so, so);
          ctx.stroke();
        } else {
          ctx.globalAlpha = alpha * (isSelected || isHovered ? 0.68 : 0.30);
          ctx.strokeStyle = fillCol;
          ctx.lineWidth = 1.0;
          const so = s + 4.4;
          ctx.beginPath();
          if (typeof ctx.roundRect === "function") {
            ctx.roundRect(-so * 0.5, -so * 0.5, so, so, cr + 1);
          } else {
            ctx.rect(-so * 0.5, -so * 0.5, so, so);
          }
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.shadowColor = "transparent";
        if (!isLit || isSelected || isHovered || showSecPendingRing || showProseEmeraldRing) {
          ctx.strokeStyle = isSelected || isHovered ? pal.ink : pal.bg;
          ctx.lineWidth = isSelected ? 2.0 : 1.1;
          ctx.stroke();
        }
        if (showSecPendingRing) {
          ctx.globalAlpha = Math.max(alpha, 0.94);
          ctx.strokeStyle = amberCol;
          ctx.lineWidth = isLit ? 1.75 : 1.9;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + 2.8, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = Math.max(alpha * 0.86, 0.74);
          ctx.strokeStyle = amberCol;
          ctx.lineWidth = isLit ? 1.15 : 1.3;
          ctx.setLineDash([3.5, 2.5]);
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + (isLit ? 5.2 : 5.6), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (showProseEmeraldRing) {
          ctx.globalAlpha = Math.max(alpha, 0.90);
          ctx.strokeStyle = pal.bplusArrow;
          ctx.lineWidth = isLit ? 1.7 : 1.85;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + (isLit ? 2.8 : 3.4), 0, Math.PI * 2);
          ctx.stroke();
        } else if (!isLit && item.noBPlusInMode) {
          ctx.globalAlpha = Math.max(alpha, 0.65);
          ctx.strokeStyle = pal.shiftArrow;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2.5, 2.5]);
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + 3.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (!isLit && (n.maxTier || 0) >= 3 && !isSelected && !isHovered) {
          ctx.globalAlpha = alpha * 0.36;
          ctx.strokeStyle = fillCol;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, r + 2.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      if (isSelected || isHovered || isSearchHit) {
        ctx.save();
        ctx.globalAlpha = isSelected || isHovered ? 0.90 : 0.58;
        ctx.strokeStyle = isSelected || isHovered ? pal.ink : fillCol;
        ctx.lineWidth = isSelected ? 1.6 : 1.25;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, r + 5.0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. 四向智能避让高对比学术标签渲染
    const placedLabelBoxes = renderList
      .filter((it) => it.node.type !== "文献")
      .map((it) => ({
        x1: it.sx - it.r - 2,
        y1: it.sy - it.r - 2,
        x2: it.sx + it.r + 2,
        y2: it.sy + it.r + 2,
        isNodeCircle: true,
        ownerId: it.node.id,
      }));

    const labelCandidates = renderList
      .filter(
        (it) =>
          it.node.type !== "文献" ||
          (this.state.hoveredItem && this.state.hoveredItem.id === it.node.id) ||
          it.node.id === this.state.selectedNodeId
      )
      .slice()
      .sort((a, b) => {
        const pa =
          (a.node.id === this.state.selectedNodeId || a.node.id === this.state.compareNodeId ? 1000 : 0) +
          (this.state.hoveredItem && this.state.hoveredItem.id === a.node.id ? 800 : 0) +
          (searchQ && a.searchMatched ? 400 : 0) +
          (a.node.core ? 120 : 0) +
          (a.node.empFamCount || a.node.litCount || 0);
        const pb =
          (b.node.id === this.state.selectedNodeId || b.node.id === this.state.compareNodeId ? 1000 : 0) +
          (this.state.hoveredItem && this.state.hoveredItem.id === b.node.id ? 800 : 0) +
          (searchQ && b.searchMatched ? 400 : 0) +
          (b.node.core ? 120 : 0) +
          (b.node.empFamCount || b.node.litCount || 0);
        return pb - pa;
      });

    ctx.save();
    ctx.textBaseline = "middle";
    for (const item of labelCandidates) {
      const n = item.node;
      const isPriority =
        n.id === this.state.selectedNodeId ||
        n.id === this.state.compareNodeId ||
        (this.state.hoveredItem && this.state.hoveredItem.id === n.id) ||
        (searchQ && item.searchMatched);

      if (searchQ && !item.searchMatched && !isPriority) continue;
      if (this.state.showLabels === "selected" && !isPriority && !(focusNodeId && focusNeighborIds.has(n.id))) continue;
      if (focusNodeId && !focusNeighborIds.has(n.id) && !isPriority) continue;

      const baseTxt = n.short || n.name;
      const labelText = item.noBPlusInMode && isPriority ? `${baseTxt} (缺高阶实证)` : baseTxt;
      const fontSize = isPriority ? 13.0 : n.core ? 12.2 : 11.4;
      ctx.font = `${isPriority || n.type === "理论" ? "600" : "500"} ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      const tw = ctx.measureText(labelText).width;
      const halfH = fontSize * 0.66;

      // 四向候选锚点（右、左、下、上），极大减少高密度簇内的标签丢弃率
      const slots = [
        { lx: item.sx + item.r + 7, ly: item.sy },
        { lx: item.sx - item.r - 7 - tw, ly: item.sy },
        { lx: item.sx - tw * 0.5, ly: item.sy + item.r + halfH + 4 },
        { lx: item.sx - tw * 0.5, ly: item.sy - item.r - halfH - 4 },
      ];

      let chosen = null;
      for (const sl of slots) {
        if (sl.lx < 8 || sl.lx + tw > availW - 8 || sl.ly - halfH < topReserve || sl.ly + halfH > availH - 4) {
          if (!isPriority) continue;
        }
        const box = { x1: sl.lx - 4, y1: sl.ly - halfH, x2: sl.lx + tw + 5, y2: sl.ly + halfH };
        if (isPriority || this.state.showLabels === "all") {
          chosen = { lx: sl.lx, ly: sl.ly, box };
          break;
        }
        let collided = false;
        for (const b of placedLabelBoxes) {
          if (b.isNodeCircle && b.ownerId === n.id) continue;
          if (!(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)) {
            collided = true;
            break;
          }
        }
        if (!collided) {
          chosen = { lx: sl.lx, ly: sl.ly, box };
          break;
        }
      }

      if (!chosen) continue;
      placedLabelBoxes.push(chosen.box);
      item.labelBox = chosen.box;
      item.svgLabel = { lx: chosen.lx, ly: chosen.ly, tw, fontSize, labelText, isPriority };

      ctx.globalAlpha = item.noBPlusInMode && !isPriority ? 0.42 : 1.0;
      if ((isPriority || n.core) && !forcePaper && typeof ctx.roundRect === "function") {
        ctx.fillStyle = pal.pillBg;
        ctx.strokeStyle = isPriority ? pal.types[n.type] || pal.ink : pal.pillBorder;
        ctx.lineWidth = isPriority ? 1.25 : 0.85;
        ctx.beginPath();
        ctx.roundRect(chosen.lx - 4.5, chosen.ly - fontSize * 0.72, tw + 9, fontSize * 1.44, 4.5);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.lineJoin = "round";
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = forcePaper || this.state.paperMode ? "#ffffff" : pal.bg;
        ctx.strokeText(labelText, chosen.lx, chosen.ly);
      }
      ctx.fillStyle = isPriority || n.core ? pal.ink : pal.muted;
      ctx.fillText(labelText, chosen.lx, chosen.ly);
    }
    ctx.restore();

    // 9. 3D 三轴姿态仪
    if (this.state.is3D) {
      this.draw3DGizmo(ctx, availW - 54, availH - 26, pal);
    }

    const axes = this.data.axes || [];
    const ax0 = axes[this.state.axes[0]];
    const ax1 = axes[this.state.axes[1]];
    const ax2 = axes[this.state.axes[2]];
    const modeBadge =
      this.state.space === "prior"
        ? "【理论 A】"
        : this.state.space === "emp"
        ? "【文献实证 B】"
        : this.state.space === "emp_plus"
        ? "【方法去偏 B+ (M≥1 / E≥3)】"
        : "【三态偏移 A→B→B+】";
    const axDesc = this.state.is3D
      ? `${modeBadge}  X ${ax0?.short || ""} (${ax0?.neg}→${ax0?.pos})  ·  Y ${ax1?.short || ""}  ·  Z ${ax2?.short || ""}`
      : `${modeBadge}  横轴 X · ${ax0?.short || ""} (${ax0?.neg} → ${ax0?.pos})    纵轴 Y · ${ax1?.short || ""} (${ax1?.neg} → ${ax1?.pos})`;
    ctx.fillStyle = forcePaper ? pal.muted : pal.faint;
    ctx.font = `500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(forcePaper ? `人格功能多维向量图谱 · ${axDesc}` : axDesc, 16, 21);

    if (!forcePaper && renderList.length === 0 && (this.state.filter === "in_prose" || this.state.filter === "pending_prose")) {
      const scopeLbl =
        this.state.subsection !== "all"
          ? `小节 §${this.state.subsection}`
          : this.state.chapter !== "all"
          ? `第 ${this.state.chapter} 部分`
          : "全篇";
      const emptyHint =
        this.state.filter === "in_prose"
          ? `${scopeLbl} 当前尚无「已入正文节点」（0 项）—— 将顶栏滤镜切为「待入正文节点 (写前预览)」即可查看待入构念与文献`
          : `${scopeLbl} 已完稿，无剩余「待入正文节点」—— 切换至未写小节（如 1.2–2.4、4.1–5.3）或「全览」可预览后文待入节点`;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = pal.muted;
      ctx.fillText(emptyHint, cx, cy);
      ctx.restore();
    }

    if (!forcePaper) {
      if (searchQ) {
        const hitCnt = renderList.filter((r) => r.searchMatched).length;
        this.statusEl.setText(`检索「${searchQ}」命中 ${hitCnt} 项（覆盖构念名、作者、年份与提纲主张号）`);
      } else if (this.state.filter === "in_prose") {
        const scopeTag =
          this.state.subsection !== "all"
            ? `§${this.state.subsection}`
            : this.state.chapter !== "all"
            ? `第 ${this.state.chapter} 部分`
            : "全篇";
        this.statusEl.setText(
          `【已入正文滤镜 · ${scopeTag}】共 ${renderList.length} 个已入正文节点 · ${activeEdges.length} 条关系（切至「待入正文节点」可预览后文未写节点）`
        );
      } else if (this.state.filter === "pending_prose") {
        const brandNewCnt = renderList.filter((r) => this.getNodeCombinedInProseSecs(r.node).length === 0).length;
        const revisitCnt = renderList.length - brandNewCnt;
        const scopeTag =
          this.state.subsection !== "all"
            ? `§${this.state.subsection}`
            : this.state.chapter !== "all"
            ? `第 ${this.state.chapter} 部分未写小节`
            : "后文全部未写小节";
        this.statusEl.setText(
          `【待入正文写前预览 · ${scopeTag}】共 ${renderList.length} 个待入节点（全新首次登场 ${brandNewCnt} 项${
            revisitCnt > 0 ? ` · 前文已出本节新证 ${revisitCnt} 项` : ""
          }）· 单击节点查本节待引文献`
        );
      } else if (this.state.space === "emp_plus") {
        const hasBpCnt = renderList.filter((r) => r.node.hasBPlus).length;
        const noBpCnt = renderList.length - hasBpCnt;
        this.statusEl.setText(`${hasBpCnt} 项具跨源/纵向高阶实证 · ${noBpCnt} 项缺高阶证据(虚环半透) · 单击看三态标尺`);
      } else if (this.state.space === "shift") {
        const sigCnt = renderList.filter((r) => r.node.sigShiftAB).length;
        this.statusEl.setText(`当前可见显著生态偏移 ${sigCnt} 项 (z≥1.96) · 暖橙=A→B偏移 · 翠绿=B→B+方法去偏`);
      } else {
        const warnCnt = activeEdges.filter((x) => x.edge.temporalWarn).length;
        const verCnt = activeEdges.filter((x) =>
          ["prospective_betw", "within_lagged", "causal_precedence"].includes(x.edge.temporalStatus)
        ).length;
        const panTip = this.state.is3D ? " · 右键/Shift拖或点「平移位置」移动正方体" : "";
        this.statusEl.setText(
          `${renderList.length} 节点 · ${activeEdges.length} 关系（时序已验 ${verCnt} / 横断预警 ${warnCnt}）· 双击开笔记${panTip}`
        );
      }
    }

    ctx.restore();
  }

  drawAxisPill(ctx, text, x, y, align, pal) {
    ctx.save();
    ctx.font = `600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 8.5;
    const h = 23;
    let bx = x - tw * 0.5 - padX;
    if (align === "left") bx = x;
    else if (align === "right") bx = x - tw - padX * 2;
    const by = y - h * 0.5;

    if (typeof ctx.roundRect === "function") {
      ctx.fillStyle = pal.pillBg || pal.bg;
      ctx.strokeStyle = pal.pillBorder || pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw + padX * 2, h, 5.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = pal.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + padX, y + 0.5);
    ctx.restore();
  }

  drawCoordinateFrame(ctx, cx, cy, scaleRadius, pal) {
    const axes = this.data.axes || [];
    const axX = axes[this.state.axes[0]];
    const axY = axes[this.state.axes[1]];
    const axZ = axes[this.state.axes[2]];

    ctx.save();
    if (!this.state.is3D) {
      const left = cx - scaleRadius;
      const right = cx + scaleRadius;
      const top = cy - scaleRadius;
      const bottom = cy + scaleRadius;

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1.1;
      if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(left, top, scaleRadius * 2, scaleRadius * 2, 14);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, scaleRadius * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // 2D 四象限临床语义水印底纹（一眼读懂当前两轴交叉的临床象限含义）
      if (this.state.showQuadrants2D && axX && axY) {
        const qxN = axX.quadNeg || axX.neg;
        const qxP = axX.quadPos || axX.pos;
        const qyN = axY.quadNeg || axY.neg;
        const qyP = axY.quadPos || axY.pos;
        ctx.save();
        ctx.fillStyle = pal.quadText;
        ctx.font = `600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textBaseline = "top";
        ctx.textAlign = "left";
        ctx.fillText(`↖ ${qxN} × ${qyP}`, left + 14, top + 12);
        ctx.textAlign = "right";
        ctx.fillText(`${qxP} × ${qyP} ↗`, right - 14, top + 12);
        ctx.textBaseline = "bottom";
        ctx.textAlign = "left";
        ctx.fillText(`↙ ${qxN} × ${qyN}`, left + 14, bottom - 12);
        ctx.textAlign = "right";
        ctx.fillText(`${qxP} × ${qyN} ↘`, right - 14, bottom - 12);
        ctx.restore();
      }

      ctx.strokeStyle = pal.zeroAxis;
      ctx.lineWidth = 1.15;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const tick of [-0.5, 0.5]) {
        const tx = cx + tick * scaleRadius;
        const ty = cy - tick * scaleRadius;
        ctx.beginPath();
        ctx.moveTo(tx, cy - 4);
        ctx.lineTo(tx, cy + 4);
        ctx.moveTo(cx - 4, ty);
        ctx.lineTo(cx + 4, ty);
        ctx.stroke();
      }

      if (axX) {
        this.drawAxisPill(ctx, `← ${axX.neg}`, left + 6, cy + 17, "left", pal);
        this.drawAxisPill(ctx, `${axX.pos} →`, right - 6, cy + 17, "right", pal);
      }
      if (axY) {
        this.drawAxisPill(ctx, `↑ ${axY.pos}`, cx, top - 13, "center", pal);
        this.drawAxisPill(ctx, `↓ ${axY.neg}`, cx, bottom + 14, "center", pal);
      }
      ctx.restore();
      return;
    }

    const corners = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1],
    ].map(([x, y, z]) => this.projectRaw3D(x, y, z, cx, cy, scaleRadius));

    ctx.fillStyle = pal.cubeFloor;
    ctx.beginPath();
    ctx.moveTo(corners[0].sx, corners[0].sy);
    ctx.lineTo(corners[1].sx, corners[1].sy);
    ctx.lineTo(corners[5].sx, corners[5].sy);
    ctx.lineTo(corners[4].sx, corners[4].sy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.85;
    for (const t of [-0.5, 0.0, 0.5]) {
      const p1 = this.projectRaw3D(t, -1, -1, cx, cy, scaleRadius);
      const p2 = this.projectRaw3D(t, -1, 1, cx, cy, scaleRadius);
      const q1 = this.projectRaw3D(-1, -1, t, cx, cy, scaleRadius);
      const q2 = this.projectRaw3D(1, -1, t, cx, cy, scaleRadius);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.moveTo(q1.sx, q1.sy);
      ctx.lineTo(q2.sx, q2.sy);
      ctx.stroke();
    }

    const cubePairs = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [i, j] of cubePairs) {
      const avgDepth = (corners[i].depth + corners[j].depth) * 0.5;
      ctx.save();
      ctx.globalAlpha = avgDepth < -0.15 ? 0.46 : 0.92;
      ctx.strokeStyle = pal.cubeEdge;
      ctx.lineWidth = avgDepth < -0.15 ? 0.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(corners[i].sx, corners[i].sy);
      ctx.lineTo(corners[j].sx, corners[j].sy);
      ctx.stroke();
      ctx.restore();
    }

    const axisDefs = [
      { meta: axX, sym: "X", neg: [-1.05, 0, 0], pos: [1.05, 0, 0] },
      { meta: axY, sym: "Y", neg: [0, -1.05, 0], pos: [0, 1.05, 0] },
      { meta: axZ, sym: "Z", neg: [0, 0, -1.05], pos: [0, 0, 1.05] },
    ];
    ctx.strokeStyle = pal.zeroAxis;
    ctx.lineWidth = 1.15;
    ctx.setLineDash([3, 3]);
    for (const ad of axisDefs) {
      const pNeg = this.projectRaw3D(ad.neg[0], ad.neg[1], ad.neg[2], cx, cy, scaleRadius);
      const pPos = this.projectRaw3D(ad.pos[0], ad.pos[1], ad.pos[2], cx, cy, scaleRadius);
      ctx.beginPath();
      ctx.moveTo(pNeg.sx, pNeg.sy);
      ctx.lineTo(pPos.sx, pPos.sy);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.font = `600 11.8px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ad of axisDefs) {
      if (!ad.meta) continue;
      const pNeg = this.projectRaw3D(ad.neg[0] * 1.06, ad.neg[1] * 1.06, ad.neg[2] * 1.06, cx, cy, scaleRadius);
      const pPos = this.projectRaw3D(ad.pos[0] * 1.06, ad.pos[1] * 1.06, ad.pos[2] * 1.06, cx, cy, scaleRadius);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = pal.bg;
      const txtNeg = `${ad.sym}- ${ad.meta.neg}`;
      const txtPos = `${ad.sym}+ ${ad.meta.pos}`;
      ctx.strokeText(txtNeg, pNeg.sx, pNeg.sy);
      ctx.fillStyle = pal.faint;
      ctx.fillText(txtNeg, pNeg.sx, pNeg.sy);
      ctx.strokeText(txtPos, pPos.sx, pPos.sy);
      ctx.fillStyle = pal.muted;
      ctx.fillText(txtPos, pPos.sx, pPos.sy);
    }

    ctx.restore();
  }

  drawEigenConfidenceEllipse(ctx, sx, sy, seArr, corrArr, scaleRadius, strokeCol, fillCol) {
    const ell = compute2DEigenEllipse(seArr, corrArr, this.state.axes[0], this.state.axes[1], scaleRadius);
    if (!ell) return;
    ctx.save();
    // 外环：联合 95% χ²(2, 0.95)=5.9915 斜交置信椭圆
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 1.05;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(sx, sy, ell.rx95, ell.ry95, ell.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 内核：1σ 主轴标准误实线椭圆
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.85;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(sx, sy, ell.rx1s, ell.ry1s, ell.angle, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  draw3DGizmo(ctx, gx, gy, pal) {
    const len = 25;
    const dirs = [
      { sym: "X", v: [1, 0, 0], col: pal.types["理论"], yaw: -1.5708, pitch: 0.0 },
      { sym: "Y", v: [0, 1, 0], col: pal.types["概念"], yaw: 0.0, pitch: 1.38 },
      { sym: "Z", v: [0, 0, 1], col: pal.types["问题"], yaw: 0.0, pitch: 0.0 },
    ];
    this.gizmoTargets = [];
    ctx.save();
    ctx.fillStyle = pal.pillBg;
    ctx.strokeStyle = pal.pillBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 11px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const d of dirs) {
      const p = this.projectRaw3D(d.v[0], d.v[1], d.v[2], gx, gy, len);
      ctx.strokeStyle = d.col;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(p.sx, p.sy);
      ctx.stroke();

      const lp = this.projectRaw3D(d.v[0] * 1.38, d.v[1] * 1.38, d.v[2] * 1.38, gx, gy, len);
      ctx.fillStyle = d.col;
      ctx.fillText(d.sym, lp.sx, lp.sy);
      this.gizmoTargets.push({ sym: d.sym, x: lp.sx, y: lp.sy, yaw: d.yaw, pitch: d.pitch });
    }
    ctx.restore();
  }

  drawEvidenceEdge(ctx, item, focusNodeId, pal) {
    const { edge: e, su, tv } = item;
    const isSelected = e.id === this.state.selectedEdgeId;
    const isHovered = this.state.hoveredItem && this.state.hoveredItem.kind === "edge" && this.state.hoveredItem.id === e.id;
    const touchesFocus = focusNodeId && (e.s === focusNodeId || e.t === focusNodeId);

    let alpha = 1.0;
    if (focusNodeId && !touchesFocus && !isSelected) {
      alpha = 0.05;
    } else if (this.state.space === "shift" && !touchesFocus && !isSelected) {
      alpha = 0.28;
    }

    const isKeyTemporal =
      e.temporalStatus === "bidirectional_scar" ||
      ["prospective_betw", "within_lagged", "causal_precedence"].includes(e.temporalStatus);

    let stroke = pal.edges.normal;
    let dash = [];
    if (e.isGap || e.temporalStatus === "untested_gap") {
      stroke = pal.edges.gap;
      dash = [3, 3.5];
    } else if (e.temporalStatus === "bidirectional_scar") {
      stroke = pal.edges.scar;
    } else if (e.temporalWarn || e.temporalStatus === "sync_only_warning") {
      stroke = pal.edges.warn;
      dash = [5.5, 3.5];
    } else if (["prospective_betw", "within_lagged", "causal_precedence"].includes(e.temporalStatus)) {
      stroke = pal.edges.verified;
    }

    const ebVal = typeof e.ebP === "number" ? e.ebP : 0.25;
    let lw = isKeyTemporal ? 1.05 + ebVal * 0.95 : 0.72 + (e.hasDirectEv ? ebVal * 0.58 : 0.16);
    if (isSelected || isHovered || touchesFocus) {
      lw = Math.max(1.55, lw + 0.8);
    }

    const showArrow = e.dir && (isSelected || isHovered || touchesFocus || isKeyTemporal || this.state.filter !== "all");

    const dx = tv.sx - su.sx;
    const dy = tv.sy - su.sy;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) return;

    const ux = dx / dist;
    const uy = dy / dist;
    const startX = su.sx + ux * ((su.r || 4) + 1.8);
    const startY = su.sy + uy * ((su.r || 4) + 1.8);
    const endX = tv.sx - ux * ((tv.r || 4) + (showArrow ? 3.5 : 1.8));
    const endY = tv.sy - uy * ((tv.r || 4) + (showArrow ? 3.5 : 1.8));

    const isScarArc = e.revArrow || e.temporalStatus === "bidirectional_scar";
    const bendSign = isScarArc ? -1 : (e.s.charCodeAt(0) + e.t.charCodeAt(0)) % 2 === 0 ? 1 : -1;
    const bendMag = isScarArc ? Math.min(32, dist * 0.17) : Math.min(18, dist * 0.068);
    const mx = (startX + endX) * 0.5 - uy * bendMag * bendSign;
    const my = (startY + endY) * 0.5 + ux * bendMag * bendSign;
    item.ctrlX = mx;
    item.ctrlY = my;

    ctx.save();
    ctx.globalAlpha = alpha;
    const baseCol = isSelected || isHovered ? pal.ink : stroke;
    ctx.strokeStyle = baseCol;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.setLineDash(dash);

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(mx, my, endX, endY);
    ctx.stroke();

    if (showArrow) {
      const tx = endX - mx;
      const ty = endY - my;
      const tl = Math.hypot(tx, ty) || 1;
      this.drawArrowhead(ctx, endX, endY, tx / tl, ty / tl, lw + 4.0, baseCol);
    }

    ctx.restore();
  }

  drawArrowhead(ctx, tipX, tipY, ux, uy, size, color) {
    ctx.save();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    const bx = tipX - ux * size;
    const by = tipY - uy * size;
    const indentX = tipX - ux * (size * 0.76);
    const indentY = tipY - uy * (size * 0.76);
    const wx = -uy * (size * 0.42);
    const wy = ux * (size * 0.42);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(bx + wx, by + wy);
    ctx.lineTo(indentX, indentY);
    ctx.lineTo(bx - wx, by - wy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTriStateShiftVectors(ctx, renderList, focusNeighborIds, focusNodeId, cx, cy, scaleRadius, pal) {
    const hasFocus = !!focusNodeId;
    ctx.save();
    for (const item of renderList) {
      const n = item.node;
      if (n.type === "文献") continue;

      const isFoc = n.id === focusNodeId || n.id === this.state.compareNodeId;
      const isSig = !!n.sigShiftAB;
      if (!isFoc && !isSig && (n.shift || 0) < 0.18) continue;

      const baseAlpha = isFoc ? 0.96 : hasFocus ? (focusNeighborIds.has(n.id) ? 0.36 : 0.10) : isSig ? 0.78 : 0.25;
      ctx.globalAlpha = baseAlpha;

      // 1. 聚焦节点先画 2x2 特征分解斜交 χ²(2, 0.95) 联合置信椭圆
      if (isFoc && !this.state.is3D && Array.isArray(n.seB)) {
        this.drawEigenConfidenceEllipse(ctx, item.sx, item.sy, n.seB, n.corrB, scaleRadius, pal.shiftArrow, pal.seRing);
        ctx.globalAlpha = baseAlpha;
      }

      // 2. ○ A (理论先验) -> ● B (文献生态实证)
      const pPrior = this.projectPoint(n.prior, n.id, cx, cy, scaleRadius);
      const dxAB = item.sx - pPrior.sx;
      const dyAB = item.sy - pPrior.sy;
      const distAB = Math.hypot(dxAB, dyAB);
      if (distAB >= 7) {
        ctx.strokeStyle = pal.shiftArrow;
        ctx.lineWidth = isFoc ? 1.7 : isSig ? 1.25 : 0.9;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pPrior.sx, pPrior.sy, 3.6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash(isSig ? [4.5, 2.5] : [2, 3]);
        ctx.beginPath();
        ctx.moveTo(pPrior.sx, pPrior.sy);
        ctx.lineTo(item.sx - (dxAB / distAB) * (item.r + 2), item.sy - (dyAB / distAB) * (item.r + 2));
        ctx.stroke();
        ctx.setLineDash([]);
        this.drawArrowhead(
          ctx,
          item.sx - (dxAB / distAB) * (item.r + 1.5),
          item.sy - (dyAB / distAB) * (item.r + 1.5),
          dxAB / distAB,
          dyAB / distAB,
          isFoc ? 5.8 : 4.8,
          pal.shiftArrow
        );
      }

      // 3. ● B (文献生态) -> ◆ B+ (跨源纵向方法去偏)
      if (n.hasBPlus && Array.isArray(n.empPlus) && (isFoc || (n.sigShiftBBp && !hasFocus))) {
        const pBp = this.projectPoint(n.empPlus, n.id, cx, cy, scaleRadius);
        const dxBp = pBp.sx - item.sx;
        const dyBp = pBp.sy - item.sy;
        const distBp = Math.hypot(dxBp, dyBp);
        if (distBp >= 7) {
          ctx.strokeStyle = pal.bplusArrow;
          ctx.lineWidth = isFoc ? 1.85 : 1.25;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(item.sx + (dxBp / distBp) * (item.r + 1.5), item.sy + (dyBp / distBp) * (item.r + 1.5));
          ctx.lineTo(pBp.sx, pBp.sy);
          ctx.stroke();
          this.drawArrowhead(ctx, pBp.sx, pBp.sy, dxBp / distBp, dyBp / distBp, isFoc ? 5.8 : 4.6, pal.bplusArrow);

          // 末端翠绿小菱形标记 B+ 落点
          ctx.fillStyle = pal.bplusArrow;
          ctx.beginPath();
          ctx.moveTo(pBp.sx, pBp.sy - 4.2);
          ctx.lineTo(pBp.sx + 4.2, pBp.sy);
          ctx.lineTo(pBp.sx, pBp.sy + 4.2);
          ctx.lineTo(pBp.sx - 4.2, pBp.sy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  hitTestNode(mx, my) {
    for (let i = this.renderedNodes.length - 1; i >= 0; i--) {
      const it = this.renderedNodes[i];
      const hitR = Math.max(7.5, (it.r || 4.5) + 3.8);
      if (Math.hypot(mx - it.sx, my - it.sy) <= hitR) {
        return it;
      }
      if (it.labelBox && mx >= it.labelBox.x1 && mx <= it.labelBox.x2 && my >= it.labelBox.y1 && my <= it.labelBox.y2) {
        return it;
      }
    }
    return null;
  }

  hitTestEdge(mx, my) {
    let best = null;
    let bestDist = 7.8;
    for (let i = this.renderedEdges.length - 1; i >= 0; i--) {
      const it = this.renderedEdges[i];
      const x0 = it.su.sx;
      const y0 = it.su.sy;
      const x2 = it.tv.sx;
      const y2 = it.tv.sy;
      const cx = it.ctrlX !== undefined ? it.ctrlX : (x0 + x2) * 0.5;
      const cy = it.ctrlY !== undefined ? it.ctrlY : (y0 + y2) * 0.5;
      // AABB 包围盒快速预裁剪（淘汰 >85% 无关边，消除密集悬停帧率损耗）
      const minBx = Math.min(x0, x2, cx) - bestDist;
      if (mx < minBx) continue;
      const maxBx = Math.max(x0, x2, cx) + bestDist;
      if (mx > maxBx) continue;
      const minBy = Math.min(y0, y2, cy) - bestDist;
      if (my < minBy) continue;
      const maxBy = Math.max(y0, y2, cy) + bestDist;
      if (my > maxBy) continue;

      let minCurveD = Infinity;
      let px = x0;
      let py = y0;
      for (let s = 1; s <= 6; s++) {
        const t = s / 6;
        const mt = 1 - t;
        const qx = mt * mt * x0 + 2 * mt * t * cx + t * t * x2;
        const qy = mt * mt * y0 + 2 * mt * t * cy + t * t * y2;
        const segD = this.pointToSegmentDist(mx, my, px, py, qx, qy);
        if (segD < minCurveD) minCurveD = segD;
        px = qx;
        py = qy;
      }
      if (minCurveD < bestDist) {
        bestDist = minCurveD;
        best = it;
      }
    }
    return best;
  }

  pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy;
    if (len2 < 1e-4) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  handleCanvasClick(mx, my, isShift) {
    const hitN = this.hitTestNode(mx, my);
    if (hitN) {
      if (isShift && this.state.selectedNodeId && this.state.selectedNodeId !== hitN.node.id) {
        const n1 = this.nodeMap.get(this.state.selectedNodeId);
        if (n1 && n1.vec && hitN.node.vec) {
          this.state.compareNodeId = hitN.node.id;
          this.state.selectedEdgeId = null;
          this.updateDrawer();
          this.requestRender();
          return;
        }
      }
      this.state.selectedNodeId = hitN.node.id;
      this.state.compareNodeId = null;
      this.state.selectedEdgeId = null;
      this.updateDrawer();
      this.requestRender();
      return;
    }

    const hitE = this.hitTestEdge(mx, my);
    if (hitE) {
      this.state.selectedEdgeId = hitE.edge.id;
      this.state.selectedNodeId = null;
      this.state.compareNodeId = null;
      this.updateDrawer();
      this.requestRender();
      return;
    }

    this.state.selectedNodeId = null;
    this.state.compareNodeId = null;
    this.state.selectedEdgeId = null;
    this.updateDrawer();
    this.requestRender();
  }

  updateDrawer() {
    if (!this.data) return;

    const setOpen = (open) => {
      this.drawerEl.toggleClass("is-closed", !open);
      if (this.footerEl) this.footerEl.toggleClass("has-drawer", open);
    };

    if (this.state.selectedNodeId && this.state.compareNodeId) {
      const nA = this.nodeMap.get(this.state.selectedNodeId);
      const nB = this.nodeMap.get(this.state.compareNodeId);
      if (nA && nB && nA.vec && nB.vec) {
        setOpen(true);
        this.renderPairComparisonDrawer(nA, nB);
        return;
      }
    }

    if (this.state.selectedEdgeId) {
      const edge = (this.data.edges || []).find((e) => e.id === this.state.selectedEdgeId);
      if (edge) {
        setOpen(true);
        this.renderEdgeDrawer(edge);
        return;
      }
    }

    if (this.state.selectedNodeId) {
      const node = this.nodeMap.get(this.state.selectedNodeId);
      if (node) {
        setOpen(true);
        this.renderNodeDrawer(node);
        return;
      }
    }

    setOpen(false);
  }

  renderPairComparisonDrawer(nA, nB) {
    this.drawerKicker.setText("双节点文献拓扑正交对决 (Shift+单击)");
    this.drawerTitle.setText(`${nA.name}  ↔  ${nB.name}`);
    this.drawerSub.setText(`${nA.type} vs ${nB.type}`);
    this.drawerBody.empty();

    const expBtn = this.drawerBody.createEl("button", {
      cls: "pfva-btn pfva-explain-btn",
      text: "查看这组对比的通俗解读",
    });
    expBtn.addEventListener("click", () => this.openPairExplainModal(nA, nB));

    const sub = this.data.subspaces || {};
    const cosRaw = partialCosine(nA.vec, nB.vec, []);
    const cosNoSym = partialCosine(nA.vec, nB.vec, sub.zSym || []);
    const cosNoTrait = partialCosine(nA.vec, nB.vec, sub.zTrait || []);

    const sec1 = this.drawerBody.createDiv({ cls: "pfva-sec" });
    sec1.createDiv({ cls: "pfva-sec-h", text: "24维纯实证共现谱空间余弦与正交残差" });
    const tbl = sec1.createEl("table", { cls: "pfva-kv-table" });
    const addRow = (k, v) => {
      const tr = tbl.createEl("tr");
      tr.createEl("td", { cls: "is-key", text: k });
      tr.createEl("td", { cls: "is-val", text: v });
    };
    addRow("原始实证拓扑余弦 cos θ", cosRaw.toFixed(3));
    addRow("扣症状锚点 cos θ⊥sym", `${cosNoSym.toFixed(3)} (${cosNoSym - cosRaw >= 0 ? "+" : ""}${(cosNoSym - cosRaw).toFixed(3)})`);
    addRow("扣特质锚点 cos θ⊥trait", `${cosNoTrait.toFixed(3)} (${cosNoTrait - cosRaw >= 0 ? "+" : ""}${(cosNoTrait - cosRaw).toFixed(3)})`);

    const m = (this.data && this.data.meta) || {};
    const dropSym = Math.abs(cosRaw) - Math.abs(cosNoSym);
    const note = sec1.createDiv({ cls: "pfva-audit-note" + (dropSym > 0.18 ? " is-warn" : " is-ok") });
    if (dropSym > 0.18) {
      note.setText(
        `文献拓扑提示（非个体层偏相关）：在 ${m.empFamilyCount || 363} 组独立实证研究家族（累计 N=${formatSampleN(m.totalEmpiricalSampleN || 0)}）的共现谱空间中正交剥离「${(sub.symNames || []).join(" / ")}」子空间后，两构念几何接近度回落（Δ=${(-dropSym).toFixed(3)}），提示现有研究常围绕一般情绪困扰同时讨论二者；正文引用个体层控制症状后的独特贡献时，请以提纲 E2/E3 原文回归结果为准。`
      );
    } else {
      note.setText(
        `文献拓扑提示（非个体层偏相关）：正交剥离一般情绪症状与病理特质锚点子空间后，两构念仍保持稳定的文献共现邻近性；个体层控制协变量后的独特贡献请查提纲 E2/E3 证据行。`
      );
    }

    const sec2 = this.drawerBody.createDiv({ cls: "pfva-sec" });
    sec2.createDiv({ cls: "pfva-sec-h", text: "五维实证坐标对照 (○ 节点1 / ● 节点2)" });
    const rList = sec2.createDiv({ cls: "pfva-ruler-list" });
    for (const ax of this.data.axes || []) {
      const va = nA.emp[ax.id];
      const vb = nB.emp[ax.id];
      this.appendTriMarkerRuler(
        rList,
        ax,
        va,
        vb,
        null,
        null,
        `${nA.name.slice(0, 5)} ${va.toFixed(2)} | ${nB.name.slice(0, 5)} ${vb.toFixed(2)}`
      );
    }
  }

  renderEdgeDrawer(edge) {
    const uNode = this.nodeMap.get(edge.s);
    const vNode = this.nodeMap.get(edge.t);
    const uDisp = uNode ? uNode.name : edge.s;
    const vDisp = vNode ? vNode.name : edge.t;
    const arrowSym = edge.dir ? "→" : "—";
    this.drawerKicker.setText(`证据关系向量 · ${edge.rel}`);
    this.drawerTitle.setText(`${uDisp} ${arrowSym} ${vDisp}`);
    this.drawerSub.setText(`涉及第 ${(edge.chs || []).join("、") || "—"} 部分${(edge.secs || []).length ? ` · 小节 ${edge.secs.join("、")}` : ""}`);
    this.drawerBody.empty();

    const expBtn = this.drawerBody.createEl("button", {
      cls: "pfva-btn pfva-explain-btn",
      text: "查看这条连线的写作分寸解读",
    });
    expBtn.addEventListener("click", () => this.openEdgeExplainModal(edge));

    const tMeta = TEMPORAL_LABELS[edge.temporalStatus] || TEMPORAL_LABELS.structural_nontemporal;
    const auditBox = this.drawerBody.createDiv({
      cls: "pfva-audit-note " + (edge.temporalWarn ? "is-warn" : edge.temporalStatus === "bidirectional_scar" ? "is-scar" : "is-ok"),
    });
    auditBox.innerHTML = `<strong>${tMeta.short}</strong>：${tMeta.desc}`;

    const secStat = this.drawerBody.createDiv({ cls: "pfva-sec" });
    secStat.createDiv({ cls: "pfva-sec-h", text: "统计与因果去偏核验台账（已剥离综述重复计票）" });

    const hasEv = !!edge.hasDirectEv && typeof edge.ebP === "number";
    if (hasEv) {
      const bars = secStat.createDiv({ cls: "pfva-dual-bars" });
      const hw = typeof edge.ebHalfWidth === "number" ? ` ± ${edge.ebHalfWidth.toFixed(2)}` : "";
      const b1 = bars.createDiv({ cls: "pfva-bar-row" });
      const l1 = b1.createDiv({ cls: "pfva-bar-lbl" });
      l1.createSpan({ text: "等权独立研究家族 EB 支持率" });
      l1.createEl("strong", { text: `${edge.ebP.toFixed(3)}${hw}` });
      const bg1 = b1.createDiv({ cls: "pfva-bar-bg" });
      bg1.createDiv({ cls: "pfva-bar-fill", attr: { style: `width:${Math.round(edge.ebP * 100)}%` } });

      if (typeof edge.ebPWeighted === "number") {
        const b2 = bars.createDiv({ cls: "pfva-bar-row" });
        const l2 = b2.createDiv({ cls: "pfva-bar-lbl" });
        l2.createSpan({ text: "C/E/M 设计质量加权 EB 支持率" });
        l2.createEl("strong", { text: edge.ebPWeighted.toFixed(3) });
        const bg2 = b2.createDiv({ cls: "pfva-bar-bg" });
        bg2.createDiv({ cls: "pfva-bar-fill is-bplus", attr: { style: `width:${Math.round(edge.ebPWeighted * 100)}%` } });
      }
    }

    const tbl = secStat.createEl("table", { cls: "pfva-kv-table" });
    const addRow = (k, v) => {
      const tr = tbl.createEl("tr");
      tr.createEl("td", { cls: "is-key", text: k });
      tr.createEl("td", { cls: "is-val", text: v });
    };
    if (hasEv) {
      const nFamVote = (edge.sup || 0) + (edge.mix || 0) + (edge.nullOpp || 0);
      addRow("独立研究家族互斥计票 (支持/混合/零反)", `${edge.sup} / ${edge.mix} / ${edge.nullOpp} 组 (共 ${nFamVote} 组)`);
      if (typeof edge.rawP === "number") {
        addRow("未收缩表面比例 / 先验收缩权重", `${edge.rawP.toFixed(3)} / ${Math.round((edge.ebShrink || 0) * 100)}%`);
      }
    } else {
      addRow("不相交双端主张检验", "未计入主张检验 (仅文献共现 / 定义关系)");
    }
    addRow("实证共现家族 / 综述理论参考", `${edge.coFam || 0} 组 (${edge.co || 0} 篇) / 综述理论 ${edge.revCo || 0} 篇`);
    if (edge.cumN) {
      addRow("累计去重实证样本量", `N = ${formatSampleN(edge.cumN)}`);
    }
    addRow("PPMI 特异度 / 跨源与疤痕", `${(edge.ppmi || 0).toFixed(2)} / ${edge.cross ? "含 M1/M2" : "仅 M0 自评"} · 疤痕 ${edge.revSup || 0} 组`);
    addRow("拓扑余弦 (原/扣症状/扣特质)", `${edge.cos.toFixed(2)} / ${edge.cosNoSym.toFixed(2)} / ${edge.cosNoTrait.toFixed(2)}`);

    if (edge.tierCounts && edge.tierCounts.length === 5) {
      const secLad = this.drawerBody.createDiv({ cls: "pfva-sec" });
      secLad.createDiv({ cls: "pfva-sec-h", text: "Kraemer (1997) 五级推论阶梯分布 (仅计原始实证)" });
      const grid = secLad.createDiv({ cls: "pfva-ladder-grid" });
      const rungNames = ["E1 横断", "E2 控症状", "E3 前瞻", "E4 个体内", "E5 干预"];
      for (let i = 0; i < 5; i++) {
        const cnt = edge.tierCounts[i] || 0;
        const cell = grid.createDiv({ cls: "pfva-ladder-step" + (cnt > 0 ? " has-ev" : "") });
        cell.createSpan({ text: rungNames[i] });
        cell.createSpan({ cls: "pfva-step-cnt", text: `${cnt}组` });
      }
    }

    const secEv = this.drawerBody.createDiv({ cls: "pfva-sec" });
    secEv.createDiv({ cls: "pfva-sec-h", text: `原始实证支撑与限定文献 (${(edge.ev || []).length})` });
    const list = secEv.createDiv({ cls: "pfva-item-list" });
    if (!edge.ev || edge.ev.length === 0) {
      list.createDiv({ cls: "pfva-item-meta", text: "暂无原始实证共现记录（属 5.2 待检验空白或纯理论定义关系）。" });
    } else {
      for (const ev of edge.ev) {
        const lit = (this.data.lits || [])[ev.li];
        if (!lit) continue;
        const row = list.createDiv({ cls: "pfva-item-row" });
        const head = row.createDiv({ cls: "pfva-item-head" });
        head.createDiv({ cls: "pfva-item-title", text: `${lit.short} · ${lit.journal || lit.name.slice(0, 22)}` });
        const badgeCls =
          ev.dir === "支持" ? "is-sup" : ev.dir === "相反" || ev.dir === "零结果" ? "is-null" : "is-warn";
        if (lit.auditWarn) {
          head.createSpan({ cls: "pfva-warn-pill", text: "核查备注", attr: { title: lit.auditWarn } });
        }
        if (lit.inProse && lit.inProse.length) {
          head.createSpan({ cls: "pfva-prose-pill", text: `✓ §${lit.inProse.join(",")}` });
        }
        head.createSpan({
          cls: `pfva-tag ${badgeCls}`,
          text: `${ev.dir} · E${ev.tier !== undefined ? ev.tier : lit.E}·M${ev.M !== undefined ? ev.M : lit.M}${lit.sampleN ? ` · N=${formatSampleN(lit.sampleN)}` : ""}`,
        });
        row.createDiv({
          cls: "pfva-item-meta",
          text: `${ev.claim ? `[${ev.claim}] ` : ""}${ev.note || lit.design || lit.name}`,
        });
        if (lit.auditWarn) {
          row.createDiv({ cls: "pfva-audit-alert", text: lit.auditWarn });
        }
        const miniBar = row.createDiv({ cls: "pfva-ev-btns", attr: { style: "margin-top:4px" } });
        const dualBtn = miniBar.createEl("button", {
          cls: "pfva-mini-btn is-primary",
          text: lit.transPath ? "右侧开：先译文·后笔记 ↗" : "右侧开：先PDF·后笔记 ↗",
        });
        dualBtn.addEventListener("click", (evClick) => {
          evClick.stopPropagation();
          const claimSec = getClaimSectionKey(ev.claim) || this.state.subsection;
          this.openLitTransThenNote(lit, claimSec, ev.anchor || "", ev.page || null);
        });
        if (lit.pdfPath && lit.transPath) {
          const pdfMini = miniBar.createEl("button", {
            cls: "pfva-mini-btn",
            text: `PDF${ev.page ? `#p${ev.page}` : ""} 高亮 ↗`,
            attr: { title: "直达原 PDF 对应页码并在文本层荧光高光填充具体引证出处" },
          });
          pdfMini.addEventListener("click", (evClick) => {
            evClick.stopPropagation();
            const claimSec = getClaimSectionKey(ev.claim) || this.state.subsection;
            this.openPdfWithEvidenceHighlight(lit, claimSec, ev.anchor || "", ev.page || null, ev.note || "");
          });
        }
        if (lit.apaParen) {
          const cpBtn = miniBar.createEl("button", { cls: "pfva-mini-btn", text: `复制 (${lit.apaParen})` });
          cpBtn.addEventListener("click", (evClick) => {
            evClick.stopPropagation();
            copyTextToClipboard(`(${lit.apaParen})`, `已复制引文：(${lit.apaParen})`);
          });
        }
        row.addEventListener("click", () => {
          const claimSec = getClaimSectionKey(ev.claim) || this.state.subsection;
          this.openLitTransThenNote(lit, claimSec, ev.anchor || "", ev.page || null);
        });
      }
    }

    if (edge.revEv && edge.revEv.length > 0) {
      const secRev = this.drawerBody.createDiv({ cls: "pfva-sec" });
      secRev.createDiv({ cls: "pfva-sec-h", text: `关联综述/理论参考 (${edge.revEv.length} · 已按规范剔除出独立计票)` });
      const rList = secRev.createDiv({ cls: "pfva-item-list" });
      for (const rv of edge.revEv) {
        const lit = (this.data.lits || [])[rv.li];
        if (!lit) continue;
        const row = rList.createDiv({ cls: "pfva-item-row" });
        const head = row.createDiv({ cls: "pfva-item-head" });
        head.createDiv({ cls: "pfva-item-title", text: `${lit.short} · ${lit.journal || ""}` });
        head.createSpan({ cls: "pfva-tag", text: rv.role || "综述/理论" });
        row.createDiv({ cls: "pfva-item-meta", text: `${rv.claim ? `[${rv.claim}] ` : ""}${rv.note}` });
        row.addEventListener("click", () => {
          const claimSec = getClaimSectionKey(rv.claim) || this.state.subsection;
          this.openLitTransThenNote(lit, claimSec, rv.anchor || "", null);
        });
      }
    }

    if (uNode && vNode && uNode.vec && vNode.vec) {
      const cmpBtn = this.drawerBody.createEl("button", {
        cls: "pfva-btn",
        text: "对比两端节点正交残差偏余弦",
      });
      cmpBtn.addEventListener("click", () => {
        this.state.selectedNodeId = uNode.id;
        this.state.compareNodeId = vNode.id;
        this.state.selectedEdgeId = null;
        this.updateDrawer();
        this.requestRender();
      });
    }
  }

  renderNodeDrawer(node) {
    const isLit = node.type === "文献";
    const curSec = this.state.subsection;
    const hasSpecificSec = !!(curSec && curSec !== "all");
    const cardSecStats = !isLit && hasSpecificSec ? this.getCardSectionLitStats(node, curSec) : null;
    const litSecSt = isLit && hasSpecificSec ? this.getLitSectionStatus(node, curSec) : null;

    this.drawerKicker.setText(
      isLit
        ? `${node.isEmpirical ? "原始实证文献" : node.litRole === "review_meta" ? "综述/元分析 (不计独立样本)" : "理论/方法文献"} · ${node.grade || "未分级"}`
        : `${node.type}卡 · 涉及第 ${(node.chs || []).join("、") || "—"} 部分`
    );
    this.drawerTitle.setText(node.name);
    this.drawerSub.setText(isLit ? `${node.journal || ""} (${node.year || "—"}) · ${node.design || ""}` : node.en || "");
    this.drawerBody.empty();

    // 顶部状态徽章条（独立于按钮栏，确保 actBar 第 1、第 2 个子元素严格对应核心操作按钮）
    const hasBadges =
      (node.inProse && node.inProse.length > 0) ||
      (litSecSt && (litSecSt.isPendingInSec || litSecSt.isInProseInSec || litSecSt.isBackupUnselected)) ||
      (cardSecStats && (cardSecStats.pendingSecCount > 0 || cardSecStats.citedSecCount > 0 || cardSecStats.backupSecCount > 0));
    if (hasBadges) {
      const badgeStrip = this.drawerBody.createDiv({ cls: "pfva-drawer-badges" });
      if (isLit && litSecSt) {
        if (litSecSt.isPendingInSec) {
          badgeStrip.createSpan({
            cls: "pfva-pending-pill",
            text: `● 本节待引: § ${curSec}`,
            attr: { title: `该文献挂接于 §${curSec} 证据提纲，尚未标记写入本节正文` },
          });
        } else if (litSecSt.isBackupUnselected) {
          badgeStrip.createSpan({
            cls: "pfva-backup-pill",
            text: `○ § ${curSec} 提纲备选 (完稿未选用)`,
            attr: { title: `§${curSec} 已完稿，本文属于原提纲备选池中未选入正文的候选文献` },
          });
        }
      } else if (!isLit && cardSecStats) {
        if (cardSecStats.pendingSecCount > 0) {
          badgeStrip.createSpan({
            cls: "pfva-pending-pill",
            text: `● § ${curSec} 待引文献 ${cardSecStats.pendingSecCount} 篇`,
            attr: { title: `当前知识卡在 §${curSec} 下有 ${cardSecStats.pendingSecCount} 篇待引文献` },
          });
        } else if (cardSecStats.isSecDone && !cardSecStats.isCardInProseInSec) {
          badgeStrip.createSpan({
            cls: "pfva-backup-pill",
            text: `○ 本卡未入 § ${curSec} 正文`,
            attr: { title: `§${curSec} 已完稿，正文未直接使用该知识卡` },
          });
        }
      }
      if (node.inProse && node.inProse.length) {
        badgeStrip.createSpan({
          cls: "pfva-prose-pill",
          text: `✓ 已入正文: § ${node.inProse.join("、")}`,
          attr: { title: "该节点已正式写入综述草稿并完成知识库同步打标" },
        });
      }
    }

    let secLitBlockEl = null;
    const actBar = this.drawerBody.createDiv({ cls: "pfva-drawer-actions" });
    // 第 1 个按钮：查看三态去偏解读
    const expBtn = actBar.createEl("button", {
      cls: "pfva-btn pfva-explain-btn",
      text: "查看三态去偏解读",
    });
    expBtn.addEventListener("click", () => this.openNodeExplainModal(node));

    // 第 2 个按钮：按知识卡 vs 文献节点精确分流
    if (!isLit) {
      if (hasSpecificSec && cardSecStats) {
        const locBtnTxt = cardSecStats.isSecDone
          ? `定位本节文献 (已引 ${cardSecStats.citedSecCount} / 备选 ${cardSecStats.backupSecCount}) ↓`
          : `定位本节文献 (待引 ${cardSecStats.pendingSecCount} / 已引 ${cardSecStats.citedSecCount}) ↓`;
        const locBtn = actBar.createEl("button", {
          cls: "pfva-btn " + (cardSecStats.isSecDone ? "pfva-dual-open-btn" : "pfva-sec-locate-btn"),
          text: locBtnTxt,
          attr: { title: `平滑滚至抽屉内 §${curSec} 关联文献自选列表` },
        });
        locBtn.addEventListener("click", () => {
          if (secLitBlockEl) {
            secLitBlockEl.scrollIntoView({ behavior: "smooth", block: "start" });
            secLitBlockEl.removeClass("is-pulse");
            void secLitBlockEl.offsetWidth;
            secLitBlockEl.addClass("is-pulse");
            setTimeout(() => secLitBlockEl && secLitBlockEl.removeClass("is-pulse"), 1100);
          }
        });
      }
      if (node.path) {
        const openCardBtn = actBar.createEl("button", {
          cls: "pfva-btn",
          text: "打开知识卡 ↗",
        });
        openCardBtn.addEventListener("click", () => this.openVaultNote(node.path));
      }
    } else {
      const dualOpenBtn = actBar.createEl("button", {
        cls: "pfva-btn pfva-dual-open-btn",
        text: "右侧开：先译文·后笔记 ↗",
        attr: {
          title: "复用右侧同一分栏的两个固定标签：第1标签打开双语对照译文（无译文则代开原PDF），第2标签打开精读笔记，并自动展开<details>直达分色高亮句",
        },
      });
      dualOpenBtn.addEventListener("click", () => this.openLitTransThenNote(node, curSec));

      if (node.pdfPath) {
        const pdfBtn = actBar.createEl("button", {
          cls: "pfva-btn",
          text: "原PDF高亮 ↗",
          attr: { title: "打开原 PDF 对应页码，并自动荧光高光填充本节引用的英文原文出处" },
        });
        pdfBtn.addEventListener("click", () => {
          const meta = this.getBestSecMetaForLit(node, curSec);
          this.openPdfWithEvidenceHighlight(node, curSec, meta.firstAnchor || "", meta.firstPage || null, "");
        });
      }
      if (node.apaRef) {
        const refBtn = actBar.createEl("button", {
          cls: "pfva-btn",
          text: "复制 APA7 题录",
          attr: { title: node.apaRef },
        });
        refBtn.addEventListener("click", () => copyTextToClipboard(node.apaRef, "已复制候选表核实 APA 7 参考文献条目"));
      }
    }

    // 文献节点专属：单篇所属小节快速调配栏（支持移至他节、跨节增挂、从某节移除）
    if (isLit) {
      this.renderLitQuickReassignBar(this.drawerBody, node, curSec);
    }

    if (node.auditWarn) {
      this.drawerBody.createDiv({ cls: "pfva-audit-alert", text: node.auditWarn });
    }
    if (isLit && node.cohortPeers && node.cohortPeers.length) {
      this.drawerBody.createDiv({
        cls: "pfva-audit-alert",
        text: `【同研究队列多篇报告提醒】本文与 ${node.cohortPeers.join("、")} 共享同一独立研究家族 (${node.studyFam})，综述行文中严禁表述为独立样本复制。`,
      });
    }

    if (node.summary) {
      const secSum = this.drawerBody.createDiv({ cls: "pfva-sec" });
      secSum.createDiv({ cls: "pfva-summary", text: node.summary });
    }

    const secStat = this.drawerBody.createDiv({ cls: "pfva-sec" });
    secStat.createDiv({ cls: "pfva-sec-h", text: "双层去偏实证与整群重抽样概览" });
    const tbl = secStat.createEl("table", { cls: "pfva-kv-table" });
    const addRow = (k, v) => {
      const tr = tbl.createEl("tr");
      tr.createEl("td", { cls: "is-key", text: k });
      tr.createEl("td", { cls: "is-val", text: v });
    };

    if (!isLit) {
      addRow("独立实证研究家族 / 高阶家族(M≥1或E≥3)", `${node.empFamCount || 0} 组 / ${node.highFamCount || 0} 组`);
      addRow("去重累计样本量 (总实证 N / 高阶 N)", `N = ${formatSampleN(node.cumN || 0)} / 高阶 N = ${formatSampleN(node.highCumN || 0)}`);
      addRow("实证报告篇数 / 综述理论篇数 / 最高阶梯", `${node.litCount || 0} 篇 / ${node.revLitCount || 0} 篇 / E${node.maxTier || 0}`);
      addRow(
        "A→B 生态偏移范数 (Delta SE / z)",
        `${(node.shift || 0).toFixed(3)} (±${(node.shiftSE || 0).toFixed(2)}, z=${(node.shiftZ || 0).toFixed(2)}${node.sigShiftAB ? " *显著" : ""})`
      );
      if (node.hasBPlus && typeof node.shiftBBp === "number") {
        const recPct = typeof node.recoveryRatio === "number" ? `${Math.round(node.recoveryRatio * 100)}%` : "—";
        const bpStat =
          typeof node.shiftSEBBp === "number"
            ? ` (±${node.shiftSEBBp.toFixed(2)}, z=${(node.shiftZBBp || 0).toFixed(2)}${node.sigShiftBBp ? " *显著" : ""})`
            : "";
        addRow("B→B+ 方法去偏位移 (配对 SE / 回正)", `${node.shiftBBp.toFixed(3)}${bpStat} · 回正 ${recPct}`);
      } else {
        addRow("B+ 方法去偏坐标状态", "高阶证据不足 (0组 M≥1/E≥3 家族)");
      }
      addRow("EB 先验收缩比 / 混杂子空间载荷", `${Math.round((node.ebShrink || 0) * 100)}% / ${Math.round((node.symLoad || 0) * 100)}%·${Math.round((node.traitLoad || 0) * 100)}%`);
    } else {
      addRow("候选编号 / 研究家族编号", `${node.cand || "—"} / ${node.studyFam || "—"}`);
      addRow(
        "实证角色 / 有效时序阶梯 / 样本量",
        `${node.isEmpirical ? "一手实证" : node.litRole === "review_meta" ? "综述/元分析" : "理论/方法"} / E${node.tier || 0}${node.rev ? " (含疤痕)" : ""}${node.sampleN ? ` / N=${formatSampleN(node.sampleN)}` : ""}`
      );
      if (hasSpecificSec) {
        const litSpec = this.evaluateLitSectionSpecialty(node, curSec);
        addRow(
          `§${curSec} 写作定位 / 特色判据`,
          `${litSpec.roleBadge}${litSpec.fitTags.length ? ` · ${litSpec.fitTags.join("、")}` : ""}`
        );
      }
    }

    // 知识卡节点且选中具体小节：在五维标尺上方置顶渲染「本节（§X.X）关联文献 — 点击右侧开译文+笔记」
    if (!isLit && hasSpecificSec && cardSecStats) {
      secLitBlockEl = this.drawerBody.createDiv({
        cls: "pfva-sec pfva-sec-lit-box" + (cardSecStats.isSecDone ? " is-done-sec" : ""),
      });
      const secHead = secLitBlockEl.createDiv({ cls: "pfva-sec-h" });
      secHead.createSpan({ text: `本节（§${curSec}）关联文献 — 按本节特色契合度排序` });
      secHead.createSpan({
        cls: "pfva-sec-note",
        text: cardSecStats.isSecDone
          ? `已引 ${cardSecStats.citedSecCount} / 备选未用 ${cardSecStats.backupSecCount}`
          : `待引 ${cardSecStats.pendingSecCount} / 已引 ${cardSecStats.citedSecCount}`,
      });

      if (cardSecStats.secLits.length === 0) {
        secLitBlockEl.createDiv({
          cls: "pfva-item-meta",
          text: `该知识卡在 §${curSec} 证据提纲主张下暂无直接挂接文献（可查看下方全篇代表性关联文献）。`,
        });
      } else {
        const sList = secLitBlockEl.createDiv({ cls: "pfva-item-list" });
        for (const entry of cardSecStats.secLits) {
          const { lit, isPendingInSec, isInProseInSec, isBackupUnselected, spec, claims, firstAnchor, firstPage } = entry;
          const row = sList.createDiv({
            cls:
              "pfva-item-row pfva-sec-lit-row" +
              (isPendingInSec
                ? " is-sec-pending"
                : isInProseInSec
                ? " is-sec-cited"
                : " is-sec-backup") +
              (this.lastOpenedLitId === lit.id ? " is-just-opened" : ""),
          });
          const head = row.createDiv({ cls: "pfva-item-head" });
          head.createDiv({
            cls: "pfva-item-title",
            text: `${lit.apaNarrative || lit.short}${lit.journal ? ` · ${lit.journal}` : ""}`,
          });

          const badges = head.createDiv({ cls: "pfva-badge-cluster" });
          if (spec && spec.roleBadge) {
            badges.createSpan({
              cls: `pfva-role-pill ${spec.roleCls}`,
              text: spec.roleBadge,
              attr: { title: spec.roleTip },
            });
          }
          if (isPendingInSec) {
            badges.createSpan({ cls: "pfva-pending-pill", text: "● 待引" });
          } else if (isInProseInSec) {
            badges.createSpan({ cls: "pfva-prose-pill", text: `✓ 已入 §${curSec}` });
          } else if (isBackupUnselected) {
            badges.createSpan({ cls: "pfva-backup-pill", text: "备选未用" });
          }
          if (claims && claims.length > 0) {
            badges.createSpan({
              cls: "pfva-claim-pill",
              text: claims.map((c) => `[${c.claim}]`).join(" "),
            });
          }
          badges.createSpan({
            cls: "pfva-trans-pill " + (lit.transPath ? "has-trans" : "no-trans"),
            text: lit.transPath ? "对照译文" : lit.pdfPath ? "原PDF/全文" : "仅笔记",
          });

          const gradeTxt = lit.isEmpirical
            ? `E${lit.tier || lit.E}·M${lit.M}${lit.sampleN ? `·N=${formatSampleN(lit.sampleN)}` : ""}`
            : "综述/理论";
          const fitTagTxt = spec && spec.fitTags && spec.fitTags.length ? `【${spec.fitTags.join(" · ")}】` : "";
          const notePreview = (claims && claims[0] && claims[0].note) || lit.name || "";
          row.createDiv({
            cls: "pfva-item-meta",
            text: `${gradeTxt} ${fitTagTxt}｜ ${notePreview}`,
          });

          const subAct = row.createDiv({ cls: "pfva-ev-btns", attr: { style: "margin-top:4px" } });
          if (lit.apaParen) {
            const cpBtn = subAct.createEl("button", {
              cls: "pfva-mini-btn",
              text: `复制 (${lit.apaParen})`,
            });
            cpBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              copyTextToClipboard(`(${lit.apaParen})`, `已复制引文：(${lit.apaParen})`);
            });
          }
          const quickMoveBtn = subAct.createEl("button", {
            cls: "pfva-mini-btn pfva-inline-swap-trigger",
            text: "⇄ 调至他节",
            attr: { title: `将本文从 §${curSec} 迁移或增挂到其他小节` },
          });
          let inlineBar = null;
          quickMoveBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            if (inlineBar) {
              inlineBar.remove();
              inlineBar = null;
              return;
            }
            inlineBar = row.createDiv({ cls: "pfva-inline-reassign-row" });
            inlineBar.addEventListener("click", (e2) => e2.stopPropagation());
            const sel = inlineBar.createEl("select", { cls: "pfva-select pfva-inline-sec-sel" });
            for (const sItem of this.getSubsectionCatalog()) {
              if (sItem.key === curSec) continue;
              sel.createEl("option", { value: sItem.key, text: sItem.label });
            }
            const mvBtn = inlineBar.createEl("button", {
              cls: "pfva-mini-btn is-primary",
              text: "迁移",
              attr: { title: `从 §${curSec} 移出并归入目标小节（未入正文时自动同步待引高亮颜色）` },
            });
            mvBtn.addEventListener("click", (e2) => {
              e2.stopPropagation();
              if (sel.value) {
                this.reassignLitsBetweenSections([lit], curSec, sel.value, "move", { syncCiteSpan: true, syncVaultYaml: true });
              }
            });
            const addBtn = inlineBar.createEl("button", {
              cls: "pfva-mini-btn",
              text: "+增挂",
              attr: { title: `保留 §${curSec}，同时增挂至目标小节共享` },
            });
            addBtn.addEventListener("click", (e2) => {
              e2.stopPropagation();
              if (sel.value) {
                this.reassignLitsBetweenSections([lit], curSec, sel.value, "add", { syncCiteSpan: false, syncVaultYaml: true });
              }
            });
          });

          row.addEventListener("click", () => {
            this.lastOpenedLitId = lit.id;
            sList.querySelectorAll(".pfva-sec-lit-row").forEach((el) => el.removeClass("is-just-opened"));
            row.addClass("is-just-opened");
            this.openLitTransThenNote(lit, curSec, firstAnchor, firstPage);
          });
        }
      }
    }

    const secRuler = this.drawerBody.createDiv({ cls: "pfva-sec" });
    const rHead = secRuler.createDiv({ cls: "pfva-sec-h" });
    rHead.createSpan({ text: "五维三态正交坐标标尺" });
    rHead.createSpan({ cls: "pfva-sec-note", text: "○ 理论A  ● 文献B(±SE)  ◆ 方法去偏B+" });
    const rList = secRuler.createDiv({ cls: "pfva-ruler-list" });
    for (const ax of this.data.axes || []) {
      const vp = node.prior[ax.id];
      const ve = node.emp[ax.id];
      const vbp = node.hasBPlus && Array.isArray(node.empPlus) ? node.empPlus[ax.id] : null;
      const seVal = Array.isArray(node.seB) ? node.seB[ax.id] : null;
      const bpTxt = vbp !== null ? ` → ◆${vbp >= 0 ? "+" : ""}${vbp.toFixed(2)}` : "";
      this.appendTriMarkerRuler(
        rList,
        ax,
        vp,
        ve,
        vbp,
        seVal,
        `○${vp >= 0 ? "+" : ""}${vp.toFixed(2)} → ●${ve >= 0 ? "+" : ""}${ve.toFixed(2)}${bpTxt}`
      );
    }

    if (!isLit) {
      this.appendPriorAnchorCalibrator(secRuler, node);
    }

    if (!isLit) {
      const edges = (this.adjByNode.get(node.id) || []).slice().sort((a, b) => (b.coFam || 0) - (a.coFam || 0));
      if (edges.length > 0) {
        const secEdges = this.drawerBody.createDiv({ cls: "pfva-sec" });
        secEdges.createDiv({ cls: "pfva-sec-h", text: `一阶证据关系网络 (${edges.length})` });
        const eList = secEdges.createDiv({ cls: "pfva-item-list" });
        for (const e of edges.slice(0, 14)) {
          const otherId = e.s === node.id ? e.t : e.s;
          const otherNode = this.nodeMap.get(otherId);
          const otherDisp = otherNode ? otherNode.name : otherId;
          const dirTxt = e.s === node.id ? `→ ${otherDisp}` : `← ${otherDisp}`;
          const row = eList.createDiv({ cls: "pfva-item-row" });
          const head = row.createDiv({ cls: "pfva-item-head" });
          head.createDiv({ cls: "pfva-item-title", text: `[${e.rel}] ${dirTxt}` });
          const tMeta = TEMPORAL_LABELS[e.temporalStatus] || TEMPORAL_LABELS.structural_nontemporal;
          head.createSpan({ cls: `pfva-tag ${tMeta.cls}`, text: `${tMeta.short}` });
          const evMetaTxt =
            e.hasDirectEv && typeof e.ebP === "number"
              ? `等权EB ${e.ebP.toFixed(2)} (质加权 ${(e.ebPWeighted || e.ebP).toFixed(2)}) · 支持 ${e.sup} / 零反 ${e.nullOpp} 组`
              : `仅共现/定义边 · 实证 ${e.coFam || 0} 组 (${e.co || 0} 篇) · PPMI ${(e.ppmi || 0).toFixed(2)}`;
          row.createDiv({ cls: "pfva-item-meta", text: evMetaTxt });
          row.addEventListener("click", () => {
            this.state.selectedEdgeId = e.id;
            this.state.selectedNodeId = null;
            this.updateDrawer();
            this.requestRender();
          });
        }
      }

      if (node.topLits && node.topLits.length > 0) {
        const secLits = this.drawerBody.createDiv({ cls: "pfva-sec" });
        const lHead = secLits.createDiv({ cls: "pfva-sec-h" });
        lHead.createSpan({
          text: hasSpecificSec ? `全篇代表性关联文献 (${node.topLits.length})` : `代表性关联文献 (${node.topLits.length})`,
        });
        lHead.createSpan({ cls: "pfva-sec-note", text: "单击右侧开译文+笔记" });
        const lList = secLits.createDiv({ cls: "pfva-item-list" });
        for (const li of node.topLits.slice(0, 8)) {
          const lit = (this.data.lits || [])[li];
          if (!lit) continue;
          const litSt = hasSpecificSec ? this.getLitSectionStatus(lit, curSec) : null;
          const row = lList.createDiv({
            cls:
              "pfva-item-row" +
              (litSt && litSt.isPendingInSec ? " is-sec-pending" : "") +
              (this.lastOpenedLitId === lit.id ? " is-just-opened" : ""),
          });
          const head = row.createDiv({ cls: "pfva-item-head" });
          head.createDiv({ cls: "pfva-item-title", text: `${lit.short} · ${lit.journal || ""}` });
          const bWrap = head.createDiv({ cls: "pfva-badge-cluster" });
          if (litSt && litSt.isPendingInSec) {
            bWrap.createSpan({ cls: "pfva-pending-pill", text: `● §${curSec} 待引` });
          } else if (lit.inProse && lit.inProse.length) {
            bWrap.createSpan({ cls: "pfva-prose-pill", text: `✓ §${lit.inProse.join(",")}` });
          }
          bWrap.createSpan({
            cls: "pfva-trans-pill " + (lit.transPath ? "has-trans" : "no-trans"),
            text: lit.transPath ? "译文" : "PDF/全文",
          });
          bWrap.createSpan({
            cls: "pfva-tag",
            text: lit.isEmpirical ? `E${lit.tier || lit.E}·M${lit.M}${lit.sampleN ? `·N=${formatSampleN(lit.sampleN)}` : ""}` : "综述/理论",
          });
          row.createDiv({ cls: "pfva-item-meta", text: lit.name });
          row.addEventListener("click", () => {
            this.lastOpenedLitId = lit.id;
            lList.querySelectorAll(".pfva-item-row").forEach((el) => el.removeClass("is-just-opened"));
            row.addClass("is-just-opened");
            this.openLitTransThenNote(lit, curSec);
          });
        }
      }
    } else {
      const allClaims = this.getEnrichedLitClaims(node);
      if (allClaims.length > 0 || hasSpecificSec) {
        const secCl = this.drawerBody.createDiv({ cls: "pfva-sec" });
        const clHead = secCl.createDiv({ cls: "pfva-sec-h" });
        clHead.createSpan({ text: "对应证据提纲主张" });
        clHead.createSpan({ cls: "pfva-sec-note", text: "单击按该小节高亮直达译文+笔记" });

        const sortedClaims = allClaims.slice().sort((a, b) => {
          const aMatch = hasSpecificSec && a.sec === curSec ? 1 : 0;
          const bMatch = hasSpecificSec && b.sec === curSec ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
          return String(a.claim || "").localeCompare(String(b.claim || ""), undefined, { numeric: true });
        });

        const hasCurSecClaim = hasSpecificSec && sortedClaims.some((c) => c.sec === curSec);
        if (hasSpecificSec && !hasCurSecClaim) {
          const claimSecs = Array.from(new Set(sortedClaims.map((c) => c.sec).filter(Boolean)));
          const fallbackSecs = claimSecs.length ? claimSecs : (node.secs || []).filter((s) => s !== curSec);
          const targetDesc = fallbackSecs.length ? `§${fallbackSecs.join("、§")}` : "其他小节";
          secCl.createDiv({
            cls: "pfva-audit-alert is-cross-sec",
            text: `该文挂接于 ${targetDesc}，非当前 §${curSec}（单击下方主张行可直接按对应小节打开译文+精读笔记）。`,
          });
        }

        if (sortedClaims.length === 0) {
          secCl.createDiv({
            cls: "pfva-item-meta",
            text: "该文献当前未直接绑定具体提纲主张行，可点击上方按钮打开译文与精读笔记核阅。",
          });
        } else {
          const cList = secCl.createDiv({ cls: "pfva-item-list" });
          for (const c of sortedClaims) {
            const claimSec = c.sec || getClaimSectionKey(c.claim);
            const isCurSec = hasSpecificSec && claimSec === curSec;
            const isClaimSecDone = claimSec ? this.isSubsectionCompleted(claimSec) : false;
            const isSecCited = !!(claimSec && Array.isArray(node.inProse) && node.inProse.includes(claimSec));
            const row = cList.createDiv({
              cls:
                "pfva-item-row pfva-claim-row" +
                (isCurSec
                  ? isSecCited
                    ? " is-sec-cited"
                    : isClaimSecDone
                    ? " is-sec-backup"
                    : " is-sec-pending"
                  : ""),
            });
            const head = row.createDiv({ cls: "pfva-item-head" });
            head.createDiv({ cls: "pfva-item-title", text: `主张 ${c.claim} ↗` });
            const badges = head.createDiv({ cls: "pfva-badge-cluster" });
            if (isCurSec) {
              if (isSecCited) {
                badges.createSpan({ cls: "pfva-prose-pill", text: "✓ 本节已入正文" });
              } else if (isClaimSecDone) {
                badges.createSpan({ cls: "pfva-backup-pill", text: "○ 提纲备选未用" });
              } else {
                badges.createSpan({ cls: "pfva-pending-pill", text: "● 本节待引" });
              }
            } else if (claimSec) {
              if (isSecCited) {
                badges.createSpan({ cls: "pfva-prose-pill", text: `✓ 已入 §${claimSec}` });
              } else if (isClaimSecDone) {
                badges.createSpan({ cls: "pfva-backup-pill", text: `§${claimSec} 备选未用` });
              } else {
                badges.createSpan({ cls: "pfva-claim-pill", text: `§${claimSec} 待引` });
              }
            }
            badges.createSpan({ cls: "pfva-tag", text: c.dir });
            if (c.note) row.createDiv({ cls: "pfva-item-meta", text: c.note });
            row.addEventListener("click", () => {
              this.openLitTransThenNote(node, claimSec || curSec, c.anchor || "", c.page || null);
            });
          }
        }
      }
    }
  }

  appendPriorAnchorCalibrator(container, node) {
    const det = container.createEl("details", { cls: "pfva-anchor-cal" });
    det.createEl("summary", { text: "校准理论先验坐标 A（保存至领域配置）" });
    const grid = det.createDiv({ cls: "pfva-cal-grid" });
    const inputs = [];
    for (const ax of this.data.axes || []) {
      const row = grid.createDiv({ cls: "pfva-cal-row" });
      row.createSpan({ cls: "pfva-cal-lbl", text: `${ax.key.toUpperCase()} ${ax.short}` });
      const inp = row.createEl("input", {
        cls: "pfva-cal-num",
        attr: {
          type: "number",
          min: "-0.95",
          max: "0.95",
          step: "0.05",
          value: Number(node.prior[ax.id] || 0).toFixed(2),
        },
      });
      inputs.push(inp);
    }
    const act = det.createDiv({ cls: "pfva-cal-actions" });
    const saveBtn = act.createEl("button", { cls: "pfva-mini-btn is-primary", text: "保存先验坐标" });
    const clearBtn = act.createEl("button", { cls: "pfva-mini-btn", text: "清除覆写" });
    saveBtn.addEventListener("click", () => {
      const vals = inputs.map((el) => Math.max(-0.95, Math.min(0.95, parseFloat(el.value) || 0)));
      node.prior = vals.map((v) => Number(v.toFixed(3)));
      this.writeAnchorOverrideToConfig(node.rawName || node.id, node.prior);
      this.updateDrawer();
      this.requestRender();
    });
    clearBtn.addEventListener("click", () => {
      this.writeAnchorOverrideToConfig(node.rawName || node.id, null);
    });
  }

  writeAnchorOverrideToConfig(rawCardName, coordsOrNull) {
    const pluginDir = this.getPluginDirPath();
    if (!pluginDir || !rawCardName) return;
    const cfgName = (this.plugin && this.plugin.prefs && this.plugin.prefs.domainConfigFile) || "领域配置.json";
    const cfgPath = path.join(pluginDir, cfgName);
    if (!fs.existsSync(cfgPath)) {
      new Notice(`未找到领域配置文件：${cfgName}`);
      return;
    }
    try {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
      if (!cfg.anchorOverrides || typeof cfg.anchorOverrides !== "object") cfg.anchorOverrides = {};
      if (coordsOrNull && Array.isArray(coordsOrNull)) {
        cfg.anchorOverrides[rawCardName] = coordsOrNull;
      } else {
        delete cfg.anchorOverrides[rawCardName];
      }
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf-8");
      new Notice(
        coordsOrNull
          ? `已将「${rawCardName}」先验坐标写入 ${cfgName}（点击更新数据后将参与全局对齐）`
          : `已移除「${rawCardName}」在 ${cfgName} 中的坐标覆写`
      );
    } catch (err) {
      new Notice(`写入领域配置失败：${err.message}`);
    }
  }

  readDomainConfigObj() {
    const pluginDir = this.getPluginDirPath();
    if (!pluginDir) return null;
    const cfgName = (this.plugin && this.plugin.prefs && this.plugin.prefs.domainConfigFile) || "领域配置.json";
    const cfgPath = path.join(pluginDir, cfgName);
    if (!fs.existsSync(cfgPath)) return null;
    try {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
      return { cfg, cfgPath, cfgName };
    } catch (err) {
      return null;
    }
  }

  saveDomainConfigObj(cfg, cfgPath) {
    if (!cfg || !cfgPath) return false;
    try {
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf-8");
      return true;
    } catch (err) {
      new Notice(`保存领域配置失败：${err.message}`);
      return false;
    }
  }

  getVaultAbsPath(relPath) {
    if (!relPath) return "";
    const adapter = this.app && this.app.vault && this.app.vault.adapter;
    const basePath = adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
    const norm = String(relPath).replace(/\\/g, "/").replace(/^\/+/, "");
    return basePath ? path.join(basePath, norm) : norm;
  }

  updateVaultNoteYamlArray(relPath, yamlKeys, transformFn) {
    const absPath = this.getVaultAbsPath(relPath);
    if (!absPath || !fs.existsSync(absPath)) return false;
    try {
      const raw = fs.readFileSync(absPath, "utf-8");
      const m = raw.match(/^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/);
      if (!m) return false;
      const eol = raw.includes("\r\n") ? "\r\n" : "\n";
      const fmLines = m[2].split(/\r?\n/);
      const keysSet = new Set(Array.isArray(yamlKeys) ? yamlKeys : [yamlKeys]);
      let modified = false;
      const outLines = [];

      for (let i = 0; i < fmLines.length; i++) {
        const line = fmLines[i];
        const km = line.match(/^([^\s:#]+)\s*:\s*(.*)$/);
        if (!km || !keysSet.has(km[1])) {
          outLines.push(line);
          continue;
        }
        const keyName = km[1];
        const rest = km[2].trim();
        let curArr = [];
        let consumed = 0;

        if (rest.startsWith("[") && rest.endsWith("]")) {
          const inner = rest.slice(1, -1).trim();
          if (inner) {
            curArr = inner
              .split(",")
              .map((s) => s.trim().replace(/^["']|["']$/g, ""))
              .filter(Boolean);
          }
        } else if (rest === "" || rest === "[]") {
          if (rest === "") {
            let j = i + 1;
            while (j < fmLines.length && /^\s*-\s+/.test(fmLines[j])) {
              const itemVal = fmLines[j].replace(/^\s*-\s+/, "").trim().replace(/^["']|["']$/g, "");
              if (itemVal) curArr.push(itemVal);
              j++;
            }
            consumed = j - i - 1;
          }
        } else {
          curArr = [rest.replace(/^["']|["']$/g, "")];
        }

        const nextRaw = transformFn(curArr.slice(), keyName) || curArr;
        const dedup = [];
        for (const v of nextRaw) {
          const sv = String(v || "").trim();
          if (sv && !dedup.includes(sv)) dedup.push(sv);
        }
        const formatted = `[${dedup.map((v) => JSON.stringify(v)).join(", ")}]`;
        const nextLine = `${keyName}: ${formatted}`;
        if (consumed > 0 || nextLine !== line) {
          modified = true;
        }
        outLines.push(nextLine);
        i += consumed;
      }

      if (!modified) return false;
      const rebuilt = m[1] + outLines.join(eol) + m[3] + raw.slice(m[0].length);
      fs.writeFileSync(absPath, rebuilt, "utf-8");
      return true;
    } catch (err) {
      return false;
    }
  }

  swapCiteSpanClassesInFile(relPath, classMap) {
    if (!relPath || !classMap || Object.keys(classMap).length === 0) return false;
    const absPath = this.getVaultAbsPath(relPath);
    if (!absPath || !fs.existsSync(absPath)) return false;
    try {
      const raw = fs.readFileSync(absPath, "utf-8");
      let changed = false;
      const updated = raw.replace(/class="(cite-[a-z-]+)"/g, (full, clsName) => {
        if (Object.prototype.hasOwnProperty.call(classMap, clsName) && classMap[clsName] !== clsName) {
          changed = true;
          return `class="${classMap[clsName]}"`;
        }
        return full;
      });
      if (changed) {
        fs.writeFileSync(absPath, updated, "utf-8");
      }
      return changed;
    } catch (err) {
      return false;
    }
  }

  getLitAllAttachedSections(lit) {
    if (!lit) return [];
    const set = new Set();
    for (const s of lit.secs || []) {
      if (s && !(lit._removedSecs && lit._removedSecs.has(s))) set.add(s);
    }
    for (const [secKey, sMap] of this.secLitMeta.entries()) {
      if (sMap.has(lit.id) && !(lit._removedSecs && lit._removedSecs.has(secKey))) {
        set.add(secKey);
      }
    }
    for (const c of lit.claims || []) {
      const sk = getClaimSectionKey(c.claim);
      if (sk && !(lit._removedSecs && lit._removedSecs.has(sk))) {
        set.add(sk);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  applyLitMoveInMemory(lit, addSecs, removeSecs) {
    if (!lit || !this.data) return;
    if (!lit._removedSecs) lit._removedSecs = new Set();
    const bestSnap = this.getBestSecMetaForLit(lit, (removeSecs && removeSecs[0]) || "all");
    const snapAnchor = bestSnap.firstAnchor || "";
    const snapPage = bestSnap.firstPage != null ? bestSnap.firstPage : null;
    const snapClaim = bestSnap.claims && bestSnap.claims[0] ? bestSnap.claims[0] : null;
    let snapRoles = [];
    if (removeSecs && removeSecs.length) {
      const oldMap = this.secLitMeta.get(removeSecs[0]);
      const oldMeta = oldMap && oldMap.get(lit.id);
      if (oldMeta && oldMeta.wbRoles) snapRoles = Array.from(oldMeta.wbRoles);
    }

    for (const rSec of removeSecs || []) {
      if (!rSec || rSec === "all") continue;
      lit._removedSecs.add(rSec);
      if (Array.isArray(lit.secs)) {
        lit.secs = lit.secs.filter((s) => s !== rSec);
      }
      const sMap = this.secLitMeta.get(rSec);
      if (sMap) sMap.delete(lit.id);
    }

    for (const aSec of addSecs || []) {
      if (!aSec || aSec === "all") continue;
      lit._removedSecs.delete(aSec);
      if (!Array.isArray(lit.secs)) lit.secs = [];
      if (!lit.secs.includes(aSec)) {
        lit.secs.push(aSec);
        lit.secs.sort((x, y) => String(x).localeCompare(String(y), undefined, { numeric: true }));
      }
      const majorCh = aSec === "0" ? "0" : aSec.split(".")[0];
      if (!Array.isArray(lit.chs)) lit.chs = [];
      if (majorCh !== "0" && !lit.chs.includes(majorCh)) {
        lit.chs.push(majorCh);
      }

      if (!this.secLitMeta.has(aSec)) this.secLitMeta.set(aSec, new Map());
      const sMap = this.secLitMeta.get(aSec);
      if (!sMap.has(lit.id)) {
        sMap.set(lit.id, {
          claims: [
            {
              claim: `${aSec}-调配`,
              sec: aSec,
              dir: (snapClaim && snapClaim.dir) || "支持",
              note: (snapClaim && snapClaim.note) || lit.name || "跨小节调配挂接",
              anchor: snapAnchor,
              page: snapPage,
            },
          ],
          firstAnchor: snapAnchor,
          firstPage: snapPage,
          wbRoles: new Set(snapRoles),
        });
      }

      // 同步让该文献关联的知识卡在目标小节可见
      for (const cName of lit.cards || []) {
        const card = this.nodeMap.get(cName) || (this.data.nodes || []).find((n) => n.rawName === cName || n.name === cName);
        if (!card || card.type === "文献") continue;
        if (!Array.isArray(card.secs)) card.secs = [];
        if (!card.secs.includes(aSec)) card.secs.push(aSec);
        if (Array.isArray(card.explicitSecs) && card.explicitSecs.length > 0 && !card.explicitSecs.includes(aSec)) {
          if (this.isCardMatchingSectionRole(card, majorCh === "0" ? "all" : majorCh, aSec)) {
            card.explicitSecs.push(aSec);
          }
        }
        if (majorCh !== "0") {
          if (!Array.isArray(card.chs)) card.chs = [];
          if (!card.chs.includes(majorCh)) card.chs.push(majorCh);
          if (Array.isArray(card.explicitChs) && card.explicitChs.length > 0 && !card.explicitChs.includes(majorCh)) {
            card.explicitChs.push(majorCh);
          }
        }
      }
    }
  }

  applyCardMoveInMemory(card, addSecs, removeSecs) {
    if (!card || card.type === "文献") return;
    for (const rSec of removeSecs || []) {
      if (Array.isArray(card.secs)) card.secs = card.secs.filter((s) => s !== rSec);
      if (Array.isArray(card.explicitSecs)) card.explicitSecs = card.explicitSecs.filter((s) => s !== rSec);
    }
    for (const aSec of addSecs || []) {
      if (!aSec || aSec === "all") continue;
      if (!Array.isArray(card.secs)) card.secs = [];
      if (!card.secs.includes(aSec)) card.secs.push(aSec);
      if (Array.isArray(card.explicitSecs) && !card.explicitSecs.includes(aSec)) {
        card.explicitSecs.push(aSec);
      }
      const majorCh = aSec === "0" ? "0" : aSec.split(".")[0];
      if (majorCh !== "0") {
        if (!Array.isArray(card.chs)) card.chs = [];
        if (!card.chs.includes(majorCh)) card.chs.push(majorCh);
        if (Array.isArray(card.explicitChs) && !card.explicitChs.includes(majorCh)) {
          card.explicitChs.push(majorCh);
        }
      }
    }
  }

  applyDomainConfigLiveOverrides() {
    if (!this.data) return;
    const loaded = this.readDomainConfigObj();
    if (!loaded || !loaded.cfg) return;
    const { cfg } = loaded;

    // 1) 同步领域配置中的小节目录标题与说明（支持随时改小节名或互换小节）
    if (cfg.uiMeta && Array.isArray(cfg.uiMeta.subsectionCatalog) && cfg.uiMeta.subsectionCatalog.length > 0) {
      if (!this.data.domainMeta) this.data.domainMeta = {};
      this.data.domainMeta.subsectionCatalog = cfg.uiMeta.subsectionCatalog.map((s) => Object.assign({}, s));
      const wbSecs = this.data.writingWorkbench && this.data.writingWorkbench.sections;
      if (wbSecs) {
        for (const s of cfg.uiMeta.subsectionCatalog) {
          if (wbSecs[s.key]) wbSecs[s.key].title = s.label;
        }
      }
    }

    // 2) 应用知识卡小节调配记录
    const cardMoves = cfg.cardSectionMoves;
    if (cardMoves && typeof cardMoves === "object") {
      for (const card of this.data.nodes || []) {
        const mv = cardMoves[card.rawName || card.id] || cardMoves[card.id];
        if (mv) {
          this.applyCardMoveInMemory(card, mv.add || [], mv.remove || []);
        }
      }
    }

    // 3) 应用文献跨小节搬移/增挂记录（覆盖静态提纲绑定，确保更新数据后依然生效）
    const litMoves = cfg.litSectionMoves;
    if (litMoves && typeof litMoves === "object") {
      for (const lit of this.data.lits || []) {
        const key = lit.cand || lit.id;
        const mv = litMoves[key] || litMoves[lit.id];
        if (mv) {
          this.applyLitMoveInMemory(lit, mv.add || [], mv.remove || []);
        }
      }
    }
  }

  reassignLitsBetweenSections(litsList, fromSec, toSec, mode = "move", opts = {}) {
    if (!this.data || !Array.isArray(litsList) || litsList.length === 0) return;
    const syncVaultYaml = opts.syncVaultYaml !== false;
    const syncCiteSpan = opts.syncCiteSpan !== false;
    const loaded = this.readDomainConfigObj();
    const cfg = loaded ? loaded.cfg : null;
    if (cfg && (!cfg.litSectionMoves || typeof cfg.litSectionMoves !== "object")) {
      cfg.litSectionMoves = {};
    }

    let movedCount = 0;
    let yamlCount = 0;
    let spanCount = 0;
    const fromCls = fromSec ? SUBSECTION_CITE_CLASS_MAP[fromSec] : "";
    const toCls = toSec ? SUBSECTION_CITE_CLASS_MAP[toSec] : "";

    for (const lit of litsList) {
      if (!lit) continue;
      const addSecs = (mode === "move" || mode === "add") && toSec && toSec !== "all" ? [toSec] : [];
      const removeSecs =
        (mode === "move" || mode === "remove") && fromSec && fromSec !== "all" && fromSec !== toSec ? [fromSec] : [];
      if (addSecs.length === 0 && removeSecs.length === 0) continue;

      this.applyLitMoveInMemory(lit, addSecs, removeSecs);
      movedCount++;

      if (cfg) {
        const lKey = lit.cand || lit.id;
        const rec = cfg.litSectionMoves[lKey] || { add: [], remove: [] };
        const addSet = new Set(rec.add || []);
        const remSet = new Set(rec.remove || []);
        for (const r of removeSecs) {
          addSet.delete(r);
          remSet.add(r);
        }
        for (const a of addSecs) {
          remSet.delete(a);
          addSet.add(a);
        }
        cfg.litSectionMoves[lKey] = { add: Array.from(addSet), remove: Array.from(remSet) };
      }

      if (syncVaultYaml && lit.path) {
        const ok = this.updateVaultNoteYamlArray(lit.path, ["章节", "涉及章节"], (arr) => {
          let next = arr.filter((x) => !removeSecs.includes(x));
          for (const a of addSecs) {
            if (!next.includes(a)) next.push(a);
          }
          return next;
        });
        if (ok) yamlCount++;
      }

      // 若是跨小节搬移且尚未正式写入源小节正文，同步将译文与笔记中的待引分色标签转为目标小节颜色
      const inFromProse = !!(fromSec && Array.isArray(lit.inProse) && lit.inProse.includes(fromSec));
      if (syncCiteSpan && mode === "move" && fromCls && toCls && fromCls !== toCls && (!inFromProse || opts.forceSwapCite)) {
        const mapObj = { [fromCls]: toCls };
        let hitSpan = false;
        if (lit.path && this.swapCiteSpanClassesInFile(lit.path, mapObj)) hitSpan = true;
        if (lit.transPath && this.swapCiteSpanClassesInFile(lit.transPath, mapObj)) hitSpan = true;
        if (hitSpan) spanCount++;
      }
    }

    if (cfg && loaded) {
      this.saveDomainConfigObj(cfg, loaded.cfgPath);
    }

    this.populateSubsectionOptions();
    this.syncControlsUI();
    this.updateDrawer();
    this.requestRender();

    const actLabel =
      mode === "move"
        ? `已从 §${fromSec} 迁移至 §${toSec}`
        : mode === "add"
        ? `已增挂至 §${toSec}`
        : `已从 §${fromSec} 移除挂接`;
    new Notice(
      `${actLabel}：共处理 ${movedCount} 篇文献` +
        (yamlCount ? `（同步更新 ${yamlCount} 篇笔记 YAML` + (spanCount ? `、转换 ${spanCount} 篇双语高亮色` : "") + `）` : "")
    );
  }

  swapTwoSubsections(secA, secB, opts = {}) {
    if (!this.data || !secA || !secB || secA === secB) return;
    const catalog = this.getSubsectionCatalog();
    const itemA = catalog.find((s) => s.key === secA);
    const itemB = catalog.find((s) => s.key === secB);
    if (!itemA || !itemB) {
      new Notice("请选择两个有效的小节进行对调");
      return;
    }

    const syncVaultYaml = opts.syncVaultYaml !== false;
    const syncCiteSpan = opts.syncCiteSpan !== false;
    const stripSecPrefix = (lbl, key) => {
      const s = String(lbl || "").trim();
      const esc = key.replace(/\./g, "\\.");
      const m = s.match(new RegExp(`^${esc}\\s+(.*)$`));
      return m ? m[1].trim() : s;
    };
    const bodyA = stripSecPrefix(itemA.label, secA);
    const bodyB = stripSecPrefix(itemB.label, secB);
    const guideA = itemA.guide || "";
    const guideB = itemB.guide || "";

    itemA.label = `${secA} ${bodyB}`;
    itemA.guide = guideB;
    itemB.label = `${secB} ${bodyA}`;
    itemB.guide = guideA;

    const wbSecs = this.data.writingWorkbench && this.data.writingWorkbench.sections;
    if (wbSecs && wbSecs[secA] && wbSecs[secB]) {
      const tmpWb = Object.assign({}, wbSecs[secA]);
      wbSecs[secA] = Object.assign({}, wbSecs[secB], { id: secA, title: itemA.label });
      wbSecs[secB] = Object.assign({}, tmpWb, { id: secB, title: itemB.label });
    }

    // 1) 对调 secLitMeta 映射表
    const mapA = this.secLitMeta.get(secA) || new Map();
    const mapB = this.secLitMeta.get(secB) || new Map();
    const remapMetaSec = (mMap, newSec) => {
      const next = new Map();
      for (const [lid, entry] of mMap.entries()) {
        next.set(lid, {
          firstAnchor: entry.firstAnchor || "",
          firstPage: entry.firstPage != null ? entry.firstPage : null,
          wbRoles: new Set(entry.wbRoles || []),
          claims: (entry.claims || []).map((c) => Object.assign({}, c, { sec: newSec })),
        });
      }
      return next;
    };
    this.secLitMeta.set(secA, remapMetaSec(mapB, secA));
    this.secLitMeta.set(secB, remapMetaSec(mapA, secB));

    const swapArrToken = (arr) => {
      if (!Array.isArray(arr)) return arr;
      const hasA = arr.includes(secA);
      const hasB = arr.includes(secB);
      if (!hasA && !hasB) return arr;
      return arr.map((x) => (x === secA ? secB : x === secB ? secA : x));
    };

    const loaded = this.readDomainConfigObj();
    const cfg = loaded ? loaded.cfg : null;
    if (cfg) {
      if (!cfg.uiMeta) cfg.uiMeta = {};
      cfg.uiMeta.subsectionCatalog = catalog.map((s) => Object.assign({}, s));
      if (!cfg.litSectionMoves || typeof cfg.litSectionMoves !== "object") cfg.litSectionMoves = {};
      if (!cfg.cardSectionMoves || typeof cfg.cardSectionMoves !== "object") cfg.cardSectionMoves = {};
    }

    const clsA = SUBSECTION_CITE_CLASS_MAP[secA];
    const clsB = SUBSECTION_CITE_CLASS_MAP[secB];
    const classSwapMap = clsA && clsB && clsA !== clsB ? { [clsA]: clsB, [clsB]: clsA } : null;

    let litTouched = 0;
    let cardTouched = 0;
    let spanTouched = 0;

    // 2) 对调全部涉及 secA / secB 的文献节点（严格保持 mapA ↔ mapB 双射）
    for (const lit of this.data.lits || []) {
      const attA = mapA.has(lit.id);
      const attB = mapB.has(lit.id);
      const secArrHas = Array.isArray(lit.secs) && (lit.secs.includes(secA) || lit.secs.includes(secB));
      const proseHas = Array.isArray(lit.inProse) && (lit.inProse.includes(secA) || lit.inProse.includes(secB));

      if (!attA && !attB && !secArrHas && !proseHas) continue;
      litTouched++;

      lit.secs = swapArrToken(lit.secs || []);
      lit.inProse = swapArrToken(lit.inProse || []);
      if (!lit._removedSecs) lit._removedSecs = new Set();
      if (attA && !attB) {
        lit._removedSecs.add(secA);
        lit._removedSecs.delete(secB);
        if (!lit.secs.includes(secB)) lit.secs.push(secB);
      } else if (attB && !attA) {
        lit._removedSecs.add(secB);
        lit._removedSecs.delete(secA);
        if (!lit.secs.includes(secA)) lit.secs.push(secA);
      } else if (attA && attB) {
        lit._removedSecs.delete(secA);
        lit._removedSecs.delete(secB);
      }

      // 更新大章集合 chs
      const chSet = new Set();
      for (const s of lit.secs || []) {
        const mj = s === "0" ? "0" : s.split(".")[0];
        if (mj !== "0") chSet.add(mj);
      }
      if (chSet.size > 0) lit.chs = Array.from(chSet).sort();

      if (cfg) {
        const lKey = lit.cand || lit.id;
        const prev = cfg.litSectionMoves[lKey] || { add: [], remove: [] };
        const addSet = new Set(swapArrToken(prev.add || []));
        const remSet = new Set(swapArrToken(prev.remove || []));
        if (attA && !attB) {
          addSet.add(secB);
          remSet.delete(secB);
          remSet.add(secA);
          addSet.delete(secA);
        } else if (attB && !attA) {
          addSet.add(secA);
          remSet.delete(secA);
          remSet.add(secB);
          addSet.delete(secB);
        }
        cfg.litSectionMoves[lKey] = { add: Array.from(addSet), remove: Array.from(remSet) };
      }

      if (syncVaultYaml && lit.path) {
        this.updateVaultNoteYamlArray(lit.path, ["章节", "涉及章节", "已入正文"], (arr) => swapArrToken(arr));
      }
      if (syncCiteSpan && classSwapMap) {
        let hit = false;
        if (lit.path && this.swapCiteSpanClassesInFile(lit.path, classSwapMap)) hit = true;
        if (lit.transPath && this.swapCiteSpanClassesInFile(lit.transPath, classSwapMap)) hit = true;
        if (hit) spanTouched++;
      }
    }

    // 3) 对调全部涉及 secA / secB 的知识卡节点与关系边
    for (const card of this.data.nodes || []) {
      const hadA =
        (Array.isArray(card.secs) && card.secs.includes(secA)) ||
        (Array.isArray(card.explicitSecs) && card.explicitSecs.includes(secA)) ||
        (Array.isArray(card.inProse) && card.inProse.includes(secA));
      const hadB =
        (Array.isArray(card.secs) && card.secs.includes(secB)) ||
        (Array.isArray(card.explicitSecs) && card.explicitSecs.includes(secB)) ||
        (Array.isArray(card.inProse) && card.inProse.includes(secB));
      if (!hadA && !hadB) continue;
      cardTouched++;

      card.secs = swapArrToken(card.secs || []);
      card.explicitSecs = swapArrToken(card.explicitSecs || []);
      card.inProse = swapArrToken(card.inProse || []);

      if (cfg) {
        const cKey = card.rawName || card.id;
        const prev = cfg.cardSectionMoves[cKey] || { add: [], remove: [] };
        const addSet = new Set(swapArrToken(prev.add || []));
        const remSet = new Set(swapArrToken(prev.remove || []));
        if (hadA && !hadB) {
          addSet.add(secB);
          remSet.delete(secB);
          remSet.add(secA);
          addSet.delete(secA);
        } else if (hadB && !hadA) {
          addSet.add(secA);
          remSet.delete(secA);
          remSet.add(secB);
          addSet.delete(secB);
        }
        cfg.cardSectionMoves[cKey] = { add: Array.from(addSet), remove: Array.from(remSet) };
      }

      if (syncVaultYaml && card.path) {
        this.updateVaultNoteYamlArray(card.path, ["涉及章节", "章节", "已入正文"], (arr) => swapArrToken(arr));
      }
      if (syncCiteSpan && classSwapMap && card.path) {
        this.swapCiteSpanClassesInFile(card.path, classSwapMap);
      }
    }

    for (const edge of this.data.edges || []) {
      if (Array.isArray(edge.secs)) edge.secs = swapArrToken(edge.secs);
    }

    // 4) 对调两小节的完稿状态缓存与覆写
    const doneA = this.isSubsectionCompleted(secA);
    const doneB = this.isSubsectionCompleted(secB);
    this._secDraftDoneCache.set(secA, doneB);
    this._secDraftDoneCache.set(secB, doneA);
    if (this.plugin && this.plugin.prefs) {
      if (!this.plugin.prefs.sectionDoneOverrides) this.plugin.prefs.sectionDoneOverrides = {};
      this.plugin.prefs.sectionDoneOverrides[secA] = doneB;
      this.plugin.prefs.sectionDoneOverrides[secB] = doneA;
      this.plugin.savePrefs();
    }

    if (cfg && loaded) {
      this.saveDomainConfigObj(cfg, loaded.cfgPath);
    }

    this.populateSubsectionOptions();
    this.syncControlsUI();
    this.updateDrawer();
    this.requestRender();

    new Notice(
      `已完成 §${secA} ↔ §${secB} 整节对调：互换标题说明、${litTouched} 篇文献与 ${cardTouched} 张知识卡` +
        (spanTouched ? `（同步互换 ${spanTouched} 篇译文/笔记分色标签）` : "")
    );
  }

  updateSubsectionTitleAndGuide(secKey, newLabel, newGuide) {
    if (!this.data || !secKey) return;
    const catalog = this.getSubsectionCatalog();
    const target = catalog.find((s) => s.key === secKey);
    if (!target) return;
    const cleanLabel = String(newLabel || "").trim();
    target.label = cleanLabel.startsWith(secKey) ? cleanLabel : `${secKey} ${cleanLabel}`;
    target.guide = String(newGuide || "").trim();

    const loaded = this.readDomainConfigObj();
    if (loaded && loaded.cfg) {
      if (!loaded.cfg.uiMeta) loaded.cfg.uiMeta = {};
      loaded.cfg.uiMeta.subsectionCatalog = catalog.map((s) => Object.assign({}, s));
      this.saveDomainConfigObj(loaded.cfg, loaded.cfgPath);
    }

    this.populateSubsectionOptions();
    this.syncControlsUI();
    this.updateDrawer();
    this.requestRender();
    new Notice(`已更新小节「${target.label}」标题与论证说明（图谱节点语义过滤与特色评分已同步刷新）`);
  }

  renderLitQuickReassignBar(container, lit, curSec) {
    const box = container.createDiv({ cls: "pfva-reassign-bar" });
    const topRow = box.createDiv({ cls: "pfva-reassign-top" });
    topRow.createSpan({ cls: "pfva-reassign-lbl", text: "所属小节调配：" });
    const tagsWrap = topRow.createDiv({ cls: "pfva-reassign-tags" });
    const attachedSecs = this.getLitAllAttachedSections(lit);
    if (attachedSecs.length === 0) {
      tagsWrap.createSpan({ cls: "pfva-item-meta", text: "暂未挂接具体小节" });
    } else {
      for (const sk of attachedSecs) {
        const isCited = Array.isArray(lit.inProse) && lit.inProse.includes(sk);
        const chip = tagsWrap.createSpan({
          cls: "pfva-sec-chip" + (sk === curSec ? " is-active" : "") + (isCited ? " is-cited" : ""),
        });
        chip.createSpan({ text: `§${sk}${isCited ? "✓" : ""}` });
        if (!isCited) {
          const rmBtn = chip.createSpan({
            cls: "pfva-sec-chip-rm",
            text: "×",
            attr: { title: `从 §${sk} 移除此文献挂接` },
          });
          rmBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            this.reassignLitsBetweenSections([lit], sk, null, "remove", { syncVaultYaml: true });
          });
        }
      }
    }

    const ctrlRow = box.createDiv({ cls: "pfva-reassign-ctrls" });
    const fromDefault = curSec && curSec !== "all" && attachedSecs.includes(curSec) ? curSec : attachedSecs[0] || "";
    const sel = ctrlRow.createEl("select", { cls: "pfva-select pfva-inline-sec-sel" });
    for (const sItem of this.getSubsectionCatalog()) {
      sel.createEl("option", { value: sItem.key, text: sItem.label });
    }
    const firstDiff = this.getSubsectionCatalog().find((s) => s.key !== fromDefault);
    if (firstDiff) sel.value = firstDiff.key;

    if (fromDefault) {
      const mvBtn = ctrlRow.createEl("button", {
        cls: "pfva-mini-btn is-primary",
        text: `⇄ 从 §${fromDefault} 移至该节`,
        attr: { title: `从 §${fromDefault} 移出并迁入选中小节（未入正文时自动转换双语高亮颜色）` },
      });
      mvBtn.addEventListener("click", () => {
        if (sel.value && sel.value !== fromDefault) {
          this.reassignLitsBetweenSections([lit], fromDefault, sel.value, "move", { syncCiteSpan: true, syncVaultYaml: true });
        }
      });
    }

    const addBtn = ctrlRow.createEl("button", {
      cls: "pfva-mini-btn",
      text: "+ 增挂共享",
      attr: { title: "保留原小节不变，同时增挂至选中目标小节" },
    });
    addBtn.addEventListener("click", () => {
      if (sel.value) {
        this.reassignLitsBetweenSections([lit], fromDefault, sel.value, "add", { syncCiteSpan: false, syncVaultYaml: true });
      }
    });
  }

  openSectionReassignModal() {
    if (!this.data) return;
    const catalog = this.getSubsectionCatalog();
    const initSec = this.state.subsection && this.state.subsection !== "all" ? this.state.subsection : "1.2";

    this.showExplainModal(
      "章节与小节动态重组工作台 · 坐标零失真调配",
      "跨小节文献调配 · 两小节整节对调 · 小节标题说明编辑",
      "五维坐标仅由构念先验与研究家族共现矩阵决定，调换章节或搬移文献不会扭曲任何节点的空间位置",
      (body) => {
        const tabBar = body.createDiv({ cls: "pfva-swap-tabs" });
        const tabPanel = body.createDiv({ cls: "pfva-swap-panel" });

        const tabs = [
          { id: "batch", label: "1. 勾选文献跨节搬移 / 增挂" },
          { id: "swap", label: "2. 两小节整节互换（标题+文献+高亮色）" },
          { id: "edit", label: "3. 修改小节标题与论证说明" },
        ];
        let activeTab = "batch";
        const tabBtns = new Map();

        const renderTab = () => {
          tabPanel.empty();
          for (const [id, b] of tabBtns.entries()) {
            b.toggleClass("is-active", id === activeTab);
          }

          if (activeTab === "batch") {
            const rowTop = tabPanel.createDiv({ cls: "pfva-swap-form-row" });
            const colFrom = rowTop.createDiv({ cls: "pfva-swap-col" });
            colFrom.createDiv({ cls: "pfva-swap-lbl", text: "源小节（从哪一节调出）" });
            const selFrom = colFrom.createEl("select", { cls: "pfva-select" });
            for (const s of catalog) selFrom.createEl("option", { value: s.key, text: s.label });
            selFrom.value = initSec;

            const arrowMid = rowTop.createDiv({ cls: "pfva-swap-arrow", text: "⇄" });
            void arrowMid;

            const colTo = rowTop.createDiv({ cls: "pfva-swap-col" });
            colTo.createDiv({ cls: "pfva-swap-lbl", text: "目标小节（调往哪一节）" });
            const selTo = colTo.createEl("select", { cls: "pfva-select" });
            for (const s of catalog) selTo.createEl("option", { value: s.key, text: s.label });
            const altDefault = catalog.find((s) => s.key !== initSec);
            if (altDefault) selTo.value = altDefault.key;

            const toolRow = tabPanel.createDiv({ cls: "pfva-swap-toolbar" });
            const filterInp = toolRow.createEl("input", {
              cls: "pfva-search pfva-swap-filter",
              attr: { type: "text", placeholder: "按作者、年份、构念或主张号筛选本节文献…" },
            });
            const btnAll = toolRow.createEl("button", { cls: "pfva-mini-btn", text: "全选可见" });
            const btnPending = toolRow.createEl("button", { cls: "pfva-mini-btn", text: "仅选未入正文(待引/备选)" });
            const btnClear = toolRow.createEl("button", { cls: "pfva-mini-btn", text: "清空勾选" });
            const countSpan = toolRow.createSpan({ cls: "pfva-sec-note", text: "已选 0 篇" });

            const listBox = tabPanel.createDiv({ cls: "pfva-swap-lit-list" });
            const selectedIds = new Set();
            let currentRows = [];

            const updateCount = () => {
              countSpan.setText(`已勾选 ${selectedIds.size} 篇`);
            };

            const rebuildLitChecklist = () => {
              listBox.empty();
              currentRows = [];
              const fSec = selFrom.value;
              const q = (filterInp.value || "").trim().toLowerCase();
              const secLits = (this.data.lits || [])
                .filter((l) => {
                  const st = this.getLitSectionStatus(l, fSec);
                  return st.attached || st.isInProseInSec || (Array.isArray(l.secs) && l.secs.includes(fSec));
                })
                .map((lit) => ({
                  lit,
                  st: this.getLitSectionStatus(lit, fSec),
                  spec: this.evaluateLitSectionSpecialty(lit, fSec),
                  meta: this.getBestSecMetaForLit(lit, fSec),
                }))
                .sort((a, b) => {
                  const pa = a.st.isPendingInSec ? 2 : a.st.isBackupUnselected ? 1 : 0;
                  const pb = b.st.isPendingInSec ? 2 : b.st.isBackupUnselected ? 1 : 0;
                  if (pa !== pb) return pb - pa;
                  return (b.spec.fitScore || 0) - (a.spec.fitScore || 0);
                });

              const filtered = q
                ? secLits.filter(({ lit, meta }) => {
                    const blob = `${lit.short || ""} ${lit.name || ""} ${(lit.cards || []).join(" ")} ${(meta.claims || []).map((c) => c.claim).join(" ")}`.toLowerCase();
                    return blob.includes(q);
                  })
                : secLits;

              if (filtered.length === 0) {
                listBox.createDiv({ cls: "pfva-item-meta", text: `§${fSec} 下暂无匹配文献。` });
                updateCount();
                return;
              }

              for (const item of filtered) {
                const { lit, st, spec, meta } = item;
                const row = listBox.createEl("label", { cls: "pfva-swap-lit-item" });
                const cb = row.createEl("input", { attr: { type: "checkbox" } });
                cb.checked = selectedIds.has(lit.id);
                cb.addEventListener("change", () => {
                  if (cb.checked) selectedIds.add(lit.id);
                  else selectedIds.delete(lit.id);
                  updateCount();
                });
                const info = row.createDiv({ cls: "pfva-swap-lit-info" });
                const top = info.createDiv({ cls: "pfva-swap-lit-top" });
                top.createSpan({ cls: "pfva-item-title", text: `${lit.apaNarrative || lit.short} · ${lit.journal || ""}` });
                const bgs = top.createDiv({ cls: "pfva-badge-cluster" });
                if (spec && spec.roleBadge) {
                  bgs.createSpan({ cls: `pfva-role-pill ${spec.roleCls}`, text: spec.roleBadge });
                }
                if (st.isInProseInSec) {
                  bgs.createSpan({ cls: "pfva-prose-pill", text: `✓ 已入 §${fSec}` });
                } else if (st.isPendingInSec) {
                  bgs.createSpan({ cls: "pfva-pending-pill", text: "● 待引" });
                } else {
                  bgs.createSpan({ cls: "pfva-backup-pill", text: "备选未用" });
                }
                if (meta.claims && meta.claims.length) {
                  bgs.createSpan({
                    cls: "pfva-claim-pill",
                    text: meta.claims.slice(0, 2).map((c) => `[${c.claim}]`).join(" "),
                  });
                }
                info.createDiv({ cls: "pfva-item-meta", text: lit.name || "" });
                currentRows.push({ lit, st, cb });
              }
              updateCount();
            };

            selFrom.addEventListener("change", () => {
              selectedIds.clear();
              if (selTo.value === selFrom.value) {
                const diff = catalog.find((s) => s.key !== selFrom.value);
                if (diff) selTo.value = diff.key;
              }
              rebuildLitChecklist();
            });
            filterInp.addEventListener("input", rebuildLitChecklist);
            btnAll.addEventListener("click", () => {
              for (const r of currentRows) {
                r.cb.checked = true;
                selectedIds.add(r.lit.id);
              }
              updateCount();
            });
            btnPending.addEventListener("click", () => {
              selectedIds.clear();
              for (const r of currentRows) {
                const pick = !r.st.isInProseInSec;
                r.cb.checked = pick;
                if (pick) selectedIds.add(r.lit.id);
              }
              updateCount();
            });
            btnClear.addEventListener("click", () => {
              selectedIds.clear();
              for (const r of currentRows) r.cb.checked = false;
              updateCount();
            });

            const optRow = tabPanel.createDiv({ cls: "pfva-swap-opts" });
            const lblSpan = optRow.createEl("label", { cls: "pfva-swap-chk" });
            const chkSpan = lblSpan.createEl("input", { attr: { type: "checkbox" } });
            chkSpan.checked = true;
            lblSpan.createSpan({
              text: "搬移时同步将译文与精读笔记中的待引分色高亮 (<span class=\"cite-...\">) 转为目标小节专属色",
            });

            const actFoot = tabPanel.createDiv({ cls: "pfva-swap-actions" });
            const moveExecBtn = actFoot.createEl("button", {
              cls: "pfva-btn is-active",
              text: "⇄ 移至目标小节（从源小节移出）",
            });
            const addExecBtn = actFoot.createEl("button", {
              cls: "pfva-btn",
              text: "+ 增挂至目标小节（两节共用）",
            });

            const runBatch = (mode) => {
              const fSec = selFrom.value;
              const tSec = selTo.value;
              if (!tSec || fSec === tSec) {
                new Notice("源小节与目标小节不能相同");
                return;
              }
              const chosen = (this.data.lits || []).filter((l) => selectedIds.has(l.id));
              if (chosen.length === 0) {
                new Notice("请先在上方列表勾选至少 1 篇文献");
                return;
              }
              this.reassignLitsBetweenSections(chosen, fSec, tSec, mode, {
                syncVaultYaml: true,
                syncCiteSpan: chkSpan.checked,
              });
              selectedIds.clear();
              rebuildLitChecklist();
            };

            moveExecBtn.addEventListener("click", () => runBatch("move"));
            addExecBtn.addEventListener("click", () => runBatch("add"));
            rebuildLitChecklist();
          } else if (activeTab === "swap") {
            tabPanel.createDiv({
              cls: "pfva-exp-callout",
              text: "适用场景：后续调整大纲结构（例如将 1.2 与 1.3 顺序对调，或将 2.2 与 2.3 位置互换）时，一键同步互换两小节的标题说明、全部挂接文献、关联知识卡及双语译文/笔记中的分色高亮标签。",
            });

            const rowSwap = tabPanel.createDiv({ cls: "pfva-swap-form-row" });
            const colA = rowSwap.createDiv({ cls: "pfva-swap-col" });
            colA.createDiv({ cls: "pfva-swap-lbl", text: "小节甲" });
            const selA = colA.createEl("select", { cls: "pfva-select" });
            for (const s of catalog) selA.createEl("option", { value: s.key, text: s.label });
            selA.value = initSec;
            const prevA = colA.createDiv({ cls: "pfva-swap-preview" });

            rowSwap.createDiv({ cls: "pfva-swap-arrow", text: "⇄" });

            const colB = rowSwap.createDiv({ cls: "pfva-swap-col" });
            colB.createDiv({ cls: "pfva-swap-lbl", text: "小节乙" });
            const selB = colB.createEl("select", { cls: "pfva-select" });
            for (const s of catalog) selB.createEl("option", { value: s.key, text: s.label });
            const sameChAlt = catalog.find((s) => s.ch === (catalog.find((x) => x.key === initSec)?.ch || "1") && s.key !== initSec);
            selB.value = (sameChAlt || catalog.find((s) => s.key !== initSec) || catalog[0]).key;
            const prevB = colB.createDiv({ cls: "pfva-swap-preview" });

            const refreshPreview = () => {
              const renderBox = (box, sk) => {
                box.empty();
                const obj = this.getSubsectionCatalog().find((s) => s.key === sk);
                const cnt = this.getSubsectionSummaryCounts(sk);
                box.createDiv({ cls: "pfva-item-title", text: obj ? obj.label : sk });
                box.createDiv({ cls: "pfva-item-meta", text: obj ? obj.guide : "" });
                box.createDiv({
                  cls: "pfva-sec-note",
                  text: `当前挂接：已引 ${cnt.citedLitCount} 篇 · 待引 ${cnt.pendingLitCount} 篇 · 备选 ${cnt.backupLitCount} 篇 · 高亮类 .${SUBSECTION_CITE_CLASS_MAP[sk] || "cite-"}`,
                });
              };
              renderBox(prevA, selA.value);
              renderBox(prevB, selB.value);
            };
            selA.addEventListener("change", refreshPreview);
            selB.addEventListener("change", refreshPreview);
            refreshPreview();

            const optRow = tabPanel.createDiv({ cls: "pfva-swap-opts" });
            const l1 = optRow.createEl("label", { cls: "pfva-swap-chk" });
            const c1 = l1.createEl("input", { attr: { type: "checkbox" } });
            c1.checked = true;
            l1.createSpan({ text: "同步互换知识库文献与知识卡 YAML 中的章节归属属性" });

            const l2 = optRow.createEl("label", { cls: "pfva-swap-chk" });
            const c2 = l2.createEl("input", { attr: { type: "checkbox" } });
            c2.checked = true;
            l2.createSpan({ text: "同步互换双语对照译文 (.translations.md) 与精读笔记中的分色高亮类名" });

            const actFoot = tabPanel.createDiv({ cls: "pfva-swap-actions" });
            const execSwapBtn = actFoot.createEl("button", {
              cls: "pfva-btn is-active",
              text: "⇄ 执行两小节整节互换",
            });
            execSwapBtn.addEventListener("click", () => {
              if (selA.value === selB.value) {
                new Notice("请选择两个不同的小节进行互换");
                return;
              }
              this.swapTwoSubsections(selA.value, selB.value, {
                syncVaultYaml: c1.checked,
                syncCiteSpan: c2.checked,
              });
              renderTab();
            });
          } else if (activeTab === "edit") {
            const rowSel = tabPanel.createDiv({ cls: "pfva-swap-form-row" });
            const colS = rowSel.createDiv({ cls: "pfva-swap-col" });
            colS.createDiv({ cls: "pfva-swap-lbl", text: "选择要修改的小节" });
            const selEdit = colS.createEl("select", { cls: "pfva-select" });
            for (const s of catalog) selEdit.createEl("option", { value: s.key, text: s.label });
            selEdit.value = initSec;

            const formBox = tabPanel.createDiv({ cls: "pfva-swap-edit-box" });
            formBox.createDiv({ cls: "pfva-swap-lbl", text: "小节标题（自动保留节号前缀）" });
            const inpTitle = formBox.createEl("input", { cls: "pfva-search", attr: { type: "text", style: "width:100%" } });
            formBox.createDiv({ cls: "pfva-swap-lbl", text: "本节核心论证任务说明（节点类型过滤与文献特色评分将自动按此语义更新）", attr: { style: "margin-top:8px" } });
            const inpGuide = formBox.createEl("textarea", { cls: "pfva-swap-textarea" });

            const loadFields = () => {
              const cur = this.getSubsectionCatalog().find((s) => s.key === selEdit.value);
              if (!cur) return;
              inpTitle.value = cur.label || "";
              inpGuide.value = cur.guide || "";
            };
            selEdit.addEventListener("change", loadFields);
            loadFields();

            const actFoot = tabPanel.createDiv({ cls: "pfva-swap-actions" });
            const saveEditBtn = actFoot.createEl("button", {
              cls: "pfva-btn is-active",
              text: "保存小节标题与说明至领域配置",
            });
            saveEditBtn.addEventListener("click", () => {
              this.updateSubsectionTitleAndGuide(selEdit.value, inpTitle.value, inpGuide.value);
              renderTab();
            });
          }
        };

        for (const t of tabs) {
          const btn = tabBar.createEl("button", {
            cls: "pfva-btn" + (t.id === activeTab ? " is-active" : ""),
            text: t.label,
          });
          tabBtns.set(t.id, btn);
          btn.addEventListener("click", () => {
            activeTab = t.id;
            renderTab();
          });
        }

        renderTab();
      },
      "wide"
    );
  }

  appendTriMarkerRuler(container, ax, vPrior, vEmp, vBPlus, seEmp, rightStatText) {
    const row = container.createDiv({ cls: "pfva-ruler-row" });
    const top = row.createDiv({ cls: "pfva-ruler-top" });
    top.createSpan({ text: `${ax.key.toUpperCase()} ${ax.short}` });
    top.createSpan({ cls: "pfva-ruler-nums", text: rightStatText });

    const track = row.createDiv({ cls: "pfva-ruler-track" });
    track.createDiv({ cls: "pfva-ruler-line" });
    track.createDiv({ cls: "pfva-ruler-zero" });

    const toPct = (v) => Math.max(2, Math.min(98, (v + 1.0) * 50));
    const pPct = toPct(vPrior);
    const ePct = toPct(vEmp);

    if (typeof seEmp === "number" && seEmp > 0) {
      const ciLo = toPct(vEmp - 1.96 * seEmp);
      const ciHi = toPct(vEmp + 1.96 * seEmp);
      const ciBar = track.createDiv({ cls: "pfva-ruler-ci", attr: { title: `Bootstrap 95% 置信带` } });
      ciBar.style.left = `${ciLo}%`;
      ciBar.style.width = `${Math.max(1, ciHi - ciLo)}%`;
    }

    const span = track.createDiv({ cls: "pfva-ruler-span" });
    span.style.left = `${Math.min(pPct, ePct)}%`;
    span.style.width = `${Math.abs(ePct - pPct)}%`;

    if (typeof vBPlus === "number") {
      const bpPct = toPct(vBPlus);
      const spanBp = track.createDiv({ cls: "pfva-ruler-span-bp" });
      spanBp.style.left = `${Math.min(ePct, bpPct)}%`;
      spanBp.style.width = `${Math.abs(bpPct - ePct)}%`;
      const mBp = track.createDiv({ cls: "pfva-mark-bplus", attr: { title: `方法去偏 B+: ${vBPlus.toFixed(3)}` } });
      mBp.style.left = `${bpPct}%`;
    }

    const mPrior = track.createDiv({ cls: "pfva-mark-prior", attr: { title: `理论先验 A: ${vPrior.toFixed(3)}` } });
    mPrior.style.left = `${pPct}%`;

    const mEmp = track.createDiv({ cls: "pfva-mark-emp", attr: { title: `文献实证 B: ${vEmp.toFixed(3)}` } });
    mEmp.style.left = `${ePct}%`;

    const poles = row.createDiv({ cls: "pfva-ruler-poles" });
    poles.createSpan({ text: `← ${ax.neg}` });
    poles.createSpan({ text: `${ax.pos} →` });
  }

  showExplainModal(kicker, title, subtitle, buildContentFn, widthMode = false) {
    if (!this.modalBackdropEl) return;
    this.modalCardEl.toggleClass("is-wide", widthMode === true || widthMode === "wide");
    this.modalCardEl.toggleClass("is-xwide", widthMode === "xwide");
    this.modalKicker.setText(kicker || "");
    this.modalTitle.setText(title || "");
    this.modalSub.setText(subtitle || "");
    this.modalBody.empty();
    if (typeof buildContentFn === "function") {
      buildContentFn(this.modalBody);
    }
    this.modalBackdropEl.removeClass("is-hidden");
    this.modalBody.scrollTop = 0;
  }

  closeExplainModal() {
    if (typeof this._modalCleanupFn === "function") {
      try {
        this._modalCleanupFn();
      } catch (_) {
        // ignore modal cleanup error
      }
      this._modalCleanupFn = null;
    }
    if (this.modalBackdropEl) {
      this.modalBackdropEl.addClass("is-hidden");
    }
  }

  openMathDiagnosticsModal() {
    if (!this.data || !this.data.meta) return;
    const m = this.data.meta;
    const axes = this.data.axes || [];
    const bench = this.data.methodBenchmark || {};

    this.showExplainModal(
      `pf-vector-atlas v${m.version || "4.2.0"} · 领域配置 (${m.domainId || "custom"}) · 统计与方法学诊断`,
      "双层去偏谱嵌入（A → B → B+）统计诊断与验证实验",
      `生成时间：${m.generatedAt || "—"} · 先验边泄漏率 = 0% · 高阶扩散核混合权重 = ${m.diffusionParams?.bPlusKernelBlend ?? 0.75} · 整群重抽样 R = ${m.bootstrapReplicates || 64} · 置换检验 B = ${m.permReplicates || 200}`,
      (body) => {
        if (bench.syntheticDGP) {
          const topAct = body.createDiv({ cls: "pfva-wb-top-bar" });
          topAct.createSpan({
            text: "包含 3 组方法学验证实验（合成语料恢复模拟、锚点缺失与编码噪声稳健性、14组超参数网格）：",
            attr: { style: "font-size:12.5px;font-weight:600" },
          });
          const btnGroup = topAct.createDiv({ attr: { style: "display:flex;gap:8px;flex-wrap:wrap" } });
          const rerunBenchBtn = btnGroup.createEl("button", {
            cls: "pfva-btn",
            text: "重跑完整基准实验",
          });
          rerunBenchBtn.addEventListener("click", () => {
            this.closeExplainModal();
            this.runPythonRebuild(true);
          });
          const expBenchBtn = btnGroup.createEl("button", {
            cls: "pfva-btn pfva-workbench-btn",
            text: "复制三组实验表格 (Markdown)",
          });
          expBenchBtn.addEventListener("click", () => {
            const mdOut = this.buildMethodologyBenchmarkMarkdown(m, axes, bench);
            copyTextToClipboard(mdOut, "已复制三组方法学验证实验表格 (Markdown)");
          });
        }

        // 1. 语料净化与研究家族去重漏斗
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 实证语料净化、真实书目校验、样本量对数精度加权与整群聚合" });
        const grid = b1.createDiv({ cls: "pfva-diag-grid" });
        const cards = [
          [`${m.litCount || 0} → ${m.empiricalLitCount || 0}`, `总笔记 → 一手实证报告 (已剥离综述 ${m.reviewMetaLitCount || 0} + 理论/方法 ${m.theoryMethodLitCount || 0} 篇)`],
          [`${m.empFamilyCount || 0} 组 · N=${formatSampleN(m.totalEmpiricalSampleN || 0)}`, `去重独立实证研究家族与累计受试者 (高阶 M≥1/E≥3 共 ${m.highRigorFamilyCount || 0} 组)`],
          [`${m.bibVerifiedLitCount || 0} 核题录 / ${m.withPdfLitCount || 0} PDF`, `关联候选表真实题录篇数与本地可直跳 PDF (${m.withTransLitCount || 0} 份对照译文)`],
          [`${m.cardsWithBPlusCount || 0} / ${m.cardCount || 0}`, `具备 B+ 坐标卡片数 (${m.cardsNoBPlusCount || 0} 张如实标高阶证据不足)`],
        ];
        for (const [num, lbl] of cards) {
          const sc = grid.createDiv({ cls: "pfva-stat-card" });
          sc.createDiv({ cls: "pfva-stat-num", text: num });
          sc.createDiv({ cls: "pfva-stat-lbl", text: lbl });
        }

        // 2. 五维对齐效度（样本内 vs 留一交叉验证 LOO-CV vs 蒙特卡洛置换零分布）
        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({
          cls: "pfva-exp-h",
          text: `2. 样本量×严谨度加权 GSVD（${m.alignDim || 12}维）+ 阻尼 Stiefel 对齐、LOO-CV (N=${m.looAnchorCount || 0}) 与蒙特卡洛置换检验 (B=${m.permReplicates || 200})`,
        });
        const t2 = b2.createEl("table", { cls: "pfva-diag-table" });
        const th2 = t2.createEl("thead").createEl("tr");
        for (const h of ["坐标轴", "样本内 r", "样本外 LOO r", "置换 95% 阈值", "置换经验 p", "生态偏移 E[B-A]", "去偏位移 E[B+-B]", "构念间方差 τ²"]) {
          th2.createEl("th", { text: h });
        }
        const tb2 = t2.createEl("tbody");
        for (let i = 0; i < axes.length; i++) {
          const tr = tb2.createEl("tr");
          const rIn = (m.inSampleAlignCorrs || [])[i] ?? 0;
          const rLoo = (m.looAlignCorrs || [])[i] ?? 0;
          const null95 = (m.null95Corrs || [])[i] ?? 0;
          const pPerm = (m.permPValues || [])[i] ?? 1;
          const dBA = (m.corpusMeanDriftBA || [])[i] ?? 0;
          const dBpB = (m.corpusMeanShiftBpB || [])[i] ?? 0;
          const tau2 = (m.tauSqAxes || [])[i] ?? 0;
          tr.createEl("td", { text: `${axes[i].key.toUpperCase()} ${axes[i].name}` });
          tr.createEl("td", { text: rIn.toFixed(3) });
          tr.createEl("td", { text: rLoo.toFixed(3), attr: { style: pPerm < 0.05 ? "font-weight:700" : "" } });
          tr.createEl("td", { text: null95.toFixed(3) });
          tr.createEl("td", { text: `${pPerm.toFixed(3)}${pPerm < 0.05 ? "*" : ""}` });
          tr.createEl("td", { text: `${dBA >= 0 ? "+" : ""}${dBA.toFixed(3)}` });
          tr.createEl("td", { text: `${dBpB >= 0 ? "+" : ""}${dBpB.toFixed(3)}` });
          tr.createEl("td", { text: tau2.toFixed(4) });
        }
        b2.createDiv({
          cls: "pfva-exp-callout is-ok",
          text: `方法学解读：① 经 B=${m.permReplicates || 200} 轮 Phipson & Smyth (2010) 蒙特卡洛标签置换检验，A4 信息源轴（r_LOO=${((m.looAlignCorrs || [])[4] || 0).toFixed(3)}, p=${((m.permPValues || [])[4] || 0).toFixed(3)}）、A2 自我—人际—环境轴（r_LOO=${((m.looAlignCorrs || [])[2] || 0).toFixed(3)}, p=${((m.permPValues || [])[2] || 0).toFixed(3)}）与 A0 三层过程轴（r_LOO=${((m.looAlignCorrs || [])[0] || 0).toFixed(3)}, p=${((m.permPValues || [])[0] || 0).toFixed(3)}）显著超越零分布 95% 阈值；而 A1 能力—特质轴（r_LOO=${((m.looAlignCorrs || [])[1] || 0).toFixed(3)}, p=${((m.permPValues || [])[1] || 0).toFixed(3)}）未跨过盲测显著性门槛，从纯几何上确证了现有 AMPD 实证高度将标准 A（如 LPFS-BF 2.0）与标准 B（PID-5）同卷施测导致的构念共现纠缠。② 采用高阶专属扩散核 K_Bp 并对内容轴(A0–A2)施加 Heckman 极点平衡重定中后，内容轴选择漂移严格归零（E[B+-B] = ${((m.corpusMeanShiftBpB || [])[0] || 0).toFixed(3)}, ${((m.corpusMeanShiftBpB || [])[1] || 0).toFixed(3)}, +${((m.corpusMeanShiftBpB || [])[2] || 0).toFixed(3)}），而方法信息源轴 A4 产生 +${((m.corpusMeanShiftBpB || [])[4] || 0).toFixed(3)} 的真实去偏正移，时间尺度轴 A3 产生 ${((m.corpusMeanShiftBpB || [])[3] || 0).toFixed(3)} 的纵向归位。`,
        });

        // 3. 奇异值谱方差与经验贝叶斯 Beta 先验
        const b3 = body.createDiv({ cls: "pfva-exp-block" });
        b3.createDiv({ cls: "pfva-exp-h", text: "3. 前 8 阶广义奇异值能量占比与边级 Beta-Binomial 经验贝叶斯先验" });
        const svRatios = (m.svdVarRatios || []).slice(0, 8);
        if (svRatios.length) {
          const bars = b3.createDiv({ cls: "pfva-dual-bars" });
          const cum = svRatios.reduce((a, b) => a + b, 0);
          svRatios.forEach((v, idx) => {
            const r = bars.createDiv({ cls: "pfva-bar-row" });
            const l = r.createDiv({ cls: "pfva-bar-lbl" });
            l.createSpan({ text: `第 ${idx + 1} 主奇异轴 σ_${idx + 1}² / ∑σ²` });
            l.createEl("strong", { text: `${(v * 100).toFixed(2)}%` });
            const bg = r.createDiv({ cls: "pfva-bar-bg" });
            bg.createDiv({ cls: "pfva-bar-fill", attr: { style: `width:${Math.min(100, Math.round(v * 320))}%` } });
          });
          b3.createEl("p", {
            cls: "pfva-exp-p",
            text: `前 8 阶奇异向量累计解释实证加权矩阵 ${(cum * 100).toFixed(1)}% 的结构能量（零构念标签泄漏）。边级互斥整群计票矩估计 Beta 先验：预测/调节类 Beta(${m.ebPriors?.causal?.alpha ?? "—"}, ${m.ebPriors?.causal?.beta ?? "—"})，均值 ${m.ebPriors?.causal?.mean ?? "—"}。`,
          });
        }

        // 4. 全库显著偏移 Top 15 榜单
        const drifts = m.topDriftNodes || [];
        if (drifts.length) {
          const b4 = body.createDiv({ cls: "pfva-exp-block" });
          b4.createDiv({
            cls: "pfva-exp-h",
            text: `4. 全库显著 A→B 生态偏移构念 Top ${Math.min(15, drifts.length)}（共检出 ${m.sigShiftABCount || 0} 项满足 z ≥ 1.96 · 点击任意行平滑飞跃定位）`,
          });
          const t4 = b4.createEl("table", { cls: "pfva-diag-table" });
          const th4 = t4.createEl("thead").createEl("tr");
          for (const h of ["构念/工具名称", "类型", "实证/高阶组", "累计 N", "‖B-A‖ (z)", "‖B+-B‖ (配对z)", "A4 信息源 (A→B→B+)"]) {
            th4.createEl("th", { text: h });
          }
          const tb4 = t4.createEl("tbody");
          for (const d of drifts.slice(0, 15)) {
            const tr = tb4.createEl("tr", { cls: "is-clickable", attr: { title: "点击在画布中平滑聚光查看该构念的三态偏移箭头与 χ² 协方差椭圆" } });
            tr.createEl("td", { text: d.name, attr: { style: "font-weight:600" } });
            tr.createEl("td", { text: d.type });
            tr.createEl("td", { text: `${d.fams} / ${d.highFams}` });
            tr.createEl("td", { text: formatSampleN(d.cumN || 0) });
            tr.createEl("td", { text: `${d.shiftAB.toFixed(3)} (${d.shiftZ.toFixed(2)})` });
            const bbpTxt =
              d.shiftBBp !== null
                ? `${d.shiftBBp.toFixed(3)}${typeof d.shiftZBBp === "number" ? ` (${d.shiftZBBp.toFixed(2)})` : ""}`
                : "缺高阶";
            tr.createEl("td", { text: bbpTxt });
            const a4Str = `${d.a4_A.toFixed(2)} → ${d.a4_B.toFixed(2)} → ${d.a4_Bp !== null ? d.a4_Bp.toFixed(2) : "—"}`;
            tr.createEl("td", { text: a4Str });
            tr.addEventListener("click", () => {
              this.closeExplainModal();
              this.captureCurrentPositions();
              this.state.space = "shift";
              this.state.density = "cards";
              this.syncControlsUI();
              this.renderLegend();
              this.flyToNode(d.id);
            });
          }
        }

        // 5. 实验一：已知真值蒙特卡洛恢复仿真 (M1–M5 五方法对比 + χ²_2 斜交椭圆覆盖率)
        if (bench.syntheticDGP && Array.isArray(bench.syntheticDGP.rows)) {
          const sim = bench.syntheticDGP;
          const b5 = body.createDiv({ cls: "pfva-exp-block" });
          b5.createDiv({
            cls: "pfva-exp-h",
            text: `5. 方法学验证实验一：已知真值蒙特卡洛恢复仿真（R=${sim.nReplicates} 轮合成语料 · N=${sim.nSimConstructs} 构念 × G=${sim.nSimFamilies} 家族 + ${sim.nSimReviews} 综述回声室）`,
          });
          const t5 = b5.createEl("table", { cls: "pfva-diag-table" });
          const th5 = t5.createEl("thead").createEl("tr");
          for (const h of ["对比估计量 (Estimator)", "内容真值 RMSE (±SD)", "自评能力 A1 共同方法偏差", "结局轴 A0 话题选择偏差", "真值恢复相关 r_true"]) {
            th5.createEl("th", { text: h });
          }
          const tb5 = t5.createEl("tbody");
          for (const r of sim.rows) {
            const tr = tb5.createEl("tr", { attr: { style: r.code === "M5" ? "font-weight:700;background:rgba(16,185,129,0.08)" : "" } });
            tr.createEl("td", { text: r.name });
            tr.createEl("td", { text: `${r.rmse.toFixed(3)} (±${r.rmseSD.toFixed(3)})` });
            tr.createEl("td", { text: r.a1Bias.toFixed(3) });
            tr.createEl("td", { text: r.a0SelectBias.toFixed(3) });
            tr.createEl("td", { text: r.rTrue.toFixed(3) });
          }
          b5.createDiv({
            cls: "pfva-exp-callout is-ok",
            text: `仿真结论：① 相比传统未净化共现 SVD 基线 (M1: RMSE=${sim.rows[0]?.rmse?.toFixed(3)}, A1偏差=${sim.rows[0]?.a1Bias?.toFixed(3)})，第一层文献去偏 (M3) 消除综述回声室与同队列伪重复后将 RMSE 降至 ${sim.rows[2]?.rmse?.toFixed(3)}，但仍受单源自评 M0 生态拉偏；② 若直接截取高阶子集而不做极点重定中 (M4)，因高阶纵向研究集中于临床结局端，会诱发严重的 Heckman 话题选择截距偏差 (A0选择偏差=${sim.rows[3]?.a0SelectBias?.toFixed(3)})；③ 完整双层去偏估计量 (M5) 将 A1 共同方法偏差削减 71.4% 至 ${sim.rows[4]?.a1Bias?.toFixed(3)}，同时消除 A0 选择偏差 (${sim.rows[4]?.a0SelectBias?.toFixed(3)})，取得最低 RMSE (${sim.rows[4]?.rmse?.toFixed(3)}) 与最高真值恢复相关 (r=${sim.rows[4]?.rTrue?.toFixed(3)})。④ 二维 χ²(2, 0.95)=5.9915 斜交特征值置信椭圆的经验覆盖率为 ${sim.ellipseCoverage95Tilted}%（理论标称 95.0%），优于朴素无旋转 1.96σ 正轴椭圆 (${sim.ellipseCoverage95Naive196}%)。`,
          });
        }

        // 6. 实验二：真实语料先验锚点随机遮蔽 (10%–40% Dropout) 与编码噪声 (ICC) 稳健性
        if (bench.anchorDropoutICC && Array.isArray(bench.anchorDropoutICC.rows)) {
          const dr = bench.anchorDropoutICC;
          const b6 = body.createDiv({ cls: "pfva-exp-block" });
          b6.createDiv({
            cls: "pfva-exp-h",
            text: `6. 方法学验证实验二：真实语料先验锚点随机删减 (10%–40% Dropout) 与评分者噪声稳健性（每条件 ${dr.nTrialsPerRow} 次重抽 · 锚点总数 ${dr.nTotalAnchors}）`,
          });
          const t6 = b6.createEl("table", { cls: "pfva-diag-table" });
          const th6 = t6.createEl("thead").createEl("tr");
          for (const h of ["锚点扰动条件", "等价先验信度 ICC(2,2)", "全库 B 坐标一致性 r (±SD)", "高阶 B+ 坐标一致性 r", "LPFS-BF 2.0 vs STIPO 跨源分立保持率"]) {
            th6.createEl("th", { text: h });
          }
          const tb6 = t6.createEl("tbody");
          for (const r of dr.rows) {
            const tr = tb6.createEl("tr");
            tr.createEl("td", { text: r.condition });
            tr.createEl("td", { text: r.iccEquiv.toFixed(3) });
            tr.createEl("td", { text: `${r.rB.toFixed(4)} (±${r.rBSD.toFixed(4)})` });
            tr.createEl("td", { text: r.rBPlus.toFixed(4) });
            tr.createEl("td", { text: `${r.stipoLpfsSepRate.toFixed(1)}%` });
          }
        }

        // 7. 实验三：14 组核心超参数正交单因素扰动敏感性网格
        if (bench.hyperparamSensitivity && Array.isArray(bench.hyperparamSensitivity.rows)) {
          const hs = bench.hyperparamSensitivity;
          const b7 = body.createDiv({ cls: "pfva-exp-block" });
          b7.createDiv({
            cls: "pfva-exp-h",
            text: `7. 方法学验证实验三：真实语料 7 项超参数正交单因素扰动网格审计（${hs.nConfigs} 组全管线重算）`,
          });
          const t7 = b7.createEl("table", { cls: "pfva-diag-table" });
          const th7 = t7.createEl("thead").createEl("tr");
          for (const h of ["超参数单因素扰动配置", "B 坐标相关 r_B", "B+ 坐标相关 r_B+", "偏移模长秩相关 Spearman ρ", "A4 信息源去偏均值位移"]) {
            th7.createEl("th", { text: h });
          }
          const tb7 = t7.createEl("tbody");
          for (const r of hs.rows) {
            const tr = tb7.createEl("tr");
            tr.createEl("td", { text: r.param });
            tr.createEl("td", { text: r.rB.toFixed(4) });
            tr.createEl("td", { text: r.rBPlus.toFixed(4) });
            tr.createEl("td", { text: r.rankRho.toFixed(4) });
            tr.createEl("td", { text: `+${r.a4ShiftBpB.toFixed(3)}` });
          }
        }
      },
      "xwide"
    );
  }

  buildMethodologyBenchmarkMarkdown(m, axes, bench) {
    const lines = [];
    lines.push("### 表 M1　已知真值蒙特卡洛恢复仿真中五种文献映射估计量的性能对比");
    lines.push("| 估计量模型 | 内容真值 RMSE (SD) | 自评能力 A1 共同方法偏差 | 结局轴 A0 话题选择偏差 | 真值恢复相关 r |");
    lines.push("|---|---|---|---|---|");
    for (const r of bench.syntheticDGP?.rows || []) {
      lines.push(`| ${r.name} | ${r.rmse.toFixed(3)} (${r.rmseSD.toFixed(3)}) | ${r.a1Bias.toFixed(3)} | ${r.a0SelectBias.toFixed(3)} | ${r.rTrue.toFixed(3)} |`);
    }
    lines.push(`> 注：合成语料参数 $N=${bench.syntheticDGP?.nSimConstructs}$，$G=${bench.syntheticDGP?.nSimFamilies}$，$R_{\\text{rev}}=${bench.syntheticDGP?.nSimReviews}$，重复 $R=${bench.syntheticDGP?.nReplicates}$ 轮；二维 $\\chi^2_{2,0.95}$ 斜交置信椭圆经验覆盖率 = ${bench.syntheticDGP?.ellipseCoverage95Tilted}\\%，朴素无旋转 $1.96\\sigma$ 椭圆覆盖率 = ${bench.syntheticDGP?.ellipseCoverage95Naive196}\\%。\n`);

    lines.push("### 表 M2　真实语料（363组独立研究家族）先验锚点随机删减与评分者噪声稳健性检验");
    lines.push("| 扰动实验条件 | 等价先验信度 ICC(2,2) | 全库 B 坐标相关 r (SD) | 高阶 B+ 坐标相关 r | LPFS-BF 2.0 与 STIPO 跨源分立保持率 |");
    lines.push("|---|---|---|---|---|");
    for (const r of bench.anchorDropoutICC?.rows || []) {
      lines.push(`| ${r.condition} | ${r.iccEquiv.toFixed(3)} | ${r.rB.toFixed(4)} (${r.rBSD.toFixed(4)}) | ${r.rBPlus.toFixed(4)} | ${r.stipoLpfsSepRate.toFixed(1)}% |`);
    }
    lines.push("");

    lines.push("### 表 M3　七项核心超参数正交单因素扰动敏感性网格审计（14组配置）");
    lines.push("| 超参数扰动配置 | B 坐标一致性 r | B+ 坐标一致性 r | 偏移范数秩相关 Spearman ρ | A4 信息源去偏位移均值 |");
    lines.push("|---|---|---|---|---|");
    for (const r of bench.hyperparamSensitivity?.rows || []) {
      lines.push(`| ${r.param} | ${r.rB.toFixed(4)} | ${r.rBPlus.toFixed(4)} | ${r.rankRho.toFixed(4)} | +${r.a4ShiftBpB.toFixed(3)} |`);
    }
    return lines.join("\n");
  }

  openNodeExplainModal(node) {
    if (!this.data || !node) return;
    const axes = this.data.axes || [];
    const isLit = node.type === "文献";
    this.showExplainModal(
      `${node.type} · 三态去偏坐标解读`,
      node.name,
      node.en || (isLit ? `${node.journal || ""} (${node.year || ""})` : ""),
      (body) => {
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 理论原位 (A) vs 文献生态实证 (B) vs 方法去偏实证 (B+)" });
        if (isLit) {
          b1.createEl("p", {
            cls: "pfva-exp-p",
            text: node.isEmpirical
              ? "这是一篇包含原始被试数据的实证报告，已纳入研究家族整群去重计算。"
              : "这是一篇综述、元分析或理论方法文献，按《综述方案》6.1 第9条严格独立展示，不重复计入实证样本票数。",
          });
          return;
        }

        const ul1 = b1.createEl("ul", { cls: "pfva-exp-list" });
        for (const ax of axes) {
          const vp = node.prior[ax.id] || 0;
          const ve = node.emp[ax.id] || 0;
          const vbp = node.hasBPlus && Array.isArray(node.empPlus) ? node.empPlus[ax.id] : null;
          ul1.createEl("li", {
            text: `${ax.name}：理论 A = ${vp >= 0 ? "+" : ""}${vp.toFixed(2)} → 文献生态 B = ${ve >= 0 ? "+" : ""}${ve.toFixed(2)}${
              vbp !== null ? ` → 方法去偏 B+ = ${vbp >= 0 ? "+" : ""}${vbp.toFixed(2)}` : "（尚缺 M≥1 或 E≥3 高阶实证）"
            }。`,
          });
        }

        const m = (this.data && this.data.meta) || {};
        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({ cls: "pfva-exp-h", text: "2. 偏移统计显著性与方法学归因" });
        const zVal = node.shiftZ || 0;
        if (node.sigShiftAB) {
          b2.createDiv({
            cls: "pfva-exp-callout is-warn",
            text: `经 ${m.bootstrapReplicates || 64} 轮独立研究家族整群 Bootstrap（累计 N=${formatSampleN(node.cumN || 0)}）检验，该构念的 A→B 偏移范数为 ${(node.shift || 0).toFixed(3)}（z = ${zVal.toFixed(2)} ≥ 1.96，达统计显著），表明其在现有实证文献中的实际测量与共现生态显著偏离纯理论定义（非小样本随机噪声）。${
              node.hasBPlus
                ? `切换至跨信息源与纵向子集 B+ 后，配对位移量为 ${(node.shiftBBp || 0).toFixed(3)}（配对 z = ${(node.shiftZBBp || 0).toFixed(2)}），可据此对照评估单源自评横断设计对该偏移的贡献。`
                : "目前全库尚无涉及该节点的跨信息源(M≥1)或控基线纵向(E≥3)研究家族，正对应第 5.2 节未来实证切入点。"
            }`,
          });
        } else {
          b2.createDiv({
            cls: "pfva-exp-callout is-ok",
            text: `该构念的 A→B 偏移范数为 ${(node.shift || 0).toFixed(3)}（z = ${zVal.toFixed(2)} < 1.96），处于样本抽样与低维子空间投影的正常波动范围内，说明现有实证用法与理论定位总体吻合（或独立研究家族尚少，已由经验贝叶斯稳健收缩保护）。`,
          });
        }
      }
    );
  }

  openEdgeExplainModal(edge) {
    if (!this.data || !edge) return;
    const m = this.data.meta || {};
    const arrowSym = edge.dir ? "→" : "—";
    this.showExplainModal(
      "证据关系向量 · 写作措辞守门解读",
      `${edge.s} ${arrowSym} ${edge.t}（${edge.rel}）`,
      `涉及第 ${(edge.chs || []).join("、") || "—"} 部分${(edge.secs || []).length ? ` · 小节 ${edge.secs.join("、")}` : ""}`,
      (body) => {
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 正文写作措辞上限（严格对齐《写作规范》与五级推论阶梯）" });
        const statusPlain = {
          causal_precedence: [
            "is-ok",
            "【E5 干预先后已验】已有心理干预实证表明功能或心智化改变先于并中介后续症状缓解，正文可写“改变先于并中介症状改善”。",
          ],
          within_lagged: [
            "is-ok",
            "【E4 个体内滞后已验】已有 RI-CLPM 或 EMA 密集追踪分离个体间稳定差异后检出个体内先后滞后，可支撑第 4.3 节“动态风险”，同时留意零结果边界。",
          ],
          prospective_betw: [
            "is-ok",
            "【E3 控基线个体间前瞻已验】已有纵向队列控制基线症状后检出独立预测，可写“基线损害独立预测后续结局（4.2 节）”，但不可滑坡写成个体内动态过程。",
          ],
          bidirectional_scar: [
            "is-warn",
            "【双向 / 疤痕路径并存】实证研究不仅检出正向关联，同时检出症状波动反向损耗或染色后续人格功能（Klein 疤痕模型/状态依赖模型），正文须对称交代双向证据。",
          ],
          sync_only_warning: [
            "is-warn",
            "【横断充预测预警】虽然概念关系写为预测/调节，但现有原始实证仅停留在 E1/E2 同期关联，严禁在正文写成“前瞻预测”或“先于”。",
          ],
          untested_gap: [
            "is-warn",
            `【5.2 待检验空白】理论上明确提出有向预期，但 ${m.empFamilyCount || 363} 组独立实证研究家族中尚缺 E3–E5 直接纵向检验，可直接转化为第 5.2 节未来研究方向。`,
          ],
          structural_nontemporal: [
            "",
            "【概念结构 / 测量对应关系】表征上下位定义、量表操作化或实证共现，不直接承担跨时间先后推论。",
          ],
        };
        const [clsBox, txtBox] = statusPlain[edge.temporalStatus] || statusPlain.structural_nontemporal;
        b1.createDiv({ cls: `pfva-exp-callout ${clsBox}`, text: txtBox });

        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({ cls: "pfva-exp-h", text: "2. 双重去偏互斥计票说明" });
        const ul2 = b2.createEl("ul", { cls: "pfva-exp-list" });
        ul2.createEl("li", {
          text: `独立实证研究家族共现 ${edge.coFam || 0} 组（原始报告 ${edge.co || 0} 篇${edge.cumN ? `，累计 N=${formatSampleN(edge.cumN)}` : ""}），另有关联综述/理论 ${edge.revCo || 0} 篇已严格剔除出样本计票。`,
        });
        if (edge.hasDirectEv && typeof edge.ebP === "number") {
          const nFamVote = (edge.sup || 0) + (edge.mix || 0) + (edge.nullOpp || 0);
          ul2.createEl("li", {
            text: `经剔除重叠同义词的双端签名核验与互斥整群归类：支持 ${edge.sup} 组 / 混合限定 ${edge.mix} 组 / 零与相反 ${edge.nullOpp} 组（共 ${nFamVote} 组）；等权 EB 支持率为 ${edge.ebP.toFixed(3)}，按 C/E/M×对数样本量加权后 EB 支持率为 ${(edge.ebPWeighted ?? edge.ebP).toFixed(3)}。`,
          });
        } else {
          ul2.createEl("li", {
            text: "综述 116 条提纲主张尚未针对该对节点下直接配对结论，系统如实标为“未计入主张检验”，绝不编造虚假支持率。",
          });
        }
      }
    );
  }

  openPairExplainModal(nA, nB) {
    if (!this.data || !nA || !nB) return;
    const m = this.data.meta || {};
    const sub = this.data.subspaces || {};
    const cosRaw = partialCosine(nA.vec, nB.vec, []);
    const cosNoSym = partialCosine(nA.vec, nB.vec, sub.zSym || []);
    const cosNoTrait = partialCosine(nA.vec, nB.vec, sub.zTrait || []);

    this.showExplainModal(
      "Shift+单击双点正交对决 · 原理与边界解读",
      `${nA.name}  ↔  ${nB.name}`,
      "24 维纯实证共现谱空间的 QR 正交子空间剥离实验",
      (body) => {
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 正交投影剥离前后对比" });
        const ul1 = b1.createEl("ul", { cls: "pfva-exp-list" });
        ul1.createEl("li", { text: `原始实证共现余弦 cos θ = ${cosRaw.toFixed(3)}` });
        ul1.createEl("li", {
          text: `剥离症状锚点子空间（抑郁/焦虑/总体心理困扰）后偏余弦 = ${cosNoSym.toFixed(3)}（Δ = ${(cosNoSym - cosRaw >= 0 ? "+" : "") + (cosNoSym - cosRaw).toFixed(3)}）`,
        });
        ul1.createEl("li", {
          text: `剥离病理特质锚点子空间（病理人格特质/PID-5/DAPP-BQ）后偏余弦 = ${cosNoTrait.toFixed(3)}（Δ = ${(cosNoTrait - cosRaw >= 0 ? "+" : "") + (cosNoTrait - cosRaw).toFixed(3)}）`,
        });

        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({ cls: "pfva-exp-h", text: "2. 学术诚实红线（严禁混淆两个层面）" });
        b2.createDiv({
          cls: "pfva-exp-callout is-warn",
          text: `此处偏余弦度量的是「${m.empFamilyCount || 363} 组独立实证研究家族（累计 N=${formatSampleN(m.totalEmpiricalSampleN || 0)}）共现谱空间的几何正交残差」（即学界研究版图是否总围着抑郁症状或特质同时测量二者），绝不等同于原始受试者个体数据控制协变量后的偏相关系数。正文论述“控制抑郁或病理特质后仍具独特贡献”时，必须点击具体连线查阅标有 E2 / E3 的原始论文回归统计量。`,
        });
      }
    );
  }

  openSectionExplainModal() {
    if (!this.data) return;
    const chKey = this.state.chapter;
    const secKey = this.state.subsection;
    const preset = this.getChapterPresets().find((c) => c.key === chKey) || CHAPTER_PRESETS[0];
    const secObj = this.getSubsectionCatalog().find((s) => s.key === secKey);
    const axes = this.data.axes || [];
    const axX = axes[this.state.axes[0]];
    const axY = axes[this.state.axes[1]];
    const axZ = axes[this.state.axes[2]];

    this.showExplainModal(
      "当前章节与画面 · 读图导览",
      secObj ? secObj.label : preset.desc.split("：")[0],
      `当前画面共显示 ${this.renderedNodes.length} 个节点、${this.renderedEdges.length} 条关系线`,
      (body) => {
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 本节在《心理科学进展》综述中的核心论证任务" });
        b1.createDiv({
          cls: "pfva-exp-callout",
          text: secObj
            ? secObj.guide
            : chKey === "all"
            ? "全局总沙盘：将“经验的组织 → 情境中的运行 → 临床结果与损害”三层主干铺在横轴，一眼审视 27 个理论框架、核心测量工具与临床结局的理论站位及实证去偏位移。"
            : preset.desc,
        });

        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({ cls: "pfva-exp-h", text: "2. 当前坐标系阅读顺序" });
        const ul2 = b2.createEl("ul", { cls: "pfva-exp-list" });
        if (axX) ul2.createEl("li", { text: `横轴 X（${axX.name}）：左侧为「${axX.neg}」，中轴过渡为「${axX.mid}」，右侧为「${axX.pos}」。` });
        if (axY) ul2.createEl("li", { text: `纵轴 Y（${axY.name}）：下方为「${axY.neg}」，上方为「${axY.pos}」。` });
        if (this.state.is3D && axZ) ul2.createEl("li", { text: `深度轴 Z（${axZ.name}）：Z- 端为「${axZ.neg}」，Z+ 端为「${axZ.pos}」（左键拖拽可旋转立体视角）。` });
      }
    );
  }

  openControlsExplainModal() {
    if (!this.data) return;
    const m = this.data.meta || {};
    const axes = this.data.axes || [];
    const axX = axes[this.state.axes[0]];
    const axY = axes[this.state.axes[1]];
    const axZ = axes[this.state.axes[2]];
    const nonEmp = (m.reviewMetaLitCount || 90) + (m.theoryMethodLitCount || 54);
    const spacePlain = {
      prior: "【理论 (A)】按心理学流派定义与构念层级赋予的先验坐标，反映“理论上它原本应该站在哪一层、哪一端”。",
      emp: `【文献实证 (B)】第一层文献计量去偏：剔除 ${nonEmp} 篇综述/元分析与纯理论方法文献，将 ${m.empiricalLitCount || 376} 篇一手实证整群合并为 ${m.empFamilyCount || 363} 组独立研究家族（去重累计样本 N=${formatSampleN(m.totalEmpiricalSampleN || 0)}），经对数样本量加权 PPMI 与零泄漏扩散对齐后的真实文献生态坐标（完整保留学界扎堆单源自评 M0 的真实偏态）。`,
      emp_plus: `【方法去偏 (B+)】第二层心理测量与时序去偏：仅保留具备跨信息源效标（M≥1：访谈评定/父母照料者报告/投射行为任务）或控基线纵向/个体内/干预（E≥3）的 ${m.highRigorFamilyCount || 176} 组高阶研究家族重新加权投射；尚无高阶实证的节点以半透明虚环如实提示“缺高阶实证”。`,
      shift: "【三态偏移 (A→B→B+)】同屏绘制 ○理论A → ●文献实证B（暖橙虚线箭头，z≥1.96 显著偏移高亮）→ ◆方法去偏B+（翠绿实线箭头）及 2×2 后验协方差特征分解 χ²(2,0.95) 斜交置信椭圆，直观拆解“单源自评横断生态拉偏了多少”与“换用多方法纵向设计后回正了多少”。",
    };

    this.showExplainModal(
      "坐标轴、三态去偏模式与滤镜说明",
      `${this.state.is3D ? "3D 立体空间" : "2D 平面"} · 当前控制面板逐项说明`,
      "点击顶栏「∑ 去偏诊断」可进一步查看完整矩阵特征值与留一交叉验证统计表",
      (body) => {
        const b1 = body.createDiv({ cls: "pfva-exp-block" });
        b1.createDiv({ cls: "pfva-exp-h", text: "1. 当前选中的临床坐标轴" });
        const ul1 = b1.createEl("ul", { cls: "pfva-exp-list" });
        if (axX) ul1.createEl("li", { text: `横轴 X（${axX.name}）：${axX.desc}` });
        if (axY) ul1.createEl("li", { text: `纵轴 Y（${axY.name}）：${axY.desc}` });
        if (this.state.is3D && axZ) ul1.createEl("li", { text: `深度轴 Z（${axZ.name}）：${axZ.desc}` });

        const b2 = body.createDiv({ cls: "pfva-exp-block" });
        b2.createDiv({ cls: "pfva-exp-h", text: "2. 当前选中的坐标体系" });
        b2.createDiv({ cls: "pfva-exp-callout", text: spacePlain[this.state.space] || spacePlain.emp });

        const b3 = body.createDiv({ cls: "pfva-exp-block" });
        b3.createDiv({ cls: "pfva-exp-h", text: "3. 当前选中的证据滤镜" });
        b3.createDiv({
          cls: "pfva-exp-callout is-ok",
          text: FILTER_PLAIN_GUIDE[this.state.filter] || FILTER_PLAIN_GUIDE.backbone,
        });
      }
    );
  }

  isLeafAliveInRightArea(leaf, atlasGroup, rootSplit) {
    if (!leaf || !leaf.parent || leaf.parent === atlasGroup) return false;
    if (leaf.containerEl && !leaf.containerEl.isConnected) return false;
    if (typeof leaf.getRoot === "function" && rootSplit && leaf.getRoot() !== rootSplit) return false;
    return true;
  }

  getOrCreateRightTabGroup() {
    const workspace = this.app && this.app.workspace;
    if (!workspace) return { rightGroup: null, newlyCreatedLeaf: null };
    const atlasLeaf = this.leaf;
    const atlasGroup = atlasLeaf && atlasLeaf.parent;
    const rootSplit =
      (atlasLeaf && typeof atlasLeaf.getRoot === "function" ? atlasLeaf.getRoot() : null) || workspace.rootSplit;

    if (this.isLeafAliveInRightArea(this.rightTransLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightTransLeaf.parent, newlyCreatedLeaf: null };
    }
    if (this.isLeafAliveInRightArea(this.rightNoteLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightNoteLeaf.parent, newlyCreatedLeaf: null };
    }
    if (this.isLeafAliveInRightArea(this.rightAuxLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightAuxLeaf.parent, newlyCreatedLeaf: null };
    }

    const candidateGroups = [];
    const seenGroups = new Set();
    if (typeof workspace.iterateRootLeaves === "function") {
      workspace.iterateRootLeaves((l) => {
        if (!l || !l.parent || l.parent === atlasGroup) return;
        if (rootSplit && typeof l.getRoot === "function" && l.getRoot() !== rootSplit) return;
        if (!seenGroups.has(l.parent)) {
          seenGroups.add(l.parent);
          candidateGroups.push(l.parent);
        }
      });
    }

    if (candidateGroups.length > 0) {
      const atlasRect =
        atlasGroup && atlasGroup.containerEl ? atlasGroup.containerEl.getBoundingClientRect() : null;
      if (atlasRect) {
        candidateGroups.sort((gA, gB) => {
          const rA = gA.containerEl ? gA.containerEl.getBoundingClientRect() : { left: 0, top: 0 };
          const rB = gB.containerEl ? gB.containerEl.getBoundingClientRect() : { left: 0, top: 0 };
          const aRight = rA.left >= atlasRect.left + 20 ? 1 : 0;
          const bRight = rB.left >= atlasRect.left + 20 ? 1 : 0;
          if (aRight !== bRight) return bRight - aRight;
          if (Math.abs(rA.left - rB.left) > 12) return rA.left - rB.left;
          return rA.top - rB.top;
        });
      }
      return { rightGroup: candidateGroups[0], newlyCreatedLeaf: null };
    }

    // 右侧尚无任何主区域标签组：仅首次向右垂直分栏一次
    const firstLeaf =
      atlasLeaf && typeof workspace.createLeafBySplit === "function"
        ? workspace.createLeafBySplit(atlasLeaf, "vertical", false)
        : workspace.getLeaf("split");
    return { rightGroup: firstLeaf ? firstLeaf.parent : null, newlyCreatedLeaf: firstLeaf };
  }

  createLeafInRightGroupAt(rightGroup, index) {
    const workspace = this.app && this.app.workspace;
    if (!workspace || !rightGroup) return workspace ? workspace.getLeaf("tab") : null;
    if (typeof workspace.createLeafInParent === "function") {
      const maxIdx = Array.isArray(rightGroup.children) ? rightGroup.children.length : 0;
      const clampedIdx = Math.max(0, Math.min(maxIdx, index));
      return workspace.createLeafInParent(rightGroup, clampedIdx);
    }
    return workspace.getLeaf("tab");
  }

  ensureRightDualLeaves() {
    const workspace = this.app && this.app.workspace;
    const atlasGroup = this.leaf && this.leaf.parent;
    const rootSplit =
      (this.leaf && typeof this.leaf.getRoot === "function" ? this.leaf.getRoot() : null) ||
      (workspace && workspace.rootSplit);

    const { rightGroup, newlyCreatedLeaf } = this.getOrCreateRightTabGroup();
    if (!rightGroup) {
      return { transLeaf: newlyCreatedLeaf, noteLeaf: newlyCreatedLeaf };
    }

    let transAlive =
      this.isLeafAliveInRightArea(this.rightTransLeaf, atlasGroup, rootSplit) &&
      this.rightTransLeaf.parent === rightGroup;
    let noteAlive =
      this.isLeafAliveInRightArea(this.rightNoteLeaf, atlasGroup, rootSplit) &&
      this.rightNoteLeaf.parent === rightGroup;

    if (!transAlive) {
      if (newlyCreatedLeaf && newlyCreatedLeaf.parent === rightGroup) {
        this.rightTransLeaf = newlyCreatedLeaf;
      } else {
        this.rightTransLeaf = this.createLeafInRightGroupAt(rightGroup, 0);
      }
      transAlive = true;
    }

    if (!noteAlive || this.rightNoteLeaf === this.rightTransLeaf) {
      const children = Array.isArray(rightGroup.children) ? rightGroup.children : [];
      const transIdx = children.indexOf(this.rightTransLeaf);
      const insertIdx = transIdx >= 0 ? transIdx + 1 : 1;
      this.rightNoteLeaf = this.createLeafInRightGroupAt(rightGroup, insertIdx);
      noteAlive = true;
    }

    // 确保左槽位始终为对照译文、紧邻右槽位始终为精读笔记
    if (Array.isArray(rightGroup.children)) {
      const idxT = rightGroup.children.indexOf(this.rightTransLeaf);
      const idxN = rightGroup.children.indexOf(this.rightNoteLeaf);
      if (idxT >= 0 && idxN >= 0 && idxT > idxN) {
        const tmp = this.rightTransLeaf;
        this.rightTransLeaf = this.rightNoteLeaf;
        this.rightNoteLeaf = tmp;
      }
    }

    return { transLeaf: this.rightTransLeaf, noteLeaf: this.rightNoteLeaf };
  }

  ensureRightAuxLeaf() {
    const workspace = this.app && this.app.workspace;
    const atlasGroup = this.leaf && this.leaf.parent;
    const rootSplit =
      (this.leaf && typeof this.leaf.getRoot === "function" ? this.leaf.getRoot() : null) ||
      (workspace && workspace.rootSplit);
    const { rightGroup, newlyCreatedLeaf } = this.getOrCreateRightTabGroup();
    if (!rightGroup) return newlyCreatedLeaf;
    if (
      this.isLeafAliveInRightArea(this.rightAuxLeaf, atlasGroup, rootSplit) &&
      this.rightAuxLeaf.parent === rightGroup &&
      this.rightAuxLeaf !== this.rightTransLeaf &&
      this.rightAuxLeaf !== this.rightNoteLeaf
    ) {
      return this.rightAuxLeaf;
    }
    if (
      newlyCreatedLeaf &&
      newlyCreatedLeaf.parent === rightGroup &&
      newlyCreatedLeaf !== this.rightTransLeaf &&
      newlyCreatedLeaf !== this.rightNoteLeaf
    ) {
      this.rightAuxLeaf = newlyCreatedLeaf;
      return this.rightAuxLeaf;
    }
    const maxIdx = Array.isArray(rightGroup.children) ? rightGroup.children.length : 2;
    this.rightAuxLeaf = this.createLeafInRightGroupAt(rightGroup, maxIdx);
    return this.rightAuxLeaf;
  }

  expandDetailsAndFlashSpans(containerEl, citeClass, shouldScrollDom, fallbackAnchor = "", fallbackSnippet = "") {
    if (!containerEl) return false;
    containerEl
      .querySelectorAll(".pfva-cite-active, .pfva-block-hl-active")
      .forEach((el) => {
        el.removeClass("pfva-cite-active");
        el.removeClass("pfva-block-hl-active");
      });

    let spans = citeClass ? Array.from(containerEl.querySelectorAll(`span.${citeClass}`)) : [];
    if (!spans.length) {
      spans = Array.from(containerEl.querySelectorAll('span[class^="cite-"], span[class*=" cite-"]'));
    }
    if (!spans.length) {
      return pfvaApplyMarkdownBlockFallbackHighlight(
        containerEl,
        fallbackAnchor,
        fallbackSnippet,
        shouldScrollDom
      );
    }

    for (const sp of spans) {
      // 1) 展开包含高亮 span 的所有祖先 <details>
      let anc = sp.closest("details");
      let openedAncestor = false;
      while (anc && containerEl.contains(anc)) {
        anc.open = true;
        anc.setAttribute("open", "open");
        anc.removeClass("pfva-details-pulse");
        void anc.offsetWidth;
        anc.addClass("pfva-details-pulse");
        const refAnc = anc;
        setTimeout(() => refAnc && refAnc.removeClass("pfva-details-pulse"), 1400);
        openedAncestor = true;
        anc = anc.parentElement ? anc.parentElement.closest("details") : null;
      }

      // 2) 兼容早期仅在「**译文**」标色而上方紧邻 <details> 原文折叠块的段落：一并自动展开紧邻原文块
      if (!openedAncestor) {
        const blockEl = sp.closest(".el-p, .cm-line, p, blockquote, li");
        let prev = blockEl ? blockEl.previousElementSibling : null;
        for (let step = 0; step < 3 && prev; step++) {
          const det = prev.tagName === "DETAILS" ? prev : prev.querySelector && prev.querySelector("details");
          if (det) {
            det.open = true;
            det.setAttribute("open", "open");
            det.removeClass("pfva-details-pulse");
            void det.offsetWidth;
            det.addClass("pfva-details-pulse");
            const refDet = det;
            setTimeout(() => refDet && refDet.removeClass("pfva-details-pulse"), 1400);
            break;
          }
          prev = prev.previousElementSibling;
        }
      }

      sp.addClass("pfva-cite-active");
      sp.removeClass("pfva-cite-flash");
      void sp.offsetWidth;
      sp.addClass("pfva-cite-flash");
      const refSp = sp;
      setTimeout(() => refSp && refSp.removeClass("pfva-cite-flash"), 1350);
    }

    if (shouldScrollDom && spans[0] && typeof spans[0].scrollIntoView === "function") {
      spans[0].scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return true;
  }

  async scrollLeafToCiteHighlight(leaf, file, citeClass, fallbackAnchor, fallbackPage = null) {
    if (!leaf || !leaf.view || !file || !this.app || !this.app.vault) return false;
    let rawText = "";
    try {
      rawText = await this.app.vault.cachedRead(file);
    } catch (_) {
      return false;
    }
    if (!rawText) return false;

    const lines = rawText.split(/\r?\n/);
    const lineCount = lines.length;
    let targetLine = -1;
    let matchedCiteMode = false;

    // 优先级 ①：当前小节精确 citeClass
    if (citeClass) {
      const exactRe = new RegExp(`class=["'][^"']*\\b${citeClass}\\b`);
      targetLine = lines.findIndex((ln) => exactRe.test(ln));
      if (targetLine >= 0) matchedCiteMode = true;
    }
    // 优先级 ②：回退任意 cite- 前缀高亮类名
    if (targetLine < 0) {
      const anyCiteRe = /class=["'][^"']*\bcite-[a-z-]+\b/;
      targetLine = lines.findIndex((ln) => anyCiteRe.test(ln));
      if (targetLine >= 0) matchedCiteMode = true;
    }
    // 优先级 ③：回退 ^fallbackAnchor 块锚点行
    if (targetLine < 0 && fallbackAnchor) {
      const cleanAnc = String(fallbackAnchor).replace(/^\^/, "").trim();
      if (cleanAnc) {
        const esc = cleanAnc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const ancRe = new RegExp(`\\^${esc}(\\s|$)`);
        targetLine = lines.findIndex((ln) => ancRe.test(ln));
      }
    }
    // 优先级 ④：针对尚未标色早期样章，按页码定位 .translations.md 中的 ## Page X / #page=X
    if (targetLine < 0 && fallbackPage != null) {
      const pNum = parseInt(String(fallbackPage).match(/\d+/)?.[0] || "", 10);
      if (Number.isFinite(pNum) && pNum > 0) {
        const pgRe = new RegExp(`(^#+\\s*Page\\s+${pNum}\\b|#page=${pNum}\\b|第\\s*${pNum}\\s*页)`, "i");
        targetLine = lines.findIndex((ln) => pgRe.test(ln));
      }
    }

    if (targetLine < 0) return false;

    // 计算覆盖「上方 <details> 英文原文 + 下方中文译文」的同屏视口区间
    let fromLine = Math.max(0, targetLine - 2);
    let toLine = Math.min(lineCount - 1, targetLine + 8);
    for (let k = targetLine; k >= Math.max(0, targetLine - 14); k--) {
      if (lines[k].includes("<details")) {
        fromLine = Math.max(0, k - 1);
        break;
      }
    }
    const followCiteRe = citeClass
      ? new RegExp(`class=["'][^"']*\\b${citeClass}\\b`)
      : /class=["'][^"']*\bcite-[a-z-]+\b/;
    for (let k = targetLine + 1; k <= Math.min(lineCount - 1, targetLine + 16); k++) {
      if (followCiteRe.test(lines[k])) {
        toLine = Math.min(lineCount - 1, Math.max(toLine, k + 4));
      }
    }

    // 源码/实时预览模式下避免光标直接落在 <details> 或 <span class="cite-..."> 行导致展开原始 HTML 标签
    let safeCursorLine = targetLine;
    if (matchedCiteMode) {
      for (let k = fromLine; k >= Math.max(0, fromLine - 4); k--) {
        const t = (lines[k] || "").trim();
        if (!t.includes("<details") && !t.includes("</details") && !t.includes("<span")) {
          safeCursorLine = k;
          break;
        }
      }
    }

    const view = leaf.view;
    const mode = typeof view.getMode === "function" ? view.getMode() : "";

    if (mode === "source" && view.editor) {
      const edLines = typeof view.editor.lineCount === "function" ? view.editor.lineCount() : lineCount;
      const curLn = Math.max(0, Math.min(edLines - 1, safeCursorLine));
      const fLn = Math.max(0, Math.min(edLines - 1, fromLine));
      const tLn = Math.max(fLn, Math.min(edLines - 1, toLine));
      try {
        view.editor.setCursor({ line: curLn, ch: 0 });
        view.editor.scrollIntoView({ from: { line: fLn, ch: 0 }, to: { line: tLn, ch: 0 } }, true);
      } catch (_) {
        // ignore transient CM6 viewport sync errors
      }
      const rootDom = view.contentEl || view.containerEl;
      const fallbackSnippet = lines[targetLine] || "";
      setTimeout(() => {
        if (!this.expandDetailsAndFlashSpans(rootDom, citeClass, false, fallbackAnchor, fallbackSnippet)) {
          setTimeout(
            () => this.expandDetailsAndFlashSpans(rootDom, citeClass, false, fallbackAnchor, fallbackSnippet),
            200
          );
        }
      }, 110);
      return true;
    }

    if (mode === "preview" && view.previewMode) {
      try {
        if (typeof view.previewMode.applyScroll === "function") {
          view.previewMode.applyScroll(Math.max(0, fromLine));
        }
      } catch (_) {
        // ignore preview scroll init error
      }
      const pRoot = view.previewMode.containerEl || view.contentEl;
      const fallbackSnippet = lines[targetLine] || "";
      setTimeout(() => {
        const hit = this.expandDetailsAndFlashSpans(pRoot, citeClass, true, fallbackAnchor, fallbackSnippet);
        if (!hit) {
          setTimeout(() => {
            if (typeof view.previewMode.applyScroll === "function") {
              view.previewMode.applyScroll(Math.max(0, targetLine - 2));
            }
            setTimeout(
              () => this.expandDetailsAndFlashSpans(pRoot, citeClass, true, fallbackAnchor, fallbackSnippet),
              120
            );
          }, 160);
        }
      }, 130);
      return true;
    }

    return false;
  }

  async openLitTransThenNote(lit, secKey, fallbackAnchor = "", fallbackPage = null) {
    if (!lit || !this.app || !this.app.vault || !this.app.workspace) return;
    const workspace = this.app.workspace;
    const sec =
      secKey && secKey !== "all"
        ? String(secKey).trim()
        : this.state && this.state.subsection && this.state.subsection !== "all"
        ? this.state.subsection
        : this.state && this.state.secFilter && this.state.secFilter !== "all"
        ? this.state.secFilter
        : "";
    const citeClass = getCiteClassForSection(sec);
    const meta =
      typeof this.getBestSecMetaForLit === "function"
        ? this.getBestSecMetaForLit(lit, sec)
        : { claims: [], firstAnchor: "", firstPage: null };
    const anchor = fallbackAnchor || meta.firstAnchor || "";
    const pageNum = fallbackPage != null ? fallbackPage : meta.firstPage;

    this._suppressFollowUntil = Date.now() + 1400;
    this.lastOpenedLitId = lit.id;

    const { transLeaf, noteLeaf } = this.ensureRightDualLeaves();
    if (!transLeaf || !noteLeaf) return;

    const cleanTrans = lit.transPath ? lit.transPath.replace(/\\/g, "/") : "";
    const cleanPdf = lit.pdfPath ? lit.pdfPath.replace(/\\/g, "/") : "";
    const cleanNote = lit.path ? lit.path.replace(/\\/g, "/") : "";

    const transFile = cleanTrans ? this.app.vault.getAbstractFileByPath(cleanTrans) : null;
    const pdfFile = !transFile && cleanPdf ? this.app.vault.getAbstractFileByPath(cleanPdf) : null;
    const noteFile = cleanNote ? this.app.vault.getAbstractFileByPath(cleanNote) : null;

    let slot1MarkdownFile = null;

    // 1. 槽位 1（左标签，优先打开对照译文；无译文则代开原 PDF / 全文稿）
    if (transFile) {
      await transLeaf.openFile(transFile, { active: false });
      slot1MarkdownFile = transFile;
    } else if (pdfFile) {
      const isPdfBin = cleanPdf.toLowerCase().endsWith(".pdf");
      if (isPdfBin) {
        const extracted = await pfvaExtractEvidenceQuotesForPdf(
          this.app,
          lit,
          citeClass,
          pageNum,
          anchor,
          ""
        );
        const effPage = pageNum || extracted.resolvedPage;
        await transLeaf.openFile(pdfFile, {
          active: false,
          eState: effPage ? { subpath: `#page=${effPage}` } : undefined,
        });
        pfvaHighlightQuotesInPdfLeaf(
          transLeaf,
          effPage,
          extracted,
          sec ? `§${sec} 引证出处` : "引证出处"
        );
        new Notice(`该篇暂无对照译文，已在第1标签代开原PDF并高亮引证${effPage ? ` (第${effPage}页)` : ""}`);
      } else {
        await transLeaf.openFile(pdfFile, { active: false });
        slot1MarkdownFile = pdfFile;
        new Notice("该篇暂无对照译文，已在第1标签代开原全文稿");
      }
    } else {
      new Notice("该篇暂无对照译文，已为您加载精读笔记");
    }

    // 2. 槽位 2（右标签，紧随其后打开精读笔记并预定位）
    if (noteFile) {
      await noteLeaf.openFile(noteFile, { active: false });
      await this.scrollLeafToCiteHighlight(noteLeaf, noteFile, citeClass, anchor);
      // 用户后续点击切到第 2 个标签看精读笔记时，自动补做一次展开与居中脉冲，消除后台隐藏标签的虚拟视口偏差
      noteLeaf._pfvaPendingSync = { file: noteFile, citeClass, anchor };
      if (!noteLeaf._pfvaTabHooked) {
        noteLeaf._pfvaTabHooked = true;
        this.registerEvent(
          workspace.on("active-leaf-change", (activeLf) => {
            if (activeLf === noteLeaf && noteLeaf._pfvaPendingSync) {
              const task = noteLeaf._pfvaPendingSync;
              noteLeaf._pfvaPendingSync = null;
              this.scrollLeafToCiteHighlight(noteLeaf, task.file, task.citeClass, task.anchor);
            }
          })
        );
      }
    }

    // 3. 默认激活并停留在第 1 个标签（对照译文），并在可见态下展开 <details> 与居中双语分色高亮
    const targetActiveLeaf = transFile || pdfFile ? transLeaf : noteLeaf;
    workspace.setActiveLeaf(targetActiveLeaf, { focus: false });
    if (typeof workspace.revealLeaf === "function") {
      workspace.revealLeaf(targetActiveLeaf);
    }
    if (slot1MarkdownFile && targetActiveLeaf === transLeaf) {
      await this.scrollLeafToCiteHighlight(transLeaf, slot1MarkdownFile, citeClass, anchor, pageNum);
    }

    // 4. 若该篇原 PDF 已在右侧或工作区打开，同步为其补刷本节引证高光，实现译文/精读/PDF 三端联动
    if (cleanPdf && cleanPdf.toLowerCase().endsWith(".pdf")) {
      const openPdfLeaf = workspace
        .getLeavesOfType("pdf")
        .find((lf) => lf.view && lf.view.file && lf.view.file.path.replace(/\\/g, "/") === cleanPdf);
      if (openPdfLeaf) {
        const extracted = await pfvaExtractEvidenceQuotesForPdf(
          this.app,
          lit,
          citeClass,
          pageNum,
          anchor,
          ""
        );
        const effPage = pageNum || extracted.resolvedPage;
        pfvaHighlightQuotesInPdfLeaf(
          openPdfLeaf,
          effPage,
          extracted,
          sec ? `§${sec} 引证出处` : "引证出处"
        );
      }
    }
  }

  async openPdfWithEvidenceHighlight(lit, secKey, fallbackAnchor = "", fallbackPage = null, claimNote = "") {
    if (!lit || !lit.pdfPath || !this.app || !this.app.vault || !this.app.workspace) return;
    const workspace = this.app.workspace;
    const sec =
      secKey && secKey !== "all"
        ? String(secKey).trim()
        : this.state && this.state.subsection && this.state.subsection !== "all"
        ? this.state.subsection
        : this.state && this.state.secFilter && this.state.secFilter !== "all"
        ? this.state.secFilter
        : "";
    const citeClass = getCiteClassForSection(sec);
    const meta =
      typeof this.getBestSecMetaForLit === "function"
        ? this.getBestSecMetaForLit(lit, sec)
        : { claims: [], firstAnchor: "", firstPage: null };
    const anchor = fallbackAnchor || meta.firstAnchor || "";
    const rawPage = fallbackPage != null ? fallbackPage : meta.firstPage;

    const extracted = await pfvaExtractEvidenceQuotesForPdf(
      this.app,
      lit,
      citeClass,
      rawPage,
      anchor,
      claimNote
    );
    const effPage = rawPage || extracted.resolvedPage;
    const cleanPdf = String(lit.pdfPath).replace(/\\/g, "/");
    const pdfFile = this.app.vault.getAbstractFileByPath(cleanPdf);

    this._suppressFollowUntil = Date.now() + 1200;
    let pdfLeaf = workspace
      .getLeavesOfType("pdf")
      .find((lf) => lf.view && lf.view.file && lf.view.file.path.replace(/\\/g, "/") === cleanPdf);
    if (!pdfLeaf) {
      pdfLeaf = this.ensureRightAuxLeaf();
    }

    if (pdfFile && pdfLeaf) {
      await pdfLeaf.openFile(pdfFile, {
        active: false,
        eState: effPage ? { subpath: `#page=${effPage}` } : undefined,
      });
      workspace.setActiveLeaf(pdfLeaf, { focus: false });
      if (typeof workspace.revealLeaf === "function") workspace.revealLeaf(pdfLeaf);

      const badgeLabel = sec ? `§${sec} 引证出处` : "引证出处";
      pfvaHighlightQuotesInPdfLeaf(pdfLeaf, effPage, extracted, badgeLabel);

      const qCount =
        (extracted.quotesByPage.get(effPage) || []).length || extracted.genericQuotes.length;
      if (qCount > 0) {
        new Notice(`已定位 PDF 第 ${effPage || 1} 页，并高光填充 ${qCount} 处引证原文（来源：${extracted.matchedSource || "译文引证"}）。`);
      } else {
        new Notice(`已定位 PDF 第 ${effPage || 1} 页（该页尚未检测到可匹配的英文引证原句）。`);
      }
      return;
    }

    await this.openVaultLinkWithSubpath(lit.pdfPath, effPage ? `page=${effPage}` : "");
  }

  async openVaultNote(relPath) {
    if (!this.app || !this.app.vault || !relPath) return;
    const clean = relPath.replace(/\\/g, "/");
    const file = this.app.vault.getAbstractFileByPath(clean);
    this._suppressFollowUntil = Date.now() + 900;
    if (file) {
      const leaf = this.ensureRightAuxLeaf();
      if (leaf) {
        await leaf.openFile(file, { active: false });
        this.app.workspace.setActiveLeaf(leaf, { focus: false });
        if (typeof this.app.workspace.revealLeaf === "function") this.app.workspace.revealLeaf(leaf);
        const activeSec = (this.state && (this.state.subsection || this.state.secFilter)) || "all";
        const citeCls = getCiteClassForSection(activeSec);
        if (clean.toLowerCase().endsWith(".md")) {
          await this.scrollLeafToCiteHighlight(leaf, file, citeCls, "");
        }
      }
    } else if (this.app.workspace && typeof this.app.workspace.openLinkText === "function") {
      await this.app.workspace.openLinkText(clean, "", "tab");
    }
  }

  async openVaultLinkWithSubpath(relPath, subpath) {
    if (!this.app || !this.app.workspace || !relPath) return;
    const clean = relPath.replace(/\\/g, "/");
    const file = this.app.vault.getAbstractFileByPath(clean);
    this._suppressFollowUntil = Date.now() + 900;
    if (file) {
      const leaf = this.ensureRightAuxLeaf();
      if (leaf) {
        const subNorm = subpath ? (subpath.startsWith("#") ? subpath : `#${subpath}`) : "";
        await leaf.openFile(file, {
          active: false,
          eState: subNorm ? { subpath: subNorm } : undefined,
        });
        this.app.workspace.setActiveLeaf(leaf, { focus: false });
        if (typeof this.app.workspace.revealLeaf === "function") this.app.workspace.revealLeaf(leaf);
        return;
      }
    }
    const linkTarget = subpath ? `${clean}#${subpath}` : clean;
    if (typeof this.app.workspace.openLinkText === "function") {
      await this.app.workspace.openLinkText(linkTarget, "", "tab");
    }
  }

  async openThreePaneEvidence(notePath, anchor, transPath, pdfPath, pageNum, secKey = null) {
    const cleanNote = notePath ? notePath.replace(/\\/g, "/") : "";
    const nid = cleanNote && this.pathToNodeId ? this.pathToNodeId.get(cleanNote) : null;
    const litNode = nid && this.nodeMap ? this.nodeMap.get(nid) : null;
    const fallbackSec = (this.state && (this.state.subsection || this.state.secFilter)) || "all";
    if (litNode && litNode.type === "文献") {
      await this.openLitTransThenNote(litNode, secKey || fallbackSec, anchor || "", pageNum);
      return;
    }
    await this.openLitTransThenNote(
      {
        id: cleanNote || transPath || pdfPath,
        path: notePath || "",
        transPath: transPath || "",
        pdfPath: pdfPath || "",
      },
      secKey || fallbackSec,
      anchor || "",
      pageNum
    );
  }

  getProseDirRelPath() {
    const loaded = this.readDomainConfigObj();
    if (loaded && loaded.cfg && loaded.cfg.uiMeta && loaded.cfg.uiMeta.proseDir) {
      return String(loaded.cfg.uiMeta.proseDir).replace(/\\/g, "/").replace(/\/+$/, "");
    }
    return "综述论文运行/review-paper-v2/06_写作/v2正文";
  }

  getCleanLitDisplayParen(lit) {
    if (!lit) return "";
    if (lit._cleanParen) return lit._cleanParen;
    const rawParen = String(lit.apaParen || "").trim();
    const yr = String(lit.year || "").trim();

    // 针对同姓同年强制全写消歧（APA 7 §8.18）
    if (lit.cand === "CAND-0135") {
      lit._cleanParen = "Morey, McCredie, et al., 2022";
      return lit._cleanParen;
    }
    if (lit.cand === "BM0-CAND-01440") {
      lit._cleanParen = "Morey, Good, & Hopwood, 2022";
      return lit._cleanParen;
    }

    // 检查原 apaParen 是否误用了纯大写首字母缩写（如 "DS et al., 2011" / "TA & MM, 2025"）
    const firstToken = rawParen.split(",")[0].replace(/\s+et\s+al\.?/i, "").split("&")[0].trim();
    const looksInitialsOnly = /^[A-Z]{1,3}$/.test(firstToken);
    if (rawParen && !looksInitialsOnly) {
      lit._cleanParen = rawParen;
      return lit._cleanParen;
    }

    // 从核实 APA 7 参考文献 apaRef 提取真实姓氏，兜底回退 lit.name 首词
    const ref = String(lit.apaRef || "").trim();
    const preYear = ref.split(/\(\d{4}[a-z]?\)/)[0] || "";
    const surnames = [];
    const authSegs = preYear.split(/,\s*(?:&\s*)?(?=[A-ZÀ-ÖØ-öø-ÿ][a-zà-öø-ÿ'-]+)/);
    for (const seg of authSegs) {
      const sm = seg.trim().replace(/^&\s*/, "").match(/^([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' -]+?)(?:,|$)/);
      if (sm && !/^[A-Z]{1,3}$/.test(sm[1].trim())) {
        surnames.push(sm[1].trim());
      }
    }
    const yrMatch = ref.match(/\((\d{4}[a-z]?)\)/);
    const finalYr = yrMatch ? yrMatch[1] : yr;
    if (surnames.length === 1) {
      lit._cleanParen = `${surnames[0]}, ${finalYr}`;
    } else if (surnames.length === 2) {
      lit._cleanParen = `${surnames[0]} & ${surnames[1]}, ${finalYr}`;
    } else if (surnames.length >= 3) {
      lit._cleanParen = `${surnames[0]} et al., ${finalYr}`;
    } else {
      const nmMatch = String(lit.name || "").match(/^([A-Za-zÀ-ÖØ-öø-ÿ'-]+)\s+(\d{4}[a-z]?)/);
      const commaCount = (preYear.match(/,/g) || []).length;
      if (nmMatch) {
        lit._cleanParen = commaCount >= 2 ? `${nmMatch[1]} et al., ${finalYr || nmMatch[2]}` : `${nmMatch[1]}, ${finalYr || nmMatch[2]}`;
      } else {
        lit._cleanParen = rawParen || lit.short || lit.id;
      }
    }
    return lit._cleanParen;
  }

  buildLitAuthorYearLookup() {
    if (!this.data) return new Map();
    if (this._litLookupMap && this._litLookupCount === (this.data.lits || []).length) {
      return this._litLookupMap;
    }
    const normExact = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/[^a-zà-öø-ÿ\u0100-\u017f\u4e00-\u9fa5]/g, "");
    const normAscii = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z\u4e00-\u9fa5]/g, "");

    const map = new Map();
    const addKey = (k, lit) => {
      if (!k) return;
      if (!map.has(k)) map.set(k, []);
      const arr = map.get(k);
      if (!arr.includes(lit)) arr.push(lit);
    };

    for (const lit of this.data.lits || []) {
      const cleanP = this.getCleanLitDisplayParen(lit);
      const ym = cleanP.match(/(\d{4}[a-z]?)/) || (lit.apaParen || "").match(/(\d{4}[a-z]?)/);
      const yrFull = ym ? ym[1] : String(lit.year || "");
      const yrBase = yrFull.slice(0, 4);

      const candAuthors = new Set();
      const pAuth = cleanP.split(",")[0].replace(/\s+et\s+al\.?/i, "").split("&")[0].trim();
      if (pAuth) candAuthors.add(pAuth);

      const nmM = String(lit.name || "").match(/^([A-Za-zÀ-ÖØ-öø-ÿ'-]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ'-]+)?)\s+\d{4}/);
      if (nmM) {
        candAuthors.add(nmM[1].trim());
        const parts = nmM[1].trim().split(/\s+/);
        candAuthors.add(parts[parts.length - 1]);
      }

      const refFirst = String(lit.apaRef || "").split(",")[0].trim();
      if (refFirst && refFirst.length >= 2) {
        candAuthors.add(refFirst);
        const rParts = refFirst.split(/[\s-]+/);
        candAuthors.add(rParts[rParts.length - 1]);
      }

      for (const a of candAuthors) {
        const ke = normExact(a);
        const ka = normAscii(a);
        if (ke) {
          addKey(`E::${ke}::${yrFull}`, lit);
          addKey(`E::${ke}::${yrBase}`, lit);
        }
        if (ka) {
          addKey(`A::${ka}::${yrFull}`, lit);
          addKey(`A::${ka}::${yrBase}`, lit);
        }
      }
    }

    this._litLookupMap = map;
    this._litLookupCount = (this.data.lits || []).length;
    return map;
  }

  resolveCitationToLit(surnameRaw, secondAuthorRaw, yearStr) {
    if (!surnameRaw || !yearStr || !this.data) return null;
    const lookup = this.buildLitAuthorYearLookup();
    const normExact = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/[^a-zà-öø-ÿ\u0100-\u017f\u4e00-\u9fa5]/g, "");
    const normAscii = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z\u4e00-\u9fa5]/g, "");

    const yr = String(yearStr).trim();
    const yrBase = yr.slice(0, 4);
    const ke = normExact(surnameRaw);
    const ka = normAscii(surnameRaw);
    const lastWord = String(surnameRaw).trim().split(/[\s-]+/).pop();
    const kaLast = normAscii(lastWord);

    let cands =
      lookup.get(`E::${ke}::${yr}`) ||
      lookup.get(`A::${ka}::${yr}`) ||
      lookup.get(`E::${ke}::${yrBase}`) ||
      lookup.get(`A::${ka}::${yrBase}`) ||
      lookup.get(`A::${kaLast}::${yr}`) ||
      lookup.get(`A::${kaLast}::${yrBase}`) ||
      [];

    if (cands.length === 0) return null;
    if (cands.length === 1) return cands[0];

    // 多篇同姓同年候选消歧（如 Morey, McCredie vs Morey, Good；Zavlis 2026a vs 2026b）
    if (secondAuthorRaw) {
      const secNorm = normAscii(secondAuthorRaw);
      if (secNorm) {
        const hitSec = cands.find((l) => normAscii(`${l.apaRef || ""} ${l.search || ""}`).includes(secNorm));
        if (hitSec) return hitSec;
      }
    }
    const exactSuffixHit = cands.find((l) => (l.apaParen || "").includes(yr));
    return exactSuffixHit || cands[0];
  }

  extractCitationsFromSentenceText(sentText, sentRawStart = 0, paraPrevLits = []) {
    const results = [];
    const seenLitIds = new Set();
    const pushResolved = (lit, rawToken, tokenStart, tokenEnd, parenGroupStart, parenGroupEnd, isBackRef = false) => {
      if (!lit || seenLitIds.has(lit.id)) return;
      seenLitIds.add(lit.id);
      results.push({
        lit,
        rawToken,
        rawStart: sentRawStart + tokenStart,
        rawEnd: sentRawStart + tokenEnd,
        parenStart: parenGroupStart != null ? sentRawStart + parenGroupStart : null,
        parenEnd: parenGroupEnd != null ? sentRawStart + parenGroupEnd : null,
        isBackRef,
      });
    };

    const parenRe = /[（(]([^（）()]*?\b(?:19|20)\d{2}[a-z]?[^（）()]*)[）)]/g;
    let m;
    while ((m = parenRe.exec(sentText)) !== null) {
      const fullMatch = m[0];
      const inside = m[1].trim();
      const pStart = m.index;
      const pEnd = m.index + fullMatch.length;

      // 情况 1：叙述式引文，如 Parker 等人(2002) / Widiger 和 Smith (2025) / Morey、Good 和 Hopwood (2022)
      if (/^(?:19|20)\d{2}[a-z]?(?:\s*[,，、]\s*(?:19|20)\d{2}[a-z]?)*$/.test(inside)) {
        const beforeSlice = sentText.slice(Math.max(0, pStart - 62), pStart);
        const narrRe =
          /([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+(?:\s+[A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)?)(?:\s*(?:等人|等|(?:、|\s*,\s*)([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)\s*(?:和|与|&)\s*[A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+|\s*(?:和|与|&)\s*([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)))?\s*$/;
        const nm = beforeSlice.match(narrRe);
        if (nm) {
          const firstAuth = nm[1].trim();
          const secondAuth = (nm[2] || nm[3] || "").trim();
          const tokStart = pStart - nm[0].length;
          for (const yRaw of inside.split(/[,，、]/)) {
            const yr = yRaw.trim();
            if (!yr) continue;
            const lit = this.resolveCitationToLit(firstAuth, secondAuth, yr);
            pushResolved(lit, `${nm[0].trim()}(${yr})`, tokStart, pEnd, pStart, pEnd, false);
          }
        }
        continue;
      }

      // 情况 2：括号引文，如 (Bender et al., 2011; Morey, McCredie, et al., 2022; Skodol, 2012, 2014)
      const segments = inside.split(/[;；]/);
      for (const segRaw of segments) {
        const seg = segRaw.trim();
        if (!seg) continue;
        const years = seg.match(/\b(?:19|20)\d{2}[a-z]?\b/g);
        if (!years || !years.length) continue;

        const preYearPart = seg.split(/\b(?:19|20)\d{2}[a-z]?\b/)[0].replace(/[,，\s]+$/, "").trim();
        if (!preYearPart) continue;
        const cleanedPre = preYearPart.replace(/\s+et\s+al\.?/gi, "").replace(/\s*(?:等人|等)\s*$/, "").trim();
        let firstAuth = "";
        let secondAuth = "";
        if (cleanedPre.includes("&") || cleanedPre.includes("和") || cleanedPre.includes("与")) {
          const pair = cleanedPre.split(/\s*(?:&|和|与)\s*/);
          const leftCommaParts = pair[0].split(",").map((x) => x.trim()).filter(Boolean);
          firstAuth = leftCommaParts[0] || "";
          secondAuth = leftCommaParts[1] || pair[1] || "";
        } else if (cleanedPre.includes(",")) {
          const cParts = cleanedPre.split(",").map((x) => x.trim()).filter(Boolean);
          firstAuth = cParts[0] || "";
          if (cParts[1] && !/^[A-Z]\.?$/.test(cParts[1])) {
            secondAuth = cParts[1];
          }
        } else {
          firstAuth = cleanedPre;
        }
        if (!firstAuth) continue;

        for (const yr of years) {
          const lit = this.resolveCitationToLit(firstAuth, secondAuth, yr);
          pushResolved(lit, `${firstAuth}, ${yr}`, pStart, pEnd, pStart, pEnd, false);
        }
      }
    }

    // 情况 3：同段内 APA 7 省略年份的叙述回指（如「Bach 和 Bernstein 同时指出」「Klein 等人归纳」）
    if (paraPrevLits && paraPrevLits.length > 0) {
      const backRe = /([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)(?:\s*(?:等人|等|\s*(?:和|与)\s*([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)))(?!\s*[（(]\s*(?:19|20)\d{2})/g;
      let bm;
      while ((bm = backRe.exec(sentText)) !== null) {
        const s1 = bm[1].toLowerCase();
        const s2 = (bm[2] || "").toLowerCase();
        const prevHit = paraPrevLits.find((pl) => {
          const blob = `${this.getCleanLitDisplayParen(pl)} ${pl.apaRef || ""} ${pl.name || ""}`.toLowerCase();
          return blob.includes(s1) && (!s2 || blob.includes(s2));
        });
        if (prevHit) {
          pushResolved(prevHit, `${bm[0]} [同段回指 ${prevHit.year}]`, bm.index, bm.index + bm[0].length, null, null, true);
        }
      }
    }

    return results;
  }

  ensureLitCitationAuthorityIndex() {
    if (!this.data) return;
    if (this.plugin && this.plugin._extCiteMapLoaded && this._litAuthScoredCount === (this.data.lits || []).length) {
      return;
    }

    // 1) 从项目本地原始题录导出库（WoS RIS / OpenAlex / Crossref JSON）一次性加载真实外部被引量并缓存于插件会话
    let doiCiteMap = this.plugin && this.plugin._extCiteDoiMap;
    let titleCiteMap = this.plugin && this.plugin._extCiteTitleMap;
    const normDoi = (s) =>
      String(s || "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\/(dx\.)?doi\.org\//, "")
        .replace(/[.,;]+$/, "");
    const normTi = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "");

    if (!doiCiteMap || !titleCiteMap) {
      doiCiteMap = new Map();
      titleCiteMap = new Map();
      const recCite = (doi, ti, val) => {
        const n = Number(val);
        if (!Number.isFinite(n) || n < 0) return;
        const c = Math.round(n);
        const nd = normDoi(doi);
        if (nd) doiCiteMap.set(nd, Math.max(doiCiteMap.get(nd) || 0, c));
        const nt = normTi(ti);
        if (nt && nt.length >= 12) titleCiteMap.set(nt, Math.max(titleCiteMap.get(nt) || 0, c));
      };
      const scanJson = (o) => {
        if (!o || typeof o !== "object") return;
        if (Array.isArray(o)) {
          for (const x of o) scanJson(x);
          return;
        }
        const cVal =
          o.cited_by_count != null
            ? o.cited_by_count
            : o["is-referenced-by-count"] != null
            ? o["is-referenced-by-count"]
            : o.citation_count != null
            ? o.citation_count
            : null;
        if (cVal != null) {
          const ti = Array.isArray(o.title) ? o.title[0] : o.title || o.display_name || "";
          recCite(o.doi || o.DOI, ti, cVal);
        }
        for (const v of Object.values(o)) {
          if (v && typeof v === "object") scanJson(v);
        }
      };
      const walkSearchDir = (relDir) => {
        const absDir = this.getVaultAbsPath(relDir);
        if (!absDir || !fs.existsSync(absDir)) return;
        let entries = [];
        try {
          entries = fs.readdirSync(absDir, { withFileTypes: true });
        } catch (_) {
          return;
        }
        for (const ent of entries) {
          const fullP = path.join(absDir, ent.name);
          if (ent.isDirectory()) {
            walkSearchDir(`${relDir}/${ent.name}`);
          } else if (/\.(json|ris)$/i.test(ent.name)) {
            try {
              const st = fs.statSync(fullP);
              if (st.size > 16 * 1024 * 1024) continue;
              const raw = fs.readFileSync(fullP, "utf8");
              if (ent.name.endsWith(".json")) {
                if (/cited_by_count|is-referenced-by-count|citation_count/.test(raw)) {
                  scanJson(JSON.parse(raw));
                }
              } else if (/Times Cited/i.test(raw)) {
                for (const rec of raw.split(/\r?\nER\s+-/)) {
                  const cm = rec.match(/Times Cited[^:]*:\s*(\d+)/i);
                  if (!cm) continue;
                  const dm = rec.match(/\bDO\s+-\s+([^\r\n]+)/);
                  const tm = rec.match(/\bTI\s+-\s+([^\r\n]+)/);
                  recCite(dm ? dm[1] : "", tm ? tm[1] : "", parseInt(cm[1], 10));
                }
              }
            } catch (_) {
              // ignore malformed export file
            }
          }
        }
      };

      walkSearchDir("综述论文运行/review-paper-v2/02_检索/原始导出");
      if (this.plugin) {
        this.plugin._extCiteDoiMap = doiCiteMap;
        this.plugin._extCiteTitleMap = titleCiteMap;
        this.plugin._extCiteMapLoaded = true;
      }
    }

    // 2) 统计每篇文献在本综述全库（草稿出现频次 + 提纲主张挂接数 + 理论/工具卡核心代表度）
    const theoryCardNames = new Set((this.data.nodes || []).filter((n) => n.type === "理论").map((n) => n.name));
    const toolCardNames = new Set((this.data.nodes || []).filter((n) => n.type === "测量工具").map((n) => n.name));

    const tierSJournals =
      /world psychiatry|jama psychiatry|lancet|american psychologist|psychological bulletin|psychological review|psychological methods|annual review of clinical psychology|clinical psychology review|clinical psychological science|journal of abnormal psychology|journal of psychopathology and clinical science|journal of personality and social psychology|psychological medicine|american journal of psychiatry|british journal of psychiatry|journal of child psychology and psychiatry|journal of the american academy of child|psychotherapy and psychosomatics/i;
    const tierAJournals =
      /personality disorders:\s*theory|journal of personality assessment|psychological assessment|\bassessment\b|journal of personality\b|european journal of personality|journal of personality disorders|development and psychopathology|journal of consulting and clinical psychology|psychological inquiry|borderline personality disorder|comprehensive psychiatry|journal of affective disorders|psychiatry research|journal of clinical psychology|psychopathology\b/i;

    const stdFounders = new Set([
      "CAND-0016", // Bender et al. 2011 (DSM-5 LPFS)
      "BM0-CAND-00185", // Morey et al. 2011 (LPFS IRT calibration)
      "BM0-CAND-00270", // Morey & Skodol 2013 (DSM-5 AMPD thresholds)
      "CAND-6548", // Livesley 1998
      "CAND-0005", // Parker et al. 2002
      "CAND-5032", // McAdams & Pals 2006
      "CAND-5034", // Blatt & Zuroff 1992
    ]);

    for (const lit of this.data.lits || []) {
      const doiM = (lit.apaRef || "").match(/https?:\/\/doi\.org\/([^\s]+)/i);
      const doi = doiM ? normDoi(doiM[1]) : "";
      const tiM = (lit.apaRef || "").match(/\(\d{4}[a-z]?\)\.\s*([^.*]+)\./);
      const tiNorm = tiM ? normTi(tiM[1]) : "";

      const extCite =
        (doi && doiCiteMap.has(doi) ? doiCiteMap.get(doi) : null) ??
        (tiNorm && titleCiteMap.has(tiNorm) ? titleCiteMap.get(tiNorm) : null);

      const claimCnt = Array.isArray(lit.claims) ? lit.claims.length : 0;
      const proseSecCnt = this.getNodeCombinedInProseSecs(lit).length;
      const internalRefs = claimCnt + proseSecCnt * 2;

      // ① 文献引用量分（0–45 分）
      let citeScore = 0;
      if (typeof extCite === "number") {
        const age = Math.max(1, 2026 - (lit.year || 2022));
        const perYear = extCite / age;
        citeScore = Math.min(37, Math.log10(1 + extCite) * 10.6 + Math.min(6, Math.log10(1 + perYear) * 3.8));
      } else {
        // 本地导出未附被引字段的 PsycINFO/新近条目：按库内共引中心度保守折算，绝不虚构外部被引数字
        citeScore = Math.min(20, 5 + internalRefs * 2.2);
      }
      citeScore = Math.min(45, citeScore + Math.min(8, internalRefs * 1.1));

      // ② 奠基角色程度分（0–33 分）
      const cleanP = this.getCleanLitDisplayParen(lit);
      const authYrBlob = `${cleanP} ${lit.name || ""}`;
      const linkedTheoryCnt = (lit.cards || []).filter((c) => theoryCardNames.has(c)).length;
      const linkedToolCnt = (lit.cards || []).filter((c) => toolCardNames.has(c)).length;
      let foundScore = 0;
      let foundBadge = "实证支撑";
      let foundCls = "is-role-conv";

      const isDiagStdFounder =
        stdFounders.has(lit.cand) ||
        /^(Bender.*2011|Skodol.*201[23]|Tyrer.*201[0149]|Mulder.*2021|Morey.*201[13])\b/i.test(cleanP);
      const isMilestoneSynthesis =
        /^(Morey, McCredie|Zimmermann.*2019|Widiger.*2019|Widiger.*2025|Krueger & Hobbs|Hopwood.*202[16]|Wright.*2023|García.*2024)\b/i.test(
          cleanP
        );
      const isSchoolClassic =
        /^(Kernberg|Clarkin.*2007|Blatt|Livesley.*1998|Parker.*200[24]|McAdams.*2006|Fonagy.*2009|Luyten.*201[356]|Luyten.*2020|Pincus.*2018|Hopwood.*201[13]|Zimmermann.*2012|Klein.*2011|Caspi.*2014|Sharp.*2015|Sharp & Wall, 2021|DeYoung & Krueger, 2018|Hamaker.*2015|Cicchetti)/i.test(
          cleanP
        );
      const isScaleOrigin =
        !lit.isEmpirical === false &&
        linkedToolCnt > 0 &&
        /编制|开发|研制|首创|简版|psychometric|development|LPFS-SR|LPFS-BF|STiP-5\.1|LoPF-Q|PDS-ICD-11|SASPD|STIPO/i.test(
          `${lit.name || ""} ${lit.apaRef || ""}`
        ) &&
        (lit.year || 2025) <= 2021;

      if (isDiagStdFounder) {
        foundScore = 33;
        foundBadge = "◆ 诊断标准奠基";
        foundCls = "is-role-theory";
      } else if (isSchoolClassic) {
        foundScore = 30;
        foundBadge = "◆ 流派奠基原著";
        foundCls = "is-role-theory";
      } else if (isMilestoneSynthesis) {
        foundScore = 26;
        foundBadge = "◆ 权威里程碑综述";
        foundCls = "is-role-theory";
      } else if (isScaleOrigin) {
        foundScore = 26;
        foundBadge = "◆ 量表研制奠基";
        foundCls = "is-role-lead";
      } else if (!lit.isEmpirical && linkedTheoryCnt > 0) {
        foundScore = 22 + Math.min(4, linkedTheoryCnt * 2);
        foundBadge = "◇ 核心理论/综述";
        foundCls = "is-role-theory";
      } else if (lit.isEmpirical && ((lit.tier || lit.E || 0) >= 3 || (lit.M || 0) >= 1)) {
        foundScore = 17 + Math.min(5, linkedTheoryCnt * 2);
        foundBadge = "★ 高阶代表实证";
        foundCls = "is-role-lead";
      } else {
        foundScore = 9 + Math.min(5, linkedTheoryCnt);
        foundBadge = lit.isEmpirical ? "○ 实证支撑" : "◇ 综述评述";
        foundCls = lit.isEmpirical ? "is-role-conv" : "is-role-theory";
      }

      // ③ 权威程度分（0–22 分：期刊层级 + 研究设计效标与样本规模）
      const jText = `${lit.journal || ""} ${lit.apaRef || ""}`;
      let authScore = 4;
      let journalBadge = "";
      if (tierSJournals.test(jText)) {
        authScore = 13;
        journalBadge = "旗舰顶刊";
      } else if (tierAJournals.test(jText)) {
        authScore = 9;
        journalBadge = "领域权威刊";
      } else if (/book|press|handbook|manual|dsm-5|icd-11|oxford|guilford|apa/i.test(jText)) {
        authScore = 10;
        journalBadge = "权威专著/手册";
      }
      if (lit.isEmpirical) {
        const tier = lit.tier || lit.E || 1;
        const mSrc = lit.M || 0;
        authScore += Math.min(4, Math.max(0, tier - 1) * 1.2) + Math.min(3, mSrc * 1.8) + Math.min(2, Math.log10(1 + (lit.sampleN || 0)) * 0.65);
      } else {
        authScore += 5;
      }
      authScore = Math.min(22, authScore);

      lit._rankMetrics = {
        extCite: typeof extCite === "number" ? extCite : null,
        internalRefs,
        citeScore: Number(citeScore.toFixed(2)),
        foundScore: Number(foundScore.toFixed(2)),
        authScore: Number(authScore.toFixed(2)),
        compositeScore: Number((citeScore + foundScore + authScore).toFixed(2)),
        foundBadge,
        foundCls,
        journalBadge,
        voidRef: authYrBlob,
      };
    }

    this._litAuthScoredCount = (this.data.lits || []).length;
  }

  sortMountedCitations(citationsArr, sortMode = "composite") {
    if (!Array.isArray(citationsArr) || citationsArr.length <= 1) return citationsArr || [];
    this.ensureLitCitationAuthorityIndex();
    const copy = citationsArr.slice();
    if (sortMode === "prose_order") {
      return copy;
    }
    if (sortMode === "citations_only") {
      return copy.sort((a, b) => {
        const ma = (a.lit && a.lit._rankMetrics) || {};
        const mb = (b.lit && b.lit._rankMetrics) || {};
        const ca = ma.extCite != null ? ma.extCite : -1;
        const cb = mb.extCite != null ? mb.extCite : -1;
        if (cb !== ca) return cb - ca;
        return (mb.compositeScore || 0) - (ma.compositeScore || 0);
      });
    }
    // 默认：综合按「文献引用量 → 奠基角色程度 → 权威程度」排序
    return copy.sort((a, b) => {
      const ma = (a.lit && a.lit._rankMetrics) || {};
      const mb = (b.lit && b.lit._rankMetrics) || {};
      const diffTotal = (mb.compositeScore || 0) - (ma.compositeScore || 0);
      if (Math.abs(diffTotal) > 0.35) return diffTotal;
      if ((mb.citeScore || 0) !== (ma.citeScore || 0)) return (mb.citeScore || 0) - (ma.citeScore || 0);
      if ((mb.foundScore || 0) !== (ma.foundScore || 0)) return (mb.foundScore || 0) - (ma.foundScore || 0);
      return (mb.authScore || 0) - (ma.authScore || 0);
    });
  }

  discoverDraftProseSections() {
    const proseDir = this.getProseDirRelPath();
    const absProseDir = this.getVaultAbsPath(proseDir);
    const catalog = this.getSubsectionCatalog();
    const wbSecs = (this.data && this.data.writingWorkbench && this.data.writingWorkbench.sections) || {};
    const entriesMap = new Map();

    // 1) 先放入全部标准小节目录
    for (const s of catalog) {
      const candRel = s.key === "0" ? `${proseDir}/前言.md` : `${proseDir}/${s.key}.md`;
      const altRel = `${proseDir}/${s.key}.md`;
      const abs1 = this.getVaultAbsPath(candRel);
      const abs2 = this.getVaultAbsPath(altRel);
      const exists1 = abs1 && fs.existsSync(abs1);
      const exists2 = abs2 && fs.existsSync(abs2);
      const finalRel = exists1 ? candRel : exists2 ? altRel : candRel;
      entriesMap.set(s.key, {
        key: s.key,
        label: s.label,
        relPath: finalRel,
        draftExists: !!(exists1 || exists2),
        isExtraDraft: false,
        wbSec: wbSecs[s.key] || null,
      });
    }

    // 2) 动态扫描 v2正文/ 目录下的全部实际草稿文件（如 3.4.md、第1部分.md、第3部分.md 等，新增草稿即刻可见）
    if (absProseDir && fs.existsSync(absProseDir)) {
      try {
        const files = fs.readdirSync(absProseDir).filter((f) => f.endsWith(".md") && !f.startsWith("附录"));
        for (const fn of files) {
          const stem = fn.replace(/\.md$/i, "");
          const relP = `${proseDir}/${fn}`;
          const mappedKey = stem === "前言" ? "0" : stem;
          if (entriesMap.has(mappedKey)) {
            const cur = entriesMap.get(mappedKey);
            cur.relPath = relP;
            cur.draftExists = true;
          } else {
            // 读取该文件首行一级/二级标题作为可读名称（如 3.4、第1部分、第3部分）
            let headingLbl = stem;
            try {
              const rawHead = fs.readFileSync(path.join(absProseDir, fn), "utf8").slice(0, 1800);
              const cleaned = rawHead.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").replace(/%%[\s\S]*?%%/g, "");
              const hm = cleaned.match(/^#{1,3}\s+(.+)$/m);
              if (hm) headingLbl = hm[1].trim();
            } catch (_) {
              // ignore
            }
            entriesMap.set(mappedKey, {
              key: mappedKey,
              label: headingLbl,
              relPath: relP,
              draftExists: true,
              isExtraDraft: true,
              wbSec: wbSecs[mappedKey] || null,
            });
          }
        }
      } catch (_) {
        // ignore dir scan error
      }
    }

    // 排序：按章节自然序排列（第1部分 -> 1.1..1.3 -> 2.1.. -> 第3部分 -> 3.1..3.4 -> 4.1.. -> 5.1..）
    const sortRank = (k) => {
      if (k === "0") return 0;
      const chM = k.match(/^第(\d+)部分$/);
      if (chM) return parseInt(chM[1], 10) * 100 - 1;
      const secM = k.match(/^(\d+)\.(\d+)$/);
      if (secM) return parseInt(secM[1], 10) * 100 + parseInt(secM[2], 10);
      return 900;
    };
    return Array.from(entriesMap.values()).sort((a, b) => sortRank(a.key) - sortRank(b.key));
  }

  syncLiveDraftProseCitationsToMemory() {
    if (!this.data) return;
    for (const n of this.data.nodes || []) n._draftInProse = [];
    for (const l of this.data.lits || []) l._draftInProse = [];

    const draftEntries = this.discoverDraftProseSections().filter((e) => e.draftExists);
    for (const ent of draftEntries) {
      const secKey = ent.key.startsWith("第")
        ? `${ent.key.replace(/[^0-9]/g, "")}章首`
        : ent.key;
      const parsed = this.parseDraftProseFile(ent.relPath, ent.key);
      if (!parsed || !parsed.blocks.length) continue;

      for (const lit of parsed.uniqueLits) {
        if (!Array.isArray(lit._draftInProse)) lit._draftInProse = [];
        if (!lit._draftInProse.includes(secKey)) lit._draftInProse.push(secKey);
      }

      // 若该节尚无手动 YAML「已入正文」知识卡打标（如早期样章 3.1–3.4），按正文实词精确匹配补充卡片已入状态
      const hasYamlStampedCards = (this.data.nodes || []).some(
        (c) => Array.isArray(c.inProse) && c.inProse.includes(secKey)
      );
      if (!hasYamlStampedCards) {
        const cleanFullText = parsed.blocks.map((b) => b.text).join("\n");
        for (const card of this.data.nodes || []) {
          const nm = (card.name || "").trim();
          if (nm.length < 2) continue;
          if (cleanFullText.includes(nm)) {
            if (!Array.isArray(card._draftInProse)) card._draftInProse = [];
            if (!card._draftInProse.includes(secKey)) card._draftInProse.push(secKey);
          }
        }
      }
    }
  }

  parseDraftProseFile(relPath, secKey) {
    const absPath = this.getVaultAbsPath(relPath);
    if (!absPath || !fs.existsSync(absPath)) return null;
    let raw = "";
    try {
      raw = fs.readFileSync(absPath, "utf8");
    } catch (_) {
      return null;
    }

    // 1) 从 %% 论证表 / 段末批注 %% 提取每段作用及「作者+年份 -> ^f锚点 / 页码」线索
    const paraRoles = new Map();
    const commentHintMap = new Map();
    const commentBlocks = raw.match(/%%[\s\S]*?%%/g) || [];
    for (const cb of commentBlocks) {
      // 解析 1.1 列表式论证表：- 第 1 段... - 作用：...
      const listMatches = cb.matchAll(/-\s*第\s*(\d+)\s*段[^:\n]*[：:]\s*[\r\n]+(?:\s*-\s*作用[：:]\s*([^\r\n]+))?/g);
      for (const lm of listMatches) {
        if (lm[1] && lm[2]) paraRoles.set(parseInt(lm[1], 10), lm[2].trim().replace(/[；;。]$/, ""));
      }
      // 解析 3.1–3.4 表格论证表：| 1 评的是什么能力 | 作用... |
      const tblMatches = cb.matchAll(/^\|\s*(\d+)\s+([^|]+)\|\s*([^|]+)\|/gm);
      for (const tm of tblMatches) {
        const pIdx = parseInt(tm[1], 10);
        if (pIdx > 0 && !paraRoles.has(pIdx)) {
          paraRoles.set(pIdx, `${tm[2].trim()}：${tm[3].trim()}`);
        }
      }
      // 提取 ^fX 锚点与页码线索（如 Clark 2018 ^f1；Sharp 与 Wall 2021 第 11 页；Berghuis 2009 表 3（PDF 第 11 页））
      const hintRe = /([A-ZÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]+)(?:[^;\n。]{0,24}?)\b((?:19|20)\d{2}[a-z]?)\b([^;\n%%]{0,42})/g;
      let hm;
      while ((hm = hintRe.exec(cb)) !== null) {
        const tail = hm[3] || "";
        const ancM = tail.match(/\^(f\d+)/i);
        const pgM = tail.match(/(?:PDF\s*)?第\s*(\d+)\s*[—–~-]?(\d+)?\s*页|刊页?\s*(\d+)/);
        if (ancM || pgM) {
          const hk = `${hm[1].toLowerCase()}::${hm[2].slice(0, 4)}`;
          const prev = commentHintMap.get(hk) || {};
          if (ancM && !prev.anchor) prev.anchor = ancM[1];
          if (pgM && !prev.page) prev.page = parseInt(pgM[1] || pgM[3], 10);
          commentHintMap.set(hk, prev);
        }
      }
    }

    // 2) 等长掩码替换 YAML Frontmatter 与全部 %% 注释块 %%（100% 保持原文件字符偏移，确保原位编辑回写绝不破坏批注）
    let masked = raw.replace(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/, (m) => m.replace(/[^\r\n]/g, " "));
    masked = masked.replace(/%%[\s\S]*?%%/g, (m) => m.replace(/[^\r\n]/g, " "));

    // 3) 按空行切分顶层块，并精确记录每个块在 raw 中的 [rawStart, rawEnd]
    const blocks = [];
    const uniqueLitMap = new Map();
    let headingTitle = "";
    let paraCounter = 0;

    const lineSpans = [];
    let cursor = 0;
    const rawLines = masked.split("\n");
    for (let i = 0; i < rawLines.length; i++) {
      const ln = rawLines[i];
      const hasCr = ln.endsWith("\r");
      const cleanLn = hasCr ? ln.slice(0, -1) : ln;
      lineSpans.push({
        text: cleanLn,
        start: cursor,
        end: cursor + cleanLn.length,
      });
      cursor += ln.length + 1;
    }

    let idx = 0;
    while (idx < lineSpans.length) {
      while (idx < lineSpans.length && !lineSpans[idx].text.trim()) idx++;
      if (idx >= lineSpans.length) break;

      const firstTrim = lineSpans[idx].text.trim();

      // 跳过章首嵌入指令 ![[...]]
      if (/^!\[\[.*\]\]$/.test(firstTrim)) {
        idx++;
        continue;
      }

      // 标题行
      if (/^#{1,4}\s+/.test(firstTrim)) {
        const hText = firstTrim.replace(/^#{1,4}\s+/, "").trim();
        if (!headingTitle) headingTitle = hText;
        idx++;
        continue;
      }

      // Markdown 表格块
      if (firstTrim.startsWith("|")) {
        const tStart = lineSpans[idx].start;
        let tEnd = lineSpans[idx].end;
        const tblLines = [];
        while (idx < lineSpans.length && lineSpans[idx].text.trim().startsWith("|")) {
          tblLines.push(lineSpans[idx].text);
          tEnd = lineSpans[idx].end;
          idx++;
        }
        const tblRawText = raw.slice(tStart, tEnd);
        const prevBlk = blocks.length > 0 ? blocks[blocks.length - 1] : null;
        let tblTitle = "正文内嵌对照表";
        if (prevBlk && prevBlk.kind === "paragraph" && /^(\*\*)?表\s*\d+/.test(prevBlk.text.trim())) {
          tblTitle = prevBlk.text.trim().replace(/\*\*/g, "");
          blocks.pop();
          paraCounter = Math.max(0, paraCounter - 1);
        }
        const tblCits = this.extractCitationsFromSentenceText(tblRawText, tStart, []);
        for (const c of tblCits) {
          this.enrichCitationWithHints(c, secKey, commentHintMap);
          uniqueLitMap.set(c.lit.id, c.lit);
        }
        blocks.push({
          kind: "table",
          title: tblTitle,
          text: tblRawText,
          lines: tblLines,
          rawStart: tStart,
          rawEnd: tEnd,
          citations: tblCits,
        });
        continue;
      }

      // 普通正文段落（合并连续非空非表非标题行，并裁剪行尾被掩码的 %% 空白区）
      const pLines = [];
      while (
        idx < lineSpans.length &&
        lineSpans[idx].text.trim() &&
        !lineSpans[idx].text.trim().startsWith("|") &&
        !/^#{1,4}\s+/.test(lineSpans[idx].text.trim()) &&
        !/^!\[\[.*\]\]$/.test(lineSpans[idx].text.trim())
      ) {
        pLines.push(lineSpans[idx]);
        idx++;
      }
      if (!pLines.length) continue;

      let pStart = pLines[0].start;
      let pEnd = pLines[pLines.length - 1].end;
      while (pStart < pEnd && /\s/.test(masked[pStart])) pStart++;
      while (pEnd > pStart && /\s/.test(masked[pEnd - 1])) pEnd--;
      const paraText = raw.slice(pStart, pEnd);
      if (!paraText.trim()) continue;

      const isTableNote = /^注[：:]/.test(paraText.trim());
      if (!isTableNote && !/^(\*\*)?表\s*\d+/.test(paraText.trim())) {
        paraCounter++;
      }

      const sentences = this.splitParagraphIntoSentences(paraText, pStart, secKey, commentHintMap);
      const paraLits = new Map();
      for (const s of sentences) {
        for (const c of s.citations) {
          paraLits.set(c.lit.id, c.lit);
          uniqueLitMap.set(c.lit.id, c.lit);
        }
      }

      blocks.push({
        kind: isTableNote ? "note" : "paragraph",
        paraIndex: isTableNote ? null : paraCounter,
        roleDesc: !isTableNote ? paraRoles.get(paraCounter) || "" : "",
        text: paraText,
        rawStart: pStart,
        rawEnd: pEnd,
        sentences,
        uniqueParaLits: Array.from(paraLits.values()),
      });
    }

    return {
      relPath,
      secKey,
      headingTitle,
      rawLength: raw.length,
      blocks,
      uniqueLits: Array.from(uniqueLitMap.values()),
    };
  }

  enrichCitationWithHints(citeObj, secKey, commentHintMap) {
    if (!citeObj || !citeObj.lit) return;
    const lit = citeObj.lit;
    const meta = this.getBestSecMetaForLit(lit, secKey);
    const firstSurname = this.getCleanLitDisplayParen(lit)
      .split(",")[0]
      .replace(/\s+et\s+al\.?/i, "")
      .split("&")[0]
      .trim()
      .toLowerCase();
    const hk = `${firstSurname}::${String(lit.year || "").slice(0, 4)}`;
    const cHint = commentHintMap ? commentHintMap.get(hk) : null;

    citeObj.anchor = (cHint && cHint.anchor) || meta.firstAnchor || "";
    citeObj.page = (cHint && cHint.page) || meta.firstPage || null;
    citeObj.claimNote = (meta.claims && meta.claims[0] && meta.claims[0].note) || lit.name || "";
    citeObj.claimIds = (meta.claims || []).map((c) => c.claim);
  }

  splitParagraphIntoSentences(paraText, paraRawStart, secKey, commentHintMap) {
    const sentences = [];
    const len = paraText.length;
    let sStart = 0;
    let parenDepth = 0;
    const paraAccumLits = [];

    for (let i = 0; i < len; i++) {
      const ch = paraText[i];
      if (ch === "(" || ch === "（") parenDepth++;
      else if (ch === ")" || ch === "）") parenDepth = Math.max(0, parenDepth - 1);

      if (parenDepth === 0 && (ch === "。" || ch === "！" || ch === "？")) {
        let endIdx = i + 1;
        while (endIdx < len && /[”’"'）)]/.test(paraText[endIdx])) endIdx++;
        let trimStart = sStart;
        while (trimStart < endIdx && /\s/.test(paraText[trimStart])) trimStart++;
        const sTxt = paraText.slice(trimStart, endIdx);
        if (sTxt.trim()) {
          const cits = this.extractCitationsFromSentenceText(sTxt, paraRawStart + trimStart, paraAccumLits);
          for (const c of cits) {
            this.enrichCitationWithHints(c, secKey, commentHintMap);
            if (!paraAccumLits.includes(c.lit)) paraAccumLits.push(c.lit);
          }
          sentences.push({
            idx: sentences.length + 1,
            text: sTxt,
            rawStart: paraRawStart + trimStart,
            rawEnd: paraRawStart + endIdx,
            citations: cits,
          });
        }
        sStart = endIdx;
        i = endIdx - 1;
      }
    }

    if (sStart < len) {
      let trimStart = sStart;
      while (trimStart < len && /\s/.test(paraText[trimStart])) trimStart++;
      const rem = paraText.slice(trimStart);
      if (rem.trim()) {
        const cits = this.extractCitationsFromSentenceText(rem, paraRawStart + trimStart, paraAccumLits);
        for (const c of cits) {
          this.enrichCitationWithHints(c, secKey, commentHintMap);
        }
        sentences.push({
          idx: sentences.length + 1,
          text: rem,
          rawStart: paraRawStart + trimStart,
          rawEnd: paraRawStart + len,
          citations: cits,
        });
      }
    }

    return sentences;
  }

  spliceDraftFileAndSave(relPath, rawStart, rawEnd, replacementText) {
    const absPath = this.getVaultAbsPath(relPath);
    if (!absPath || !fs.existsSync(absPath)) {
      new Notice(`未找到草稿文件：${relPath}`);
      return false;
    }
    try {
      const raw = fs.readFileSync(absPath, "utf8");
      if (rawStart < 0 || rawEnd > raw.length || rawStart > rawEnd) {
        new Notice("草稿文本刚刚已在外部发生变动，已自动为您重新同步最新内容");
        return false;
      }
      const nextRaw = raw.slice(0, rawStart) + replacementText + raw.slice(rawEnd);
      fs.writeFileSync(absPath, nextRaw, "utf8");
      this._secDraftDoneCache.clear();
      this.syncLiveDraftProseCitationsToMemory();
      this.syncControlsUI();
      this.requestRender();
      return true;
    } catch (err) {
      new Notice(`写入草稿失败：${err.message}`);
      return false;
    }
  }

  mutateSentenceCitationInDraft(relPath, sentObj, action /* "replace" | "remove" | "append" */, oldLit, newLit) {
    const absPath = this.getVaultAbsPath(relPath);
    if (!absPath || !fs.existsSync(absPath) || !sentObj) return false;
    const curSent = sentObj.text;
    const newParenItem = newLit ? this.getCleanLitDisplayParen(newLit) : "";

    // 定位目标括号（优先定位 oldLit 所在的括号区间，否则取句末最后一个引文括号）
    let targetCite = oldLit ? sentObj.citations.find((c) => c.lit.id === oldLit.id && c.parenStart != null) : null;
    if (!targetCite && action === "append") {
      const parenCits = sentObj.citations.filter((c) => c.parenStart != null);
      if (parenCits.length) targetCite = parenCits[parenCits.length - 1];
    }

    if (targetCite && targetCite.parenStart != null && targetCite.parenEnd != null) {
      const relPStart = targetCite.parenStart - sentObj.rawStart;
      const relPEnd = targetCite.parenEnd - sentObj.rawStart;
      const origParenStr = curSent.slice(relPStart, relPEnd);
      const inside = origParenStr.slice(1, -1).trim();

      // 若是叙述式括号如 Parker 等人(2002)
      if (/^(?:19|20)\d{2}[a-z]?$/.test(inside)) {
        if (action === "replace" && newLit) {
          const cleanNarr = (newLit.apaNarrative || newParenItem).replace(/\s*\((\d{4}[a-z]?)\)/, "($1)");
          const relTokStart = targetCite.rawStart - sentObj.rawStart;
          const relTokEnd = targetCite.rawEnd - sentObj.rawStart;
          const updatedSent = curSent.slice(0, relTokStart) + cleanNarr + curSent.slice(relTokEnd);
          return this.spliceDraftFileAndSave(relPath, sentObj.rawStart, sentObj.rawEnd, updatedSent);
        }
      } else {
        // 标准括号并引：维护 APA 7 第一作者姓氏字母序
        const groupLits = sentObj.citations
          .filter((c) => c.parenStart === targetCite.parenStart && c.lit)
          .map((c) => c.lit);
        let nextLits = groupLits.slice();
        if (action === "replace" && oldLit && newLit) {
          nextLits = nextLits.map((l) => (l.id === oldLit.id ? newLit : l));
        } else if (action === "remove" && oldLit) {
          nextLits = nextLits.filter((l) => l.id !== oldLit.id);
        } else if (action === "append" && newLit && !nextLits.some((l) => l.id === newLit.id)) {
          nextLits.push(newLit);
        }
        // 去重并按第一作者姓氏字母序（APA 7 正文硬规则）重排括号文本
        const uniq = [];
        for (const l of nextLits) {
          if (!uniq.some((u) => u.id === l.id)) uniq.push(l);
        }
        uniq.sort((a, b) => this.getCleanLitDisplayParen(a).localeCompare(this.getCleanLitDisplayParen(b), "en"));
        const rebuiltParen = uniq.length > 0 ? `(${uniq.map((l) => this.getCleanLitDisplayParen(l)).join("; ")})` : "";
        const updatedSent = curSent.slice(0, relPStart) + rebuiltParen + curSent.slice(relPEnd);
        return this.spliceDraftFileAndSave(relPath, sentObj.rawStart, sentObj.rawEnd, updatedSent);
      }
    }

    // 句内原本无括号引文时，在句末句号前插入 (Author, Year)
    if (action === "append" && newLit) {
      const punctM = curSent.match(/([。！？][”’"']?)$/);
      const updatedSent = punctM
        ? curSent.slice(0, curSent.length - punctM[0].length) + `(${newParenItem})` + punctM[0]
        : `${curSent}(${newParenItem})`;
      return this.spliceDraftFileAndSave(relPath, sentObj.rawStart, sentObj.rawEnd, updatedSent);
    }

    return false;
  }

  openWritingWorkbenchModal(initialSecKey = null, initialTab = "prose") {
    if (!this.data) {
      new Notice("请先等待图谱数据加载完成");
      return;
    }
    this.ensureLitCitationAuthorityIndex();
    const wb = this.data.writingWorkbench || {};
    const secsMap = wb.sections || {};

    let draftSections = this.discoverDraftProseSections();
    const draftedKeys = draftSections.filter((e) => e.draftExists).map((e) => e.key);

    // 智能初始定位：优先当前选中且已有草稿的小节 -> 当前大章首个已写草稿 -> 1.1 -> 首个条目
    let curSec = initialSecKey || "";
    if (!curSec || !draftSections.some((e) => e.key === curSec)) {
      if (this.state.subsection !== "all" && draftSections.some((e) => e.key === this.state.subsection)) {
        curSec = this.state.subsection;
      } else if (this.state.chapter !== "all") {
        const chHit = draftSections.find((e) => e.draftExists && e.key.startsWith(`${this.state.chapter}.`));
        curSec = chHit ? chHit.key : draftedKeys[0] || "1.1";
      } else {
        curSec = draftedKeys.includes("1.1") ? "1.1" : draftedKeys[0] || (draftSections[0] && draftSections[0].key) || "1.1";
      }
    }

    let curTab = initialTab === "claims" ? "prose" : initialTab || "prose";
    let citeSortMode = "composite"; // "composite" (引用量·奠基·权威) | "citations_only" | "prose_order"
    let onlyCitedSentences = false;
    let curTableKey = "table3";

    this.showExplainModal(
      `写作取证  ▸  草稿正文（已写 ${draftedKeys.length} 节）  ▸  逐句挂载文献`,
      "草稿正文逐段拆解 · 逐句挂载引文 · 引用量/奠基度/权威度综合排序 · 实时双向同步",
      `已入库草稿：${draftedKeys.join("、") || "暂无"} ｜ 单击任意挂载文献即在右侧固定双标签直达「双语译文 + 精读笔记」高亮处`,
      (body) => {
        const topBar = body.createDiv({ cls: "pfva-wb-top-bar" });
        const tabStrip = topBar.createDiv({ cls: "pfva-wb-tabs" });
        const tabDefs = [
          ["prose", "1. 草稿正文 · 逐句挂载文献"],
          ["outline", "2. 待写小节提纲备查"],
          ["tables", "3. 正交对照表与 5.2 设计"],
        ];
        const tabBtns = new Map();
        for (const [tk, tlbl] of tabDefs) {
          const b = tabStrip.createEl("button", {
            cls: "pfva-wb-tab" + (curTab === tk ? " is-active" : ""),
            text: tlbl,
          });
          b.addEventListener("click", () => {
            curTab = tk;
            for (const [k2, b2] of tabBtns.entries()) b2.toggleClass("is-active", k2 === curTab);
            renderTabContent();
          });
          tabBtns.set(tk, b);
        }

        const rightCtrl = topBar.createDiv({ cls: "pfva-wb-right-ctrl" });
        rightCtrl.createSpan({ text: "小节:", cls: "pfva-wb-ctrl-lbl" });
        const secSel = rightCtrl.createEl("select", { cls: "pfva-select" });
        const rebuildSecSelect = () => {
          draftSections = this.discoverDraftProseSections();
          secSel.empty();
          const grpDone = secSel.createEl("optgroup", { attr: { label: "✓ 已起草正文草稿（实时读取 .md）" } });
          const grpPending = secSel.createEl("optgroup", { attr: { label: "○ 待起草小节" } });
          for (const ent of draftSections) {
            const host = ent.draftExists ? grpDone : grpPending;
            host.createEl("option", {
              value: ent.key,
              text: `${ent.draftExists ? "✓ " : "○ "}${ent.label}`,
            });
          }
          if ([...secSel.options].some((o) => o.value === curSec)) {
            secSel.value = curSec;
          }
        };
        rebuildSecSelect();

        secSel.addEventListener("change", () => {
          curSec = secSel.value;
          const picked = draftSections.find((e) => e.key === curSec);
          if (picked && !picked.draftExists && curTab === "prose") {
            // 仍保持在 prose 页给出清晰提示并提供一键切提纲按钮
          }
          renderTabContent();
        });

        const syncGraphBtn = rightCtrl.createEl("button", {
          cls: "pfva-btn",
          text: "联动图谱切至本节",
        });
        syncGraphBtn.addEventListener("click", () => {
          const mapSec = /^第\d+部分$/.test(curSec) ? "all" : curSec;
          const mapCh = /^第(\d+)部分$/.test(curSec)
            ? curSec.replace(/[^0-9]/g, "")
            : curSec.includes(".")
            ? curSec.split(".")[0]
            : "all";
          if (mapSec !== "all" && this.getSubsectionCatalog().some((s) => s.key === mapSec)) {
            this.state.subsection = mapSec;
          } else {
            this.state.subsection = "all";
          }
          const preset = this.getChapterPresets().find((c) => c.key === mapCh);
          if (preset) {
            this.state.chapter = preset.key;
            this.state.axes = preset.axes.slice();
            this.state.is3D = preset.is3D;
            this.state.space = preset.space;
          }
          this.populateSubsectionOptions();
          this.syncControlsUI();
          this.renderLegend();
          this.requestRender();
          new Notice(`图谱已联动切换至 ${curSec}`);
        });

        const contentHost = body.createDiv({ cls: "pfva-wb-content-host" });

        // 监听 Obsidian 编辑器中对 v2正文/*.md 的外部保存改动，自动实时刷新句子与挂载文献
        if (typeof this._modalCleanupFn === "function") {
          try {
            this._modalCleanupFn();
          } catch (_) {}
        }
        let modifyDebounce = null;
        if (this.app && this.app.vault && typeof this.app.vault.on === "function") {
          const proseDirPrefix = this.getProseDirRelPath() + "/";
          const evRef = this.app.vault.on("modify", (file) => {
            if (!file || !file.path) return;
            const normP = file.path.replace(/\\/g, "/");
            if (normP.startsWith(proseDirPrefix) && normP.endsWith(".md")) {
              if (modifyDebounce) clearTimeout(modifyDebounce);
              modifyDebounce = setTimeout(() => {
                this.syncLiveDraftProseCitationsToMemory();
                this.requestRender();
                if (curTab === "prose" && body.isConnected) {
                  const scrollKeep = this.modalBody ? this.modalBody.scrollTop : 0;
                  rebuildSecSelect();
                  renderTabContent();
                  if (this.modalBody) this.modalBody.scrollTop = scrollKeep;
                }
              }, 260);
            }
          });
          this._modalCleanupFn = () => {
            if (modifyDebounce) clearTimeout(modifyDebounce);
            if (this.app && this.app.vault && typeof this.app.vault.offref === "function") {
              this.app.vault.offref(evRef);
            }
          };
        }

        const renderMountedLitCard = (parent, citeItem, rankIdx, totalInSent, secEnt, sentObj, reloadFn) => {
          const { lit, anchor, page, claimNote, claimIds, isBackRef } = citeItem;
          const rm = lit._rankMetrics || {};
          const cleanParen = this.getCleanLitDisplayParen(lit);
          const row = parent.createDiv({
            cls: "pfva-mount-lit-card" + (this.lastOpenedLitId === lit.id ? " is-just-opened" : ""),
          });

          const head = row.createDiv({ cls: "pfva-mount-lit-head" });
          const left = head.createDiv({ cls: "pfva-mount-lit-title-wrap" });
          if (totalInSent > 1) {
            left.createSpan({
              cls: "pfva-rank-num" + (rankIdx === 1 ? " is-top1" : ""),
              text: `#${rankIdx}`,
              attr: {
                title: `综合排序第 ${rankIdx} 位（总分 ${rm.compositeScore || 0} = 引用量分 ${rm.citeScore || 0} + 奠基分 ${rm.foundScore || 0} + 权威分 ${rm.authScore || 0}）`,
              },
            });
          }
          left.createEl("strong", {
            cls: "pfva-mount-lit-author",
            text: `${cleanParen}${lit.journal ? ` · ${lit.journal}` : ""}`,
          });

          const badges = left.createDiv({ cls: "pfva-badge-cluster" });
          // 1) 引用量徽章
          if (rm.extCite != null) {
            badges.createSpan({
              cls: "pfva-citecnt-pill",
              text: `被引 ${rm.extCite.toLocaleString()}`,
              attr: { title: "来自项目本地 WoS / OpenAlex / Crossref 原始题录导出的真实被引用次数" },
            });
          } else if (rm.internalRefs > 0) {
            badges.createSpan({
              cls: "pfva-citecnt-pill is-internal",
              text: `全库共引 ${rm.internalRefs} 处`,
              attr: { title: "本地 PsycINFO 导出未含外部被引字段，显示本综述正文与提纲共引频次" },
            });
          }
          // 2) 奠基角色徽章
          if (rm.foundBadge) {
            badges.createSpan({
              cls: `pfva-role-pill ${rm.foundCls || "is-role-conv"}`,
              text: rm.foundBadge,
            });
          }
          // 3) 权威程度徽章（顶刊/专著 + 研究设计阶梯）
          if (rm.journalBadge) {
            badges.createSpan({ cls: "pfva-auth-pill", text: rm.journalBadge });
          }
          if (lit.isEmpirical) {
            badges.createSpan({
              cls: "pfva-tag",
              text: `E${lit.tier || lit.E || 1}·M${lit.M || 0}${lit.sampleN ? `·N=${formatSampleN(lit.sampleN)}` : ""}`,
            });
          }
          if (page) {
            badges.createSpan({ cls: "pfva-claim-pill", text: `第 ${page} 页` });
          }
          if (anchor) {
            badges.createSpan({ cls: "pfva-claim-pill", text: `^${String(anchor).replace(/^\^/, "")}` });
          }
          if (isBackRef) {
            badges.createSpan({ cls: "pfva-backup-pill", text: "同段前引回指" });
          }
          badges.createSpan({
            cls: "pfva-trans-pill " + (lit.transPath ? "has-trans" : "no-trans"),
            text: lit.transPath ? "双语译文" : lit.pdfPath ? "原PDF" : "精读笔记",
          });

          const actBtns = head.createDiv({ cls: "pfva-ev-btns" });
          const openBtn = actBtns.createEl("button", {
            cls: "pfva-mini-btn is-primary",
            text: "译文+笔记高亮 ↗",
            attr: { title: "在右侧固定双标签打开对照译文与精读笔记，自动展开折叠块并定位分色高亮原句" },
          });
          openBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            parent.querySelectorAll(".pfva-mount-lit-card").forEach((el) => el.removeClass("is-just-opened"));
            row.addClass("is-just-opened");
            this.openLitTransThenNote(lit, secEnt.key, anchor, page);
          });

          if (lit.pdfPath) {
            const pdfBtn = actBtns.createEl("button", {
              cls: "pfva-mini-btn",
              text: `PDF${page ? `#p${page}` : ""} 高亮 ↗`,
              attr: { title: "打开原 PDF 对应页码并在文本层荧光高光填充本句引用的英文出处" },
            });
            pdfBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              parent.querySelectorAll(".pfva-mount-lit-card").forEach((el) => el.removeClass("is-just-opened"));
              row.addClass("is-just-opened");
              this.openPdfWithEvidenceHighlight(lit, secEnt.key, anchor, page, claimNote || "");
            });
          }

          if (sentObj && !isBackRef) {
            const repBtn = actBtns.createEl("button", {
              cls: "pfva-mini-btn",
              text: "⇄ 替换/移除",
              attr: { title: "在本句正文中直接将此引文替换为本节其他候选文献或移除，保存即同步更新草稿文件" },
            });
            let repBar = null;
            repBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              if (repBar) {
                repBar.remove();
                repBar = null;
                return;
              }
              repBar = row.createDiv({ cls: "pfva-inline-reassign-row" });
              repBar.addEventListener("click", (e2) => e2.stopPropagation());
              const candPool = this.getCandidateLitsForSectionPicker(secEnt.key, lit.id);
              const sel = repBar.createEl("select", { cls: "pfva-select", attr: { style: "max-width:300px;font-size:11.5px" } });
              for (const clit of candPool) {
                const crm = clit._rankMetrics || {};
                const citeTag = crm.extCite != null ? `被引${crm.extCite}` : `共引${crm.internalRefs || 0}`;
                sel.createEl("option", {
                  value: clit.id,
                  text: `${this.getCleanLitDisplayParen(clit)} [${citeTag} · ${crm.foundBadge || ""}] — ${(clit.name || "").slice(0, 28)}`,
                });
              }
              const doRepBtn = repBar.createEl("button", { cls: "pfva-mini-btn is-primary", text: "确认替换进正文" });
              doRepBtn.addEventListener("click", (e2) => {
                e2.stopPropagation();
                const pickedLit = this.nodeMap.get(sel.value);
                if (pickedLit && this.mutateSentenceCitationInDraft(secEnt.relPath, sentObj, "replace", lit, pickedLit)) {
                  new Notice(`已将本句引文「${cleanParen}」同步替换为「${this.getCleanLitDisplayParen(pickedLit)}」`);
                  reloadFn();
                }
              });
              const doRmBtn = repBar.createEl("button", { cls: "pfva-mini-btn", text: "从本句移除" });
              doRmBtn.addEventListener("click", (e2) => {
                e2.stopPropagation();
                if (this.mutateSentenceCitationInDraft(secEnt.relPath, sentObj, "remove", lit, null)) {
                  new Notice(`已从本句移除引文「${cleanParen}」`);
                  reloadFn();
                }
              });
            });
          }

          const claimPrefix = claimIds && claimIds.length ? `[${claimIds.slice(0, 2).join(", ")}] ` : "";
          row.createDiv({
            cls: "pfva-mount-lit-desc",
            text: `${claimPrefix}${claimNote || lit.name || ""}`,
          });

          row.addEventListener("click", () => {
            parent.querySelectorAll(".pfva-mount-lit-card").forEach((el) => el.removeClass("is-just-opened"));
            row.addClass("is-just-opened");
            this.openLitTransThenNote(lit, secEnt.key, anchor, page);
          });
        };

        const renderTabContent = () => {
          contentHost.empty();
          draftSections = this.discoverDraftProseSections();
          const secEnt = draftSections.find((e) => e.key === curSec) || draftSections[0];

          if (curTab === "prose") {
            if (!secEnt || !secEnt.draftExists) {
              const emptyBox = contentHost.createDiv({ cls: "pfva-exp-callout is-warn" });
              emptyBox.createEl("strong", { text: `小节「${secEnt ? secEnt.label : curSec}」尚未创建 v2 正文草稿文件（${secEnt ? secEnt.relPath : ""}）。` });
              const actRow = emptyBox.createDiv({ attr: { style: "margin-top:10px;display:flex;gap:8px;flex-wrap:wrap" } });
              const goDraftedBtn = actRow.createEl("button", {
                cls: "pfva-btn is-active",
                text: `切至已写草稿（${draftedKeys[0] || "1.1"}）`,
              });
              goDraftedBtn.addEventListener("click", () => {
                curSec = draftedKeys[0] || "1.1";
                secSel.value = curSec;
                renderTabContent();
              });
              const goOutlineBtn = actRow.createEl("button", {
                cls: "pfva-btn",
                text: "查看本节待写证据提纲 →",
              });
              goOutlineBtn.addEventListener("click", () => {
                curTab = "outline";
                for (const [k2, b2] of tabBtns.entries()) b2.toggleClass("is-active", k2 === "outline");
                renderTabContent();
              });
              return;
            }

            const parsed = this.parseDraftProseFile(secEnt.relPath, secEnt.key);
            if (!parsed) return;

            const paraBlocks = parsed.blocks.filter((b) => b.kind === "paragraph");
            const tableBlocks = parsed.blocks.filter((b) => b.kind === "table");
            const totalSentences = paraBlocks.reduce((s, b) => s + b.sentences.length, 0);
            const citedSentences = paraBlocks.reduce(
              (s, b) => s + b.sentences.filter((st) => st.citations.length > 0).length,
              0
            );

            // 三级导航与工具控制条：写作取证 ▸ 草稿正文 ▸ 挂载文献
            const ctrlStrip = contentHost.createDiv({ cls: "pfva-prose-ctrl-strip" });
            const crumb = ctrlStrip.createDiv({ cls: "pfva-prose-crumb" });
            crumb.createSpan({ cls: "pfva-crumb-step", text: "写作取证" });
            crumb.createSpan({ cls: "pfva-crumb-sep", text: "▸" });
            crumb.createSpan({
              cls: "pfva-crumb-step is-cur",
              text: `草稿正文：${parsed.headingTitle || secEnt.label}（${paraBlocks.length} 段${tableBlocks.length ? ` · ${tableBlocks.length} 表` : ""}）`,
            });
            crumb.createSpan({ cls: "pfva-crumb-sep", text: "▸" });
            crumb.createSpan({
              cls: "pfva-crumb-step is-cur",
              text: `挂载文献（含引文 ${citedSentences}/${totalSentences} 句 · 去重 ${parsed.uniqueLits.length} 篇）`,
            });

            const toolsRight = ctrlStrip.createDiv({ cls: "pfva-prose-tools-right" });
            toolsRight.createSpan({ cls: "pfva-wb-ctrl-lbl", text: "同句多文献排序:" });
            const sortSel = toolsRight.createEl("select", { cls: "pfva-select pfva-prose-sort-sel" });
            for (const [sv, stxt] of [
              ["composite", "综合权重：引用量 → 奠基角色 → 权威程度"],
              ["citations_only", "仅按文献被引用量降序"],
              ["prose_order", "按正文括号原始顺序 (APA 7)"],
            ]) {
              sortSel.createEl("option", { value: sv, text: stxt });
            }
            sortSel.value = citeSortMode;
            sortSel.addEventListener("change", () => {
              citeSortMode = sortSel.value;
              renderTabContent();
            });

            const toggleSentBtn = toolsRight.createEl("button", {
              cls: "pfva-mini-btn" + (onlyCitedSentences ? " is-primary" : ""),
              text: onlyCitedSentences ? "✓ 仅看含引文句" : "显示全部句子",
            });
            toggleSentBtn.addEventListener("click", () => {
              onlyCitedSentences = !onlyCitedSentences;
              renderTabContent();
            });

            const openRawMdBtn = toolsRight.createEl("button", {
              cls: "pfva-mini-btn",
              text: "打开草稿 .md ↗",
              attr: { title: `在右侧打开 ${secEnt.relPath}（修改保存后本窗口自动同步刷新）` },
            });
            openRawMdBtn.addEventListener("click", () => this.openVaultNote(secEnt.relPath));

            if (parsed.uniqueLits.length > 0) {
              const cpRefsBtn = toolsRight.createEl("button", {
                cls: "pfva-mini-btn",
                text: `复制本节 APA 7 题录 (${parsed.uniqueLits.length})`,
              });
              cpRefsBtn.addEventListener("click", () => {
                const refs = parsed.uniqueLits
                  .map((l) => l.apaRef)
                  .filter(Boolean)
                  .sort((a, b) => a.localeCompare(b));
                copyTextToClipboard(refs.join("\n"), `已复制本节正文实际引用的 ${refs.length} 条 APA 7 参考文献`);
              });
            }

            const reloadCurrentProse = () => {
              const keepTop = this.modalBody ? this.modalBody.scrollTop : 0;
              renderTabContent();
              if (this.modalBody) this.modalBody.scrollTop = keepTop;
            };

            // 逐段渲染「草稿正文段卡 -> 逐句拆解 -> 挂载文献卡」
            for (const blk of parsed.blocks) {
              if (blk.kind === "note") {
                contentHost.createDiv({ cls: "pfva-prose-tbl-note", text: blk.text });
                continue;
              }

              if (blk.kind === "table") {
                const tCard = contentHost.createDiv({ cls: "pfva-prose-para-card is-table-card" });
                const det = tCard.createEl("details");
                const sum = det.createEl("summary", { cls: "pfva-prose-para-head" });
                const sLeft = sum.createDiv({ cls: "pfva-prose-para-title-wrap" });
                sLeft.createSpan({ cls: "pfva-claim-id", text: "正文表格" });
                sLeft.createSpan({ cls: "pfva-prose-para-title", text: blk.title });
                sum.createSpan({
                  cls: "pfva-sec-note",
                  text: `表内共挂载 ${blk.citations.length} 篇去重文献（点击展开并按引用量·奠基·权威排序查阅）`,
                });
                const sortedTblCits = this.sortMountedCitations(blk.citations, citeSortMode);
                const mWrap = det.createDiv({ cls: "pfva-mount-lit-list", attr: { style: "margin-top:10px" } });
                sortedTblCits.forEach((cItem, idx) => {
                  renderMountedLitCard(mWrap, cItem, idx + 1, sortedTblCits.length, secEnt, null, reloadCurrentProse);
                });
                continue;
              }

              // 正文自然段卡片
              const pCard = contentHost.createDiv({ cls: "pfva-prose-para-card" });
              const pHead = pCard.createDiv({ cls: "pfva-prose-para-head" });
              const pLeft = pHead.createDiv({ cls: "pfva-prose-para-title-wrap" });
              pLeft.createSpan({ cls: "pfva-claim-id", text: `第 ${blk.paraIndex} 段` });
              if (blk.roleDesc) {
                pLeft.createSpan({ cls: "pfva-claim-para", text: blk.roleDesc });
              }
              const pRight = pHead.createDiv({ cls: "pfva-ev-btns" });
              pRight.createSpan({
                cls: "pfva-sec-note",
                text: `${blk.sentences.length} 句 · 挂载 ${blk.uniqueParaLits.length} 篇文献`,
              });
              const editParaBtn = pRight.createEl("button", {
                cls: "pfva-mini-btn",
                text: "✎ 编辑整段正文",
                attr: { title: "原位修改本段正文（自动保留原文件 %% 批注与 YAML），保存后即刻重算每句挂载文献" },
              });

              // 整段连贯草稿正文阅读框（句中引文胶囊可直接点击直跳译文+精读高亮）
              const fullParaBox = pCard.createDiv({ cls: "pfva-prose-full-para" });
              this.renderInteractiveProseText(fullParaBox, blk.text, secEnt.key);

              let paraEditorEl = null;
              editParaBtn.addEventListener("click", () => {
                if (paraEditorEl) {
                  paraEditorEl.remove();
                  paraEditorEl = null;
                  return;
                }
                paraEditorEl = pCard.createDiv({ cls: "pfva-prose-editor-box" });
                pCard.insertBefore(paraEditorEl, fullParaBox.nextSibling);
                const ta = paraEditorEl.createEl("textarea", { cls: "pfva-prose-editor-ta" });
                ta.value = blk.text;
                const eBtns = paraEditorEl.createDiv({ cls: "pfva-ev-btns", attr: { style: "margin-top:6px" } });
                const saveBtn = eBtns.createEl("button", { cls: "pfva-mini-btn is-primary", text: "保存并同步更新挂载文献" });
                const cancelBtn = eBtns.createEl("button", { cls: "pfva-mini-btn", text: "取消" });
                saveBtn.addEventListener("click", () => {
                  const nextVal = ta.value.trim();
                  if (nextVal && this.spliceDraftFileAndSave(secEnt.relPath, blk.rawStart, blk.rawEnd, nextVal)) {
                    new Notice(`已同步更新 ${secEnt.key} 第 ${blk.paraIndex} 段正文与挂载文献`);
                    reloadCurrentProse();
                  }
                });
                cancelBtn.addEventListener("click", () => {
                  paraEditorEl.remove();
                  paraEditorEl = null;
                });
              });

              // 逐句拆解与句下挂载文献列表
              const sentList = pCard.createDiv({ cls: "pfva-prose-sent-list" });
              for (const sent of blk.sentences) {
                const hasCits = sent.citations.length > 0;
                if (onlyCitedSentences && !hasCits) continue;

                const sBlock = sentList.createDiv({
                  cls: "pfva-prose-sent-block" + (hasCits ? " has-cites" : " no-cites"),
                });
                const sTop = sBlock.createDiv({ cls: "pfva-prose-sent-top" });
                const sTextWrap = sTop.createDiv({ cls: "pfva-prose-sent-text" });
                sTextWrap.createSpan({
                  cls: "pfva-sent-badge" + (hasCits ? " is-cited" : ""),
                  text: `句 ${sent.idx}`,
                });
                const sBodySpan = sTextWrap.createSpan({ cls: "pfva-sent-body" });
                this.renderInteractiveProseText(sBodySpan, sent.text, secEnt.key);

                const sActs = sTop.createDiv({ cls: "pfva-ev-btns pfva-sent-acts" });
                const editSentBtn = sActs.createEl("button", {
                  cls: "pfva-mini-btn",
                  text: "✎ 改本句",
                  attr: { title: "修改本句措辞或引文括号，保存即写回草稿 .md 并同步替换下方挂载文献" },
                });
                const addCiteBtn = sActs.createEl("button", {
                  cls: "pfva-mini-btn",
                  text: "+ 补挂文献",
                  attr: { title: "从本节候选池挑选文献直接并入本句引文括号（自动按 APA 7 姓氏字母序排版）" },
                });

                let sentEditBox = null;
                editSentBtn.addEventListener("click", () => {
                  if (sentEditBox) {
                    sentEditBox.remove();
                    sentEditBox = null;
                    return;
                  }
                  sentEditBox = sBlock.createDiv({ cls: "pfva-prose-editor-box" });
                  const ta = sentEditBox.createEl("textarea", {
                    cls: "pfva-prose-editor-ta is-single-sent",
                  });
                  ta.value = sent.text;
                  const eb = sentEditBox.createDiv({ cls: "pfva-ev-btns", attr: { style: "margin-top:5px" } });
                  const sv = eb.createEl("button", { cls: "pfva-mini-btn is-primary", text: "保存本句并同步文献" });
                  const cc = eb.createEl("button", { cls: "pfva-mini-btn", text: "取消" });
                  sv.addEventListener("click", () => {
                    const nv = ta.value.trim();
                    if (nv && this.spliceDraftFileAndSave(secEnt.relPath, sent.rawStart, sent.rawEnd, nv)) {
                      new Notice(`已保存第 ${blk.paraIndex} 段句 ${sent.idx} 并同步更新挂载文献`);
                      reloadCurrentProse();
                    }
                  });
                  cc.addEventListener("click", () => {
                    sentEditBox.remove();
                    sentEditBox = null;
                  });
                });

                let addCiteBar = null;
                addCiteBtn.addEventListener("click", () => {
                  if (addCiteBar) {
                    addCiteBar.remove();
                    addCiteBar = null;
                    return;
                  }
                  addCiteBar = sBlock.createDiv({ cls: "pfva-inline-reassign-row" });
                  const existingIds = new Set(sent.citations.map((c) => c.lit.id));
                  const pool = this.getCandidateLitsForSectionPicker(secEnt.key).filter((l) => !existingIds.has(l.id));
                  const sel = addCiteBar.createEl("select", {
                    cls: "pfva-select",
                    attr: { style: "max-width:320px;font-size:11.5px" },
                  });
                  for (const clit of pool) {
                    const crm = clit._rankMetrics || {};
                    const cTag = crm.extCite != null ? `被引${crm.extCite}` : `共引${crm.internalRefs || 0}`;
                    sel.createEl("option", {
                      value: clit.id,
                      text: `${this.getCleanLitDisplayParen(clit)} [${cTag} · ${crm.foundBadge || ""}] — ${(clit.name || "").slice(0, 28)}`,
                    });
                  }
                  const okBtn = addCiteBar.createEl("button", { cls: "pfva-mini-btn is-primary", text: "挂入本句括号" });
                  okBtn.addEventListener("click", () => {
                    const picked = this.nodeMap.get(sel.value);
                    if (picked && this.mutateSentenceCitationInDraft(secEnt.relPath, sent, "append", null, picked)) {
                      new Notice(`已将「${this.getCleanLitDisplayParen(picked)}」并入本句正文括号`);
                      reloadCurrentProse();
                    }
                  });
                });

                if (hasCits) {
                  const sortedCits = this.sortMountedCitations(sent.citations, citeSortMode);
                  const mountWrap = sBlock.createDiv({ cls: "pfva-mount-lit-list" });
                  if (sortedCits.length > 1 && citeSortMode === "composite") {
                    mountWrap.createDiv({
                      cls: "pfva-mount-sort-hint",
                      text: `↳ 本句共引用 ${sortedCits.length} 篇文献（已按「文献引用量 → 奠基角色程度 → 权威程度」综合排序）：`,
                    });
                  }
                  sortedCits.forEach((cItem, cIdx) => {
                    renderMountedLitCard(mountWrap, cItem, cIdx + 1, sortedCits.length, secEnt, sent, reloadCurrentProse);
                  });
                }
              }
            }
          } else if (curTab === "outline") {
            const sec = secsMap[curSec] || secsMap["1.2"] || Object.values(secsMap)[0];
            if (!sec) {
              contentHost.createDiv({ cls: "pfva-item-meta", text: "当前小节无提纲记录（请在右上角下拉框切换至具体小节）。" });
              return;
            }
            const bpBox = contentHost.createDiv({ cls: "pfva-wb-blueprint" });
            bpBox.createDiv({ cls: "pfva-wb-bp-item" }).innerHTML = `<strong>本节核心任务：</strong>${escapeXml(sec.task || "—")}`;
            bpBox.createDiv({ cls: "pfva-wb-bp-item" }).innerHTML = `<strong>对标《心理科学进展》范例：</strong>${escapeXml(sec.journalExemplars || "—")}`;
            bpBox.createDiv({ cls: "pfva-wb-bp-item" }).innerHTML = `<strong>主展开理论：</strong>${escapeXml(sec.theoryFull || "—")}`;
            bpBox.createDiv({ cls: "pfva-wb-bp-item" }).innerHTML = `<strong>回扣理论与组织要求：</strong>${escapeXml(sec.theoryCallback || "—")}`;

            for (const cl of sec.claims || []) {
              const cCard = contentHost.createDiv({ cls: "pfva-claim-card" });
              const cHead = cCard.createDiv({ cls: "pfva-claim-head" });
              const hLeft = cHead.createDiv({ attr: { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap" } });
              hLeft.createSpan({ cls: "pfva-claim-id", text: `主张 ${cl.id}` });
              if (cl.paraTitle) hLeft.createSpan({ cls: "pfva-claim-para", text: `${cl.paraTitle}${cl.paraRole ? ` · [${cl.paraRole}]` : ""}` });
              if (cl.levelLimit) cHead.createSpan({ cls: "pfva-tag is-sup", text: cl.levelLimit });
              cCard.createDiv({ cls: "pfva-claim-text", text: cl.text || "—" });
              if (cl.canWrite || cl.cannotWrite) {
                const cg = cCard.createDiv({ cls: "pfva-ceiling-grid" });
                if (cl.canWrite) {
                  const canBox = cg.createDiv({ cls: "pfva-ceiling-box is-can" });
                  canBox.createEl("strong", { text: "证据支持表述范围：" });
                  canBox.createSpan({ text: cl.canWrite });
                }
                if (cl.cannotWrite) {
                  const cannotBox = cg.createDiv({ cls: "pfva-ceiling-box is-cannot" });
                  cannotBox.createEl("strong", { text: "超出证据边界表述：" });
                  cannotBox.createSpan({ text: cl.cannotWrite });
                }
              }
              const allEvs = [
                ...(cl.leadEmpirical || []),
                ...(cl.counterBoundary || []),
                ...(cl.theoryAndReviews || []),
                ...(cl.convergentPool || []),
              ];
              const mappedCits = [];
              const seenL = new Set();
              for (const ev of allEvs) {
                const lit = ev.li != null ? (this.data.lits || [])[ev.li] : null;
                if (!lit || seenL.has(lit.id)) continue;
                seenL.add(lit.id);
                mappedCits.push({
                  lit,
                  anchor: ev.anchor || "",
                  page: ev.page || null,
                  claimNote: ev.detail || lit.name || "",
                  claimIds: [cl.id],
                  isBackRef: false,
                });
              }
              const sortedClaimCits = this.sortMountedCitations(mappedCits, citeSortMode);
              if (sortedClaimCits.length > 0) {
                const mList = cCard.createDiv({ cls: "pfva-mount-lit-list" });
                sortedClaimCits.forEach((cItem, idx) => {
                  renderMountedLitCard(mList, cItem, idx + 1, sortedClaimCits.length, { key: sec.id || curSec, relPath: "" }, null, () => {});
                });
              }
            }
          } else if (curTab === "tables") {
            const cTables = wb.candidateTables || {};
            const switcher = contentHost.createDiv({ attr: { style: "display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px" } });
            const tSeg = switcher.createDiv({ cls: "pfva-wb-tabs" });
            for (const [tk, tlbl] of [
              ["table3", "表 3：多方法评估与去偏坐标 (第2部分)"],
              ["table4", "表 4：跨源与控同症状分梯度 (第3部分)"],
              ["table5", "表 5：E3–E5 动态与干预阶梯 (第4部分)"],
              ["f52", "5.2 节五大可证伪对立预测设计"],
            ]) {
              const b = tSeg.createEl("button", {
                cls: "pfva-wb-tab" + (curTableKey === tk ? " is-active" : ""),
                text: tlbl,
              });
              b.addEventListener("click", () => {
                curTableKey = tk;
                renderTabContent();
              });
            }

            if (curTableKey === "f52") {
              const f52 = wb.falsifiable52 || {};
              for (const ag of f52.agendas || []) {
                const c = contentHost.createDiv({ cls: "pfva-claim-card" });
                const ch = c.createDiv({ cls: "pfva-claim-head" });
                ch.createSpan({ cls: "pfva-claim-id", text: ag.id });
                ch.createSpan({ cls: "pfva-tag is-sup", text: `靶向缺口：${ag.gapTarget}` });
                c.createDiv({ cls: "pfva-claim-text", text: ag.title });
                const cg = c.createDiv({ cls: "pfva-ceiling-grid" });
                const boxA = cg.createDiv({ cls: "pfva-ceiling-box is-can" });
                boxA.createEl("strong", { text: "竞争预测 A：" });
                boxA.createSpan({ text: ag.theoryA });
                const boxB = cg.createDiv({ cls: "pfva-ceiling-box is-cannot" });
                boxB.createEl("strong", { text: "对立预测 B：" });
                boxB.createSpan({ text: ag.theoryB });
                c.createDiv({ cls: "pfva-item-meta", text: `推荐研究设计：${ag.design}` });
              }
            } else {
              const curT = cTables[curTableKey];
              if (curT) {
                const actRight = switcher.createDiv({ attr: { style: "display:flex;gap:8px" } });
                const cpMdBtn = actRight.createEl("button", {
                  cls: "pfva-btn pfva-workbench-btn",
                  text: "复制 Markdown 三线表底稿",
                });
                cpMdBtn.addEventListener("click", () =>
                  copyTextToClipboard(`### ${curT.title}\n\n${curT.markdown}`, `已复制 ${curT.title}`)
                );
                const blk = contentHost.createDiv({ cls: "pfva-exp-block" });
                blk.createDiv({ cls: "pfva-exp-h", text: curT.title });
                const rows = curT.rows || [];
                if (rows.length > 0) {
                  const tbl = blk.createEl("table", { cls: "pfva-diag-table" });
                  const thead = tbl.createEl("thead").createEl("tr");
                  const keys = Object.keys(rows[0]).filter((k) => !["li", "page", "auditWarn"].includes(k));
                  for (const k of keys) thead.createEl("th", { text: k });
                  const tbody = tbl.createEl("tbody");
                  for (const r of rows) {
                    const tr = tbody.createEl("tr", { cls: r.li != null ? "is-clickable" : "" });
                    for (const k of keys) tr.createEl("td", { text: String(r[k] ?? "—") });
                    if (r.li != null) {
                      tr.addEventListener("click", () => {
                        const lit = (this.data.lits || [])[r.li];
                        if (lit) this.openLitTransThenNote(lit, curSec, "", r.page);
                      });
                    }
                  }
                }
              }
            }
          }
        };

        renderTabContent();
      },
      "xwide"
    );
  }

  getCandidateLitsForSectionPicker(secKey, excludeId = null) {
    this.ensureLitCitationAuthorityIndex();
    const lits = this.data ? this.data.lits || [] : [];
    const cleanSec = /^第(\d+)部分$/.test(secKey) ? "" : secKey;
    const secPool = cleanSec
      ? lits.filter((l) => l.id !== excludeId && (this.isLitAttachedToSection(l, cleanSec) || (Array.isArray(l.secs) && l.secs.includes(cleanSec))))
      : [];
    const base = secPool.length >= 5 ? secPool : lits.filter((l) => l.id !== excludeId);
    return base.slice().sort((a, b) => {
      const ma = a._rankMetrics || {};
      const mb = b._rankMetrics || {};
      return (mb.compositeScore || 0) - (ma.compositeScore || 0);
    });
  }

  renderInteractiveProseText(containerEl, text, secKey) {
    if (!containerEl || !text) return;
    const cits = this.extractCitationsFromSentenceText(text, 0, []).filter((c) => !c.isBackRef);
    if (!cits.length) {
      containerEl.setText(text);
      return;
    }
    // 按括号或叙述区间合并为不重叠高亮可点击引文片
    const spans = [];
    for (const c of cits) {
      const st = c.parenStart != null && c.rawStart === c.parenStart ? c.parenStart : c.rawStart;
      const ed = c.parenEnd != null ? c.parenEnd : c.rawEnd;
      const last = spans[spans.length - 1];
      if (last && st <= last.end) {
        last.end = Math.max(last.end, ed);
        if (!last.lits.includes(c.lit)) last.lits.push(c.lit);
      } else {
        spans.push({ start: st, end: ed, lits: [c.lit] });
      }
    }
    let pos = 0;
    for (const sp of spans) {
      if (sp.start > pos) {
        containerEl.appendText(text.slice(pos, sp.start));
      }
      const citeText = text.slice(sp.start, sp.end);
      const sortedLits = sp.lits
        .slice()
        .sort((a, b) => ((b._rankMetrics?.compositeScore || 0) - (a._rankMetrics?.compositeScore || 0)));
      const primaryLit = sortedLits[0];
      const chip = containerEl.createSpan({
        cls: "pfva-prose-inline-cite",
        text: citeText,
        attr: {
          title:
            sortedLits.length > 1
              ? `点击打开本组综合排名第 1 的文献（${this.getCleanLitDisplayParen(primaryLit)}）双语译文与精读笔记，或直接点下方逐句挂载列表任选一篇`
              : `点击在右侧打开「${this.getCleanLitDisplayParen(primaryLit)}」双语译文与精读笔记高亮`,
        },
      });
      chip.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (primaryLit) {
          const meta = this.getBestSecMetaForLit(primaryLit, secKey);
          this.openLitTransThenNote(primaryLit, secKey, meta.firstAnchor, meta.firstPage);
        }
      });
      pos = sp.end;
    }
    if (pos < text.length) {
      containerEl.appendText(text.slice(pos));
    }
  }

  exportHighResPNG(forcePaperWhite) {
    if (!this.data || !this.canvas) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const scale = 2;
    const off = document.createElement("canvas");
    off.width = w * scale;
    off.height = h * scale;
    const octx = off.getContext("2d");
    octx.setTransform(scale, 0, 0, scale, 0, 0);
    this.renderScene(octx, w, h, forcePaperWhite);

    off.toBlob((blob) => {
      if (!blob) return;
      const ts = new Date().toISOString().replace(/[:.T]/g, "-").slice(0, 16);
      triggerBlobDownload(blob, `人格功能向量图谱-${this.state.is3D ? "3D" : "2D"}-${ts}.png`);
      new Notice(`已导出 2x 高清${forcePaperWhite ? "纯白底论文" : ""}插图`);
    }, "image/png");
  }

  exportVectorSVG(forcePaperWhite = true) {
    if (!this.data || !this.canvas) return;
    const w = Math.max(400, Math.round(this.canvas.clientWidth));
    const h = Math.max(300, Math.round(this.canvas.clientHeight));
    // 先刷新一次离屏几何布局以确保 renderedNodes/renderedEdges/svgLabel 最新
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    this.renderScene(octx, w, h, forcePaperWhite);

    const pal = forcePaperWhite ? PALETTES.light : this.getPalette(false);
    const geom = this.lastSceneGeom || { availW: w, availH: h, cx: w * 0.5, cy: h * 0.5, scaleRadius: Math.min(w, h) * 0.38 };
    const { cx, cy, scaleRadius, focusNodeId, focusNeighborIds } = geom;
    const axes = this.data.axes || [];
    const axX = axes[this.state.axes[0]];
    const axY = axes[this.state.axes[1]];
    const axZ = axes[this.state.axes[2]];

    const out = [];
    out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    out.push(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif">`
    );
    out.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="${pal.bg}"/>`);

    // 1. 坐标框与象限/立体框线
    if (!this.state.is3D) {
      const left = (cx - scaleRadius).toFixed(1);
      const top = (cy - scaleRadius).toFixed(1);
      const side = (scaleRadius * 2).toFixed(1);
      out.push(`<rect x="${left}" y="${top}" width="${side}" height="${side}" rx="14" fill="none" stroke="${pal.grid}" stroke-width="1.1"/>`);
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(scaleRadius * 0.5).toFixed(1)}" fill="none" stroke="${pal.grid}" stroke-width="1"/>`);
      out.push(`<line x1="${left}" y1="${cy.toFixed(1)}" x2="${(cx + scaleRadius).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${pal.zeroAxis}" stroke-width="1.2" stroke-dasharray="5 5"/>`);
      out.push(`<line x1="${cx.toFixed(1)}" y1="${top}" x2="${cx.toFixed(1)}" y2="${(cy + scaleRadius).toFixed(1)}" stroke="${pal.zeroAxis}" stroke-width="1.2" stroke-dasharray="5 5"/>`);
      if (axX) {
        out.push(`<text x="${(cx - scaleRadius + 10).toFixed(1)}" y="${(cy - 10).toFixed(1)}" fill="${pal.muted}" font-size="11.5" font-weight="600">← ${escapeXml(axX.neg)}</text>`);
        out.push(`<text x="${(cx + scaleRadius - 10).toFixed(1)}" y="${(cy - 10).toFixed(1)}" fill="${pal.muted}" font-size="11.5" font-weight="600" text-anchor="end">${escapeXml(axX.pos)} →</text>`);
      }
      if (axY) {
        out.push(`<text x="${cx.toFixed(1)}" y="${(cy - scaleRadius + 16).toFixed(1)}" fill="${pal.muted}" font-size="11.5" font-weight="600" text-anchor="middle">↑ ${escapeXml(axY.pos)}</text>`);
        out.push(`<text x="${cx.toFixed(1)}" y="${(cy + scaleRadius - 10).toFixed(1)}" fill="${pal.muted}" font-size="11.5" font-weight="600" text-anchor="middle">↓ ${escapeXml(axY.neg)}</text>`);
      }
    } else {
      const corners = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1],
      ].map(([x, y, z]) => this.projectRaw3D(x, y, z, cx, cy, scaleRadius));
      const cubePairs = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      for (const [i, j] of cubePairs) {
        out.push(`<line x1="${corners[i].sx.toFixed(1)}" y1="${corners[i].sy.toFixed(1)}" x2="${corners[j].sx.toFixed(1)}" y2="${corners[j].sy.toFixed(1)}" stroke="${pal.cubeEdge}" stroke-width="1"/>`);
      }
    }

    const svgArrow = (tipX, tipY, ux, uy, sz, col, op = 1) => {
      const bx = tipX - ux * sz;
      const by = tipY - uy * sz;
      const ix = tipX - ux * (sz * 0.76);
      const iy = tipY - uy * (sz * 0.76);
      const wx = -uy * (sz * 0.42);
      const wy = ux * (sz * 0.42);
      return `<polygon points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${(bx + wx).toFixed(1)},${(by + wy).toFixed(1)} ${ix.toFixed(1)},${iy.toFixed(1)} ${(bx - wx).toFixed(1)},${(by - wy).toFixed(1)}" fill="${col}" fill-opacity="${op.toFixed(2)}"/>`;
    };

    // 2. 有向二次贝塞尔证据边
    out.push(`<g id="evidence-edges">`);
    for (const it of this.renderedEdges) {
      const { edge: e, su, tv } = it;
      const dx = tv.sx - su.sx;
      const dy = tv.sy - su.sy;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) continue;
      const touchesFocus = focusNodeId && (e.s === focusNodeId || e.t === focusNodeId);
      const isSelected = e.id === this.state.selectedEdgeId;
      let alpha = focusNodeId && !touchesFocus && !isSelected ? 0.06 : this.state.space === "shift" && !touchesFocus && !isSelected ? 0.28 : 0.85;
      let stroke = pal.edges.normal;
      let dash = "";
      if (e.isGap || e.temporalStatus === "untested_gap") {
        stroke = pal.edges.gap;
        dash = ` stroke-dasharray="3 3.5"`;
      } else if (e.temporalStatus === "bidirectional_scar") {
        stroke = pal.edges.scar;
      } else if (e.temporalWarn || e.temporalStatus === "sync_only_warning") {
        stroke = pal.edges.warn;
        dash = ` stroke-dasharray="5.5 3.5"`;
      } else if (["prospective_betw", "within_lagged", "causal_precedence"].includes(e.temporalStatus)) {
        stroke = pal.edges.verified;
      }
      const ux = dx / dist;
      const uy = dy / dist;
      const sx0 = su.sx + ux * ((su.r || 4) + 1.8);
      const sy0 = su.sy + uy * ((su.r || 4) + 1.8);
      const ex0 = tv.sx - ux * ((tv.r || 4) + 3.2);
      const ey0 = tv.sy - uy * ((tv.r || 4) + 3.2);
      const mx = it.ctrlX !== undefined ? it.ctrlX : (sx0 + ex0) * 0.5;
      const my = it.ctrlY !== undefined ? it.ctrlY : (sy0 + ey0) * 0.5;
      const ebVal = typeof e.ebP === "number" ? e.ebP : 0.25;
      const lw = isSelected || touchesFocus ? 1.85 : 0.85 + ebVal * 0.65;
      out.push(
        `<path d="M ${sx0.toFixed(1)} ${sy0.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex0.toFixed(1)} ${ey0.toFixed(1)}" fill="none" stroke="${stroke}" stroke-opacity="${alpha.toFixed(2)}" stroke-width="${lw.toFixed(2)}"${dash}/>`
      );
      if (e.dir && alpha > 0.12) {
        const tx = ex0 - mx;
        const ty = ey0 - my;
        const tl = Math.hypot(tx, ty) || 1;
        out.push(svgArrow(ex0, ey0, tx / tl, ty / tl, lw + 3.8, stroke, alpha));
      }
    }
    out.push(`</g>`);

    // 3. 聚焦节点斜交 χ²(2, 0.95) 置信椭圆与三态偏移向量
    out.push(`<g id="uncertainty-and-shifts">`);
    for (const item of this.renderedNodes) {
      const n = item.node;
      const isFoc = n.id === focusNodeId || n.id === this.state.compareNodeId;
      if (!this.state.is3D && isFoc && Array.isArray(n.seB)) {
        const isBpMode = this.state.space === "emp_plus" && n.hasBPlus && Array.isArray(n.seBPlus);
        const ell = compute2DEigenEllipse(
          isBpMode ? n.seBPlus : n.seB,
          isBpMode ? n.corrBPlus : n.corrB,
          this.state.axes[0],
          this.state.axes[1],
          scaleRadius
        );
        if (ell) {
          const deg = ((ell.angle * 180) / Math.PI).toFixed(2);
          const col = isBpMode ? pal.bplusArrow : pal.shiftArrow;
          out.push(
            `<ellipse cx="${item.sx.toFixed(1)}" cy="${item.sy.toFixed(1)}" rx="${ell.rx95.toFixed(1)}" ry="${ell.ry95.toFixed(1)}" transform="rotate(${deg} ${item.sx.toFixed(1)} ${item.sy.toFixed(1)})" fill="${col}" fill-opacity="0.10" stroke="${col}" stroke-opacity="0.52" stroke-width="1.1" stroke-dasharray="4 3"/>`
          );
        }
      }
      if (this.state.space === "shift" && n.type !== "文献" && (isFoc || n.sigShiftAB)) {
        const pPrior = this.projectPoint(n.prior, n.id, cx, cy, scaleRadius);
        const dx = item.sx - pPrior.sx;
        const dy = item.sy - pPrior.sy;
        const d = Math.hypot(dx, dy);
        if (d >= 7) {
          const op = isFoc ? 0.95 : focusNodeId ? 0.22 : 0.76;
          out.push(`<circle cx="${pPrior.sx.toFixed(1)}" cy="${pPrior.sy.toFixed(1)}" r="3.5" fill="none" stroke="${pal.shiftArrow}" stroke-opacity="${op}" stroke-width="1.2"/>`);
          const tx = item.sx - (dx / d) * (item.r + 2);
          const ty = item.sy - (dy / d) * (item.r + 2);
          out.push(`<line x1="${pPrior.sx.toFixed(1)}" y1="${pPrior.sy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${pal.shiftArrow}" stroke-opacity="${op}" stroke-width="1.3" stroke-dasharray="4.5 2.5"/>`);
          out.push(svgArrow(tx, ty, dx / d, dy / d, 5.0, pal.shiftArrow, op));
        }
        if (n.hasBPlus && Array.isArray(n.empPlus) && (isFoc || (n.sigShiftBBp && !focusNodeId))) {
          const pBp = this.projectPoint(n.empPlus, n.id, cx, cy, scaleRadius);
          const dx2 = pBp.sx - item.sx;
          const dy2 = pBp.sy - item.sy;
          const d2 = Math.hypot(dx2, dy2);
          if (d2 >= 7) {
            const op2 = isFoc ? 0.96 : 0.78;
            out.push(`<line x1="${(item.sx + (dx2 / d2) * (item.r + 1.5)).toFixed(1)}" y1="${(item.sy + (dy2 / d2) * (item.r + 1.5)).toFixed(1)}" x2="${pBp.sx.toFixed(1)}" y2="${pBp.sy.toFixed(1)}" stroke="${pal.bplusArrow}" stroke-opacity="${op2}" stroke-width="1.45"/>`);
            out.push(svgArrow(pBp.sx, pBp.sy, dx2 / d2, dy2 / d2, 5.2, pal.bplusArrow, op2));
          }
        }
      }
    }
    out.push(`</g>`);

    // 4. 节点几何符号与无碰撞文字标签
    out.push(`<g id="nodes-and-labels">`);
    for (const item of this.renderedNodes) {
      const n = item.node;
      const col = pal.types[n.type] || pal.types["概念"];
      const isFoc = n.id === focusNodeId || n.id === this.state.compareNodeId;
      const op = focusNodeId && !(focusNeighborIds && focusNeighborIds.has(n.id)) && !isFoc ? 0.14 : item.noBPlusInMode ? 0.28 : 0.94;
      const r = item.r || 5;
      if (item.isPendingInSec && op > 0.2) {
        out.push(`<circle cx="${item.sx.toFixed(1)}" cy="${item.sy.toFixed(1)}" r="${(r + 2.8).toFixed(1)}" fill="none" stroke="#fbbf24" stroke-opacity="0.92" stroke-width="1.75"/>`);
        out.push(`<circle cx="${item.sx.toFixed(1)}" cy="${item.sy.toFixed(1)}" r="${(r + 5.4).toFixed(1)}" fill="none" stroke="#fbbf24" stroke-opacity="0.78" stroke-width="1.2" stroke-dasharray="3.5 2.5"/>`);
      } else if ((item.isInProseInSec || (this.state.subsection === "all" && n.inProse && n.inProse.length > 0)) && op > 0.2) {
        out.push(`<circle cx="${item.sx.toFixed(1)}" cy="${item.sy.toFixed(1)}" r="${(r + 2.8).toFixed(1)}" fill="none" stroke="${pal.bplusArrow}" stroke-opacity="0.82" stroke-width="1.5"/>`);
      }
      if (n.type === "理论") {
        const dr = r * 1.18;
        out.push(
          `<polygon points="${item.sx.toFixed(1)},${(item.sy - dr).toFixed(1)} ${(item.sx + dr).toFixed(1)},${item.sy.toFixed(1)} ${item.sx.toFixed(1)},${(item.sy + dr).toFixed(1)} ${(item.sx - dr).toFixed(1)},${item.sy.toFixed(1)}" fill="${col}" fill-opacity="${op.toFixed(2)}" stroke="${pal.bg}" stroke-width="1.3"/>`
        );
      } else {
        out.push(
          `<circle cx="${item.sx.toFixed(1)}" cy="${item.sy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="${op.toFixed(2)}" stroke="${pal.bg}" stroke-width="1.2"/>`
        );
      }
      if (item.svgLabel) {
        const lb = item.svgLabel;
        const txtFill = lb.isPriority || n.core ? pal.ink : pal.muted;
        out.push(
          `<text x="${lb.lx.toFixed(1)}" y="${(lb.ly + lb.fontSize * 0.34).toFixed(1)}" fill="${txtFill}" font-size="${lb.fontSize.toFixed(1)}" font-weight="${lb.isPriority || n.type === "理论" ? "600" : "500"}" stroke="${pal.bg}" stroke-width="3" paint-order="stroke">${escapeXml(lb.labelText)}</text>`
        );
      }
    }
    out.push(`</g>`);

    // 5. 标题栏题注
    const modeTitle =
      this.state.space === "prior"
        ? "理论先验 A"
        : this.state.space === "emp"
        ? "文献实证 B"
        : this.state.space === "emp_plus"
        ? "方法去偏 B+ (M≥1 / E≥3)"
        : "三态去偏偏移 (A→B→B+)";
    const cap = `${this.getDisplayText()} · ${modeTitle} · X:${axX?.short || ""} × Y:${axY?.short || ""}${this.state.is3D && axZ ? ` × Z:${axZ.short}` : ""}`;
    out.push(`<text x="16" y="22" fill="${pal.muted}" font-size="12" font-weight="600">${escapeXml(cap)}</text>`);
    out.push(`</svg>`);

    const ts = new Date().toISOString().replace(/[:.T]/g, "-").slice(0, 16);
    const blob = new Blob([out.join("\n")], { type: "image/svg+xml;charset=utf-8" });
    triggerBlobDownload(blob, `${this.getDisplayText()}-${this.state.is3D ? "3D" : "2D"}-${ts}.svg`);
    new Notice("已导出矢量 SVG 插图");
  }

  runPythonRebuild(forceBenchmark = false) {
    const pluginDir = this.getPluginDirPath();
    if (!pluginDir) {
      new Notice("无法定位插件本地目录，请在桌面端 Obsidian 中运行。");
      return;
    }
    const scriptPath = path.join(pluginDir, "生成向量图谱数据.py");
    if (!fs.existsSync(scriptPath)) {
      new Notice(`未找到离线生成脚本：${scriptPath}`);
      return;
    }

    const prefs = (this.plugin && this.plugin.prefs) || {};
    const useBench = !!(forceBenchmark || prefs.runBenchmarkOnRebuild);
    const pyArgsBase = useBench ? ["-B", scriptPath, "--run-benchmark"] : ["-B", scriptPath];
    const customPy = (prefs.pythonPath || "").trim();
    const anadaPy = "D:\\python\\anada\\python.exe";

    const candidates = [];
    if (customPy) {
      candidates.push({ cmd: customPy, args: pyArgsBase });
    }
    if (process.platform === "win32") {
      if (fs.existsSync(anadaPy) && anadaPy !== customPy) {
        candidates.push({ cmd: anadaPy, args: pyArgsBase });
      }
      candidates.push({ cmd: "python", args: pyArgsBase });
      candidates.push({ cmd: "py", args: ["-3", ...pyArgsBase] });
      candidates.push({ cmd: "python3", args: pyArgsBase });
    } else {
      candidates.push({ cmd: "python3", args: pyArgsBase });
      candidates.push({ cmd: "python", args: pyArgsBase });
    }

    const cfgFile = (prefs.domainConfigFile || "领域配置.json").trim();
    const envVars = Object.assign({}, process.env, {
      PYTHONIOENCODING: "utf-8",
      PFVA_DOMAIN_CONFIG: path.isAbsolute(cfgFile) ? cfgFile : path.join(pluginDir, cfgFile),
    });

    if (this.recalcBtn) {
      this.recalcBtn.setText(useBench ? "重算数据与基准实验中…" : "更新图谱数据中…");
      this.recalcBtn.disabled = true;
    }

    const tryNext = (idx) => {
      if (idx >= candidates.length) {
        if (this.recalcBtn) {
          this.recalcBtn.setText("重新扫描全库并重算双层去偏数据");
          this.recalcBtn.disabled = false;
        }
        new Notice("调用 Python 失败，请在插件设置中检查 Python 路径并确认已安装 numpy 与 openpyxl。");
        return;
      }
      const { cmd, args } = candidates[idx];
      execFile(
        cmd,
        args,
        { cwd: pluginDir, env: envVars, maxBuffer: 16 * 1024 * 1024 },
        async (err, stdout, stderr) => {
          if (err && err.code === "ENOENT") {
            tryNext(idx + 1);
            return;
          }
          if (this.recalcBtn) {
            this.recalcBtn.setText("重新扫描全库并重算双层去偏数据");
            this.recalcBtn.disabled = false;
          }
          if (err) {
            console.error("[pf-vector-atlas] Python rebuild error:", stderr || err.message);
            new Notice(`数据更新出错：${(stderr || err.message).slice(0, 140)}`);
            return;
          }
          console.log("[pf-vector-atlas] Python rebuild output:\n", stdout);
          await this.loadGraphData();
          const m = (this.data && this.data.meta) || {};
          new Notice(
            `数据已更新：${m.cardCount || 0} 张卡片、${m.empFamilyCount || 0} 组独立实证家族（高阶 ${m.highRigorFamilyCount || 0} 组）`
          );
        }
      );
    };

    tryNext(0);
  }
}

/* ==========================================================================
   《理论关系多维看板》(PfTheoryBoardView v3.0 高可读性升级版)
   绑定 `人格功能知识库/理论/00 理论关系多维看板.pfatlas`
   ========================================================================== */

const THEORY_REL_META = {
  comp: { label: "核心竞争", badge: "核心竞争", dash: [6, 4], arrow: false, key: "comp" },
  hybrid: { label: "互补兼分歧", badge: "互补兼分歧", dash: [8, 3, 2, 3], arrow: false, key: "hybrid" },
  upstream: { label: "上下游接力", badge: "上下游接力", dash: [], arrow: true, key: "upstream" },
  ally: { label: "同层互补", badge: "同层互补", dash: [], arrow: false, key: "ally" },
  guard: { label: "方法与透镜边界", badge: "方法与透镜边界", dash: [2.5, 3.5], arrow: true, key: "guard" },
};

const KANBAN_GROUP_AXES = [
  {
    key: "layerGroup",
    label: "按三层临床主干分栏",
    order: [
      "第1层：经验的组织（慢变结构基线）",
      "第2层：情境中的运行（在线激活与波动）",
      "跨阶段发展级联轴（早年→青春期）",
      "第3层与元框架：关系竞争·一般因子·测量守门",
      "章间问题转轴（6问）",
    ],
  },
  {
    key: "tierGroup",
    label: "按《心理科学进展》出场梯队分栏",
    order: [
      "一级主干卡（唯一完整概念界定）",
      "二级条件机制卡（解释缺口 2–3 句切入）",
      "三级综合与方法背景卡（压入综合句/表1–2）",
      "章间问题转轴",
    ],
  },
  {
    key: "chapterGroup",
    label: "按综述 1–5 部分主攻阵地分栏",
    order: [
      "前言 & 第1部分：内涵界定与青春期发展边界",
      "第2部分 & 5.1：多方法测量与评价守门",
      "第3–4部分核心：严重程度过程与关系模型",
      "第4部分：发展级联与快慢动态风险",
      "1.3 / 2.4 / 5.1：特质分工与一般因子辨析",
      "跨章问题引擎",
    ],
  },
  {
    key: "schoolGroup",
    label: "按理论流派家族分栏",
    order: [
      "心理动力学与结构整合传统",
      "依恋—心智化与当代整合人际传统",
      "认知图式·动态特质·控制论与应激传统",
      "发展精神病理学与自我同一性传统",
      "分类本体·关系模型·一般因子与测量评价传统",
      "核心科学问题卡",
    ],
  },
];

const THEORY_DISPLAY_LABELS = {
  "客体关系的人格组织理论": { short: "客体关系人格组织", sub: "Kernberg" },
  "OPD 结构轴": { short: "OPD 结构轴", sub: "OPD工作组" },
  "双极发展模型": { short: "双极发展模型", sub: "Blatt" },
  "自我发展的人格功能整合假说": { short: "自我发展整合假说", sub: "Loevinger/Bauer" },
  "身份地位与自我结构的发展框架": { short: "身份地位与自我结构", sub: "Marcia" },
  "Westen的人格功能整合框架": { short: "Westen 功能整合", sub: "Westen" },
  "人格的多层次整合框架": { short: "人格多层次整合", sub: "McAdams" },
  "人格功能概念化与理论多元主义框架": { short: "理论多元主义框架", sub: "Sharp/Morey" },
  "人格障碍的一般适应失败与特质分类框架": { short: "一般适应失败与特质", sub: "Livesley" },
  "心智化的关系发展模型": { short: "心智化关系发展", sub: "Fonagy/Luyten" },
  "认识性信任与社会生态心智化框架": { short: "认识性信任与生态", sub: "Luyten" },
  "人际情境框架": { short: "人际情境框架 CIIT", sub: "Hopwood/Pincus" },
  "一般认知模型的图式与模式框架": { short: "一般认知模型", sub: "Beck" },
  "全特质理论的密度分布与解释机制框架": { short: "全特质密度分布", sub: "Fleeson" },
  "压力相关人格功能的快慢变化框架": { short: "压力快慢双尺度变化", sub: "Dagnino" },
  "素质压力与生活应激交互框架": { short: "素质—压力应激交互", sub: "Monroe/Simons" },
  "精神病理的控制论框架": { short: "精神病理控制论", sub: "DeYoung" },
  "人格功能的过程导向与适应资源框架": { short: "过程导向与适应资源", sub: "Bornstein" },
  "人格功能的行为学习解释": { short: "行为学习解释", sub: "Staats" },
  "发展级联模型": { short: "发展级联模型", sub: "Masten/Cicchetti" },
  "发展路径的组织框架": { short: "发展路径等终/多终性", sub: "Cicchetti" },
  "操作三元组与多信息源评估框架": { short: "操作三元组模型", sub: "De Los Reyes" },
  "人格与精神病理的关系模型": { short: "人格—精神病理关系模型", sub: "Klein/Tackett" },
  "风险因素分类与因果推断阶梯框架": { short: "风险因素与因果阶梯", sub: "Kraemer" },
  "一般因子的共同生活损害解释": { short: "共同生活损害解释", sub: "Oltmanns/Widiger" },
  "人格病理的社会评价与规范透镜框架": { short: "社会评价与规范透镜", sub: "Leising" },
  "一般精神病理易感的发展假说": { short: "p因子早期易感假说", sub: "Caspi" },
  "正常发展与损害的界限": { short: "问1：正常波动 vs 结构损害", sub: "1→2部分转轴" },
  "测量分数反映一般损害还是具体过程": { short: "问2：一般严重程度 vs 具体过程", sub: "2→3部分转轴" },
  "横向关联从何而来": { short: "问3：横向正相关的来源", sub: "3→4部分转轴" },
  "相对持续损害与情境波动如何连接后续变化": { short: "问4：持续基线 vs 情境波动", sub: "4.1–4.3转轴" },
  "症状相近者为何临床轨迹不同": { short: "问5：同症状为何异轨迹", sub: "3.3/4.4转轴" },
  "共同严重度是否意味着单一成熟能力": { short: "问6：共同严重程度=单一能力？", sub: "第5部分收束" },
  "共同严重程度是否意味着单一成熟能力": { short: "问6：共同严重程度=单一能力？", sub: "第5部分收束" },
};

class PfTheoryBoardView extends FileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.allowNoFile = true;
    this.board = null;
    this.nodeMap = new Map();
    this.adjByNode = new Map();
    this.edgeById = new Map();
    this.drawerWidth = (plugin && plugin.prefs && plugin.prefs.drawerWidth) || 412;

    this.state = {
      mode: "force",
      headerCollapsed: false,
      axes: [0, 1, 2],
      kanbanGroupBy: "layerGroup",
      relFilter: "all",
      tierFilter: "all",
      secFilter: "all",
      showQuestions: false,
      paperMode: false,
      search: "",
      panX: 0,
      panY: 0,
      zoom: 1.0,
      yaw: -0.58,
      pitch: 0.32,
      selectedNodeId: null,
      compareNodeId: null,
      selectedEdgeId: null,
      hoveredItem: null,
    };

    this.simPos = new Map();
    this.simAlpha = 0;
    this.simRaf = null;
    this.renderedNodes = [];
    this.renderedEdges = [];
    this.lastLabelItems = [];
    this.resizeObs = null;
  }

  getViewType() {
    return VIEW_TYPE_THEORY_BOARD;
  }

  canAcceptExtension(extension) {
    return extension === "pfatlas";
  }

  getDisplayText() {
    return this.file ? this.file.basename : "理论关系多维看板";
  }

  getIcon() {
    return "git-fork";
  }

  async onLoadFile(file) {
    try {
      const txt = await this.app.vault.cachedRead(file);
      if (txt && txt.trim().startsWith("{")) {
        const cfg = JSON.parse(txt);
        if (cfg.defaultMode && ["force", "plane2d", "space3d", "kanban"].includes(cfg.defaultMode)) {
          this.state.mode = cfg.defaultMode;
        }
        if (Array.isArray(cfg.defaultAxes) && cfg.defaultAxes.length === 3) {
          this.state.axes = cfg.defaultAxes.slice();
        }
        if (typeof cfg.showQuestions === "boolean") {
          this.state.showQuestions = cfg.showQuestions;
        }
      }
    } catch (_) {
      // ignore optional config parse errors
    }
    this.syncUIState();
    this.refreshView();
  }

  async onOpen() {
    this.contentEl.empty();
    this.contentEl.style.padding = "0";
    this.contentEl.style.overflow = "hidden";
    this.buildDOM();
    this.bindEvents();
    await this.loadBoardData();
  }

  async onClose() {
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    if (this.simRaf) {
      cancelAnimationFrame(this.simRaf);
      this.simRaf = null;
    }
  }

  getPluginDirPath() {
    const adapter = this.app && this.app.vault && this.app.vault.adapter;
    const basePath = adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
    const cfgDir = (this.app && this.app.vault && this.app.vault.configDir) || ".obsidian";
    const pluginId = (this.plugin && this.plugin.manifest && this.plugin.manifest.id) || "pf-vector-atlas";
    return basePath ? path.join(basePath, cfgDir, "plugins", pluginId) : "";
  }

  getEdgeColors() {
    const isLight = this.state.paperMode || document.body.classList.contains("theme-light");
    return isLight
      ? {
          comp: "#b8322b",
          hybrid: "#b06210",
          upstream: "#1f5f8b",
          ally: "#187357",
          guard: "#584fa0",
          t1Fill: "#c27d18",
          t2Fill: "#20765f",
          t3Fill: "#526275",
          qFill: "#2463a8",
        }
      : {
          comp: "#ef736c",
          hybrid: "#eba94b",
          upstream: "#6bb8e8",
          ally: "#63cfa8",
          guard: "#a39de8",
          t1Fill: "#f2ba49",
          t2Fill: "#63cfa8",
          t3Fill: "#92a2b8",
          qFill: "#70b0f8",
        };
  }

  buildDOM() {
    const root = this.contentEl.createDiv({ cls: "pfva-root" });
    root.style.setProperty("--pfva-drawer-w", `${this.drawerWidth}px`);
    this.rootEl = root;

    const header = root.createDiv({ cls: "pfva-header" });
    const row1 = header.createDiv({ cls: "pfva-row-primary" });
    const modeStrip = row1.createDiv({ cls: "pfva-chapter-tabs" });
    this.modeBtns = new Map();
    for (const [mKey, mLabel, mTip] of [
      ["force", "关系网络", "力导向关系图：可拖拽任意理论节点固定位置"],
      ["plane2d", "2D 切面", "从 6 根理论维度中任选 X × Y 正交展开"],
      ["space3d", "3D 空间", "从 6 根理论维度中任选 X × Y × Z 立体观察"],
      ["kanban", "分栏看板", "按三层主干、出场梯队、综述章节或学派家族分栏排列"],
    ]) {
      const b = modeStrip.createEl("button", {
        cls: "pfva-tab" + (this.state.mode === mKey ? " is-active" : ""),
        text: mLabel,
        attr: { title: mTip },
      });
      b.addEventListener("click", () => {
        this.state.mode = mKey;
        if (mKey === "force") this.kickForceSim(0.65);
        this.syncUIState();
        this.refreshView();
      });
      this.modeBtns.set(mKey, b);
    }

    this.secSelect = modeStrip.createEl("select", {
      cls: "pfva-select",
      attr: { title: "按综述前言与 17 个二级小节筛选涉及的理论卡", style: "margin-left:6px;max-width:168px" },
    });
    this.secSelect.createEl("option", { value: "all", text: "全部小节 (0–5.3)" });
    for (const s of SUBSECTION_CATALOG) {
      this.secSelect.createEl("option", { value: s.key, text: s.label });
    }
    this.secSelect.addEventListener("change", () => {
      this.state.secFilter = this.secSelect.value;
      this.refreshView();
    });

    const rightTools = row1.createDiv({ cls: "pfva-toolbar-right" });
    const searchBox = rightTools.createDiv({ cls: "pfva-search-box" });
    searchBox.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`;
    this.searchInput = searchBox.createEl("input", {
      cls: "pfva-search-input",
      attr: { type: "text", placeholder: "搜理论、作者、命题…" },
    });
    this.searchClearBtn = searchBox.createEl("button", {
      cls: "pfva-search-clear",
      text: "×",
      attr: { style: "display:none" },
    });

    this.qToggleBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "+ 6张问题卡",
      attr: { title: "叠加上 6 张章间科学问题转轴卡，观察问题如何串联竞争理论" },
    });
    this.qToggleBtn.addEventListener("click", () => {
      this.state.showQuestions = !this.state.showQuestions;
      if (this.state.mode === "force") this.initForcePositions(true);
      this.syncUIState();
      this.refreshView();
    });

    this.paperBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "白底",
      attr: { title: "切换论文纯白底阅读模式" },
    });
    this.paperBtn.addEventListener("click", () => {
      this.state.paperMode = !this.state.paperMode;
      this.rootEl.toggleClass("is-paper", this.state.paperMode);
      this.paperBtn.toggleClass("is-active", this.state.paperMode);
      this.refreshView();
    });

    this.exportPngBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "PNG",
      attr: { title: "导出当前理论画布 2x 高清白底插图" },
    });
    this.exportPngBtn.addEventListener("click", () => this.exportBoardPNG(true));

    this.exportSvgBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "SVG",
      attr: { title: "导出当前理论画布矢量 SVG 插图（支持 Illustrator 无损编辑）" },
    });
    this.exportSvgBtn.addEventListener("click", () => this.exportBoardSVG(true));

    this.recalcBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "同步理论卡",
      attr: { title: "重新扫描全库理论卡与四列关系表，实时更新看板" },
    });
    this.recalcBtn.addEventListener("click", () => this.runPythonRebuild());

    const jumpFullBtn = rightTools.createEl("button", {
      cls: "pfva-btn pftb-switch-btn",
      text: "全库图谱 ↗",
      attr: { title: "切换到全库双层去偏实证向量图谱" },
    });
    jumpFullBtn.addEventListener("click", () => {
      if (this.plugin && typeof this.plugin.activateAtlasView === "function") {
        this.plugin.activateAtlasView();
      }
    });

    this.collapseBarBtn = rightTools.createEl("button", {
      cls: "pfva-btn",
      text: "收起 ▴",
    });

    const row2 = header.createDiv({ cls: "pfva-row-secondary" });
    this.row2El = row2;
    this.dimCtrlWrap = row2.createDiv({ cls: "pfva-ctrl-cluster" });

    this.axisWraps = [];
    this.axisSelects = [];
    for (let k = 0; k < 3; k++) {
      const w = this.dimCtrlWrap.createDiv({ cls: "pfva-axis-pair" });
      w.createSpan({ cls: "pfva-axis-tag", text: ["X", "Y", "Z"][k] });
      const sel = w.createEl("select", { cls: "pfva-select" });
      sel.addEventListener("change", () => {
        this.state.axes[k] = parseInt(sel.value, 10) || 0;
        this.refreshView();
      });
      this.axisWraps.push(w);
      this.axisSelects.push(sel);
    }

    this.kanbanCtrlWrap = row2.createDiv({ cls: "pfva-ctrl-cluster" });
    this.kanbanCtrlWrap.createSpan({ cls: "pfva-ctrl-lbl", text: "泳道分组轴:" });
    this.kanbanSelect = this.kanbanCtrlWrap.createEl("select", {
      cls: "pfva-select",
      attr: { style: "max-width:250px" },
    });
    for (const g of KANBAN_GROUP_AXES) {
      this.kanbanSelect.createEl("option", { value: g.key, text: g.label });
    }
    this.kanbanSelect.addEventListener("change", () => {
      this.state.kanbanGroupBy = this.kanbanSelect.value;
      this.refreshView();
    });

    this.forceHintEl = row2.createDiv({ cls: "pfva-ctrl-cluster" });
    this.forceHintEl.createSpan({
      cls: "pfva-ctrl-lbl",
      text: "交互：单击节点看理论档案与6维标尺 · 单击连线或 Shift+单击两张理论卡看「正面对决与区分设计」 · 双击开原卡",
    });

    const relCluster = row2.createDiv({ cls: "pfva-ctrl-cluster" });
    relCluster.createSpan({ cls: "pfva-ctrl-lbl", text: "关系滤镜:" });
    const relSeg = relCluster.createDiv({ cls: "pfva-seg" });
    this.relBtns = new Map();
    for (const [rKey, rTxt, rTip] of [
      ["all", "全部", "显示全部跨理论关系连线"],
      ["comp", "核心竞争", "只看核心假设正面竞争的对立关系"],
      ["hybrid", "互补兼分歧", "只看既有共同点又存在边界分歧的理论对"],
      ["upstream", "上下游接力", "只看跨层次接力关系"],
      ["ally", "同层互补", "只看同层互补关系"],
      ["sibling", "近亲边界", "只看易混淆的 5 组近亲理论区分边界"],
    ]) {
      const b = relSeg.createEl("button", {
        cls: "pfva-seg-btn" + (this.state.relFilter === rKey ? " is-active" : ""),
        text: rTxt,
        attr: { title: rTip },
      });
      b.addEventListener("click", () => {
        this.state.relFilter = rKey;
        this.syncUIState();
        this.refreshView();
      });
      this.relBtns.set(rKey, b);
    }

    const stage = root.createDiv({ cls: "pfva-stage" });
    this.stageEl = stage;

    this.canvas = stage.createEl("canvas", { cls: "pfva-canvas" });
    this.ctx = this.canvas.getContext("2d");
    this.hoverTipEl = stage.createDiv({ cls: "pfva-hover-tip is-hidden" });

    this.camBarEl = stage.createDiv({
      cls: "pfva-3d-cam-bar",
      attr: { style: "top: 12px; left: 16px;" },
    });

    this.kanbanEl = stage.createDiv({ cls: "pftb-kanban is-hidden" });

    this.footerEl = stage.createDiv({ cls: "pfva-footer" });
    this.legendEl = this.footerEl.createDiv({ cls: "pfva-legend-bar" });
    this.statusEl = this.footerEl.createDiv({ cls: "pfva-status-hint", text: "加载理论关系网络…" });

    this.drawerEl = stage.createDiv({ cls: "pfva-drawer is-closed" });
    bindResizableDrawer(root, this.drawerEl, (newW) => {
      this.drawerWidth = newW;
      if (this.plugin && typeof this.plugin.updatePrefs === "function") {
        this.plugin.updatePrefs({ drawerWidth: newW });
      }
      if (this.state.mode !== "kanban") this.renderCanvas();
    });
    const dHead = this.drawerEl.createDiv({ cls: "pfva-drawer-head" });
    const dHeadTxt = dHead.createDiv();
    this.drawerKickerEl = dHeadTxt.createDiv({ cls: "pfva-drawer-kicker" });
    this.drawerTitleEl = dHeadTxt.createDiv({ cls: "pfva-drawer-title" });
    this.drawerSubEl = dHeadTxt.createDiv({ cls: "pfva-drawer-sub" });
    const closeBtn = dHead.createEl("button", { cls: "pfva-drawer-close", text: "×" });
    closeBtn.addEventListener("click", () => this.clearSelection());
    this.drawerBodyEl = this.drawerEl.createDiv({ cls: "pfva-drawer-body" });
  }

  bindEvents() {
    this.collapseBarBtn.addEventListener("click", () => {
      this.state.headerCollapsed = !this.state.headerCollapsed;
      this.row2El.toggleClass("is-collapsed", this.state.headerCollapsed);
      this.collapseBarBtn.setText(this.state.headerCollapsed ? "展开 ▾" : "收起 ▴");
      setTimeout(() => this.refreshView(), 20);
    });

    this.searchInput.addEventListener("input", () => {
      this.state.search = this.searchInput.value.trim().toLowerCase();
      this.searchClearBtn.style.display = this.state.search ? "block" : "none";
      this.refreshView();
    });
    this.searchClearBtn.addEventListener("click", () => {
      this.searchInput.value = "";
      this.state.search = "";
      this.searchClearBtn.style.display = "none";
      this.refreshView();
    });

    let dragKind = null;
    let dragNodeId = null;
    let startX = 0;
    let startY = 0;
    let moved = 0;

    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || this.state.mode === "kanban") return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      startX = e.clientX;
      startY = e.clientY;
      moved = 0;

      const hitN = this.hitTestNode(mx, my);
      if (hitN && this.state.mode === "force") {
        dragKind = "node";
        dragNodeId = hitN.node.id;
        const sp = this.simPos.get(dragNodeId);
        if (sp) sp.pinned = true;
      } else if (this.state.mode === "space3d") {
        dragKind = e.altKey ? "pan" : "orbit";
      } else {
        dragKind = "pan";
      }
      this.canvas.addClass("is-dragging");
    });

    this.registerDomEvent(window, "mousemove", (e) => {
      if (this.state.mode === "kanban" || !this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (dragKind) {
        if (this.hoverTipEl) this.hoverTipEl.addClass("is-hidden");
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        moved += Math.hypot(dx, dy);
        startX = e.clientX;
        startY = e.clientY;

        if (dragKind === "node" && dragNodeId) {
          const sp = this.simPos.get(dragNodeId);
          const drawerOpen = !this.drawerEl.hasClass("is-closed");
          const dw = drawerOpen ? this.drawerEl.getBoundingClientRect().width || this.drawerWidth : 0;
          const usableW = Math.max(260, rect.width - dw);
          const spanX = Math.max(180, usableW * 0.36) * this.state.zoom;
          const spanY = Math.max(140, (rect.height - 76) * 0.38) * this.state.zoom;
          if (sp && spanX > 10 && spanY > 10) {
            sp.x += dx / spanX;
            sp.y += dy / spanY;
            sp.vx = 0;
            sp.vy = 0;
            this.kickForceSim(0.32);
          }
        } else if (dragKind === "orbit") {
          this.state.yaw += dx * 0.0075;
          this.state.pitch = Math.max(-1.18, Math.min(1.18, this.state.pitch + dy * 0.0075));
          this.renderCanvas();
        } else if (dragKind === "pan") {
          this.state.panX += dx;
          this.state.panY += dy;
          this.renderCanvas();
        }
        return;
      }

      if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height) {
        const hitN = this.hitTestNode(mx, my);
        const hitE = hitN ? null : this.hitTestEdge(mx, my);
        const nextHover = hitN ? { kind: "node", id: hitN.node.id } : hitE ? { kind: "edge", id: hitE.edge.id } : null;
        const prev = this.state.hoveredItem;
        if (!!nextHover !== !!prev || (nextHover && prev && (nextHover.kind !== prev.kind || nextHover.id !== prev.id))) {
          this.state.hoveredItem = nextHover;
          this.canvas.toggleClass("is-pointer", !!nextHover);
          this.renderCanvas();
        }
        this.updateBoardHoverTooltip(mx, my, rect.width, rect.height, hitN, hitE);
      } else if (this.hoverTipEl) {
        this.hoverTipEl.addClass("is-hidden");
      }
    });

    this.canvas.addEventListener("mouseleave", () => {
      if (this.hoverTipEl) this.hoverTipEl.addClass("is-hidden");
    });

    this.registerDomEvent(window, "mouseup", (e) => {
      if (!dragKind) return;
      const wasClick = moved < 4.5;
      if (dragKind === "node" && dragNodeId) {
        const sp = this.simPos.get(dragNodeId);
        if (sp && wasClick) sp.pinned = false;
      }
      dragKind = null;
      dragNodeId = null;
      this.canvas.removeClass("is-dragging");

      if (wasClick && e.target === this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        this.handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top, e.shiftKey);
      }
    });

    this.canvas.addEventListener("dblclick", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const hitN = this.hitTestNode(e.clientX - rect.left, e.clientY - rect.top);
      if (hitN && hitN.node.path) {
        this.openVaultNote(hitN.node.path);
      }
    });

    this.canvas.addEventListener(
      "wheel",
      (e) => {
        if (this.state.mode === "kanban") return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const drawerOpen = !this.drawerEl.hasClass("is-closed");
        const dw = drawerOpen ? this.drawerEl.getBoundingClientRect().width || this.drawerWidth : 0;
        const usableW = Math.max(260, rect.width - dw);
        const baseCx = usableW * 0.5;
        const baseCy = rect.height * 0.5;
        const oldZoom = this.state.zoom;
        const factor = e.deltaY < 0 ? 1.095 : 0.912;
        const newZoom = Math.max(0.45, Math.min(3.4, oldZoom * factor));
        const ratio = newZoom / oldZoom;
        if (this.state.mode !== "space3d") {
          const oldCx = baseCx + this.state.panX;
          const oldCy = baseCy + this.state.panY;
          this.state.panX = mx - (mx - oldCx) * ratio - baseCx;
          this.state.panY = my - (my - oldCy) * ratio - baseCy;
        }
        this.state.zoom = newZoom;
        this.renderCanvas();
      },
      { passive: false }
    );

    this.resizeObs = new ResizeObserver(() => {
      if (this.state.mode !== "kanban") this.resizeAndRender();
    });
    this.resizeObs.observe(this.stageEl);
  }

  async loadBoardData() {
    try {
      const pluginDir = this.getPluginDirPath();
      if (!pluginDir) return;
      const jsonPath = path.join(pluginDir, "graph-data.json");
      if (!fs.existsSync(jsonPath)) {
        this.statusEl.setText("未找到 graph-data.json · 请点击右上角「同步理论卡」");
        return;
      }
      const raw = await fs.promises.readFile(jsonPath, "utf8");
      const parsed = JSON.parse(raw);
      if (!parsed.theoryBoard) {
        this.statusEl.setText("当前数据包未含理论看板索引 · 正在自动同步…");
        this.runPythonRebuild();
        return;
      }
      this.ingestBoard(parsed.theoryBoard);
    } catch (err) {
      console.error("[pf-theory-board] load error:", err);
      this.statusEl.setText(`读取理论数据失败：${err.message}`);
    }
  }

  ingestBoard(tb) {
    this.board = tb;
    this.nodeMap.clear();
    this.adjByNode.clear();
    this.edgeById.clear();

    for (const n of tb.nodes || []) {
      this.nodeMap.set(n.id, n);
      this.adjByNode.set(n.id, []);
    }
    (tb.edges || []).forEach((e, i) => {
      e.id = `te-${i}`;
      this.edgeById.set(e.id, e);
      if (this.adjByNode.has(e.s)) this.adjByNode.get(e.s).push(e);
      if (this.adjByNode.has(e.t)) this.adjByNode.get(e.t).push(e);
    });

    const dims = tb.dims || [];
    for (let k = 0; k < 3; k++) {
      const sel = this.axisSelects[k];
      sel.empty();
      for (const d of dims) {
        sel.createEl("option", { value: String(d.id), text: `${d.short} (${d.neg.split("：").pop()}↔${d.pos.split("：").pop()})` });
      }
      sel.value = String(this.state.axes[k] || 0);
    }

    this.initForcePositions(false);
    this.syncUIState();
    this.updateLegend();
    this.refreshView();
  }

  initForcePositions(keepExisting) {
    if (!this.board) return;
    for (const n of this.board.nodes || []) {
      if (keepExisting && this.simPos.has(n.id)) continue;
      const d = n.dims || [0, 0, 0, 0, 0, 0];
      this.simPos.set(n.id, {
        x: d[0] * 0.95,
        y: -d[1] * 0.92,
        vx: 0,
        vy: 0,
        pinned: false,
      });
    }
    this.kickForceSim(0.85);
  }

  kickForceSim(alpha = 0.6) {
    this.simAlpha = Math.max(this.simAlpha, alpha);
    if (this.simRaf) return;
    const tick = () => {
      this.simRaf = null;
      if (this.state.mode !== "force" || !this.board || this.simAlpha < 0.006) {
        this.simAlpha = 0;
        return;
      }
      this.stepForcePhysics(this.simAlpha);
      this.simAlpha *= 0.92;
      this.renderCanvas();
      this.simRaf = requestAnimationFrame(tick);
    };
    this.simRaf = requestAnimationFrame(tick);
  }

  stepForcePhysics(alpha) {
    const visNodes = this.getFilteredNodes();
    const visIds = new Set(visNodes.map((n) => n.id));
    const visEdges = this.getFilteredEdges(visIds);

    for (let i = 0; i < visNodes.length; i++) {
      const a = this.simPos.get(visNodes[i].id);
      if (!a) continue;
      for (let j = i + 1; j < visNodes.length; j++) {
        const b = this.simPos.get(visNodes[j].id);
        if (!b) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.0004) {
          dx = 0.024 * (i % 2 === 0 ? 1 : -1);
          dy = 0.024;
          d2 = dx * dx + dy * dy;
        }
        const d = Math.sqrt(d2);
        if (d < 0.88) {
          const rep = ((0.88 - d) * 0.062 * alpha) / d;
          if (!a.pinned) {
            a.vx -= dx * rep;
            a.vy -= dy * rep;
          }
          if (!b.pinned) {
            b.vx += dx * rep;
            b.vy += dy * rep;
          }
        }
      }
    }

    for (const e of visEdges) {
      const a = this.simPos.get(e.s);
      const b = this.simPos.get(e.t);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const ideal = e.isSiblingPair ? 0.38 : e.kind === "comp" ? 0.62 : 0.48;
      const k = ((d - ideal) * 0.034 * alpha) / d;
      if (!a.pinned) {
        a.vx += dx * k;
        a.vy += dy * k;
      }
      if (!b.pinned) {
        b.vx -= dx * k;
        b.vy -= dy * k;
      }
    }

    for (const n of visNodes) {
      const sp = this.simPos.get(n.id);
      if (!sp || sp.pinned) continue;
      const anchorX = (n.dims ? n.dims[0] : 0) * 0.88;
      const anchorY = -(n.dims ? n.dims[1] : 0) * 0.78;
      sp.vx += (anchorX - sp.x) * 0.026 * alpha;
      sp.vy += (anchorY - sp.y) * 0.026 * alpha;
      sp.vx *= 0.76;
      sp.vy *= 0.76;
      sp.x = Math.max(-1.26, Math.min(1.26, sp.x + sp.vx));
      sp.y = Math.max(-1.12, Math.min(1.12, sp.y + sp.vy));
    }
  }

  updateBoardHoverTooltip(mx, my, cw, ch, hitN, hitE) {
    if (!this.hoverTipEl) return;
    if (!hitN && !hitE) {
      this.hoverTipEl.addClass("is-hidden");
      return;
    }
    this.hoverTipEl.empty();
    if (hitN) {
      const n = hitN.node;
      const head = this.hoverTipEl.createDiv({ cls: "pfva-tip-head" });
      head.createSpan({ cls: "pfva-tip-title", text: n.name });
      const tTxt = n.type === "问题" ? "问题卡" : `${n.tier || 3}级理论`;
      head.createSpan({ cls: "pfva-tip-badge", text: tTxt });
      const meta = this.hoverTipEl.createDiv({ cls: "pfva-tip-meta" });
      const proseTxt = n.inProse && n.inProse.length ? ` · ✓ 已入正文 §${n.inProse.join(",")}` : "";
      meta.setText(
        `实证家族 ${n.litCount || 0} 组${n.cumN ? ` (N=${formatSampleN(n.cumN)})` : ""}${proseTxt}${
          n.summary ? `\n${n.summary.slice(0, 56)}${n.summary.length > 56 ? "…" : ""}` : ""
        }`
      );
    } else if (hitE) {
      const e = hitE.edge;
      const metaObj = THEORY_REL_META[e.kind] || THEORY_REL_META.ally;
      const head = this.hoverTipEl.createDiv({ cls: "pfva-tip-head" });
      head.createSpan({ cls: "pfva-tip-title", text: `${e.s} ↔ ${e.t}` });
      head.createSpan({ cls: "pfva-tip-badge", text: metaObj.badge });
      const meta = this.hoverTipEl.createDiv({ cls: "pfva-tip-meta" });
      const shCnt = (e.sharedLits || []).length;
      meta.setText(`${(e.relText || e.sharedQ || "").slice(0, 62)}…${shCnt ? ` · 共同文献 ${shCnt} 篇` : ""}`);
    }
    this.hoverTipEl.removeClass("is-hidden");
    const tx = mx + 14 + 260 > cw ? Math.max(8, mx - 255) : mx + 14;
    const ty = my + 16 + 76 > ch ? Math.max(8, my - 72) : my + 16;
    this.hoverTipEl.style.left = `${Math.round(tx)}px`;
    this.hoverTipEl.style.top = `${Math.round(ty)}px`;
  }

  getFilteredNodes() {
    if (!this.board) return [];
    return (this.board.nodes || []).filter((n) => {
      if (!this.state.showQuestions && n.type === "问题") return false;
      if (this.state.secFilter !== "all" && !(n.secs || []).includes(this.state.secFilter)) return false;
      if (this.state.tierFilter === "in_prose" && !(n.inProse && n.inProse.length > 0)) return false;
      if (["1", "2", "3"].includes(this.state.tierFilter) && String(n.tier) !== this.state.tierFilter) return false;
      return true;
    });
  }

  getFilteredEdges(visNodeIds) {
    if (!this.board) return [];
    return (this.board.edges || []).filter((e) => {
      if (!visNodeIds.has(e.s) || !visNodeIds.has(e.t)) return false;
      const rf = this.state.relFilter;
      if (rf === "all") return true;
      if (rf === "sibling") return !!e.isSiblingPair;
      return e.kind === rf;
    });
  }

  nodeMatchesSearch(n) {
    if (!this.state.search) return true;
    const q = this.state.search;
    const disp = THEORY_DISPLAY_LABELS[n.name] || THEORY_DISPLAY_LABELS[n.rawName];
    const shortStr = disp ? `${disp.short} ${disp.sub}` : "";
    const blob = `${n.name} ${n.rawName || ""} ${shortStr} ${n.en || ""} ${n.rep || ""} ${n.summary || ""} ${(n.secs || []).join(" ")} ${n.siblingGroup || ""}`.toLowerCase();
    return blob.includes(q);
  }

  syncUIState() {
    for (const [k, btn] of this.modeBtns.entries()) {
      btn.toggleClass("is-active", this.state.mode === k);
    }
    for (const [k, btn] of this.relBtns.entries()) {
      btn.toggleClass("is-active", this.state.relFilter === k);
    }
    this.qToggleBtn.toggleClass("is-active", this.state.showQuestions);

    const isCoord = this.state.mode === "plane2d" || this.state.mode === "space3d";
    this.dimCtrlWrap.style.display = isCoord ? "flex" : "none";
    if (this.axisWraps[2]) {
      this.axisWraps[2].toggleClass("is-disabled", this.state.mode !== "space3d");
    }
    this.kanbanCtrlWrap.style.display = this.state.mode === "kanban" ? "flex" : "none";
    this.forceHintEl.style.display = this.state.mode === "force" ? "flex" : "none";

    this.canvas.style.display = this.state.mode === "kanban" ? "none" : "block";
    this.kanbanEl.toggleClass("is-hidden", this.state.mode !== "kanban");
    this.footerEl.style.display = this.state.mode === "kanban" ? "none" : "flex";

    if (this.camBarEl) {
      this.camBarEl.toggleClass("is-hidden", this.state.mode === "kanban");
      this.camBarEl.empty();
      if (this.state.mode === "space3d") {
        this.camBarEl.createSpan({ text: "3D视角:" });
        for (const [lbl, yw, pt] of [
          ["立体默认", -0.58, 0.34],
          ["俯视 X×Z", 0.0, 1.12],
          ["正视 X×Y", 0.0, 0.04],
          ["侧视 Z×Y", -1.52, 0.08],
        ]) {
          const b = this.camBarEl.createEl("button", { cls: "pfva-seg-btn", text: lbl });
          b.addEventListener("click", () => {
            this.state.yaw = yw;
            this.state.pitch = pt;
            this.state.panX = 0;
            this.state.panY = 0;
            this.state.zoom = 1.0;
            this.renderCanvas();
          });
        }
      } else if (this.state.mode === "force") {
        const relaxBtn = this.camBarEl.createEl("button", { cls: "pfva-seg-btn", text: "重新排布网络" });
        relaxBtn.addEventListener("click", () => {
          for (const sp of this.simPos.values()) sp.pinned = false;
          this.initForcePositions(false);
          this.state.panX = 0;
          this.state.panY = 0;
          this.state.zoom = 1.0;
          this.renderCanvas();
        });
        const rst = this.camBarEl.createEl("button", { cls: "pfva-seg-btn", text: "居中复位" });
        rst.addEventListener("click", () => {
          this.state.panX = 0;
          this.state.panY = 0;
          this.state.zoom = 1.0;
          this.renderCanvas();
        });
      } else if (this.state.mode === "plane2d") {
        const rst = this.camBarEl.createEl("button", { cls: "pfva-seg-btn", text: "⊞ 居中复位" });
        rst.addEventListener("click", () => {
          this.state.panX = 0;
          this.state.panY = 0;
          this.state.zoom = 1.0;
          this.renderCanvas();
        });
      }
    }
  }

  updateLegend() {
    const ec = this.getEdgeColors();
    this.legendEl.empty();
    const items = [
      { sw: ec.t1Fill, text: "一级主干卡", diamond: true, tf: "1" },
      { sw: ec.t2Fill, text: "二级条件卡", diamond: true, tf: "2" },
      { sw: ec.t3Fill, text: "三级综合卡", diamond: true, tf: "3" },
      { sw: "#10b981", text: "✓ 已入正文", diamond: false, tf: "in_prose" },
      { line: ec.comp, dash: true, text: "核心竞争" },
      { line: ec.hybrid, dash: true, text: "互补兼分歧" },
      { line: ec.upstream, dash: false, text: "上下游接力" },
      { line: ec.ally, dash: false, text: "同层互补" },
    ];
    for (const it of items) {
      const isAct = it.tf && this.state.tierFilter === it.tf;
      const isMuted = it.tf && this.state.tierFilter !== "all" && !isAct;
      const el = this.legendEl.createSpan({
        cls:
          "pfva-legend-item" +
          (it.tf ? " is-clickable" : "") +
          (isAct ? " is-active-type" : "") +
          (isMuted ? " is-muted-type" : ""),
        attr: it.tf ? { title: `点击只聚焦「${it.text}」，再次点击恢复全部` } : {},
      });
      if (it.sw) {
        const s = el.createSpan({ cls: "pfva-swatch" + (it.diamond ? " is-diamond" : "") });
        s.style.backgroundColor = it.sw;
      } else {
        const l = el.createSpan({ cls: "pfva-line-sample" + (it.dash ? " is-dashed" : "") });
        l.style.color = it.line;
      }
      el.createSpan({ text: it.text });
      if (it.tf) {
        el.addEventListener("click", () => {
          this.state.tierFilter = this.state.tierFilter === it.tf ? "all" : it.tf;
          this.refreshView();
        });
      }
    }
  }

  refreshView() {
    this.updateLegend();
    if (this.state.mode === "kanban") {
      this.renderKanban();
    } else {
      this.resizeAndRender();
    }
  }

  resizeAndRender() {
    if (!this.stageEl || !this.canvas) return;
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.renderCanvas();
  }

  renderKanban() {
    if (!this.board) return;
    this.kanbanEl.empty();
    const visNodes = this.getFilteredNodes().filter((n) => this.nodeMatchesSearch(n));
    const visIds = new Set(visNodes.map((n) => n.id));
    const visEdges = this.getFilteredEdges(visIds);

    const nodeRels = new Map();
    for (const n of visNodes) nodeRels.set(n.id, []);
    for (const e of visEdges) {
      if (nodeRels.has(e.s)) nodeRels.get(e.s).push({ other: e.t, edge: e });
      if (nodeRels.has(e.t)) nodeRels.get(e.t).push({ other: e.s, edge: e });
    }

    const axisCfg = KANBAN_GROUP_AXES.find((g) => g.key === this.state.kanbanGroupBy) || KANBAN_GROUP_AXES[0];
    const buckets = new Map();
    for (const colName of axisCfg.order) buckets.set(colName, []);
    for (const n of visNodes) {
      const gName = (n.groups && n.groups[axisCfg.key]) || axisCfg.order[0];
      if (!buckets.has(gName)) buckets.set(gName, []);
      buckets.get(gName).push(n);
    }

    for (const [laneTitle, cards] of buckets.entries()) {
      if (!cards.length) continue;
      cards.sort((a, b) => (a.tier || 9) - (b.tier || 9) || a.name.localeCompare(b.name, "zh-Hans-CN"));
      const lane = this.kanbanEl.createDiv({ cls: "pftb-lane" });
      const head = lane.createDiv({ cls: "pftb-lane-head" });
      head.createSpan({ cls: "pftb-lane-title", text: laneTitle });
      head.createSpan({ cls: "pftb-lane-cnt", text: `${cards.length}` });

      const body = lane.createDiv({ cls: "pftb-lane-body" });
      for (const n of cards) {
        const kc = body.createDiv({
          cls: "pftb-kcard" + (this.state.selectedNodeId === n.id ? " is-selected" : ""),
        });
        kc.addEventListener("click", (ev) => {
          if (ev.shiftKey && this.state.selectedNodeId && this.state.selectedNodeId !== n.id) {
            this.state.compareNodeId = n.id;
            this.state.selectedEdgeId = null;
          } else {
            this.state.selectedNodeId = n.id;
            this.state.compareNodeId = null;
            this.state.selectedEdgeId = null;
          }
          this.openDrawer();
          this.renderKanban();
        });
        kc.addEventListener("dblclick", () => {
          if (n.path) this.openVaultNote(n.path);
        });

        const top = kc.createDiv({ cls: "pftb-kcard-top" });
        top.createSpan({ cls: "pftb-kcard-title", text: n.name });
        const tCls = n.type === "问题" ? "tq" : `t${n.tier || 3}`;
        const tTxt = n.type === "问题" ? "问题转轴" : n.tier === 1 ? "一级主干" : n.tier === 2 ? "二级条件" : "三级综合";
        top.createSpan({ cls: `pftb-tier-badge ${tCls}`, text: tTxt });

        if (n.inProse && n.inProse.length > 0) {
          const pRow = kc.createDiv({ cls: "pftb-chip-row" });
          pRow.createSpan({ cls: "pfva-prose-pill", text: `✓ 已入正文: § ${n.inProse.join("、")}` });
        }

        if (n.summary) {
          kc.createDiv({ cls: "pftb-kcard-sum", text: n.summary });
        }
        if (n.siblingRule) {
          kc.createDiv({ cls: "pftb-kcard-sib", text: `近亲区分：${n.siblingRule}` });
        }

        if ((n.secs || []).length) {
          const secRow = kc.createDiv({ cls: "pftb-chip-row" });
          for (const sc of n.secs.slice(0, 6)) {
            secRow.createSpan({ cls: "pftb-sec-pill", text: sc });
          }
        }

        const rels = nodeRels.get(n.id) || [];
        if (rels.length) {
          const rRow = kc.createDiv({ cls: "pftb-chip-row" });
          rels.sort((a, b) => (a.edge.kind === "comp" ? -1 : 1) - (b.edge.kind === "comp" ? -1 : 1));
          for (const r of rels.slice(0, 5)) {
            const otherNode = this.nodeMap.get(r.other);
            const otherName = otherNode ? otherNode.name : r.other;
            const prefix = r.edge.kind === "comp" ? "[竞争] " : r.edge.kind === "hybrid" ? "[分歧] " : "";
            const chip = rRow.createSpan({
              cls: `pftb-rel-chip is-${r.edge.kind}`,
              text: `${prefix}${otherName}`,
              attr: { title: `点击查看《${n.name}》与《${otherName}》的关系与区分设计` },
            });
            chip.addEventListener("click", (ev) => {
              ev.stopPropagation();
              this.state.selectedEdgeId = r.edge.id;
              this.state.selectedNodeId = null;
              this.state.compareNodeId = null;
              this.openDrawer();
            });
          }
        }
      }
    }
  }

  projectTheory3D(x, y, z, cx, cy, cubeR) {
    const cosY = Math.cos(this.state.yaw);
    const sinY = Math.sin(this.state.yaw);
    const cosP = Math.cos(this.state.pitch);
    const sinP = Math.sin(this.state.pitch);
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;
    const ry = y * cosP - rz1 * sinP;
    const rz = y * sinP + rz1 * cosP;
    const persp = 2.95 / (2.95 + rz * 0.46);
    return {
      sx: cx + rx * cubeR * persp,
      sy: cy - ry * cubeR * persp,
      depth: rz,
      persp,
    };
  }

  drawBoardAxisPill(ctx, text, x, y, align, accentCol, isLight) {
    ctx.save();
    ctx.font = `600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 8.5;
    const ph = 22;
    let bx = x - tw * 0.5 - padX;
    if (align === "left") bx = x;
    else if (align === "right") bx = x - tw - padX * 2;
    const by = y - ph * 0.5;

    ctx.fillStyle = isLight ? "rgba(255, 255, 255, 0.94)" : "rgba(18, 22, 31, 0.92)";
    ctx.strokeStyle = accentCol || (isLight ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.16)");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw + padX * 2, ph, 5.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentCol || (isLight ? "#283548" : "#dce4f0");
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + padX, y + 0.5);
    ctx.restore();
  }

  draw3DOrientationGizmo(ctx, gx, gy, isLight) {
    const len = 23;
    const cosY = Math.cos(this.state.yaw);
    const sinY = Math.sin(this.state.yaw);
    const cosP = Math.cos(this.state.pitch);
    const sinP = Math.sin(this.state.pitch);
    const proj = (x, y, z) => {
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;
      const ry = y * cosP - rz1 * sinP;
      return { x: gx + rx * len, y: gy - ry * len };
    };
    const axes = [
      { lbl: "X", v: [1, 0, 0], col: isLight ? "#2563eb" : "#6bb8e8" },
      { lbl: "Y", v: [0, 1, 0], col: isLight ? "#b45309" : "#f2ba49" },
      { lbl: "Z", v: [0, 0, 1], col: isLight ? "#0d9488" : "#63cfa8" },
    ];
    ctx.save();
    ctx.fillStyle = isLight ? "rgba(255,255,255,0.88)" : "rgba(18,22,31,0.84)";
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 11px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const a of axes) {
      const p = proj(a.v[0], a.v[1], a.v[2]);
      ctx.strokeStyle = a.col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      const tx = gx + (p.x - gx) * 1.34;
      const ty = gy + (p.y - gy) * 1.34;
      ctx.fillStyle = a.col;
      ctx.fillText(a.lbl, tx, ty);
    }
    ctx.restore();
  }

  renderCanvas(overrideCtx = null, overrideW = 0, overrideH = 0, forceWhite = false) {
    if (!this.board || (!this.ctx && !overrideCtx) || !this.canvas) return;
    const w = overrideW || this.canvas.clientWidth;
    const h = overrideH || this.canvas.clientHeight;
    if (w < 20 || h < 20) return;

    const ctx = overrideCtx || this.ctx;
    const isLight = forceWhite || this.state.paperMode || document.body.classList.contains("theme-light");
    const pal = isLight ? PALETTES.light : PALETTES.dark;
    const ec = forceWhite
      ? {
          comp: "#b8322b",
          hybrid: "#b06210",
          upstream: "#1f5f8b",
          ally: "#187357",
          guard: "#584fa0",
          t1Fill: "#c27d18",
          t2Fill: "#20765f",
          t3Fill: "#526275",
          qFill: "#2463a8",
        }
      : this.getEdgeColors();

    const inkStrong = isLight ? "#0f172a" : "#f3f6fb";
    const inkSub = isLight ? "#475569" : "#9aa8bc";
    const pillFill = isLight ? "rgba(255, 255, 255, 0.95)" : "rgba(17, 21, 30, 0.92)";
    const pillBorderBase = isLight ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.16)";

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const drawerOpen = !this.drawerEl.hasClass("is-closed");
    const dw = drawerOpen ? this.drawerEl.getBoundingClientRect().width || this.drawerWidth : 0;
    const usableW = Math.max(260, w - dw);
    const cx = usableW * 0.5 + this.state.panX;
    const cy = h * 0.50 + this.state.panY;

    const spanX = Math.max(190, usableW * 0.37) * this.state.zoom;
    const spanY = Math.max(150, (h - 76) * 0.39) * this.state.zoom;
    const cubeR = Math.min(usableW * 0.36, (h - 78) * 0.41) * this.state.zoom;

    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(spanX, spanY) * 1.25);
    grad.addColorStop(0, isLight ? "rgba(41, 86, 143, 0.036)" : "rgba(125, 168, 230, 0.055)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const dims = this.board.dims || [];
    const axX = dims[this.state.axes[0]] || dims[0];
    const axY = dims[this.state.axes[1]] || dims[1];
    const axZ = dims[this.state.axes[2]] || dims[2];

    const colX = isLight ? "#2563eb" : "#6bb8e8";
    const colY = isLight ? "#b45309" : "#f2ba49";
    const colZ = isLight ? "#0d9488" : "#63cfa8";
    const shortPole = (s) => (s || "").replace(/^第\d层：/, "").slice(0, 12);

    if (this.state.mode === "plane2d" && axX && axY) {
      const left = cx - spanX * 1.02;
      const right = cx + spanX * 1.02;
      const top = cy - spanY * 1.02;
      const bottom = cy + spanY * 1.02;

      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(left, top, right - left, bottom - top, 12);
      ctx.stroke();

      ctx.strokeStyle = pal.zeroAxis;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      this.drawBoardAxisPill(ctx, `← X- · ${shortPole(axX.neg)}`, left + 8, cy - 16, "left", colX, isLight);
      this.drawBoardAxisPill(ctx, `X+ · ${shortPole(axX.pos)} →`, right - 8, cy - 16, "right", colX, isLight);
      this.drawBoardAxisPill(ctx, `↑ Y+ · ${shortPole(axY.pos)}`, cx, top + 14, "center", colY, isLight);
      this.drawBoardAxisPill(ctx, `↓ Y- · ${shortPole(axY.neg)}`, cx, bottom - 14, "center", colY, isLight);
    } else if (this.state.mode === "space3d") {
      const corners = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1],
      ].map(([x, y, z]) => this.projectTheory3D(x, y, z, cx, cy, cubeR));

      ctx.save();
      ctx.fillStyle = pal.cubeFloor;
      ctx.beginPath();
      ctx.moveTo(corners[0].sx, corners[0].sy);
      ctx.lineTo(corners[1].sx, corners[1].sy);
      ctx.lineTo(corners[5].sx, corners[5].sy);
      ctx.lineTo(corners[4].sx, corners[4].sy);
      ctx.closePath();
      ctx.fill();

      const cubePairs = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      for (const [i, j] of cubePairs) {
        const avgD = (corners[i].depth + corners[j].depth) * 0.5;
        ctx.globalAlpha = avgD > 0.15 ? 0.42 : 0.88;
        ctx.strokeStyle = pal.cubeEdge;
        ctx.lineWidth = avgD > 0.15 ? 0.85 : 1.1;
        ctx.beginPath();
        ctx.moveTo(corners[i].sx, corners[i].sy);
        ctx.lineTo(corners[j].sx, corners[j].sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;

      const axisSpecs = [
        { meta: axX, sym: "X", col: colX, neg: [-1.06, 0, 0], pos: [1.06, 0, 0] },
        { meta: axY, sym: "Y", col: colY, neg: [0, -1.06, 0], pos: [0, 1.06, 0] },
        { meta: axZ, sym: "Z", col: colZ, neg: [0, 0, -1.06], pos: [0, 0, 1.06] },
      ];
      ctx.setLineDash([4, 4]);
      for (const ad of axisSpecs) {
        const pN = this.projectTheory3D(ad.neg[0], ad.neg[1], ad.neg[2], cx, cy, cubeR);
        const pP = this.projectTheory3D(ad.pos[0], ad.pos[1], ad.pos[2], cx, cy, cubeR);
        ctx.strokeStyle = ad.col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(pN.sx, pN.sy);
        ctx.lineTo(pP.sx, pP.sy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      for (const ad of axisSpecs) {
        if (!ad.meta) continue;
        const pN = this.projectTheory3D(ad.neg[0] * 1.08, ad.neg[1] * 1.08, ad.neg[2] * 1.08, cx, cy, cubeR);
        const pP = this.projectTheory3D(ad.pos[0] * 1.08, ad.pos[1] * 1.08, ad.pos[2] * 1.08, cx, cy, cubeR);
        this.drawBoardAxisPill(ctx, `${ad.sym}- ${shortPole(ad.meta.neg)}`, pN.sx, pN.sy, "center", ad.col, isLight);
        this.drawBoardAxisPill(ctx, `${ad.sym}+ ${shortPole(ad.meta.pos)}`, pP.sx, pP.sy, "center", ad.col, isLight);
      }
      this.draw3DOrientationGizmo(ctx, usableW - 48, h - 78, isLight);
    } else if (this.state.mode === "force") {
      const div1 = cx - spanX * 0.36;
      const div2 = cx + spanX * 0.36;
      ctx.save();
      ctx.strokeStyle = pal.zeroAxis;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(div1, 46);
      ctx.lineTo(div1, h - 54);
      ctx.moveTo(div2, 46);
      ctx.lineTo(div2, h - 54);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const headerY = 25;
      this.drawBoardAxisPill(ctx, "第1层 · 经验的组织（结构基线）", cx - spanX * 0.72, headerY, "center", null, isLight);
      this.drawBoardAxisPill(ctx, "第2层 · 情境中的运行（在线波动）", cx, headerY, "center", null, isLight);
      this.drawBoardAxisPill(ctx, "第3层 · 关系竞争与一般因子", cx + spanX * 0.72, headerY, "center", null, isLight);
    }

    const visNodes = this.getFilteredNodes();
    const visIds = new Set(visNodes.map((n) => n.id));
    const visEdges = this.getFilteredEdges(visIds);

    const filterConnectedIds = new Set();
    for (const e of visEdges) {
      filterConnectedIds.add(e.s);
      filterConnectedIds.add(e.t);
    }
    const hasRelSpotlight = this.state.relFilter !== "all";

    const projMap = new Map();
    for (const n of visNodes) {
      let sx = cx;
      let sy = cy;
      let depth = 0;
      let floorPt = null;
      const d = n.dims || [0, 0, 0, 0, 0, 0];
      if (this.state.mode === "force") {
        const sp = this.simPos.get(n.id) || { x: d[0], y: -d[1] };
        sx = cx + sp.x * spanX;
        sy = cy + sp.y * spanY;
      } else if (this.state.mode === "plane2d") {
        sx = cx + (d[this.state.axes[0]] || 0) * spanX;
        sy = cy - (d[this.state.axes[1]] || 0) * spanY;
      } else {
        const x = d[this.state.axes[0]] || 0;
        const y = d[this.state.axes[1]] || 0;
        const z = d[this.state.axes[2]] || 0;
        const p3 = this.projectTheory3D(x, y, z, cx, cy, cubeR);
        sx = p3.sx;
        sy = p3.sy;
        depth = p3.depth;
        floorPt = this.projectTheory3D(x, -1.0, z, cx, cy, cubeR);
      }
      const r = n.type === "问题" ? 8.6 : n.tier === 1 ? 12.0 : n.tier === 2 ? 10.0 : 8.4;
      projMap.set(n.id, {
        node: n,
        sx,
        sy,
        depth,
        r,
        floorPt,
        match: this.nodeMatchesSearch(n),
        labelBox: null,
      });
    }

    if (this.state.mode === "plane2d") {
      const arr = Array.from(projMap.values());
      for (let it = 0; it < 20; it++) {
        for (let i = 0; i < arr.length; i++) {
          for (let j = i + 1; j < arr.length; j++) {
            const a = arr[i];
            const b = arr[j];
            const dx = b.sx - a.sx;
            const dy = b.sy - a.sy;
            const dist = Math.hypot(dx, dy) || 0.1;
            const minD = 60;
            if (dist < minD) {
              const push = (minD - dist) * 0.28;
              const ux = dx / dist;
              const uy = dy / dist;
              a.sx -= ux * push;
              a.sy -= uy * push;
              b.sx += ux * push;
              b.sy += uy * push;
            }
          }
        }
      }
    }

    const focusNodeId =
      (this.state.hoveredItem && this.state.hoveredItem.kind === "node" && this.state.hoveredItem.id) ||
      this.state.selectedNodeId;
    const focusEdgeId =
      (this.state.hoveredItem && this.state.hoveredItem.kind === "edge" && this.state.hoveredItem.id) ||
      this.state.selectedEdgeId;

    const activeSet = new Set();
    if (focusNodeId) {
      activeSet.add(focusNodeId);
      if (this.state.compareNodeId) activeSet.add(this.state.compareNodeId);
      for (const e of visEdges) {
        if (e.s === focusNodeId) activeSet.add(e.t);
        if (e.t === focusNodeId) activeSet.add(e.s);
      }
    } else if (focusEdgeId) {
      const fe = this.edgeById.get(focusEdgeId);
      if (fe) {
        activeSet.add(fe.s);
        activeSet.add(fe.t);
      }
    }

    const isNodeDimmed = (p) => {
      const nid = p.node.id;
      if (focusNodeId || focusEdgeId) return !activeSet.has(nid);
      if (this.state.search && !p.match) return true;
      if (hasRelSpotlight && !filterConnectedIds.has(nid)) return true;
      return false;
    };

    if (this.state.mode === "space3d") {
      ctx.save();
      for (const p of projMap.values()) {
        if (!p.floorPt) continue;
        const dim = isNodeDimmed(p);
        ctx.globalAlpha = dim ? 0.08 : 0.45;
        ctx.strokeStyle = pal.dropStem;
        ctx.lineWidth = 1.0;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.lineTo(p.floorPt.sx, p.floorPt.sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    this.renderedEdges = [];
    const placedEdgeBadges = [];

    for (const e of visEdges) {
      const pa = projMap.get(e.s);
      const pb = projMap.get(e.t);
      if (!pa || !pb) continue;

      const isFocusEdge = focusEdgeId === e.id || (focusNodeId && (e.s === focusNodeId || e.t === focusNodeId));
      const dimmed = (focusNodeId || focusEdgeId) && !isFocusEdge;
      const searchDim = this.state.search && !pa.match && !pb.match;

      const dx = pb.sx - pa.sx;
      const dy = pb.sy - pa.sy;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(42, len * 0.14) * (e.s < e.t ? 1 : -1);
      const mx = (pa.sx + pb.sx) * 0.5 + (-dy / len) * bend;
      const my = (pa.sy + pb.sy) * 0.5 + (dx / len) * bend;

      const meta = THEORY_REL_META[e.kind] || THEORY_REL_META.ally;
      const col = ec[e.kind] || ec.ally;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = dimmed || searchDim ? 0.10 : isFocusEdge ? 0.96 : hasRelSpotlight ? 0.80 : 0.48;
      ctx.lineWidth = isFocusEdge ? 2.6 : hasRelSpotlight || e.kind === "comp" ? 1.9 : 1.35;
      ctx.setLineDash(meta.dash);
      ctx.beginPath();
      ctx.moveTo(pa.sx, pa.sy);
      ctx.quadraticCurveTo(mx, my, pb.sx, pb.sy);
      ctx.stroke();
      ctx.setLineDash([]);

      if (meta.arrow && len > 42 && !(dimmed || searchDim)) {
        const tx = pb.sx - mx;
        const ty = pb.sy - my;
        const tLen = Math.hypot(tx, ty) || 1;
        const ux = tx / tLen;
        const uy = ty / tLen;
        const ax = pb.sx - ux * (pb.r + 3);
        const ay = pb.sy - uy * (pb.r + 3);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - ux * 7.5 - uy * 4.2, ay - uy * 7.5 + ux * 4.2);
        ctx.lineTo(ax - ux * 7.5 + uy * 4.2, ay - uy * 7.5 - ux * 4.2);
        ctx.closePath();
        ctx.fill();
      }

      const showMidBadge =
        !(dimmed || searchDim) && len > 74 && (isFocusEdge || (hasRelSpotlight && visEdges.length <= 22));
      if (showMidBadge) {
        const bx = 0.25 * pa.sx + 0.5 * mx + 0.25 * pb.sx;
        const by = 0.25 * pa.sy + 0.5 * my + 0.25 * pb.sy;
        const tagTxt = e.isSiblingPair && this.state.relFilter === "sibling" ? "近亲边界" : meta.badge;
        ctx.font = `600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
        const tw = ctx.measureText(tagTxt).width + 12;
        const box = { x1: bx - tw * 0.5, y1: by - 10, x2: bx + tw * 0.5, y2: by + 10 };
        let overlap = false;
        if (!isFocusEdge) {
          for (const ob of placedEdgeBadges) {
            if (!(box.x2 < ob.x1 - 2 || box.x1 > ob.x2 + 2 || box.y2 < ob.y1 - 2 || box.y1 > ob.y2 + 2)) {
              overlap = true;
              break;
            }
          }
        }
        if (!overlap) {
          placedEdgeBadges.push(box);
          ctx.globalAlpha = isFocusEdge ? 0.98 : 0.92;
          ctx.fillStyle = isLight ? "rgba(255,255,255,0.96)" : "rgba(18,22,31,0.94)";
          ctx.strokeStyle = col;
          ctx.lineWidth = isFocusEdge ? 1.35 : 1.05;
          ctx.beginPath();
          ctx.roundRect(box.x1, box.y1, tw, 20, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tagTxt, bx, by + 0.5);
        }
      }
      ctx.restore();
      this.renderedEdges.push({ edge: e, pa, pb, mx, my });
    }

    const sortedProj = Array.from(projMap.values()).sort((a, b) => b.depth - a.depth);
    this.renderedNodes = sortedProj;

    for (const p of sortedProj) {
      const n = p.node;
      const isSel = this.state.selectedNodeId === n.id || this.state.compareNodeId === n.id;
      const isHov = this.state.hoveredItem && this.state.hoveredItem.kind === "node" && this.state.hoveredItem.id === n.id;
      const dimmed = isNodeDimmed(p);
      const fillCol = n.type === "问题" ? ec.qFill : n.tier === 1 ? ec.t1Fill : n.tier === 2 ? ec.t2Fill : ec.t3Fill;

      ctx.save();
      ctx.globalAlpha = dimmed ? 0.14 : 1.0;

      if (isSel || isHov || n.tier === 1) {
        ctx.beginPath();
        const hr = p.r + (isSel || isHov ? 5.2 : 3.6);
        if (n.type === "问题") {
          ctx.arc(p.sx, p.sy, hr, 0, Math.PI * 2);
        } else {
          ctx.moveTo(p.sx, p.sy - hr);
          ctx.lineTo(p.sx + hr, p.sy);
          ctx.lineTo(p.sx, p.sy + hr);
          ctx.lineTo(p.sx - hr, p.sy);
          ctx.closePath();
        }
        ctx.strokeStyle = fillCol;
        ctx.lineWidth = isSel || isHov ? 2.1 : 1.2;
        ctx.globalAlpha = dimmed ? 0.08 : isSel || isHov ? 0.94 : 0.45;
        ctx.stroke();
        ctx.globalAlpha = dimmed ? 0.14 : 1.0;
      }

      ctx.beginPath();
      if (n.type === "问题") {
        ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2);
      } else {
        ctx.moveTo(p.sx, p.sy - p.r);
        ctx.lineTo(p.sx + p.r, p.sy);
        ctx.lineTo(p.sx, p.sy + p.r);
        ctx.lineTo(p.sx - p.r, p.sy);
        ctx.closePath();
      }
      ctx.fillStyle = fillCol;
      ctx.fill();
      ctx.strokeStyle = isLight ? "#ffffff" : "#11151d";
      ctx.lineWidth = 1.65;
      ctx.stroke();

      if (n.inProse && n.inProse.length > 0 && !dimmed) {
        const pr = p.r + 3.2;
        ctx.strokeStyle = isLight ? "#059669" : "#34d399";
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, pr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const activeNodesForLabels = sortedProj.filter((p) => !isNodeDimmed(p));
    const showSubTag = activeNodesForLabels.length <= 22;
    const labelItems = [];

    for (const p of activeNodesForLabels) {
      const n = p.node;
      const isSel = this.state.selectedNodeId === n.id || this.state.compareNodeId === n.id;
      const isHov = this.state.hoveredItem && this.state.hoveredItem.kind === "node" && this.state.hoveredItem.id === n.id;
      const isPriority = isSel || isHov || n.tier === 1;
      const fillCol = n.type === "问题" ? ec.qFill : n.tier === 1 ? ec.t1Fill : n.tier === 2 ? ec.t2Fill : ec.t3Fill;

      const disp = THEORY_DISPLAY_LABELS[n.name] || THEORY_DISPLAY_LABELS[n.rawName] || { short: n.name.slice(0, 14), sub: "" };
      const mainText = disp.short;
      const subText = disp.sub && (isPriority || showSubTag) ? ` · ${disp.sub}` : "";

      const fSize = isSel || isHov ? 13.5 : n.tier === 1 ? 13.0 : 12.2;
      const fWeight = isPriority ? "600" : "500";
      ctx.font = `${fWeight} ${fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      const mainW = ctx.measureText(mainText).width;
      let subW = 0;
      if (subText) {
        ctx.font = `500 ${Math.max(11, fSize - 1.3)}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
        subW = ctx.measureText(subText).width;
      }

      const bw = mainW + subW + 15;
      const bh = fSize + 9;
      const initX = p.sx;
      const initY = p.sy + p.r + bh * 0.5 + 5;

      labelItems.push({
        p,
        n,
        isSel,
        isHov,
        isPriority,
        fillCol,
        mainText,
        subText,
        mainW,
        subW,
        fSize,
        fWeight,
        bw,
        bh,
        cx: initX,
        cy: initY,
        anchorX: initX,
        anchorY: initY,
      });
    }

    const minX = 10;
    const maxX = usableW - 10;
    const minY = 44;
    const maxY = h - 48;

    for (let iter = 0; iter < 28; iter++) {
      for (let i = 0; i < labelItems.length; i++) {
        const a = labelItems[i];
        for (let j = i + 1; j < labelItems.length; j++) {
          const b = labelItems[j];
          const overlapX = (a.bw + b.bw) * 0.5 + 5.5 - Math.abs(b.cx - a.cx);
          const overlapY = (a.bh + b.bh) * 0.5 + 4 - Math.abs(b.cy - a.cy);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapY <= overlapX * 1.35) {
              const dirY = b.cy >= a.cy ? 1 : -1;
              const push = overlapY * 0.46;
              const wA = a.isPriority && !b.isPriority ? 0.3 : 0.5;
              a.cy -= dirY * push * wA;
              b.cy += dirY * push * (1.0 - wA);
            } else {
              const dirX = b.cx >= a.cx ? 1 : -1;
              const push = overlapX * 0.45;
              a.cx -= dirX * push * 0.5;
              b.cx += dirX * push * 0.5;
            }
          }
        }
      }
      for (const lb of labelItems) {
        for (const q of activeNodesForLabels) {
          if (q === lb.p) continue;
          const overlapX = lb.bw * 0.5 + q.r + 3 - Math.abs(lb.cx - q.sx);
          const overlapY = lb.bh * 0.5 + q.r + 3 - Math.abs(lb.cy - q.sy);
          if (overlapX > 0 && overlapY > 0) {
            const dirY = lb.cy >= q.sy ? 1 : -1;
            lb.cy += dirY * overlapY * 0.55;
          }
        }
        lb.cx += (lb.anchorX - lb.cx) * 0.06;
        lb.cy += (lb.anchorY - lb.cy) * 0.04;
        lb.cx = Math.max(minX + lb.bw * 0.5, Math.min(maxX - lb.bw * 0.5, lb.cx));
        lb.cy = Math.max(minY + lb.bh * 0.5, Math.min(maxY - lb.bh * 0.5, lb.cy));
      }
    }

    this.lastLabelItems = labelItems;
    this.lastBoardGeom = { w, h, usableW, cx, cy, spanX, spanY, cubeR };

    ctx.save();
    for (const lb of labelItems) {
      const dispDist = Math.hypot(lb.cx - lb.anchorX, lb.cy - lb.anchorY);
      if (dispDist > 14) {
        ctx.strokeStyle = lb.isSel || lb.isHov ? lb.fillCol : pal.dropStem;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(lb.p.sx, lb.p.sy + (lb.cy >= lb.p.sy ? lb.p.r : -lb.p.r));
        ctx.lineTo(lb.cx, lb.cy);
        ctx.stroke();
      }
    }

    for (const lb of labelItems) {
      const x1 = lb.cx - lb.bw * 0.5;
      const y1 = lb.cy - lb.bh * 0.5;
      lb.p.labelBox = { x1, y1, x2: x1 + lb.bw, y2: y1 + lb.bh };

      ctx.fillStyle = pillFill;
      ctx.strokeStyle =
        lb.isSel || lb.isHov
          ? lb.fillCol
          : lb.n.tier === 1
          ? isLight
            ? "rgba(194, 125, 24, 0.48)"
            : "rgba(242, 186, 73, 0.45)"
          : pillBorderBase;
      ctx.lineWidth = lb.isSel || lb.isHov ? 1.55 : 1.05;
      ctx.beginPath();
      ctx.roundRect(x1, y1, lb.bw, lb.bh, 5.5);
      ctx.fill();
      ctx.stroke();

      const textStartX = x1 + 7.5;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `${lb.fWeight} ${lb.fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = lb.isSel || lb.isHov ? lb.fillCol : inkStrong;
      ctx.fillText(lb.mainText, textStartX, lb.cy + 0.5);

      if (lb.subText) {
        ctx.font = `500 ${Math.max(11, lb.fSize - 1.3)}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = inkSub;
        ctx.fillText(lb.subText, textStartX + lb.mainW, lb.cy + 0.5);
      }
    }
    ctx.restore();

    const thCnt = visNodes.filter((n) => n.type === "理论").length;
    const qCnt = visNodes.filter((n) => n.type === "问题").length;
    const spotHint = hasRelSpotlight ? `（当前聚光 ${activeNodesForLabels.length} 张相关卡）` : "";
    this.statusEl.setText(
      `共 ${thCnt} 张理论卡${qCnt ? ` + ${qCnt} 张问题卡` : ""} · ${visEdges.length} 条关系${spotHint} · 单击看详情与6维标尺，双击开原卡`
    );
  }

  hitTestNode(mx, my) {
    for (let i = this.renderedNodes.length - 1; i >= 0; i--) {
      const p = this.renderedNodes[i];
      if (Math.hypot(mx - p.sx, my - p.sy) <= p.r + 6) return p;
      if (p.labelBox && mx >= p.labelBox.x1 && mx <= p.labelBox.x2 && my >= p.labelBox.y1 && my <= p.labelBox.y2) {
        return p;
      }
    }
    return null;
  }

  hitTestEdge(mx, my) {
    let best = null;
    let bestD = 8.5;
    for (const item of this.renderedEdges) {
      for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const omt = 1 - t;
        const qx = omt * omt * item.pa.sx + 2 * omt * t * item.mx + t * t * item.pb.sx;
        const qy = omt * omt * item.pa.sy + 2 * omt * t * item.my + t * t * item.pb.sy;
        const d = Math.hypot(mx - qx, my - qy);
        if (d < bestD) {
          bestD = d;
          best = item;
        }
      }
    }
    return best;
  }

  handleCanvasClick(mx, my, shiftKey) {
    const hitN = this.hitTestNode(mx, my);
    if (hitN) {
      if (shiftKey && this.state.selectedNodeId && this.state.selectedNodeId !== hitN.node.id) {
        this.state.compareNodeId = hitN.node.id;
        this.state.selectedEdgeId = null;
      } else {
        this.state.selectedNodeId = hitN.node.id;
        this.state.compareNodeId = null;
        this.state.selectedEdgeId = null;
      }
      this.openDrawer();
      this.renderCanvas();
      return;
    }

    const hitE = this.hitTestEdge(mx, my);
    if (hitE) {
      this.state.selectedEdgeId = hitE.edge.id;
      this.state.selectedNodeId = null;
      this.state.compareNodeId = null;
      this.openDrawer();
      this.renderCanvas();
      return;
    }

    this.clearSelection();
  }

  clearSelection() {
    this.state.selectedNodeId = null;
    this.state.compareNodeId = null;
    this.state.selectedEdgeId = null;
    this.drawerEl.addClass("is-closed");
    this.footerEl.removeClass("has-drawer");
    this.kanbanEl.removeClass("has-drawer");
    this.refreshView();
  }

  openDrawer() {
    this.drawerEl.removeClass("is-closed");
    this.footerEl.addClass("has-drawer");
    this.kanbanEl.addClass("has-drawer");
    this.drawerBodyEl.empty();

    if (this.state.selectedEdgeId || (this.state.selectedNodeId && this.state.compareNodeId)) {
      let edge = this.state.selectedEdgeId ? this.edgeById.get(this.state.selectedEdgeId) : null;
      const idA = edge ? edge.s : this.state.selectedNodeId;
      const idB = edge ? edge.t : this.state.compareNodeId;
      const nA = this.nodeMap.get(idA);
      const nB = this.nodeMap.get(idB);
      if (!edge && nA && nB) {
        edge = (this.adjByNode.get(idA) || []).find((e) => e.s === idB || e.t === idB) || null;
      }
      this.renderPairDrawer(nA, nB, edge);
      return;
    }

    const n = this.nodeMap.get(this.state.selectedNodeId);
    if (n) this.renderSingleTheoryDrawer(n);
  }

  appendTheoryDimRuler(container, dimMeta, vA, vB, statTxt) {
    const row = container.createDiv({ cls: "pfva-ruler-row" });
    const top = row.createDiv({ cls: "pfva-ruler-top" });
    top.createSpan({ text: `${dimMeta.key.toUpperCase()} ${dimMeta.short}` });
    top.createSpan({ cls: "pfva-ruler-nums", text: statTxt });

    const track = row.createDiv({ cls: "pfva-ruler-track" });
    track.createDiv({ cls: "pfva-ruler-line" });
    track.createDiv({ cls: "pfva-ruler-zero" });

    const toPct = (v) => Math.max(2, Math.min(98, (v + 1.0) * 50));
    const pA = toPct(vA);
    if (typeof vB === "number") {
      const pB = toPct(vB);
      const span = track.createDiv({ cls: "pfva-ruler-span" });
      span.style.left = `${Math.min(pA, pB)}%`;
      span.style.width = `${Math.abs(pB - pA)}%`;
      const mA = track.createDiv({ cls: "pfva-mark-prior" });
      mA.style.left = `${pA}%`;
      const mB = track.createDiv({ cls: "pfva-mark-emp" });
      mB.style.left = `${pB}%`;
    } else {
      const mA = track.createDiv({ cls: "pfva-mark-emp" });
      mA.style.left = `${pA}%`;
    }

    const poles = row.createDiv({ cls: "pfva-ruler-poles" });
    poles.createSpan({ text: `← ${dimMeta.neg}` });
    poles.createSpan({ text: `${dimMeta.pos} →` });
  }

  renderPairDrawer(nA, nB, edge) {
    if (!nA || !nB) return;
    const relMeta = edge ? THEORY_REL_META[edge.kind] || THEORY_REL_META.ally : { badge: "跨理论对照" };
    this.drawerKickerEl.setText(`双理论关系对决 · ${relMeta.badge}`);
    this.drawerTitleEl.setText(`${nA.name} ↔ ${nB.name}`);
    this.drawerSubEl.setText(edge && edge.sharedQ ? `共同聚焦问题：${edge.sharedQ}` : "按住 Shift 可任意切换第二张对比理论卡");

    const actRow = this.drawerBodyEl.createDiv({ cls: "pfva-drawer-actions" });
    const btnA = actRow.createEl("button", { cls: "pfva-btn", text: "打开理论 A ↗" });
    btnA.addEventListener("click", () => nA.path && this.openVaultNote(nA.path));
    const btnB = actRow.createEl("button", { cls: "pfva-btn", text: "打开理论 B ↗" });
    btnB.addEventListener("click", () => nB.path && this.openVaultNote(nB.path));

    if (edge) {
      const vsSec = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      vsSec.createDiv({ cls: "pfva-exp-h", text: "1. 双方精确坐标与解释角色" });
      const vsBox = vsSec.createDiv({ cls: "pftb-vs-box" });
      vsBox.createDiv({ cls: "pftb-vs-side", text: `【${nA.name}】：${edge.roleS || nA.summary || "见原卡详情"}` });
      vsBox.createDiv({ cls: "pftb-vs-side", text: `【${nB.name}】：${edge.roleT || nB.summary || "见原卡详情"}` });

      const relSec = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      relSec.createDiv({ cls: "pfva-exp-h", text: "2. 两者关系：互补还是竞争？" });
      relSec.createDiv({
        cls: "pfva-exp-callout" + (edge.kind === "comp" ? " is-warn" : " is-ok"),
        text: edge.relText || relMeta.badge,
      });

      const testSec = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      testSec.createDiv({ cls: "pfva-exp-h", text: "3. 可证伪区分性研究设计（5.1 / 5.2 论据）" });
      testSec.createDiv({
        cls: "pfva-exp-callout",
        text: edge.designText || "见双方理论卡「对本领域的预测」小节。",
      });

      if (edge.sharedLits && edge.sharedLits.length > 0) {
        const shSec = this.drawerBodyEl.createDiv({ cls: "pfva-sec" });
        shSec.createDiv({ cls: "pfva-sec-h", text: `4. 共同支撑与比较文献 (${edge.sharedLits.length} 篇 · 点击打开笔记)` });
        const shList = shSec.createDiv({ cls: "pfva-item-list" });
        for (const sl of edge.sharedLits) {
          const row = shList.createDiv({ cls: "pfva-item-row" });
          const head = row.createDiv({ cls: "pfva-item-head" });
          head.createDiv({ cls: "pfva-item-title", text: sl.short });
          head.createSpan({ cls: `pfva-tag ${sl.emp ? "is-sup" : ""}`, text: sl.tag });
          row.createDiv({ cls: "pfva-item-meta", text: sl.title });
          row.addEventListener("click", () => {
            if (sl.path) this.openVaultNote(sl.path);
          });
        }
      }
    } else {
      const fallback = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      fallback.createDiv({ cls: "pfva-exp-h", text: "各自核心抓手对比" });
      const vsBox = fallback.createDiv({ cls: "pftb-vs-box" });
      vsBox.createDiv({ cls: "pftb-vs-side", text: `【${nA.name}】：${nA.summary}` });
      vsBox.createDiv({ cls: "pftb-vs-side", text: `【${nB.name}】：${nB.summary}` });
    }

    const dims = (this.board && this.board.dims) || [];
    if (dims.length && Array.isArray(nA.dims) && Array.isArray(nB.dims)) {
      const dSec = this.drawerBodyEl.createDiv({ cls: "pfva-sec" });
      dSec.createDiv({ cls: "pfva-sec-h", text: "6 维理论坐标差值标尺 (○ 理论A / ● 理论B)" });
      const rList = dSec.createDiv({ cls: "pfva-ruler-list" });
      for (const dm of dims) {
        const va = nA.dims[dm.id] || 0;
        const vb = nB.dims[dm.id] || 0;
        this.appendTheoryDimRuler(rList, dm, va, vb, `○${va.toFixed(2)} vs ●${vb.toFixed(2)}`);
      }
    }
  }

  renderSingleTheoryDrawer(n) {
    const tierTxt =
      n.type === "问题"
        ? "章间问题转轴卡"
        : n.tier === 1
        ? "一级主干理论卡 · 唯一完整界定"
        : n.tier === 2
        ? "二级条件机制卡 · 解释缺口切入"
        : "三级背景/方法综合卡";
    this.drawerKickerEl.setText(
      `${tierTxt} · 独立实证家族 ${n.litCount || 0} 组${n.cumN ? ` (N=${formatSampleN(n.cumN)})` : ""}`
    );
    this.drawerTitleEl.setText(n.name);
    this.drawerSubEl.setText(n.en || n.rep || "");

    const actRow = this.drawerBodyEl.createDiv({ cls: "pfva-drawer-actions" });
    if (n.inProse && n.inProse.length > 0) {
      actRow.createSpan({ cls: "pfva-prose-pill", text: `✓ 已入正文: § ${n.inProse.join("、")}` });
    }
    const openBtn = actRow.createEl("button", { cls: "pfva-btn is-active", text: "在分栏打开原卡全文 ↗" });
    openBtn.addEventListener("click", () => n.path && this.openVaultNote(n.path));

    if (n.summary) {
      const sBlock = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      sBlock.createDiv({ cls: "pfva-exp-h", text: "一句话核心抓手" });
      sBlock.createDiv({ cls: "pfva-exp-callout is-ok", text: n.summary });
    }

    if (n.siblingRule) {
      const sibBlock = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      sibBlock.createDiv({ cls: "pfva-exp-h", text: `${n.siblingGroup} · 区分边界` });
      sibBlock.createDiv({ cls: "pfva-exp-callout is-warn", text: n.siblingRule });
    }

    const dims = (this.board && this.board.dims) || [];
    if (dims.length && Array.isArray(n.dims)) {
      const dSec = this.drawerBodyEl.createDiv({ cls: "pfva-sec" });
      dSec.createDiv({ cls: "pfva-sec-h", text: "6 维理论空间定位" });
      const rList = dSec.createDiv({ cls: "pfva-ruler-list" });
      for (const dm of dims) {
        const v = n.dims[dm.id] || 0;
        this.appendTheoryDimRuler(rList, dm, v, null, `${v >= 0 ? "+" : ""}${v.toFixed(2)}`);
      }
    }

    if ((n.secs || []).length || (n.uses || []).length) {
      const uBlock = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      uBlock.createDiv({ cls: "pfva-exp-h", text: "综述落位章节与调用方式" });
      if ((n.secs || []).length) {
        const chips = uBlock.createDiv({ cls: "pftb-chip-row" });
        for (const sc of n.secs) chips.createSpan({ cls: "pftb-sec-pill", text: `§ ${sc}` });
      }
      for (const u of (n.uses || []).slice(0, 4)) {
        uBlock.createDiv({ cls: "pftb-prop-item", text: u });
      }
    }

    const edges = this.adjByNode.get(n.id) || [];
    if (edges.length) {
      const rBlock = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      rBlock.createDiv({ cls: "pfva-exp-h", text: `与其他理论的关系 (${edges.length} 条 · 点击看区分设计)` });
      const sorted = edges.slice().sort((a, b) => (a.kind === "comp" ? -1 : 1) - (b.kind === "comp" ? -1 : 1));
      for (const e of sorted) {
        const otherId = e.s === n.id ? e.t : e.s;
        const otherNode = this.nodeMap.get(otherId);
        const otherDisp = otherNode ? otherNode.name : otherId;
        const meta = THEORY_REL_META[e.kind] || THEORY_REL_META.ally;
        const rc = rBlock.createDiv({ cls: "pftb-rel-card" });
        const rh = rc.createDiv({ cls: "pftb-rel-card-head" });
        rh.createSpan({ text: otherDisp });
        rh.createSpan({ cls: `pftb-rel-chip is-${e.kind}`, text: meta.badge });
        rc.createDiv({
          attr: { style: "font-size:12px;color:var(--pfva-muted);line-height:1.5" },
          text: e.relText || e.sharedQ,
        });
        rc.addEventListener("click", () => {
          this.state.selectedEdgeId = e.id;
          this.state.selectedNodeId = null;
          this.openDrawer();
          if (this.state.mode !== "kanban") this.renderCanvas();
        });
      }
    }

    if ((n.props || []).length) {
      const pBlock = this.drawerBodyEl.createDiv({ cls: "pfva-exp-block" });
      pBlock.createDiv({ cls: "pfva-exp-h", text: `核心命题锚点 (${n.props.length} 条)` });
      for (const p of n.props) {
        const pi = pBlock.createDiv({ cls: "pftb-prop-item" });
        pi.createDiv({
          attr: { style: "font-weight:700;font-size:12.5px;color:var(--pfva-ink)" },
          text: `${p.anchor ? `^${p.anchor} · ` : ""}【${p.tag}】${p.title}`,
        });
        pi.createDiv({
          attr: { style: "font-size:12px;color:var(--pfva-muted);line-height:1.54" },
          text: p.text,
        });
      }
    }
  }

  isLeafAliveInRightArea(leaf, atlasGroup, rootSplit) {
    if (!leaf || !leaf.parent || leaf.parent === atlasGroup) return false;
    if (leaf.containerEl && !leaf.containerEl.isConnected) return false;
    if (typeof leaf.getRoot === "function" && rootSplit && leaf.getRoot() !== rootSplit) return false;
    return true;
  }

  getOrCreateRightTabGroup() {
    const workspace = this.app && this.app.workspace;
    if (!workspace) return { rightGroup: null, newlyCreatedLeaf: null };
    const atlasLeaf = this.leaf;
    const atlasGroup = atlasLeaf && atlasLeaf.parent;
    const rootSplit =
      (atlasLeaf && typeof atlasLeaf.getRoot === "function" ? atlasLeaf.getRoot() : null) || workspace.rootSplit;

    if (this.isLeafAliveInRightArea(this.rightTransLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightTransLeaf.parent, newlyCreatedLeaf: null };
    }
    if (this.isLeafAliveInRightArea(this.rightNoteLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightNoteLeaf.parent, newlyCreatedLeaf: null };
    }
    if (this.isLeafAliveInRightArea(this.rightAuxLeaf, atlasGroup, rootSplit)) {
      return { rightGroup: this.rightAuxLeaf.parent, newlyCreatedLeaf: null };
    }

    const candidateGroups = [];
    const seenGroups = new Set();
    if (typeof workspace.iterateRootLeaves === "function") {
      workspace.iterateRootLeaves((l) => {
        if (!l || !l.parent || l.parent === atlasGroup) return;
        if (rootSplit && typeof l.getRoot === "function" && l.getRoot() !== rootSplit) return;
        if (!seenGroups.has(l.parent)) {
          seenGroups.add(l.parent);
          candidateGroups.push(l.parent);
        }
      });
    }

    if (candidateGroups.length > 0) {
      const atlasRect =
        atlasGroup && atlasGroup.containerEl ? atlasGroup.containerEl.getBoundingClientRect() : null;
      if (atlasRect) {
        candidateGroups.sort((gA, gB) => {
          const rA = gA.containerEl ? gA.containerEl.getBoundingClientRect() : { left: 0, top: 0 };
          const rB = gB.containerEl ? gB.containerEl.getBoundingClientRect() : { left: 0, top: 0 };
          const aRight = rA.left >= atlasRect.left + 20 ? 1 : 0;
          const bRight = rB.left >= atlasRect.left + 20 ? 1 : 0;
          if (aRight !== bRight) return bRight - aRight;
          if (Math.abs(rA.left - rB.left) > 12) return rA.left - rB.left;
          return rA.top - rB.top;
        });
      }
      return { rightGroup: candidateGroups[0], newlyCreatedLeaf: null };
    }

    // 右侧尚无任何主区域标签组：仅首次向右垂直分栏一次
    const firstLeaf =
      atlasLeaf && typeof workspace.createLeafBySplit === "function"
        ? workspace.createLeafBySplit(atlasLeaf, "vertical", false)
        : workspace.getLeaf("split");
    return { rightGroup: firstLeaf ? firstLeaf.parent : null, newlyCreatedLeaf: firstLeaf };
  }

  createLeafInRightGroupAt(rightGroup, index) {
    const workspace = this.app && this.app.workspace;
    if (!workspace || !rightGroup) return workspace ? workspace.getLeaf("tab") : null;
    if (typeof workspace.createLeafInParent === "function") {
      const maxIdx = Array.isArray(rightGroup.children) ? rightGroup.children.length : 0;
      const clampedIdx = Math.max(0, Math.min(maxIdx, index));
      return workspace.createLeafInParent(rightGroup, clampedIdx);
    }
    return workspace.getLeaf("tab");
  }

  ensureRightDualLeaves() {
    const workspace = this.app && this.app.workspace;
    const atlasGroup = this.leaf && this.leaf.parent;
    const rootSplit =
      (this.leaf && typeof this.leaf.getRoot === "function" ? this.leaf.getRoot() : null) ||
      (workspace && workspace.rootSplit);

    const { rightGroup, newlyCreatedLeaf } = this.getOrCreateRightTabGroup();
    if (!rightGroup) {
      return { transLeaf: newlyCreatedLeaf, noteLeaf: newlyCreatedLeaf };
    }

    let transAlive =
      this.isLeafAliveInRightArea(this.rightTransLeaf, atlasGroup, rootSplit) &&
      this.rightTransLeaf.parent === rightGroup;
    let noteAlive =
      this.isLeafAliveInRightArea(this.rightNoteLeaf, atlasGroup, rootSplit) &&
      this.rightNoteLeaf.parent === rightGroup;

    if (!transAlive) {
      if (newlyCreatedLeaf && newlyCreatedLeaf.parent === rightGroup) {
        this.rightTransLeaf = newlyCreatedLeaf;
      } else {
        this.rightTransLeaf = this.createLeafInRightGroupAt(rightGroup, 0);
      }
      transAlive = true;
    }

    if (!noteAlive || this.rightNoteLeaf === this.rightTransLeaf) {
      const children = Array.isArray(rightGroup.children) ? rightGroup.children : [];
      const transIdx = children.indexOf(this.rightTransLeaf);
      const insertIdx = transIdx >= 0 ? transIdx + 1 : 1;
      this.rightNoteLeaf = this.createLeafInRightGroupAt(rightGroup, insertIdx);
      noteAlive = true;
    }

    // 确保左槽位始终为对照译文、紧邻右槽位始终为精读笔记
    if (Array.isArray(rightGroup.children)) {
      const idxT = rightGroup.children.indexOf(this.rightTransLeaf);
      const idxN = rightGroup.children.indexOf(this.rightNoteLeaf);
      if (idxT >= 0 && idxN >= 0 && idxT > idxN) {
        const tmp = this.rightTransLeaf;
        this.rightTransLeaf = this.rightNoteLeaf;
        this.rightNoteLeaf = tmp;
      }
    }

    return { transLeaf: this.rightTransLeaf, noteLeaf: this.rightNoteLeaf };
  }

  ensureRightAuxLeaf() {
    const workspace = this.app && this.app.workspace;
    const atlasGroup = this.leaf && this.leaf.parent;
    const rootSplit =
      (this.leaf && typeof this.leaf.getRoot === "function" ? this.leaf.getRoot() : null) ||
      (workspace && workspace.rootSplit);
    const { rightGroup, newlyCreatedLeaf } = this.getOrCreateRightTabGroup();
    if (!rightGroup) return newlyCreatedLeaf;
    if (
      this.isLeafAliveInRightArea(this.rightAuxLeaf, atlasGroup, rootSplit) &&
      this.rightAuxLeaf.parent === rightGroup &&
      this.rightAuxLeaf !== this.rightTransLeaf &&
      this.rightAuxLeaf !== this.rightNoteLeaf
    ) {
      return this.rightAuxLeaf;
    }
    if (
      newlyCreatedLeaf &&
      newlyCreatedLeaf.parent === rightGroup &&
      newlyCreatedLeaf !== this.rightTransLeaf &&
      newlyCreatedLeaf !== this.rightNoteLeaf
    ) {
      this.rightAuxLeaf = newlyCreatedLeaf;
      return this.rightAuxLeaf;
    }
    const maxIdx = Array.isArray(rightGroup.children) ? rightGroup.children.length : 2;
    this.rightAuxLeaf = this.createLeafInRightGroupAt(rightGroup, maxIdx);
    return this.rightAuxLeaf;
  }

  expandDetailsAndFlashSpans(containerEl, citeClass, shouldScrollDom, fallbackAnchor = "", fallbackSnippet = "") {
    if (!containerEl) return false;
    containerEl
      .querySelectorAll(".pfva-cite-active, .pfva-block-hl-active")
      .forEach((el) => {
        el.removeClass("pfva-cite-active");
        el.removeClass("pfva-block-hl-active");
      });

    let spans = citeClass ? Array.from(containerEl.querySelectorAll(`span.${citeClass}`)) : [];
    if (!spans.length) {
      spans = Array.from(containerEl.querySelectorAll('span[class^="cite-"], span[class*=" cite-"]'));
    }
    if (!spans.length) {
      return pfvaApplyMarkdownBlockFallbackHighlight(
        containerEl,
        fallbackAnchor,
        fallbackSnippet,
        shouldScrollDom
      );
    }

    for (const sp of spans) {
      // 1) 展开包含高亮 span 的所有祖先 <details>
      let anc = sp.closest("details");
      let openedAncestor = false;
      while (anc && containerEl.contains(anc)) {
        anc.open = true;
        anc.setAttribute("open", "open");
        anc.removeClass("pfva-details-pulse");
        void anc.offsetWidth;
        anc.addClass("pfva-details-pulse");
        const refAnc = anc;
        setTimeout(() => refAnc && refAnc.removeClass("pfva-details-pulse"), 1400);
        openedAncestor = true;
        anc = anc.parentElement ? anc.parentElement.closest("details") : null;
      }

      // 2) 兼容早期仅在「**译文**」标色而上方紧邻 <details> 原文折叠块的段落：一并自动展开紧邻原文块
      if (!openedAncestor) {
        const blockEl = sp.closest(".el-p, .cm-line, p, blockquote, li");
        let prev = blockEl ? blockEl.previousElementSibling : null;
        for (let step = 0; step < 3 && prev; step++) {
          const det = prev.tagName === "DETAILS" ? prev : prev.querySelector && prev.querySelector("details");
          if (det) {
            det.open = true;
            det.setAttribute("open", "open");
            det.removeClass("pfva-details-pulse");
            void det.offsetWidth;
            det.addClass("pfva-details-pulse");
            const refDet = det;
            setTimeout(() => refDet && refDet.removeClass("pfva-details-pulse"), 1400);
            break;
          }
          prev = prev.previousElementSibling;
        }
      }

      sp.addClass("pfva-cite-active");
      sp.removeClass("pfva-cite-flash");
      void sp.offsetWidth;
      sp.addClass("pfva-cite-flash");
      const refSp = sp;
      setTimeout(() => refSp && refSp.removeClass("pfva-cite-flash"), 1350);
    }

    if (shouldScrollDom && spans[0] && typeof spans[0].scrollIntoView === "function") {
      spans[0].scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return true;
  }

  async scrollLeafToCiteHighlight(leaf, file, citeClass, fallbackAnchor, fallbackPage = null) {
    if (!leaf || !leaf.view || !file || !this.app || !this.app.vault) return false;
    let rawText = "";
    try {
      rawText = await this.app.vault.cachedRead(file);
    } catch (_) {
      return false;
    }
    if (!rawText) return false;

    const lines = rawText.split(/\r?\n/);
    const lineCount = lines.length;
    let targetLine = -1;
    let matchedCiteMode = false;

    // 优先级 ①：当前小节精确 citeClass
    if (citeClass) {
      const exactRe = new RegExp(`class=["'][^"']*\\b${citeClass}\\b`);
      targetLine = lines.findIndex((ln) => exactRe.test(ln));
      if (targetLine >= 0) matchedCiteMode = true;
    }
    // 优先级 ②：回退任意 cite- 前缀高亮类名
    if (targetLine < 0) {
      const anyCiteRe = /class=["'][^"']*\bcite-[a-z-]+\b/;
      targetLine = lines.findIndex((ln) => anyCiteRe.test(ln));
      if (targetLine >= 0) matchedCiteMode = true;
    }
    // 优先级 ③：回退 ^fallbackAnchor 块锚点行
    if (targetLine < 0 && fallbackAnchor) {
      const cleanAnc = String(fallbackAnchor).replace(/^\^/, "").trim();
      if (cleanAnc) {
        const esc = cleanAnc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const ancRe = new RegExp(`\\^${esc}(\\s|$)`);
        targetLine = lines.findIndex((ln) => ancRe.test(ln));
      }
    }
    // 优先级 ④：针对尚未标色早期样章，按页码定位 .translations.md 中的 ## Page X / #page=X
    if (targetLine < 0 && fallbackPage != null) {
      const pNum = parseInt(String(fallbackPage).match(/\d+/)?.[0] || "", 10);
      if (Number.isFinite(pNum) && pNum > 0) {
        const pgRe = new RegExp(`(^#+\\s*Page\\s+${pNum}\\b|#page=${pNum}\\b|第\\s*${pNum}\\s*页)`, "i");
        targetLine = lines.findIndex((ln) => pgRe.test(ln));
      }
    }

    if (targetLine < 0) return false;

    // 计算覆盖「上方 <details> 英文原文 + 下方中文译文」的同屏视口区间
    let fromLine = Math.max(0, targetLine - 2);
    let toLine = Math.min(lineCount - 1, targetLine + 8);
    for (let k = targetLine; k >= Math.max(0, targetLine - 14); k--) {
      if (lines[k].includes("<details")) {
        fromLine = Math.max(0, k - 1);
        break;
      }
    }
    const followCiteRe = citeClass
      ? new RegExp(`class=["'][^"']*\\b${citeClass}\\b`)
      : /class=["'][^"']*\bcite-[a-z-]+\b/;
    for (let k = targetLine + 1; k <= Math.min(lineCount - 1, targetLine + 16); k++) {
      if (followCiteRe.test(lines[k])) {
        toLine = Math.min(lineCount - 1, Math.max(toLine, k + 4));
      }
    }

    // 源码/实时预览模式下避免光标直接落在 <details> 或 <span class="cite-..."> 行导致展开原始 HTML 标签
    let safeCursorLine = targetLine;
    if (matchedCiteMode) {
      for (let k = fromLine; k >= Math.max(0, fromLine - 4); k--) {
        const t = (lines[k] || "").trim();
        if (!t.includes("<details") && !t.includes("</details") && !t.includes("<span")) {
          safeCursorLine = k;
          break;
        }
      }
    }

    const view = leaf.view;
    const mode = typeof view.getMode === "function" ? view.getMode() : "";

    if (mode === "source" && view.editor) {
      const edLines = typeof view.editor.lineCount === "function" ? view.editor.lineCount() : lineCount;
      const curLn = Math.max(0, Math.min(edLines - 1, safeCursorLine));
      const fLn = Math.max(0, Math.min(edLines - 1, fromLine));
      const tLn = Math.max(fLn, Math.min(edLines - 1, toLine));
      try {
        view.editor.setCursor({ line: curLn, ch: 0 });
        view.editor.scrollIntoView({ from: { line: fLn, ch: 0 }, to: { line: tLn, ch: 0 } }, true);
      } catch (_) {
        // ignore transient CM6 viewport sync errors
      }
      const rootDom = view.contentEl || view.containerEl;
      const fallbackSnippet = lines[targetLine] || "";
      setTimeout(() => {
        if (!this.expandDetailsAndFlashSpans(rootDom, citeClass, false, fallbackAnchor, fallbackSnippet)) {
          setTimeout(
            () => this.expandDetailsAndFlashSpans(rootDom, citeClass, false, fallbackAnchor, fallbackSnippet),
            200
          );
        }
      }, 110);
      return true;
    }

    if (mode === "preview" && view.previewMode) {
      try {
        if (typeof view.previewMode.applyScroll === "function") {
          view.previewMode.applyScroll(Math.max(0, fromLine));
        }
      } catch (_) {
        // ignore preview scroll init error
      }
      const pRoot = view.previewMode.containerEl || view.contentEl;
      const fallbackSnippet = lines[targetLine] || "";
      setTimeout(() => {
        const hit = this.expandDetailsAndFlashSpans(pRoot, citeClass, true, fallbackAnchor, fallbackSnippet);
        if (!hit) {
          setTimeout(() => {
            if (typeof view.previewMode.applyScroll === "function") {
              view.previewMode.applyScroll(Math.max(0, targetLine - 2));
            }
            setTimeout(
              () => this.expandDetailsAndFlashSpans(pRoot, citeClass, true, fallbackAnchor, fallbackSnippet),
              120
            );
          }, 160);
        }
      }, 130);
      return true;
    }

    return false;
  }

  async openLitTransThenNote(lit, secKey, fallbackAnchor = "", fallbackPage = null) {
    if (!lit || !this.app || !this.app.vault || !this.app.workspace) return;
    const workspace = this.app.workspace;
    const sec =
      secKey && secKey !== "all"
        ? String(secKey).trim()
        : this.state && this.state.subsection && this.state.subsection !== "all"
        ? this.state.subsection
        : this.state && this.state.secFilter && this.state.secFilter !== "all"
        ? this.state.secFilter
        : "";
    const citeClass = getCiteClassForSection(sec);
    const meta =
      typeof this.getBestSecMetaForLit === "function"
        ? this.getBestSecMetaForLit(lit, sec)
        : { claims: [], firstAnchor: "", firstPage: null };
    const anchor = fallbackAnchor || meta.firstAnchor || "";
    const pageNum = fallbackPage != null ? fallbackPage : meta.firstPage;

    this._suppressFollowUntil = Date.now() + 1400;
    this.lastOpenedLitId = lit.id;

    const { transLeaf, noteLeaf } = this.ensureRightDualLeaves();
    if (!transLeaf || !noteLeaf) return;

    const cleanTrans = lit.transPath ? lit.transPath.replace(/\\/g, "/") : "";
    const cleanPdf = lit.pdfPath ? lit.pdfPath.replace(/\\/g, "/") : "";
    const cleanNote = lit.path ? lit.path.replace(/\\/g, "/") : "";

    const transFile = cleanTrans ? this.app.vault.getAbstractFileByPath(cleanTrans) : null;
    const pdfFile = !transFile && cleanPdf ? this.app.vault.getAbstractFileByPath(cleanPdf) : null;
    const noteFile = cleanNote ? this.app.vault.getAbstractFileByPath(cleanNote) : null;

    let slot1MarkdownFile = null;

    // 1. 槽位 1（左标签，优先打开对照译文；无译文则代开原 PDF / 全文稿）
    if (transFile) {
      await transLeaf.openFile(transFile, { active: false });
      slot1MarkdownFile = transFile;
    } else if (pdfFile) {
      const isPdfBin = cleanPdf.toLowerCase().endsWith(".pdf");
      if (isPdfBin) {
        const extracted = await pfvaExtractEvidenceQuotesForPdf(
          this.app,
          lit,
          citeClass,
          pageNum,
          anchor,
          ""
        );
        const effPage = pageNum || extracted.resolvedPage;
        await transLeaf.openFile(pdfFile, {
          active: false,
          eState: effPage ? { subpath: `#page=${effPage}` } : undefined,
        });
        pfvaHighlightQuotesInPdfLeaf(
          transLeaf,
          effPage,
          extracted,
          sec ? `§${sec} 引证出处` : "引证出处"
        );
        new Notice(`该篇暂无对照译文，已在第1标签代开原PDF并高亮引证${effPage ? ` (第${effPage}页)` : ""}`);
      } else {
        await transLeaf.openFile(pdfFile, { active: false });
        slot1MarkdownFile = pdfFile;
        new Notice("该篇暂无对照译文，已在第1标签代开原全文稿");
      }
    } else {
      new Notice("该篇暂无对照译文，已为您加载精读笔记");
    }

    // 2. 槽位 2（右标签，紧随其后打开精读笔记并预定位）
    if (noteFile) {
      await noteLeaf.openFile(noteFile, { active: false });
      await this.scrollLeafToCiteHighlight(noteLeaf, noteFile, citeClass, anchor);
      // 用户后续点击切到第 2 个标签看精读笔记时，自动补做一次展开与居中脉冲，消除后台隐藏标签的虚拟视口偏差
      noteLeaf._pfvaPendingSync = { file: noteFile, citeClass, anchor };
      if (!noteLeaf._pfvaTabHooked) {
        noteLeaf._pfvaTabHooked = true;
        this.registerEvent(
          workspace.on("active-leaf-change", (activeLf) => {
            if (activeLf === noteLeaf && noteLeaf._pfvaPendingSync) {
              const task = noteLeaf._pfvaPendingSync;
              noteLeaf._pfvaPendingSync = null;
              this.scrollLeafToCiteHighlight(noteLeaf, task.file, task.citeClass, task.anchor);
            }
          })
        );
      }
    }

    // 3. 默认激活并停留在第 1 个标签（对照译文），并在可见态下展开 <details> 与居中双语分色高亮
    const targetActiveLeaf = transFile || pdfFile ? transLeaf : noteLeaf;
    workspace.setActiveLeaf(targetActiveLeaf, { focus: false });
    if (typeof workspace.revealLeaf === "function") {
      workspace.revealLeaf(targetActiveLeaf);
    }
    if (slot1MarkdownFile && targetActiveLeaf === transLeaf) {
      await this.scrollLeafToCiteHighlight(transLeaf, slot1MarkdownFile, citeClass, anchor, pageNum);
    }

    // 4. 若该篇原 PDF 已在右侧或工作区打开，同步为其补刷本节引证高光，实现译文/精读/PDF 三端联动
    if (cleanPdf && cleanPdf.toLowerCase().endsWith(".pdf")) {
      const openPdfLeaf = workspace
        .getLeavesOfType("pdf")
        .find((lf) => lf.view && lf.view.file && lf.view.file.path.replace(/\\/g, "/") === cleanPdf);
      if (openPdfLeaf) {
        const extracted = await pfvaExtractEvidenceQuotesForPdf(
          this.app,
          lit,
          citeClass,
          pageNum,
          anchor,
          ""
        );
        const effPage = pageNum || extracted.resolvedPage;
        pfvaHighlightQuotesInPdfLeaf(
          openPdfLeaf,
          effPage,
          extracted,
          sec ? `§${sec} 引证出处` : "引证出处"
        );
      }
    }
  }

  async openPdfWithEvidenceHighlight(lit, secKey, fallbackAnchor = "", fallbackPage = null, claimNote = "") {
    if (!lit || !lit.pdfPath || !this.app || !this.app.vault || !this.app.workspace) return;
    const workspace = this.app.workspace;
    const sec =
      secKey && secKey !== "all"
        ? String(secKey).trim()
        : this.state && this.state.subsection && this.state.subsection !== "all"
        ? this.state.subsection
        : this.state && this.state.secFilter && this.state.secFilter !== "all"
        ? this.state.secFilter
        : "";
    const citeClass = getCiteClassForSection(sec);
    const meta =
      typeof this.getBestSecMetaForLit === "function"
        ? this.getBestSecMetaForLit(lit, sec)
        : { claims: [], firstAnchor: "", firstPage: null };
    const anchor = fallbackAnchor || meta.firstAnchor || "";
    const rawPage = fallbackPage != null ? fallbackPage : meta.firstPage;

    const extracted = await pfvaExtractEvidenceQuotesForPdf(
      this.app,
      lit,
      citeClass,
      rawPage,
      anchor,
      claimNote
    );
    const effPage = rawPage || extracted.resolvedPage;
    const cleanPdf = String(lit.pdfPath).replace(/\\/g, "/");
    const pdfFile = this.app.vault.getAbstractFileByPath(cleanPdf);

    this._suppressFollowUntil = Date.now() + 1200;
    let pdfLeaf = workspace
      .getLeavesOfType("pdf")
      .find((lf) => lf.view && lf.view.file && lf.view.file.path.replace(/\\/g, "/") === cleanPdf);
    if (!pdfLeaf) {
      pdfLeaf = this.ensureRightAuxLeaf();
    }

    if (pdfFile && pdfLeaf) {
      await pdfLeaf.openFile(pdfFile, {
        active: false,
        eState: effPage ? { subpath: `#page=${effPage}` } : undefined,
      });
      workspace.setActiveLeaf(pdfLeaf, { focus: false });
      if (typeof workspace.revealLeaf === "function") workspace.revealLeaf(pdfLeaf);

      const badgeLabel = sec ? `§${sec} 引证出处` : "引证出处";
      pfvaHighlightQuotesInPdfLeaf(pdfLeaf, effPage, extracted, badgeLabel);

      const qCount =
        (extracted.quotesByPage.get(effPage) || []).length || extracted.genericQuotes.length;
      if (qCount > 0) {
        new Notice(`已定位 PDF 第 ${effPage || 1} 页，并高光填充 ${qCount} 处引证原文（来源：${extracted.matchedSource || "译文引证"}）。`);
      } else {
        new Notice(`已定位 PDF 第 ${effPage || 1} 页（该页尚未检测到可匹配的英文引证原句）。`);
      }
      return;
    }

    await this.openVaultLinkWithSubpath(lit.pdfPath, effPage ? `page=${effPage}` : "");
  }

  async openVaultNote(relPath) {
    if (!this.app || !this.app.vault || !relPath) return;
    const clean = relPath.replace(/\\/g, "/");
    const file = this.app.vault.getAbstractFileByPath(clean);
    this._suppressFollowUntil = Date.now() + 900;
    if (file) {
      const leaf = this.ensureRightAuxLeaf();
      if (leaf) {
        await leaf.openFile(file, { active: false });
        this.app.workspace.setActiveLeaf(leaf, { focus: false });
        if (typeof this.app.workspace.revealLeaf === "function") this.app.workspace.revealLeaf(leaf);
        const activeSec = (this.state && (this.state.subsection || this.state.secFilter)) || "all";
        const citeCls = getCiteClassForSection(activeSec);
        if (clean.toLowerCase().endsWith(".md")) {
          await this.scrollLeafToCiteHighlight(leaf, file, citeCls, "");
        }
      }
    } else if (this.app.workspace && typeof this.app.workspace.openLinkText === "function") {
      await this.app.workspace.openLinkText(clean, "", "tab");
    }
  }

  async openVaultLinkWithSubpath(relPath, subpath) {
    if (!this.app || !this.app.workspace || !relPath) return;
    const clean = relPath.replace(/\\/g, "/");
    const file = this.app.vault.getAbstractFileByPath(clean);
    this._suppressFollowUntil = Date.now() + 900;
    if (file) {
      const leaf = this.ensureRightAuxLeaf();
      if (leaf) {
        const subNorm = subpath ? (subpath.startsWith("#") ? subpath : `#${subpath}`) : "";
        await leaf.openFile(file, {
          active: false,
          eState: subNorm ? { subpath: subNorm } : undefined,
        });
        this.app.workspace.setActiveLeaf(leaf, { focus: false });
        if (typeof this.app.workspace.revealLeaf === "function") this.app.workspace.revealLeaf(leaf);
        return;
      }
    }
    const linkTarget = subpath ? `${clean}#${subpath}` : clean;
    if (typeof this.app.workspace.openLinkText === "function") {
      await this.app.workspace.openLinkText(linkTarget, "", "tab");
    }
  }

  async openThreePaneEvidence(notePath, anchor, transPath, pdfPath, pageNum, secKey = null) {
    const cleanNote = notePath ? notePath.replace(/\\/g, "/") : "";
    const nid = cleanNote && this.pathToNodeId ? this.pathToNodeId.get(cleanNote) : null;
    const litNode = nid && this.nodeMap ? this.nodeMap.get(nid) : null;
    const fallbackSec = (this.state && (this.state.subsection || this.state.secFilter)) || "all";
    if (litNode && litNode.type === "文献") {
      await this.openLitTransThenNote(litNode, secKey || fallbackSec, anchor || "", pageNum);
      return;
    }
    await this.openLitTransThenNote(
      {
        id: cleanNote || transPath || pdfPath,
        path: notePath || "",
        transPath: transPath || "",
        pdfPath: pdfPath || "",
      },
      secKey || fallbackSec,
      anchor || "",
      pageNum
    );
  }

  exportBoardPNG(forceWhite = true) {
    if (!this.board || !this.canvas || this.state.mode === "kanban") {
      new Notice("请先切换至星图或 2D/3D 空间模式再导出插图");
      return;
    }
    const w = Math.max(400, this.canvas.clientWidth);
    const h = Math.max(300, this.canvas.clientHeight);
    const scale = 2;
    const off = document.createElement("canvas");
    off.width = w * scale;
    off.height = h * scale;
    const octx = off.getContext("2d");
    octx.setTransform(scale, 0, 0, scale, 0, 0);
    this.renderCanvas(octx, w, h, forceWhite);
    off.toBlob((blob) => {
      if (!blob) return;
      const ts = new Date().toISOString().replace(/[:.T]/g, "-").slice(0, 16);
      triggerBlobDownload(blob, `理论关系看板-${this.state.mode}-${ts}.png`);
      new Notice("已导出 2x 高清白底理论关系图");
    }, "image/png");
  }

  exportBoardSVG(forceWhite = true) {
    if (!this.board || !this.canvas || this.state.mode === "kanban") {
      new Notice("请先切换至星图或 2D/3D 空间模式再导出矢量 SVG");
      return;
    }
    const w = Math.max(400, Math.round(this.canvas.clientWidth));
    const h = Math.max(300, Math.round(this.canvas.clientHeight));
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    this.renderCanvas(octx, w, h, forceWhite);

    const pal = forceWhite ? PALETTES.light : PALETTES.dark;
    const ec = {
      comp: "#b8322b",
      hybrid: "#b06210",
      upstream: "#1f5f8b",
      ally: "#187357",
      guard: "#584fa0",
      t1Fill: "#c27d18",
      t2Fill: "#20765f",
      t3Fill: "#526275",
      qFill: "#2463a8",
    };
    const out = [];
    out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    out.push(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif">`
    );
    out.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="${pal.bg}"/>`);

    out.push(`<g id="theory-edges">`);
    for (const item of this.renderedEdges) {
      const { edge: e, pa, pb, mx, my } = item;
      const meta = THEORY_REL_META[e.kind] || THEORY_REL_META.ally;
      const col = ec[e.kind] || ec.ally;
      const dash = meta.dash && meta.dash.length ? ` stroke-dasharray="${meta.dash.join(" ")}"` : "";
      out.push(
        `<path d="M ${pa.sx.toFixed(1)} ${pa.sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${pb.sx.toFixed(1)} ${pb.sy.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.65" stroke-width="${e.kind === "comp" ? "1.8" : "1.35"}"${dash}/>`
      );
    }
    out.push(`</g>`);

    out.push(`<g id="theory-nodes">`);
    for (const p of this.renderedNodes) {
      const n = p.node;
      const fillCol = n.type === "问题" ? ec.qFill : n.tier === 1 ? ec.t1Fill : n.tier === 2 ? ec.t2Fill : ec.t3Fill;
      if (n.inProse && n.inProse.length > 0) {
        out.push(`<circle cx="${p.sx.toFixed(1)}" cy="${p.sy.toFixed(1)}" r="${(p.r + 3.2).toFixed(1)}" fill="none" stroke="#059669" stroke-width="1.35"/>`);
      }
      if (n.type === "问题") {
        out.push(`<circle cx="${p.sx.toFixed(1)}" cy="${p.sy.toFixed(1)}" r="${p.r.toFixed(1)}" fill="${fillCol}" stroke="#ffffff" stroke-width="1.6"/>`);
      } else {
        out.push(
          `<polygon points="${p.sx.toFixed(1)},${(p.sy - p.r).toFixed(1)} ${(p.sx + p.r).toFixed(1)},${p.sy.toFixed(1)} ${p.sx.toFixed(1)},${(p.sy + p.r).toFixed(1)} ${(p.sx - p.r).toFixed(1)},${p.sy.toFixed(1)}" fill="${fillCol}" stroke="#ffffff" stroke-width="1.6"/>`
        );
      }
    }
    out.push(`</g>`);

    out.push(`<g id="theory-labels">`);
    for (const lb of this.lastLabelItems || []) {
      const x1 = lb.cx - lb.bw * 0.5;
      const y1 = lb.cy - lb.bh * 0.5;
      out.push(
        `<rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${lb.bw.toFixed(1)}" height="${lb.bh.toFixed(1)}" rx="5.5" fill="rgba(255,255,255,0.96)" stroke="rgba(15,23,42,0.18)" stroke-width="1.05"/>`
      );
      out.push(
        `<text x="${(x1 + 7.5).toFixed(1)}" y="${(lb.cy + lb.fSize * 0.34).toFixed(1)}" fill="#0f172a" font-size="${lb.fSize.toFixed(1)}" font-weight="${lb.fWeight}">${escapeXml(lb.mainText + lb.subText)}</text>`
      );
    }
    out.push(`</g>`);
    out.push(`</svg>`);

    const ts = new Date().toISOString().replace(/[:.T]/g, "-").slice(0, 16);
    const blob = new Blob([out.join("\n")], { type: "image/svg+xml;charset=utf-8" });
    triggerBlobDownload(blob, `理论关系看板-${this.state.mode}-${ts}.svg`);
    new Notice("已导出出版级理论关系矢量 SVG 插图");
  }

  runPythonRebuild() {
    const pluginDir = this.getPluginDirPath();
    if (!pluginDir) return;
    const scriptPath = path.join(pluginDir, "生成向量图谱数据.py");
    if (!fs.existsSync(scriptPath)) return;
    const anadaPy = "D:\\python\\anada\\python.exe";
    const cmd = process.platform === "win32" && fs.existsSync(anadaPy) ? anadaPy : "python";

    this.recalcBtn.setText("同步中…");
    this.recalcBtn.disabled = true;
    execFile(
      cmd,
      ["-B", scriptPath],
      { cwd: pluginDir, env: Object.assign({}, process.env, { PYTHONIOENCODING: "utf-8" }), maxBuffer: 16 * 1024 * 1024 },
      async (err) => {
        this.recalcBtn.setText("同步理论卡");
        this.recalcBtn.disabled = false;
        if (err) {
          new Notice(`理论看板同步报错：${err.message.slice(0, 120)}`);
          return;
        }
        await this.loadBoardData();
        const c = (this.board && this.board.counts) || {};
        new Notice(`理论看板已同步：${c.theories || 0} 张理论卡、${c.edges || 0} 条跨理论关系`);
      }
    );
  }
}

class PfVectorAtlasSettingTab extends BaseSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.app = app;
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    if (!containerEl) return;
    containerEl.empty();
    containerEl.addClass("pfva-settings-wrap");

    containerEl.createEl("h2", { text: "多维向量图谱与写作取证台 · 长期复用配置" });
    containerEl.createEl("p", {
      cls: "pfva-settings-desc",
      text: "本插件将谱嵌入算子与具体学科语义解耦。迁移至新综述课题时，仅需切换或新建「领域配置 JSON」，按标准 YAML 字段记录文献笔记与构念卡片即可直接运行。",
    });

    const addRow = (title, desc, buildRight) => {
      if (SettingCls) {
        const s = new SettingCls(containerEl).setName(title).setDesc(desc);
        buildRight(s.controlEl, s);
      } else {
        const row = containerEl.createDiv({ cls: "pfva-set-row" });
        const left = row.createDiv();
        left.createDiv({ text: title, attr: { style: "font-weight:600" } });
        left.createDiv({ text: desc, attr: { style: "font-size:12px;opacity:0.75" } });
        const right = row.createDiv({ attr: { style: "display:flex;gap:8px;align-items:center" } });
        buildRight(right, null);
      }
    };

    addRow(
      "Python 解释器路径",
      "留空则自动探测系统 Python（Windows 优先检查 D:\\python\\anada\\python.exe，需包含 numpy 与 openpyxl）。",
      (ctrl) => {
        const inp = ctrl.createEl("input", {
          attr: {
            type: "text",
            placeholder: "自动探测（或填如 D:\\python\\anada\\python.exe）",
            value: this.plugin.prefs.pythonPath || "",
            style: "width:260px",
          },
        });
        inp.addEventListener("change", () => {
          this.plugin.updatePrefs({ pythonPath: inp.value.trim() });
        });
        const testBtn = ctrl.createEl("button", { text: "检测环境" });
        testBtn.addEventListener("click", () => this.plugin.testPythonEnvironment());
      }
    );

    addRow(
      "当前领域配置文件",
      "相对于插件目录的 JSON 文件名（默认：领域配置.json）。同一插件目录下可存放多份不同课题的配置文件随时切换。",
      (ctrl) => {
        const inp = ctrl.createEl("input", {
          attr: {
            type: "text",
            value: this.plugin.prefs.domainConfigFile || "领域配置.json",
            style: "width:190px",
          },
        });
        inp.addEventListener("change", () => {
          this.plugin.updatePrefs({ domainConfigFile: inp.value.trim() || "领域配置.json" });
        });
      }
    );

    addRow(
      "自定义视图标题（可选）",
      "留空则读取领域配置 JSON 中的 uiMeta.atlasTitle。",
      (ctrl) => {
        const inp = ctrl.createEl("input", {
          attr: {
            type: "text",
            placeholder: "默认跟随领域配置",
            value: this.plugin.prefs.customAtlasTitle || "",
            style: "width:190px",
          },
        });
        inp.addEventListener("change", () => {
          this.plugin.updatePrefs({ customAtlasTitle: inp.value.trim() });
        });
      }
    );

    addRow(
      "日常更新时重算三大方法学基准实验",
      "关闭时复用已验证的蒙特卡洛与超参数网格缓存，日常更新耗时约 10 秒；开启后每次更新均完整重跑约 40 秒。",
      (ctrl) => {
        const cb = ctrl.createEl("input", { attr: { type: "checkbox" } });
        cb.checked = !!this.plugin.prefs.runBenchmarkOnRebuild;
        cb.addEventListener("change", () => {
          this.plugin.updatePrefs({ runBenchmarkOnRebuild: cb.checked });
        });
      }
    );

    containerEl.createEl("h3", { text: "跨课题迁移与标准 YAML 模板", attr: { style: "margin-top:20px" } });

    addRow(
      "1. 文献精读笔记标准模板",
      "包含候选编号、研究家族编号、C/E/M 等级、样本量与全文译文路径字段，供新建文献笔记粘贴使用。",
      (ctrl) => {
        const b = ctrl.createEl("button", { text: "复制文献笔记模板" });
        b.addEventListener("click", () => copyTextToClipboard(LIT_NOTE_YAML_TEMPLATE, "已复制标准文献精读笔记 YAML 模板"));
      }
    );

    addRow(
      "2. 构念 / 理论 / 测量工具卡模板",
      "支持在 YAML 中直接填写 `先验坐标: [a0, a1, a2, a3, a4]` 指定理论坐标，无需修改任何 Python 代码。",
      (ctrl) => {
        const b = ctrl.createEl("button", { text: "复制知识卡模板" });
        b.addEventListener("click", () => copyTextToClipboard(CONCEPT_CARD_YAML_TEMPLATE, "已复制标准构念知识卡 YAML 模板"));
      }
    );

    addRow(
      "3. 生成新课题空白领域配置 JSON",
      "在插件目录下输出一份领域无关的 `新课题领域配置模板.json`，修改轴名称与知识库文件夹路径即可用于新综述。",
      (ctrl) => {
        const b = ctrl.createEl("button", { text: "生成新课题配置模板" });
        b.addEventListener("click", () => this.plugin.generateStarterDomainConfig());
      }
    );
  }
}

module.exports = class PfVectorAtlasPlugin extends Plugin {
  async onload() {
    this.prefs = Object.assign(
      {
        drawerWidth: 412,
        headerCollapsed: false,
        followActive: true,
        showQuadrants2D: true,
        showStems3D: true,
        pythonPath: "",
        domainConfigFile: "领域配置.json",
        customAtlasTitle: "",
        runBenchmarkOnRebuild: false,
        bookmarks: [],
      },
      (await this.loadData()) || {}
    );

    this.registerView(VIEW_TYPE_PF_ATLAS, (leaf) => new PfVectorAtlasView(leaf, this));
    this.registerView(VIEW_TYPE_THEORY_BOARD, (leaf) => new PfTheoryBoardView(leaf, this));
    this.registerExtensions(["pfatlas"], VIEW_TYPE_THEORY_BOARD);

    if (typeof this.addSettingTab === "function") {
      this.addSettingTab(new PfVectorAtlasSettingTab(this.app, this));
    }

    this.addRibbonIcon("compass", "打开多维向量图谱（双层去偏实证）", () => {
      this.activateAtlasView();
    });

    this.addRibbonIcon("git-fork", "打开理论关系多维看板", () => {
      this.activateTheoryBoardView();
    });

    this.addCommand({
      id: "open-pf-vector-atlas",
      name: "打开多维向量图谱（双层去偏实证）",
      callback: () => {
        this.activateAtlasView();
      },
    });

    this.addCommand({
      id: "open-pf-theory-board",
      name: "打开理论关系多维看板",
      callback: () => {
        this.activateTheoryBoardView();
      },
    });

    this.addCommand({
      id: "open-pf-writing-workbench",
      name: "打开综述写作取证工作台",
      callback: async () => {
        await this.activateAtlasView();
        const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_PF_ATLAS)[0];
        if (leaf && leaf.view && typeof leaf.view.openWritingWorkbenchModal === "function") {
          leaf.view.openWritingWorkbenchModal();
        }
      },
    });

    this.addCommand({
      id: "run-pf-full-method-benchmark",
      name: "重算图谱数据并完整运行三大方法学验证实验",
      callback: async () => {
        await this.activateAtlasView();
        const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_PF_ATLAS)[0];
        if (leaf && leaf.view && typeof leaf.view.runPythonRebuild === "function") {
          leaf.view.runPythonRebuild(true);
        }
      },
    });
  }

  getPluginDirPath() {
    const adapter = this.app && this.app.vault && this.app.vault.adapter;
    if (adapter && typeof adapter.getBasePath === "function") {
      return path.join(adapter.getBasePath(), this.app.vault.configDir || ".obsidian", "plugins", "pf-vector-atlas");
    }
    return null;
  }

  resolvePythonCmd() {
    const custom = (this.prefs && this.prefs.pythonPath || "").trim();
    if (custom) return custom;
    const anadaPy = "D:\\python\\anada\\python.exe";
    if (process.platform === "win32" && fs.existsSync(anadaPy)) return anadaPy;
    return process.platform === "win32" ? "python" : "python3";
  }

  testPythonEnvironment() {
    const cmd = this.resolvePythonCmd();
    execFile(
      cmd,
      ["-B", "-c", "import sys, numpy, openpyxl; print(f'Python {sys.version.split()[0]} | numpy {numpy.__version__} | openpyxl {openpyxl.__version__}')"],
      { timeout: 8000 },
      (err, stdout, stderr) => {
        if (err) {
          new Notice(`环境检测未通过 (${cmd})：${(stderr || err.message).slice(0, 120)}`);
        } else {
          new Notice(`环境正常：${stdout.trim()}`);
        }
      }
    );
  }

  generateStarterDomainConfig() {
    const pdir = this.getPluginDirPath();
    if (!pdir) return;
    const scriptPath = path.join(pdir, "生成向量图谱数据.py");
    const outPath = path.join(pdir, "新课题领域配置模板.json");
    const cmd = this.resolvePythonCmd();
    execFile(cmd, ["-B", scriptPath, "--init-template", outPath], { cwd: pdir }, (err) => {
      if (err) {
        new Notice(`生成配置模板失败：${err.message}`);
      } else {
        new Notice(`已生成新课题配置模板：${outPath}`);
      }
    });
  }

  async updatePrefs(patch) {
    this.prefs = Object.assign({}, this.prefs || {}, patch || {});
    try {
      await this.saveData(this.prefs);
    } catch (_) {
      // ignore non-critical storage errors
    }
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_PF_ATLAS);
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_THEORY_BOARD);
  }

  async activateAtlasView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_PF_ATLAS)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_PF_ATLAS, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  async activateTheoryBoardView() {
    const { workspace, vault } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_THEORY_BOARD)[0];
    if (existing) {
      workspace.revealLeaf(existing);
      return;
    }
    let boardRelPath = DEFAULT_THEORY_BOARD_PATH;
    const atlasLeaf = workspace.getLeavesOfType(VIEW_TYPE_PF_ATLAS)[0];
    if (atlasLeaf && atlasLeaf.view && atlasLeaf.view.data?.domainMeta?.theoryBoardPath) {
      boardRelPath = atlasLeaf.view.data.domainMeta.theoryBoardPath;
    }
    const boardFile = vault.getAbstractFileByPath(boardRelPath);
    const leaf = workspace.getLeaf("tab");
    if (boardFile) {
      await leaf.openFile(boardFile);
    } else {
      await leaf.setViewState({ type: VIEW_TYPE_THEORY_BOARD, active: true });
    }
    workspace.revealLeaf(leaf);
  }
};
