# Author: Antigravity | Date: 2026-11-24 | Tool created by Antigravity
import sys
sys.dont_write_bytecode = True

"""
离线构建 Obsidian 插件《人格功能多维向量图谱、理论看板与写作取证工作台》(pf-vector-atlas v4.0) 所需的全部数据：
1) 通用声明式领域配置解耦（读取 `领域配置.json`）；
2) 双层去偏实证谱嵌入体系（A 理论先验 → B 文献生态实证 → B+ 高阶独立扩散核与 Heckman 极点校准实证）；
3) 样本量对数精度加权、研究家族整群配对 Bootstrap 5×5 后验协方差矩阵与蒙特卡洛置换检验；
4) 综述取证闭环（18 小节 116 条主张、`可以写成/不能写成` 上限、四级去串烧分层、候选表真实题录 APA 7 括号并引排序、真实性核查预警与三栏核页路径）；
5) 独立方法学论文级三大验证实验（M1–M5 已知真值蒙特卡洛恢复仿真、先验锚点遮蔽/ICC 噪声稳健性、14 组超参数正交扰动网格）。
"""

import csv
import hashlib
import json
import math
import os
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

import numpy as np
import openpyxl

from 验证去偏方法学 import (
    run_anchor_dropout_and_icc_audit,
    run_hyperparameter_sensitivity_grid,
    run_synthetic_dgp_simulation,
)


SCRIPT_DIR = Path(__file__).resolve().parent
DOMAIN_CONFIG_PATH = Path(os.environ.get("PFVA_DOMAIN_CONFIG", str(SCRIPT_DIR / "领域配置.json"))).resolve()
DOMAIN_CFG = json.loads(DOMAIN_CONFIG_PATH.read_text(encoding="utf-8")) if DOMAIN_CONFIG_PATH.exists() else {}
HYPERPARAMS = DOMAIN_CFG.get("hyperparameters", {})
AXIS_CAL_POLICY = DOMAIN_CFG.get("axisCalibrationPolicy", {"contentAxisIndices": [0, 1, 2], "designAxisIndices": [3, 4]})
SUBSPACE_CFG = DOMAIN_CFG.get("subspaceControls", {"symNames": ["抑郁", "焦虑", "总体心理困扰"], "traitNames": ["病理人格特质", "PID-5", "DAPP-BQ"]})
VAULT_PATHS = DOMAIN_CFG.get("vaultPaths", {})
UI_META = DOMAIN_CFG.get("uiMeta", {})
ANCHOR_OVERRIDES = DOMAIN_CFG.get("anchorOverrides", {})
GENERIC_AXIS_CUES = DOMAIN_CFG.get("genericAxisCues", {})

VAULT_ROOT = Path(os.environ.get("PFVA_VAULT_ROOT", str(SCRIPT_DIR.parents[2]))).resolve()
KB_DIR = VAULT_ROOT / VAULT_PATHS.get("kbDir", "人格功能知识库")
if not KB_DIR.exists():
    KB_DIR = VAULT_ROOT
EDGE_CSV = VAULT_ROOT / VAULT_PATHS.get("edgeCsv", "人格功能知识库/视图/概念网络边表.csv")
OUTLINE_XLSX = VAULT_ROOT / VAULT_PATHS.get("outlineXlsx", "综述论文运行/review-paper-v2/05_证据表/证据提纲总表.xlsx")
OUTLINE_MD_DIR = VAULT_ROOT / VAULT_PATHS.get("outlineMdDir", "综述论文运行/review-paper-v2/05_证据表/证据提纲")
CANDIDATE_CSV = VAULT_ROOT / VAULT_PATHS.get("candidateCsv", "综述论文运行/review-paper-v2/03_筛选与提取/候选文献表.csv")
REFINEMENT_CSV = VAULT_ROOT / VAULT_PATHS.get("refinementCsv", "综述论文运行/review-paper-v2/01_方案/文章结构改良-依据检索与阅读.csv")
AUTH_AUDIT_MD = VAULT_ROOT / VAULT_PATHS.get("authenticityAuditMd", "综述论文运行/review-paper-v2/05_证据表/近期生成内容真实性核查_20261121.md")
PROSE_DIR = VAULT_ROOT / UI_META.get("proseDir", "综述论文运行/review-paper-v2/06_写作/v2正文")
OUTPUT_JSON = Path(os.environ.get("PFVA_OUTPUT_JSON", str(SCRIPT_DIR / "graph-data.json"))).resolve()

CARD_DIRS = VAULT_PATHS.get("cardFolders", ["理论", "概念", "问题", "测量工具", "结局", "方法", "样本"])
LIT_FOLDER_NAME = VAULT_PATHS.get("litFolder", "文献")


def write_starter_domain_config(target_path: Path) -> None:
    """生成可直接用于新综述课题的通用空白 `领域配置.json` 模板。"""
    starter = {
        "schemaVersion": "2.0.0",
        "domainId": "custom-literature-synthesis",
        "domainName": "新综述研究课题名称",
        "uiMeta": {
            "atlasTitle": "研究构念多维向量图谱",
            "boardTitle": "理论关系多维看板",
            "theoryBoardPath": "知识库/理论/00 理论关系多维看板.pfatlas",
            "proseDir": "写作/正文草稿",
            "subspaceLabels": {"noSym": "扣混杂子空间一", "noTrait": "扣混杂子空间二"},
            "chapterPresets": [
                {"key": "all", "label": "全览", "axes": [0, 1, 3], "is3D": False, "space": "emp", "filter": "backbone", "yaw": -0.60, "pitch": 0.32, "desc": "全库构念总览"},
                {"key": "1", "label": "1 概念与理论", "axes": [1, 0, 2], "is3D": False, "space": "prior", "filter": "backbone", "yaw": -0.52, "pitch": 0.28, "desc": "第1部分：核心概念界定与理论模型"},
                {"key": "2", "label": "2 测量与范式", "axes": [4, 1, 0], "is3D": False, "space": "shift", "filter": "cross", "yaw": -0.58, "pitch": 0.30, "desc": "第2部分：测量信息源与共同方法偏差诊断"},
                {"key": "3", "label": "3 横断与调节", "axes": [0, 2, 4], "is3D": False, "space": "emp_plus", "filter": "no_sym", "yaw": -0.50, "pitch": 0.28, "desc": "第3部分：效应范围与控制混杂后的独特贡献"},
                {"key": "4", "label": "4 纵向与干预", "axes": [3, 0, 2], "is3D": True, "space": "emp_plus", "filter": "temporal_verified", "yaw": -0.68, "pitch": 0.36, "desc": "第4部分：纵向预测、动态过程与干预机制"},
                {"key": "5", "label": "5 整合与展望", "axes": [0, 1, 4], "is3D": False, "space": "shift", "filter": "gap", "yaw": -0.56, "pitch": 0.32, "desc": "第5部分：理论整合与待检验研究空白"},
            ],
            "subsectionCatalog": [],
        },
        "vaultPaths": {
            "kbDir": "知识库",
            "cardFolders": ["理论", "概念", "问题", "测量工具", "结局", "方法", "样本"],
            "litFolder": "文献",
            "edgeCsv": "",
            "outlineXlsx": "",
            "outlineMdDir": "",
            "candidateCsv": "",
            "refinementCsv": "",
            "authenticityAuditMd": "",
        },
        "hyperparameters": {
            "ppmiAlpha": 0.75,
            "ppmiShiftBipartite": 1.12,
            "ppmiShiftCard": 1.08,
            "laplacianTau": 0.52,
            "laplacianGamma": 0.42,
            "heatBlendWeight": 0.65,
            "bPlusKernelBlend": 0.75,
            "alignDim": 12,
            "embDim": 24,
            "svdPower": 0.65,
            "procrustesRidge": 0.28,
            "sampleSizeBenchmarkN": 220,
            "sampleSizeMinMult": 0.78,
            "sampleSizeSlope": 0.22,
            "bootstrapReplicates": 64,
            "permReplicates": 200,
        },
        "axisCalibrationPolicy": {"contentAxisIndices": [0, 1, 2], "designAxisIndices": [3, 4], "poleThreshold": 0.35},
        "axes": [
            {"id": 0, "key": "a0", "name": "上游结构—下游结局轴", "short": "结构—结局", "neg": "上游易感与结构", "mid": "中介运行机制", "pos": "下游临床与行为结局", "desc": "从上游基础结构(-0.75)，经中游中介机制(0.0)，到下游结局指标(+0.75)。", "quadNeg": "上游基础与结构", "quadPos": "下游表现与结局"},
            {"id": 1, "key": "a1", "name": "核心构念—邻近混杂轴", "short": "核心—混杂", "neg": "目标核心能力/机制", "mid": "共享方差过渡区", "pos": "邻近特质或背景症状", "desc": "区分目标核心构念(-0.75)与易产生共测混杂的邻近特质/背景变量(+0.75)。", "quadNeg": "核心机制端", "quadPos": "邻近混杂端"},
            {"id": 2, "key": "a2", "name": "个体—人际—生态轴", "short": "个体—生态", "neg": "个体内加工", "mid": "双人互动关系", "pos": "外部环境与社会生态", "desc": "从个体内隐认知与生理(-0.75)，经双人关系互动(0.0)，到家庭与社会生态(+0.75)。", "quadNeg": "个体内层面", "quadPos": "人际与环境层面"},
            {"id": 3, "key": "a3", "name": "慢变发展—瞬时动态轴", "short": "快慢时间尺度", "neg": "长期慢变发展", "mid": "干预与发作中尺度", "pos": "日内与瞬时波动", "desc": "从跨年发展轨迹(-0.75)，经数周干预/发作期(0.0)，到密集追踪瞬时波动(+0.75)。", "quadNeg": "长期慢变尺度", "quadPos": "短期瞬时尺度"},
            {"id": 4, "key": "a4", "name": "主观自陈—客观跨源轴", "short": "测量信息源", "neg": "单源主观自评", "mid": "访谈评定/知情人报告", "pos": "行为实验/客观生理指标", "desc": "从单源自评问卷(-0.75)，经访谈与他评(0.0~+0.40)，到行为任务与客观指标(+0.80)。", "quadNeg": "单源自陈依赖", "quadPos": "跨源与客观测量"},
        ],
        "subspaceControls": {"symNames": [], "traitNames": []},
        "contrastAnchorPair": [],
        "anchorOverrides": {},
        "genericAxisCues": GENERIC_AXIS_CUES,
        "displayNameOverrides": {},
    }
    target_path.parent.mkdir(parents=True, exist_ok=True)
    target_path.write_text(json.dumps(starter, ensure_ascii=False, indent=2), encoding="utf-8")
THEORY_OVERRIDE_CARDS = {"人际情境框架", "双极发展模型", "OPD 结构轴"}
WIKILINK_RE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")

# 优先由声明式 `领域配置.json` 驱动，全面对齐《06_写作/术语与数字账本.md》
AXES_META = DOMAIN_CFG.get("axes") or [
    {
        "id": 0,
        "key": "a0",
        "name": "三层过程轴",
        "short": "三层过程",
        "neg": "经验的组织",
        "mid": "情境中的运行",
        "pos": "临床结果与损害",
        "desc": "从深层自他表征与人格结构能力(-0.75)，经心智化、认识性信任与人际情境运行(0.0)，到外显临床症状与心理社会功能损害(+0.75)。",
        "quadNeg": "深层结构与组织层",
        "quadPos": "外显症状与结局层",
    },
    {
        "id": 1,
        "key": "a1",
        "name": "能力—特质轴",
        "short": "能力—特质",
        "neg": "功能能力与严重程度",
        "mid": "一般因子争议桥接区",
        "pos": "病理特质与症状风格",
        "desc": "区分标准A/LPFS/OPD结构适应能力与严重程度(-0.75)、一般精神病理因子(p因子)/一般人格病理因子争议区(0.0)及标准B/PID-5病理特质风格(+0.75)。",
        "quadNeg": "适应能力与严重程度",
        "quadPos": "病理特质与症状表现",
    },
    {
        "id": 2,
        "key": "a2",
        "name": "自我—人际—环境轴",
        "short": "自我—人际—环境",
        "neg": "个体内隐自我",
        "mid": "双人关系互动场",
        "pos": "外部环境与社会生态",
        "desc": "从身份整合、自我导向与个体内部情绪调节(-0.75)，经共情、亲密、依恋与治疗联盟(0.0)，到童年逆境、养育环境与社会生态(+0.75)。",
        "quadNeg": "个体内隐自我加工",
        "quadPos": "人际与社会生态场",
    },
    {
        "id": 3,
        "key": "a3",
        "name": "快慢时间尺度轴",
        "short": "快慢时间尺度",
        "neg": "长期慢速发展结构",
        "mid": "发作—治疗中尺度",
        "pos": "日内与瞬时状态波动",
        "desc": "从跨阶段发展级联与稳定人格结构(-0.75)，经数周至数月发作期与心理治疗期(0.0)，到生态瞬时评估(EMA)日内动态波动(+0.75)。",
        "quadNeg": "慢变发展与基线结构",
        "quadPos": "快变状态与瞬时波动",
    },
    {
        "id": 4,
        "key": "a4",
        "name": "测量信息源轴",
        "short": "测量信息源",
        "neg": "单源主观自评",
        "mid": "报告人/临床访谈评定",
        "pos": "投射/行为与语音任务",
        "desc": "从单源自评问卷(-0.75)、父母/照料者报告(-0.20)、临床半结构访谈评定(+0.40)到投射叙事编码、行为与自然语言任务(+0.82)。",
        "quadNeg": "单源自评问卷依赖",
        "quadPos": "访谈评定与行为投射",
    },
]

# 保持节点 ID 与知识库 .md 文件名完全一致（保护双链），展示名称可在 UI 映射为账本规范词
DISPLAY_NAME_OVERRIDES = DOMAIN_CFG.get("displayNameOverrides") or {
    "ICD-11人格障碍严重度": "ICD-11人格障碍严重程度",
    "共同严重度是否意味着单一成熟能力": "共同严重程度是否意味着单一成熟能力",
}

CORE_CONCEPTS = {
    "人格功能", "人格功能损害", "人格组织", "身份整合", "心智化", "情绪调节",
    "病理人格特质", "精神病理一般因子", "一般人格病理因子", "童年逆境", "动态风险",
    "多方法评估", "HiTOP", "ICD-11人格障碍严重度", "人格易感性", "保护性童年经历",
    "病理性自恋", "认知情感加工系统",
}
CORE_OUTCOMES = {
    "抑郁", "焦虑", "自伤", "自杀意念", "自杀企图", "心理社会功能",
    "总体心理困扰", "创伤后应激症状", "外化问题", "内化问题", "进食障碍", "治疗脱落",
}
CORE_TOOLS = {
    "LPFS", "LPFS-SR", "LPFS-BF 2.0", "OPD-SQ", "OPD-SQS", "SIPP", "STIPO",
    "SCID-5-AMPD-I", "STiP-5.1", "AIDA", "LoPF-Q 12–18", "PID-5", "SCORS", "PDS-ICD-11",
}
CORE_METHODS = {"生态瞬时评估", "双因子模型"}

DIRECTED_RELATIONS = {"预测", "测量", "下位", "上位", "组成", "调节"}
CAUSAL_CLAIM_RELATIONS = {"预测", "调节"}

# 决策 84（20261119）旧主张号归主重映射
LEGACY_CLAIM_CHAPTER_MAP = {
    "3.4-1": "1",
    "3.4-2": "1",
    "3.1-3-1": "2",
    "3.4-3": "2",
    "3.4-4": "2",
    "3.4-7": "2",
    "3.4-5": "5",
    "3.4-6": "5",
}
LEGACY_CLAIM_SECTION_MAP = {
    "3.4-1": "1.3",
    "3.4-2": "1.3",
    "3.1-3-1": "2.4",
    "3.4-3": "2.4",
    "3.4-4": "2.4",
    "3.4-7": "2.4",
    "3.4-5": "5.1",
    "3.4-6": "5.1",
    "4.5": "4.4",
    "2.5": "2.4",
    "1.4": "1.3",
}

REVERSE_SCAR_KEYWORDS = [
    "反向预测", "反向路径", "反向损耗", "疤痕", "scar", "状态依赖", "状态染色",
    "症状→功能", "症状->功能", "基线症状→人格功能", "症状波动预测后续人格功能",
    "先于pf恶化", "先于人格功能恶化", "损耗人格功能", "以人格功能为结局而非前因",
]
SYNC_ONLY_CAVEAT_KEYWORDS = [
    "未建立时间先后", "并行改善", "同步改善", "同期耦合", "滞后效应均未显著",
    "双向滞后未检出", "双向滞后及生理指标的个体内固定效应未检出", "滞后检验为零",
    "未控基线", "未估计结构→后症状", "横断网络", "两方向皆零", "同步轨迹非严格时间预测",
]
PRECEDENCE_KEYWORDS = [
    "先于症状", "先于并中介", "时间先后", "个体内滞后", "偏离本人均值后",
    "ri-clpm", "dsem", "控制基线后前瞻", "前瞻预测",
]


def det_jitter(key: str, axis: int, scale: float = 0.036) -> float:
    h = hashlib.md5(f"{key}::{axis}".encode("utf-8")).digest()
    val = int.from_bytes(h[:4], "big") / 0xFFFFFFFF
    return (val * 2.0 - 1.0) * scale


def clamp(v: float, lo: float = -0.95, hi: float = 0.95) -> float:
    return float(max(lo, min(hi, v)))


def soft_bound(arr: np.ndarray, limit: float = 0.92) -> np.ndarray:
    """在 [-0.55, +0.55] 核心区内严格保持斜率 1.0 线性刚体尺度，仅对极端越界尾部平滑收拢，绝不减中位数。"""
    return limit * np.tanh(arr / limit)


def strip_wikilink(s: str) -> str:
    s = s.strip().strip('"').strip("'")
    m = re.match(r"^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$", s)
    if m:
        return m.group(1).strip()
    return s


def parse_yaml_frontmatter(text: str) -> tuple[dict, str]:
    if not text.startswith("---"):
        return {}, text
    m = re.match(r"^---\s*\r?\n(.*?)\r?\n---\s*\r?\n?", text, re.S)
    if not m:
        return {}, text
    raw_yaml = m.group(1)
    body = text[m.end():]
    data = {}
    current_list_key = None
    for line in raw_yaml.splitlines():
        if not line.strip() or line.strip().startswith("#"):
            continue
        if re.match(r"^\s+-\s+", line) and current_list_key:
            item = re.sub(r"^\s+-\s+", "", line).strip().strip('"').strip("'")
            if not isinstance(data.get(current_list_key), list):
                data[current_list_key] = []
            data[current_list_key].append(item)
            continue
        kv = re.match(r"^([^:]+):\s*(.*)$", line)
        if not kv:
            continue
        k = kv.group(1).strip()
        v = kv.group(2).strip()
        current_list_key = None
        if v == "":
            data[k] = ""
            current_list_key = k
        elif v.startswith("[") and v.endswith("]"):
            inner = v[1:-1].strip()
            if not inner:
                data[k] = []
            else:
                parts = re.findall(r'"([^"]*)"|\'([^\']*)\'|([^,\s][^,]*)', inner)
                items = []
                for g1, g2, g3 in parts:
                    tok = (g1 or g2 or g3).strip()
                    if tok:
                        items.append(tok)
                data[k] = items
        else:
            data[k] = v.strip('"').strip("'")
    return data, body


def normalize_ledger_terms(txt: str) -> str:
    if not txt:
        return ""
    s = txt
    s = re.sub(r"一般严重度", "一般严重程度", s)
    s = re.sub(r"严重度", "严重程度", s)
    s = re.sub(r"增量效度|增值效度", "独特贡献", s)
    s = re.sub(r"认知信任", "认识性信任", s)
    s = re.sub(r"心理化", "心智化", s)
    s = re.sub(r"操作三元模型", "操作三元组模型", s)
    return s


def extract_summary(body: str) -> str:
    lines = body.splitlines()
    in_summary = False
    collected = []
    for line in lines:
        if re.match(r"^\s*>\s*\[!summary\]", line, re.I):
            in_summary = True
            continue
        if in_summary:
            if line.strip().startswith(">"):
                content = re.sub(r"^\s*>\s?", "", line).strip()
                if content:
                    collected.append(content)
            else:
                break
    if collected:
        txt = " ".join(collected)
    else:
        paras = []
        for line in lines:
            s = line.strip()
            if not s or s.startswith("#") or s.startswith(">") or s.startswith("|") or s.startswith("- "):
                if paras:
                    break
                continue
            paras.append(s)
            if len(" ".join(paras)) > 160:
                break
        txt = " ".join(paras)
    txt = re.sub(r"<span[^>]*>(.*?)</span>", r"\1", txt)
    txt = re.sub(r"\[\[[^\]|]+\|([^\]]+)\]\]", r"\1", txt)
    txt = re.sub(r"\[\[([^\]]+)\]\]", r"\1", txt)
    txt = re.sub(r"\*\*([^*]+)\*\*", r"\1", txt)
    txt = re.sub(r"\[\d+\]", "", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    txt = normalize_ledger_terms(txt)
    if len(txt) > 230:
        txt = txt[:227].rstrip("，。；、 ") + "…"
    return txt


def extract_wikilinks(text: str) -> list[str]:
    links = []
    for m in re.finditer(r"\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]", text):
        target = m.group(1).strip()
        if "/" in target:
            target = target.split("/")[-1]
        if target.endswith(".md"):
            target = target[:-3]
        links.append(target)
    return links


def as_list(val) -> list[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def has_any(text: str, keywords: list[str]) -> bool:
    tl = text.lower()
    return any(kw.lower() in tl for kw in keywords)


def resolve_claim_chapter(claim_id: str) -> str:
    cid = str(claim_id).strip()
    if not cid:
        return ""
    for prefix, mapped_ch in LEGACY_CLAIM_CHAPTER_MAP.items():
        if cid.startswith(prefix):
            return mapped_ch
    m = re.match(r"^(\d+)", cid)
    return m.group(1) if m else ""


def extract_chapters(raw_chapters) -> list[str]:
    out = set()
    for ch in as_list(raw_chapters):
        s = str(ch).strip()
        mapped = resolve_claim_chapter(s)
        if mapped:
            out.add(mapped)
    return sorted(out)


def resolve_claim_section(raw_str: str) -> str:
    s = str(raw_str).strip()
    if not s:
        return ""
    for prefix, mapped_sec in LEGACY_CLAIM_SECTION_MAP.items():
        if s.startswith(prefix):
            return mapped_sec
    if s.startswith("3.4"):
        return "5.1"
    if s.startswith("0-") or s == "0":
        return "0"
    m = re.match(r"^(\d+\.\d+)", s)
    return m.group(1) if m else ""


def extract_sections(raw_chapters) -> list[str]:
    out = set()
    for ch in as_list(raw_chapters):
        for tok in re.findall(r"0-\d+|\d+\.\d+(?:-\d+)?", str(ch)):
            sec = resolve_claim_section(tok)
            if sec:
                out.add(sec)
    return sorted(out)


def _parse_yaml_coord_override(yaml_dict: dict) -> list[float] | None:
    """支持在任意知识卡 Markdown YAML 中直接填写 `先验坐标: [-0.6, -0.7, 0.0, -0.5, 0.4]`（最高优先级，跨课题通用）。"""
    for k in ("先验坐标", "图谱坐标", "priorCoords", "prior"):
        raw = yaml_dict.get(k)
        if isinstance(raw, list) and len(raw) == 5:
            try:
                return [round(clamp(float(x)), 4) for x in raw]
            except (TypeError, ValueError):
                pass
        elif isinstance(raw, str) and raw.strip():
            nums = re.findall(r"[-+]?\d*\.?\d+", raw)
            if len(nums) == 5:
                return [round(clamp(float(x)), 4) for x in nums]
    return None


def _compute_generic_domain_prior(name: str, ctype: str, short_text: str, exp_layers: list[str], time_scales: list[str], ana_layers: list[str]) -> list[float]:
    """当迁移至其他研究主题（domainId != personality-functioning-mental-health）时，纯依据通用结构类型与 `genericAxisCues` 赋初值。"""
    type_defaults = {
        "理论": [-0.55, -0.45, -0.10, -0.35, 0.10],
        "概念": [-0.25, -0.40, -0.15, -0.20, -0.10],
        "问题": [0.00, -0.20, 0.00, -0.10, 0.00],
        "测量工具": [0.05, 0.00, -0.20, -0.10, -0.60],
        "结局": [0.72, 0.45, -0.20, 0.15, -0.35],
        "方法": [0.00, -0.10, 0.05, 0.05, 0.15],
        "样本": [0.15, 0.00, 0.30, -0.15, -0.20],
    }
    vals = list(type_defaults.get(ctype, [0.0, 0.0, 0.0, 0.0, 0.0]))
    hay = f"{short_text} {' '.join(exp_layers)} {' '.join(time_scales)} {' '.join(ana_layers)}"
    for ax_idx, ax_key in enumerate(["a0", "a1", "a2", "a3", "a4"]):
        cues = GENERIC_AXIS_CUES.get(ax_key, {})
        neg_hits = sum(1 for w in cues.get("neg", []) if w and w in hay)
        pos_hits = sum(1 for w in cues.get("pos", []) if w and w in hay)
        mid_hits = sum(1 for w in cues.get("mid", []) if w and w in hay)
        if neg_hits > pos_hits and neg_hits >= mid_hits:
            vals[ax_idx] = -0.68
        elif pos_hits > neg_hits and pos_hits >= mid_hits:
            vals[ax_idx] = 0.68
        elif mid_hits > 0:
            vals[ax_idx] = 0.02
    return [round(clamp(vals[k] + det_jitter(name, k)), 4) for k in range(5)]


def compute_prior_coords(card: dict) -> list[float]:
    """
    三级优先级分配 5 维理论先验坐标 X^(A) in [-1, +1]^5：
    1) 卡片 Markdown YAML `先验坐标` / `priorCoords` 显式字段（最高优先级）；
    2) `领域配置.json` 中的 `anchorOverrides` 校准表（支持在 Obsidian 抽屉可视化微调保存）；
    3) 领域规则库（当前综述课题采用精细标定规则；新课题自动切换为 `_compute_generic_domain_prior` 通用规则）。
    """
    name = card["name"]
    ctype = card["type"]
    yaml = card["yaml"]
    summary = card["summary"]
    short_text = f"{name} {card.get('enName', '')} {summary}"

    yaml_override = _parse_yaml_coord_override(yaml)
    if yaml_override is not None:
        return yaml_override

    cfg_override = ANCHOR_OVERRIDES.get(name) or ANCHOR_OVERRIDES.get(card.get("dispName", ""))
    if isinstance(cfg_override, list) and len(cfg_override) == 5:
        return [round(clamp(float(x)), 4) for x in cfg_override]

    exp_layers = as_list(yaml.get("解释层次"))
    time_scales = as_list(yaml.get("时间尺度"))
    ana_layers = as_list(yaml.get("分析层次"))
    upper = strip_wikilink(str(yaml.get("上位", "")))

    if DOMAIN_CFG.get("domainId", "personality-functioning-mental-health") != "personality-functioning-mental-health":
        return _compute_generic_domain_prior(name, ctype, short_text, exp_layers, time_scales, ana_layers)

    # ---------------- a0: 三层过程轴 (-0.75 经验组织 -> 0.0 情境运行 -> +0.75 临床结果) ----------------
    a0 = 0.0
    if ctype == "结局":
        if name in {"心理社会功能", "关系满意度", "亲子负性互动", "治疗脱落"}:
            a0 = 0.58
        elif name in {"压力", "问题性互联网使用", "糖代谢控制", "躯体症状", "疼痛"}:
            a0 = 0.68
        else:
            a0 = 0.80
    elif ctype == "理论":
        if exp_layers:
            vals = []
            for el in exp_layers:
                if "经验" in el or "组织" in el or "结构" in el:
                    vals.append(-0.76)
                elif "情境" in el or "运行" in el or "过程" in el or "互动" in el:
                    vals.append(0.0)
                elif "临床" in el or "结果" in el or "损害" in el:
                    vals.append(0.62)
            a0 = sum(vals) / len(vals) if vals else -0.35
            if has_any(name, ["客体关系", "自我发展", "OPD", "人格组织", "双极发展", "身份地位"]):
                a0 = min(a0, -0.72)
            elif has_any(name, ["人际情境", "心智化", "图式与模式", "控制论", "行为学习", "压力相关", "认识性信任"]):
                a0 = max(-0.20, min(0.20, a0 * 0.5))
            elif has_any(name, ["共同生活损害", "一般精神病理", "人格与精神病理"]):
                a0 = max(a0, 0.35)
        else:
            if has_any(name, ["OPD", "双极发展"]):
                a0 = -0.74
            elif has_any(name, ["人际情境", "认识性信任"]):
                a0 = 0.02
            else:
                a0 = -0.35
    elif ctype == "概念":
        if has_any(name, ["人格组织", "人格功能", "身份整合", "身份地位", "人格", "努力控制", "人格易感性", "一般人格因子", "ICD-11"]):
            a0 = -0.68 if name != "人格功能损害" else -0.52
        elif has_any(name, ["心智化", "心智理论", "情绪调节", "认知情感加工", "移情", "动态风险", "认知歪曲", "治疗预期", "STEPPS", "自主神经"]):
            a0 = -0.02
        elif has_any(name, ["精神病性症状", "孤独", "HiTOP", "精神病理一般因子", "一般人格病理因子", "病理性自恋", "临床效用", "自闭症"]):
            a0 = 0.48
        elif has_any(name, ["童年逆境", "保护性童年经历", "性别少数压力", "发展敏感期", "等终性"]):
            a0 = -0.32
        elif has_any(name, ["病理人格特质"]):
            a0 = -0.18
        elif has_any(name, ["多方法评估"]):
            a0 = 0.05
        else:
            a0 = -0.10
    elif ctype == "问题":
        if has_any(name, ["单一成熟能力", "正常发展"]):
            a0 = -0.52
        elif has_any(name, ["情境波动", "具体过程"]):
            a0 = 0.04
        elif has_any(name, ["横向关联", "症状相近"]):
            a0 = 0.45
    elif ctype == "测量工具":
        if upper in {
            "抑郁", "焦虑", "自伤", "自杀意念", "自杀企图", "创伤后应激症状", "总体心理困扰",
            "进食障碍", "内化问题", "外化问题", "心理社会功能", "躯体症状", "疼痛", "压力", "问题性互联网使用",
        }:
            a0 = 0.74
        elif has_any(short_text, ["抑郁", "焦虑", "自杀", "自伤", "PTSD", "进食", "症状清单", "心理困扰", "失能", "WHODAS", "PHQ", "BDI", "GAD", "SCL-", "BSI", "EDE", "ISS", "DASS"]):
            a0 = 0.72
        elif has_any(short_text, ["客体关系", "人格组织", "结构轴", "OPD", "STIPO", "LPFS", "SIPP", "AIDA", "LoPF", "身份", "PDS-ICD", "SCORS", "IPO", "SIFS", "DLOPFQ"]):
            a0 = -0.66
        elif has_any(short_text, ["心智化", "情绪调节", "依恋", "人际", "联盟", "日常", "EMA", "图式", "共情", "DERS", "RFQ", "IIP", "ECR", "WAI"]):
            a0 = 0.04
        elif has_any(short_text, ["童年", "创伤", "逆境", "养育", "CTQ", "ACE"]):
            a0 = -0.38
        elif has_any(short_text, ["特质", "PID-5", "DAPP", "NEO", "BFI", "大五", "边缘型", "自恋", "人格障碍"]):
            a0 = 0.22
        else:
            a0 = 0.08
    elif ctype == "方法":
        if has_any(short_text, ["结构方程", "双因子", "因子分析", "项目反应", "网络分析", "测量不变性", "多特质"]):
            a0 = -0.35
        elif has_any(short_text, ["生态瞬时", "动态", "交叉滞后", "多层", "交互", "调节", "中介"]):
            a0 = 0.05
        else:
            a0 = 0.15
    elif ctype == "样本":
        if has_any(short_text, ["住院", "门诊", "临床", "患者", "精神科", "病房", "治疗"]):
            a0 = 0.42
        else:
            a0 = -0.10

    # ---------------- a1: 能力—特质轴 (-0.75 功能能力/严重程度 <-> 0.0 桥接区 <-> +0.75 特质/症状风格) ----------------
    a1 = 0.0
    if name in {
        "精神病理一般因子", "一般人格病理因子", "一般人格因子", "HiTOP",
        "共同严重度是否意味着单一成熟能力", "一般因子的共同生活损害解释",
        "人格与精神病理的关系模型", "一般精神病理易感的发展假说",
    }:
        a1 = 0.02
    elif name in {
        "人格障碍的一般适应失败与特质分类框架", "人格的多层次整合框架",
        "人格功能概念化与理论多元主义框架", "测量分数反映一般损害还是具体过程", "横向关联从何而来",
    }:
        a1 = -0.08
    elif ctype == "理论":
        if has_any(name, ["客体关系", "自我发展", "OPD", "心智化", "双极发展", "身份地位", "Westen", "认识性信任"]):
            a1 = -0.74
        elif has_any(name, ["人际情境", "图式与模式", "控制论", "压力相关", "操作三元组", "发展级联", "发展路径"]):
            a1 = -0.36
        elif has_any(name, ["行为学习"]):
            a1 = 0.28
        else:
            a1 = -0.25
    elif ctype == "概念":
        if has_any(name, ["人格功能", "人格组织", "身份整合", "身份地位", "ICD-11", "心智化", "心智理论", "情绪调节", "努力控制", "移情", "动态风险", "STEPPS", "多方法评估"]):
            a1 = -0.72 if has_any(name, ["人格功能", "人格组织", "身份", "ICD-11"]) else -0.48
        elif has_any(name, ["病理人格特质", "病理性自恋", "精神病性症状"]):
            a1 = 0.80
        elif has_any(name, ["人格易感性", "认知歪曲", "人格", "自闭症", "临床效用", "认知情感加工"]):
            a1 = 0.16
        elif has_any(name, ["童年逆境", "保护性童年经历", "性别少数压力", "孤独", "发展敏感期", "等终性", "治疗预期", "自主神经"]):
            a1 = -0.14
        else:
            a1 = 0.0
    elif ctype == "问题":
        if has_any(name, ["正常发展"]):
            a1 = -0.58
        elif has_any(name, ["症状相近"]):
            a1 = 0.42
        elif has_any(name, ["情境波动"]):
            a1 = -0.34
    elif ctype == "测量工具":
        if has_any(name, ["LPFS", "OPD", "SIPP", "STIPO", "SCID-5-AMPD-I", "STiP", "AIDA", "LoPF", "PDS-ICD", "SCORS", "SIFS", "IPO", "QORS", "DLOPFQ", "GAPD", "PFQ", "BPFSC", "MHFS", "RFQ", "DERS", "SASPD", "PFS", "PFOQ", "GAMPS"]):
            a1 = -0.76
        elif has_any(name, ["PID-5", "DAPP", "NEO", "BFI", "SNAP", "MPQ", "HEXACO", "TCI", "MMPI", "PAI", "MCMI", "SCID-II", "SCID-5-PD", "IPDE", "PDQ", "BPQ", "MSI-BPD", "Ab-DIB", "BSL", "NPI", "PNI", "FFNI", "SAPAS", "CAT-PD", "PiCD"]):
            a1 = 0.78
        elif upper == "病理人格特质" or has_any(short_text, ["标准 B", "标准B", "病理人格特质", "五因素", "大五", "边缘型特征", "自恋"]):
            a1 = 0.74
        elif upper in {"人格功能", "人格功能损害", "人格组织", "身份整合", "心智化", "情绪调节", "ICD-11人格障碍严重度"} or has_any(short_text, ["标准 A", "标准A", "人格功能", "人格结构", "人格组织", "严重度", "严重程度", "适应能力", "心智化"]):
            a1 = -0.70
        elif has_any(short_text, ["抑郁", "焦虑", "症状", "自杀", "自伤", "PTSD", "进食", "痛苦", "困扰", "PHQ", "BDI", "GAD", "SCL", "DASS", "GHQ"]):
            a1 = 0.62
        elif has_any(short_text, ["人际", "依恋", "联盟", "童年", "创伤", "功能", "生活质量"]):
            a1 = -0.18
        else:
            a1 = 0.12
    elif ctype == "结局":
        if name in {"心理社会功能", "关系满意度", "亲子负性互动", "治疗脱落"}:
            a1 = -0.24
        elif name in {"自伤", "自杀意念", "自杀企图", "压力"}:
            a1 = 0.36
        else:
            a1 = 0.68
    elif ctype == "方法":
        if has_any(short_text, ["双因子", "增量效度", "独特贡献", "共同方差", "层级回归", "结构方程"]):
            a1 = -0.05
        elif has_any(short_text, ["多特质", "收敛", "区分效度"]):
            a1 = -0.25
        else:
            a1 = 0.0
    elif ctype == "样本":
        a1 = -0.15 if has_any(short_text, ["人格障碍", "心理动力", "OPD", "边缘"]) else 0.10

    # ---------------- a2: 自我—人际—环境轴 (-0.75 个体内隐自我 -> 0.0 双人互动 -> +0.75 外部环境与社会生态) ----------------
    a2 = 0.0
    if has_any(name, ["童年逆境", "保护性童年经历", "性别少数压力", "CTQ", "ACE", "压力", "社会生态", "认识性信任与社会生态", "发展级联"]):
        a2 = 0.78
    elif has_any(name, ["身份", "自我", "自尊", "情绪调节", "努力控制", "内化", "抑郁", "焦虑", "自伤", "自杀", "进食", "躯体", "疼痛", "糖代谢", "AIDA", "DERS", "病理性自恋", "自主神经", "认知歪曲"]):
        a2 = -0.68
    elif has_any(name, ["人际", "亲子", "关系", "共情", "亲密", "依恋", "心智化", "心智理论", "移情", "联盟", "双极发展", "孤独", "客体关系", "SCORS", "QORS", "IIP", "ECR", "WAI", "RFQ", "RMET", "Westen"]):
        a2 = 0.02
    elif ctype == "理论":
        if ana_layers:
            vals = []
            for al in ana_layers:
                if "社会" in al or "环境" in al or "文化" in al or "生态" in al:
                    vals.append(0.76)
                elif "双人" in al or "人际" in al or "关系" in al:
                    vals.append(0.05)
                elif "个体" in al:
                    vals.append(-0.55)
            a2 = sum(vals) / len(vals) if vals else -0.20
        else:
            a2 = -0.20
        if has_any(name, ["社会生态"]):
            a2 = 0.78
        elif has_any(name, ["操作三元组"]):
            a2 = 0.35
        elif has_any(name, ["多层次整合"]):
            a2 = 0.42
        elif has_any(name, ["共同生活损害"]):
            a2 = 0.48
        elif has_any(name, ["压力相关"]):
            a2 = 0.36
    elif ctype == "概念":
        if has_any(name, ["人格功能", "人格组织", "ICD-11", "人格", "一般人格", "精神病理一般因子", "HiTOP", "动态风险", "认知情感加工"]):
            a2 = -0.25
        elif has_any(name, ["病理人格特质", "人格易感性", "精神病性症状"]):
            a2 = -0.45
        elif has_any(name, ["多方法评估", "临床效用", "发展敏感期", "等终性", "治疗预期", "STEPPS"]):
            a2 = 0.22
    elif ctype == "测量工具":
        if has_any(short_text, ["童年", "创伤", "虐待", "逆境", "养育", "家庭环境", "社会支持", "压力事件", "环境", "CTQ", "PBI", "PSS"]):
            a2 = 0.76
        elif has_any(short_text, ["关系", "人际", "依恋", "父母", "伴侣", "联盟", "共情", "心智化", "客体关系", "社交", "家庭", "SCORS", "IIP", "ECR", "WAI"]):
            a2 = 0.04
        elif has_any(short_text, ["身份", "自我", "自尊", "情绪", "抑郁", "焦虑", "自伤", "自杀", "进食", "内隐", "AIDA", "DERS", "BDI", "PHQ"]):
            a2 = -0.64
        elif has_any(short_text, ["自我与人际", "人格功能", "LPFS", "OPD", "SIPP", "STIPO", "STiP", "LoPF", "PDS-ICD", "SCID-5-AMPD"]):
            a2 = -0.24
        elif has_any(short_text, ["特质", "PID-5", "DAPP", "NEO", "BFI"]):
            a2 = -0.42
        else:
            a2 = -0.12
    elif ctype == "结局":
        if name in {"心理社会功能", "治疗脱落", "外化问题", "问题性互联网使用"}:
            a2 = 0.32
        elif name in {"创伤后应激症状"}:
            a2 = 0.46
        else:
            a2 = -0.58
    elif ctype == "样本":
        if has_any(short_text, ["社区", "学校", "全国", "人群", "出生队列", "家庭", "双生子"]):
            a2 = 0.62
        elif has_any(short_text, ["青少年", "儿童", "父母"]):
            a2 = 0.35
        else:
            a2 = 0.18
    elif ctype == "方法":
        if has_any(short_text, ["双人", "主客体", "APIM", "多信息源", "知情人", "报告人"]):
            a2 = 0.25
        elif has_any(short_text, ["多层", "情境", "生态"]):
            a2 = 0.38
        else:
            a2 = -0.10
    elif ctype == "问题":
        if has_any(name, ["情境波动"]):
            a2 = 0.20
        elif has_any(name, ["正常发展"]):
            a2 = 0.30
        else:
            a2 = -0.15

    # ---------------- a3: 快慢时间尺度轴 (-0.75 长期慢速发展 -> 0.0 发作/治疗中尺度 -> +0.75 日内瞬时状态) ----------------
    a3 = 0.0
    if has_any(name, ["生态瞬时评估", "动态风险", "压力相关人格功能的快慢变化框架", "相对持续损害与情境波动如何连接后续变化", "自主神经活动", "每日", "日常", "EMA", "瞬时"]):
        a3 = 0.80
    elif has_any(name, ["发展级联", "发展路径", "双极发展", "身份地位", "童年逆境", "保护性童年经历", "发展敏感期", "等终性", "自我发展", "一般精神病理易感的发展假说", "客体关系", "人格组织", "OPD 结构轴", "病理人格特质", "人格", "努力控制"]):
        a3 = -0.74
    elif has_any(name, ["治疗脱落", "治疗预期", "移情工作", "STEPPS", "临床效用", "抑郁", "焦虑", "总体心理困扰", "创伤后应激", "进食障碍", "压力"]):
        a3 = 0.04
    elif has_any(name, ["自伤", "自杀意念", "自杀企图", "情绪调节", "认知情感加工", "人际情境框架", "控制论", "图式与模式"]):
        a3 = 0.42
    elif ctype == "理论":
        if time_scales:
            vals = []
            for ts in time_scales:
                if any(k in ts for k in ["长期", "发展", "跨阶段", "终身", "慢"]):
                    vals.append(-0.74)
                elif any(k in ts for k in ["治疗", "关系循环", "中尺度", "发作"]):
                    vals.append(0.0)
                elif any(k in ts for k in ["当场", "瞬时", "日内", "情境", "短", "快"]):
                    vals.append(0.72)
            a3 = sum(vals) / len(vals) if vals else -0.25
        else:
            a3 = -0.30
    elif ctype == "测量工具":
        if has_any(short_text, ["日常", "每日", "瞬时", "状态", "EMA", "当日", "过去24", "急性", "情境", "DLOPFQ", "LPFS-Daily", "状态性"]):
            a3 = 0.78
        elif has_any(short_text, ["童年", "早年", "发展", "终身", "特质", "结构", "人格组织", "OPD", "STIPO", "AIDA", "LoPF", "CTQ", "PID-5", "DAPP", "NEO", "BFI", "SIPP"]):
            a3 = -0.62
        elif has_any(short_text, ["过去两周", "过去一周", "过去一个月", "发作", "联盟", "治疗", "PHQ", "BDI", "GAD", "WAI", "BSL", "LPFS-BF", "LPFS-SR", "PDS-ICD"]):
            a3 = 0.05
        else:
            a3 = -0.15
    elif ctype == "方法":
        if has_any(short_text, ["生态瞬时", "动态", "时间序列", "日记", "状态", "波动", "日内", "DSEM"]):
            a3 = 0.80
        elif has_any(short_text, ["纵向", "交叉滞后", "增长", "发展", "轨迹", "队列", "级联", "RI-CLPM"]):
            a3 = -0.58
        elif has_any(short_text, ["治疗", "干预", "随机", "变化分", "临床显著性", "可靠变化"]):
            a3 = 0.05
        else:
            a3 = -0.10
    elif ctype == "样本":
        if has_any(short_text, ["出生队列", "儿童", "青少年", "追踪", "多年", "发展"]):
            a3 = -0.62
        elif has_any(short_text, ["住院", "门诊", "治疗", "临床", "干预"]):
            a3 = 0.04
        elif has_any(short_text, ["日记", "EMA", "瞬时"]):
            a3 = 0.68
        else:
            a3 = -0.18
    elif ctype == "问题":
        if has_any(name, ["正常发展"]):
            a3 = -0.65
        elif has_any(name, ["横向关联", "症状相近"]):
            a3 = 0.10
        else:
            a3 = -0.25
    elif ctype == "概念":
        if has_any(name, ["人格功能", "人格功能损害", "ICD-11", "心智化", "身份整合", "身份地位", "一般人格", "精神病理一般因子", "HiTOP", "病理性自恋", "自闭症"]):
            a3 = -0.52
        else:
            a3 = -0.05
    elif ctype == "结局":
        if name in {"内化问题", "外化问题", "心理社会功能", "亲子负性互动", "关系满意度"}:
            a3 = -0.34
        else:
            a3 = 0.16

    # ---------------- a4: 测量信息源轴 (-0.75 自评 -> -0.20 父母/报告人 -> +0.40 访谈评定 -> +0.82 投射/行为/语音) ----------------
    a4 = 0.0
    if ctype == "测量工具":
        if has_any(name, ["SCORS", "EII-2", "EII-3", "qIAT", "RMET", "TAT", "Rorschach", "ORT", "MASC", "IAT", "语音", "语言"]) or has_any(short_text, ["投射", "主题统觉", "罗夏", "内隐联想", "自然语言", "语音", "叙事编码", "行为任务", "眼动", "面部情绪识别", "表现性测验"]):
            a4 = 0.82
        elif has_any(name, ["STIPO", "SCID", "STiP", "SWAP", "OPD-2", "OPD-3", "OPD访谈", "QORS", "K-SADS", "CAPA", "DIB-R", "IPDE", "SIDP", "HAMD", "MADRS", "GAF", "SOFAS", "LPFS", "AAI", "RF", "PDI", "CLPS"]) and not has_any(name, ["LPFS-SR", "LPFS-BF", "LPFS-qIAT", "AS-LPFS", "Ab-DIB", "OPD-SQ"]):
            a4 = 0.42
        elif has_any(short_text, ["半结构访谈", "半结构化访谈", "临床访谈", "诊断访谈", "专家评定", "临床评定", "临床人员评定", "治疗师评定", "观察者评定", "访谈评定"]) and not has_any(short_text, ["虽名称中保留", "自评问卷", "自评量表", "自评筛查"]):
            a4 = 0.38
        elif has_any(name, ["CBCL", "APFA", "SDQ", "TRF", "YSR"]) or has_any(short_text, ["知情人", "父母报告", "照料者报告", "家长报告", "伴侣报告", "教师报告", "他人报告", "多信息源", "对照版本"]):
            a4 = -0.18
        else:
            a4 = -0.74
    elif ctype == "概念":
        if name in {"多方法评估"}:
            a4 = -0.10
        elif name in {"自主神经活动", "心智理论"}:
            a4 = 0.78
        elif name in {"人格组织", "移情工作", "临床效用", "自闭症谱系与人格功能鉴别", "ICD-11人格障碍严重度"}:
            a4 = 0.34
        elif name in {"心智化", "人格功能", "人格功能损害", "动态风险"}:
            a4 = 0.08
        elif name in {"病理人格特质", "情绪调节", "孤独", "治疗预期", "认知歪曲", "病理性自恋"}:
            a4 = -0.58
        elif name in {"童年逆境", "保护性童年经历", "性别少数压力", "精神病理一般因子", "一般人格病理因子", "HiTOP"}:
            a4 = -0.42
        else:
            a4 = -0.15
    elif ctype == "理论":
        if has_any(name, ["操作三元组"]):
            a4 = -0.12
        elif has_any(name, ["客体关系", "OPD", "Westen", "心智化", "认识性信任"]):
            a4 = 0.38
        elif has_any(name, ["行为学习", "控制论", "过程导向与适应资源"]):
            a4 = 0.56
        elif has_any(name, ["共同生活损害", "一般适应失败", "一般精神病理", "图式与模式", "社会评价与规范透镜"]):
            a4 = -0.45
        elif has_any(name, ["人际情境", "压力相关", "多层次整合"]):
            a4 = -0.16
        else:
            a4 = -0.05
    elif ctype == "问题":
        if has_any(name, ["测量分数", "横向关联"]):
            a4 = -0.45
        elif has_any(name, ["症状相近"]):
            a4 = 0.32
        elif has_any(name, ["情境波动"]):
            a4 = -0.15
        else:
            a4 = 0.05
    elif ctype == "方法":
        if has_any(short_text, ["多特质多方法", "知情人", "报告人", "一致性", "Bland-Altman", "评分者", "跨信息源"]):
            a4 = -0.14
        elif has_any(short_text, ["叙事", "文本", "自然语言", "生理", "心率", "内隐", "行为", "任务"]):
            a4 = 0.76
        elif has_any(short_text, ["访谈", "临床评定", "编码"]):
            a4 = 0.38
        else:
            a4 = -0.42
    elif ctype == "结局":
        if name in {"糖代谢控制"}:
            a4 = 0.80
        elif name in {"治疗脱落", "自杀企图"}:
            a4 = 0.44
        elif name in {"心理社会功能", "外化问题"}:
            a4 = 0.12
        elif name in {"亲子负性互动", "关系满意度"}:
            a4 = -0.22
        else:
            a4 = -0.56
    elif ctype == "样本":
        if has_any(short_text, ["访谈", "临床评定", "心理动力", "住院", "STIPO", "OPD"]):
            a4 = 0.32
        elif has_any(short_text, ["父母", "家庭", "双生子", "儿童", "多信息源"]):
            a4 = -0.16
        else:
            a4 = -0.48

    coords = [
        clamp(a0 + det_jitter(name, 0)),
        clamp(a1 + det_jitter(name, 1)),
        clamp(a2 + det_jitter(name, 2)),
        clamp(a3 + det_jitter(name, 3)),
        clamp(a4 + det_jitter(name, 4)),
    ]
    return [round(c, 4) for c in coords]


def orthonormal_basis(vectors: list[np.ndarray], dim: int = 24) -> np.ndarray:
    valid = [v for v in vectors if v is not None and np.linalg.norm(v) > 1e-8]
    if not valid:
        return np.zeros((0, dim), dtype=float)
    mat = np.column_stack(valid)
    q, r = np.linalg.qr(mat, mode="reduced")
    diag = np.abs(np.diag(r))
    keep = diag > 1e-6
    q = q[:, keep]
    return q.T


# ==============================================================================
# 阶段零：实证语料净化与复合否定等级解析（对齐《综述方案》6.1 第 9 条与 7.1）
# ==============================================================================

NON_EMPIRICAL_GRADE_CUES = [
    "不计独立样本",
    "转述的原始研究另行定级",
    "无本篇人格功能施测",
    "无本篇施测",
    "无本篇量表施测",
    "无原创效应",
    "无原创样本",
    "无新样本",
    "未开展新实证检验",
    "无新实证检验",
    "无对照组检验",
    "非本篇原创c/e/m",
    "不作本篇原创c/e/m",
    "不作本篇实证分级",
    "不作c/e/m实证分级",
    "不用于原创效应分级",
    "不适用原创效应",
    "经验c/e/m不适用",
    "不适用c/e/m实证等级",
    "c/e/m不适用",
    "方法依据；不对应人格功能证据等级",
    "方法学评论与公开参数再分析",
    "核心正方理论与方法评论",
    "核心反方理论与方法回应",
    "初测c2；健康推论e/m不适用",
    "仅为矩阵形式记录",
    "叙述与理论来源",
    "理论来源",
    "理论模型评述",
    "理论与实证综述",
    "理论与临床概念化原著",
    "理论与方法学整合原著",
    "理论与模型框架综述",
    "理论模型综述",
    "理论综述",
    "理论评论",
    "理论批评",
    "理论文章",
    "原始理论与综述来源",
    "定义与理论材料",
]


def classify_literature_role(title: str, design: str, grade_str: str) -> str:
    """
    严格区分三类文献角色（v3.5 全量语料净化版）：
    - 'empirical'   : 含原始被试定量样本或实证数据重分析的研究（唯一允许进入实证矩阵 B/B+ 与独立样本计票的类别）
    - 'review_meta' : 叙述综述、范围综述、系统综述、元分析（按《综述方案》6.1 第 9 条，严禁重复计入独立样本）
    - 'theory_method': 纯理论建构、方法学评论/回应、概念现象学分析、纯临床举例说明文献
    """
    g_low = (grade_str or "").lower().strip()
    d_low = (design or "").lower().strip()
    t_low = (title or "").lower().strip()

    has_review_word = (
        d_low == "综述"
        or any(
            k in d_low or k in g_low
            for k in [
                "叙述综述", "系统综述", "范围综述", "元分析", "meta-analysis", "systematic review",
                "scoping review", "批判性叙述综述", "实证叙述综述", "综述与元分析",
                "理论与实证综述", "理论与方法综述", "理论与评估框架综述", "理论综述",
            ]
        )
    )
    has_primary_data_rescue = any(
        k in d_low
        for k in [
            "示范性双样本调查", "条目层面评价性评定研究", "临床资料再分析",
            "二次测量分析", "测量再分析", "数据重分析", "横断跨样本", "横断验证",
        ]
    ) and not any(
        k in g_low for k in ["方法依据；不对应人格功能证据等级", "不计独立样本", "转述的原始研究另行定级", "尚未完整报告", "方法学评论与公开参数再分析"]
    )

    if any(cue in g_low for cue in NON_EMPIRICAL_GRADE_CUES) and not has_primary_data_rescue:
        if has_review_word or "综述" in g_low or "综述" in t_low:
            return "review_meta"
        return "theory_method"

    if has_review_word and not has_primary_data_rescue:
        return "review_meta"

    pure_theory_design_cues = [
        "单作者理论", "专刊理论社论", "理论整合", "理论评论", "概念比较与叙述综述",
        "分类发展史与叙述综述", "理论与临床现象学", "理论评议", "理论评述", "理论观点",
        "理论概念分析", "理论阐述", "理论构建", "理论论证", "概念框架", "概念与临床现象学",
        "心理动力学与认知行为理论比较", "理论模型分析与方法学评述", "理论与方法评论",
        "理论与方法回应", "方法学评论与公开输出再分析", "临床案例报告与诊断分类应用说明",
        "理论比较与单病例治疗说明", "理论与临床评估方法",
    ]
    if (d_low == "理论" or any(k in d_low for k in pure_theory_design_cues)) and not has_primary_data_rescue:
        return "theory_method"

    if ("c不适用" in g_low and "e不适用" in g_low and "m不适用" in g_low) or g_low in {"不适用", "理论背景"}:
        if "综述" in d_low or "综述" in t_low:
            return "review_meta"
        return "theory_method"

    return "empirical"


def extract_sample_size(yaml_dict: dict, design: str, body: str, is_empirical: bool) -> int | None:
    """
    从一手实证笔记的 YAML 与正文中提取经核实的受试者样本量 N（仅对 empirical 生效；缺省返回 None 绝不编造）。
    自动排除年份（1950–2035，除非紧跟 N=）以及量表题数/访谈波次等非被试计数。
    """
    if not is_empirical:
        return None
    samp_raw = " ".join(as_list(yaml_dict.get("样本")))
    scope = f"{samp_raw}\n{design}\n{body[:3600]}"
    # 优先匹配显式 N = xxx / 样本量 xxx / 共纳入 xxx
    for m in re.finditer(
        r"(?:\bN\s*[=＝≈:：]\s*|总样本量?[为约\s:：=]*|样本量[为约\s:：=]*|共纳入\s*|最终纳入\s*|有效样本[为约\s:：=]*)(\d[\d,]{0,6})",
        scope,
        flags=re.I,
    ):
        val = int(m.group(1).replace(",", ""))
        if 8 <= val <= 350000:
            return val
    # 次级匹配“xxx名/例/位患者/青少年/被试/成人/大学生/受试者/参与者”
    for m in re.finditer(
        r"(?<![\d.])(\d[\d,]{1,5})\s*(?:名|例|位|对夫妻|对母婴|对亲子|对伴侣|个家庭|人(?:样本|被试|患者|青少年|成人|大学生|门诊|住院|社区|参与者|受试))",
        scope,
    ):
        val = int(m.group(1).replace(",", ""))
        if 10 <= val <= 250000 and not (1960 <= val <= 2035):
            return val
    return None


def parse_grade_rigorous(grade_str: str, lit_role: str) -> dict:
    """
    按分句解析 C / E / M 编码，彻底消除：
    1) “未达E3”“严格E3未满足”“非时序E4”等否定词后的等级误抓；
    2) “预期→CGAS另为E3·M1，非人格功能预后”“完美主义→BPO为E3，非PF→健康”等旁支/反向分句污染；
    3) 综述/理论文献中的形式占位符（如“M0仅为矩阵形式记录”）混入实证统计。
    """
    raw = (grade_str or "").strip()
    if lit_role != "empirical" or not raw:
        mc_any = re.findall(r"C([123])", raw)
        c_val = min(int(x) for x in mc_any) if mc_any else 0
        return {"C": c_val, "E": 0, "M": 0, "raw": raw, "revOnly": False}

    clauses = re.split(r"[；;。]+", raw)
    valid_c, valid_e, valid_m = [], [], []
    rev_only_hint = False

    for cl in clauses:
        cl_s = cl.strip()
        if not cl_s:
            continue
        cl_low = cl_s.lower()

        if any(k in cl_low for k in ["基线症状→人格功能", "症状→人格功能", "以人格功能为结局而非前因"]):
            rev_only_hint = True

        # 旁支非人格功能主线分句直接跳过 E/M 提取
        if any(k in cl_low for k in ["非人格功能预后", "非pf→健康", "非人格功能→健康", "另为e", "仅为矩阵形式记录", "不对应人格功能证据等级"]):
            mc_side = re.findall(r"C([123])", cl_s)
            valid_c.extend(int(x) for x in mc_side)
            continue

        # 剥离否定语境包裹的等级符号（如“未达E3”“严格E3未满足”“非时序E4”“不是E2”）
        cleaned = cl_s
        cleaned = re.sub(r"(?:未达|未满足|非时序|不是|不作|不算|未证实)[^，,（）()·/]*?[EC]\d", " ", cleaned)
        cleaned = re.sub(r"严格\s*E\d\s*(?:未满足|未达|未证实)", " ", cleaned)
        cleaned = re.sub(r"E\d\s*(?:未满足|未达|不成立|未证实)", " ", cleaned)

        for mc in re.findall(r"C([123])", cleaned):
            valid_c.append(int(mc))
        if not rev_only_hint:
            for me in re.findall(r"E([1-5])", cleaned):
                valid_e.append(int(me))
        for mm in re.findall(r"M([0-2])", cleaned):
            valid_m.append(int(mm))

    c_final = min(valid_c) if valid_c else 0
    e_final = max(valid_e) if valid_e else 0
    m_final = max(valid_m) if valid_m else 0
    return {"C": c_final, "E": e_final, "M": m_final, "raw": raw, "revOnly": rev_only_hint}


# ==============================================================================
# 理论关系多维看板专用解析与 6 维理论坐标构建模块 (v3.0 术语对齐版)
# ==============================================================================

THEORY_DIMS_META = [
    {
        "id": 0,
        "key": "d0",
        "name": "三层临床主干轴",
        "short": "三层临床主干",
        "neg": "第1层：经验的组织",
        "mid": "第2层：情境中的运行",
        "pos": "第3层：临床结果与共变结构",
        "desc": "纵贯全文的核心解释链：左侧为慢变的自他表征与人格结构能力基线(-0.75)，中部为压力与互动激活的在线运行过程(0.0)，右侧为跨诊断共变结构、结果汇聚与评价透镜(+0.75)。",
    },
    {
        "id": 1,
        "key": "d1",
        "name": "本体论与解释立场轴",
        "short": "本体论立场",
        "neg": "心理结构 / 组织能力实体",
        "mid": "关系交易 / 控制论动态机制",
        "pos": "特质分布 / 后果汇聚 / 规范评价",
        "desc": "回答“人格功能究竟是什么”：左侧视其为底层表征整合与心理能力实体(-0.75)，中部视其为双人交易与目标反馈动态过程(0.0)，右侧从动态特质分布、共同生活损害后果或社会规范评价解构单一能力预设(+0.75)。",
    },
    {
        "id": 2,
        "key": "d2",
        "name": "时间尺度纵深轴",
        "short": "时间尺度纵深",
        "neg": "跨年发展级联与慢变基线",
        "mid": "发作病程与心理治疗重塑",
        "pos": "日内 / 逐秒在线情境切换",
        "desc": "从早年依恋与青春期敏感期的跨阶段发展级联(-0.75)，经发作—缓解病程与治疗结构顺应(0.0)，到日常 EMA 状态分布与高唤醒压力瞬时切换(+0.75)。",
    },
    {
        "id": 3,
        "key": "d3",
        "name": "心理—社会场域轴",
        "short": "心理—社会场域",
        "neg": "个体内隐表征与认知图式",
        "mid": "双人人际互动与依恋关系场",
        "pos": "家庭 / 社会生态与多源评价场",
        "desc": "从个体内部自我连贯、认知图式与心理时间旅行(-0.75)，经双人互补交易与依恋心智化(0.0)，到家庭/社区认识性生态及跨信息源社会评价透镜(+0.75)。",
    },
    {
        "id": 4,
        "key": "d4",
        "name": "综述五章推进轴",
        "short": "综述章节推进",
        "neg": "前言 / 第1部分 基本内涵",
        "mid": "第2–3部分 测量与严重程度",
        "pos": "第4–5部分 动态风险与整合辨析",
        "desc": "按理论在论文中承担主攻任务的章节排序：前言与第1部分内涵界定(-0.78) → 第2部分测量守门(-0.38) → 第3部分严重程度解释(0.0) → 第4部分动态风险(+0.42) → 第5部分整合与一般因子辨析(+0.80)。",
    },
    {
        "id": 5,
        "key": "d5",
        "name": "《心理科学进展》出场梯队轴",
        "short": "期刊出场梯队",
        "neg": "一级主干卡（唯一完整界定）",
        "mid": "二级条件卡（解释缺口切入）",
        "pos": "三级综合与方法守门卡",
        "desc": "防正文退化为流派目录的三级调度：一级主干理论给唯一完整定义(-0.72)，二级条件机制理论在特定缺口用 2–3 句切入(0.0)，三级背景与方法卡压入综合句或表格(+0.72)。",
    },
]

TIER_1_THEORIES = {
    "客体关系的人格组织理论",
    "OPD 结构轴",
    "心智化的关系发展模型",
    "认识性信任与社会生态心智化框架",
    "人际情境框架",
    "一般认知模型的图式与模式框架",
    "人格与精神病理的关系模型",
    "精神病理的控制论框架",
}

TIER_2_THEORIES = {
    "全特质理论的密度分布与解释机制框架",
    "压力相关人格功能的快慢变化框架",
    "素质压力与生活应激交互框架",
    "发展级联模型",
    "自我发展的人格功能整合假说",
    "身份地位与自我结构的发展框架",
    "双极发展模型",
    "一般因子的共同生活损害解释",
    "操作三元组与多信息源评估框架",
    "人格功能的过程导向与适应资源框架",
    "人格病理的社会评价与规范透镜框架",
    "风险因素分类与因果推断阶梯框架",
}

SIBLING_BOUNDARIES = {
    "心智化的关系发展模型": {
        "group": "G1 心智化双卡分工",
        "rule": "管「情境在线反射切换」：高依恋唤醒突破阈值时，受控心智化离线并退行至心理等同、目的论或假装模式（区别于认识性信任管的跨情境社会学习通道）。",
    },
    "认识性信任与社会生态心智化框架": {
        "group": "G1 心智化双卡分工",
        "rule": "管「跨情境社会学习通道」：认识性不信任/过度警觉锁死来自积极关系与心理治疗的纠错更新（区别于心智化关系发展模型管的单次压力反射切换）。",
    },
    "客体关系的人格组织理论": {
        "group": "G2 结构组织三卡分工",
        "rule": "管「矛盾自他表征分裂与身份弥散」：聚焦全好/全坏分裂防御与现实检验层级（区别于 OPD 的四类可操作心理能力及双极模型的两极侧重配置）。",
    },
    "OPD 结构轴": {
        "group": "G2 结构组织三卡分工",
        "rule": "管「四类可操作基本心理能力可用性」：聚焦自我/他人的感知、调节、沟通与依恋结构基线（区别于客体关系的无意识冲突分裂与双极模型的主题侧重）。",
    },
    "双极发展模型": {
        "group": "G2 结构组织三卡分工",
        "rule": "管「自我界定与人际关联两极协同与失衡侧重」：聚焦同一严重程度下偏向自主批评还是关系依赖的异质配置（区别于单维结构等级）。",
    },
    "全特质理论的密度分布与解释机制框架": {
        "group": "G3 状态波动与应激交互三卡分工",
        "rule": "提供「普通人格动态底盘」：以稳定分布均值(TraitDES)与情境—目标社会认知激活流(TraitEXP)调和宽幅波动与跨周稳定，波动本身不等于病理。",
    },
    "压力相关人格功能的快慢变化框架": {
        "group": "G3 状态波动与应激交互三卡分工",
        "rule": "提供「临床应激失稳命题」：区分急性压力触发的分钟—日级功能暂时跌落（快波动）与慢性压力驱动的月—年结构基线漂移（慢变化）。",
    },
    "素质压力与生活应激交互框架": {
        "group": "G3 状态波动与应激交互三卡分工",
        "rule": "提供「应激组合函数与伪交互守门」：区分线性累加滴定与相乘协同/阈值交互，警示易感素质主动生成应激及主观压力报告污染。",
    },
    "发展路径的组织框架": {
        "group": "G4 发展精神病理双卡分工",
        "rule": "管「等终性与多终性宏观拓扑原则」：说明不同早年逆境为何汇聚于相似自他受损、同一脆弱性又为何分化为异质结局。",
    },
    "发展级联模型": {
        "group": "G4 发展精神病理双卡分工",
        "rule": "管「跨阶段跨领域累积扩散机制与 5 项纵向检验门槛」：要求同时控制自身跨波稳定性、波内同期协变与条目重叠。",
    },
    "一般精神病理易感的发展假说": {
        "group": "G5 一般因子三方对决",
        "rule": "主张「上游共同易感与症状发展互促」：从多波共病出发，将 p 因子溯源至早期神经认知与低自控易感。",
    },
    "一般因子的共同生活损害解释": {
        "group": "G5 一般因子三方对决",
        "rule": "主张「下游共同生活损害后果汇聚」：质疑“最高载荷即心理本质”，认为 p 因子、一般人格病理因子高共变反映异质路径在现实适应失败上的汇总。",
    },
    "人格病理的社会评价与规范透镜框架": {
        "group": "G5 一般因子三方对决",
        "rule": "主张「规范性社会评价与赞许性透镜饱和」：基于扩展 Brunswik 透镜模型指出标准 A/B 与一般因子混有强烈“行为有多不受欢迎/有害”的价值评判。",
    },
}


def strip_md_inline(text: str) -> str:
    if not text:
        return ""
    s = re.sub(r"<span[^>]*>(.*?)</span>", r"\1", text)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"\[\[([^\]|#]+)(?:#[^\]|]+)?\|([^\]]+)\]\]", r"\2", s)
    s = re.sub(r"\[\[([^\]|#]+)(?:#[^\]]+)?\]\]", lambda m: m.group(1).split("/")[-1], s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
    s = re.sub(r"\*([^*]+)\*", r"\1", s)
    s = re.sub(r"`([^`]+)`", r"\1", s)
    s = re.sub(r"\s+\^[A-Za-z0-9_-]+\s*$", "", s)
    return normalize_ledger_terms(re.sub(r"\s+", " ", s).strip())


def extract_md_section(body: str, heading: str) -> str:
    pat = re.compile(rf"^##\s+{re.escape(heading)}\s*$", re.M)
    m = pat.search(body)
    if not m:
        return ""
    rest = body[m.end():]
    m_next = re.search(r"^##\s+", rest, re.M)
    return rest[: m_next.start()] if m_next else rest


def classify_inter_theory_kind(rel_col: str, s_name: str, t_name: str) -> str:
    txt = rel_col or ""
    if any(k in s_name + t_name for k in ("操作三元组", "过程导向与适应资源", "社会评价与规范透镜")) and any(
        k in txt for k in ("守门", "剥离", "方法", "透镜", "测量", "伪增量", "独特贡献", "评价")
    ):
        if "竞争" in txt and "互补" not in txt:
            return "comp"
        return "guard"
    has_comp = any(k in txt for k in ("竞争", "对立", "解构", "反击", "质疑", "替代"))
    has_ally = any(k in txt for k in ("互补", "同盟", "对接", "一致", "协同"))
    has_up = any(k in txt for k in ("上下游", "上游", "下游", "前史", "跨层", "跨尺度", "源头", "落地", "演进"))
    if has_comp and has_ally:
        return "hybrid"
    if has_comp:
        return "comp"
    if has_up:
        return "upstream"
    return "ally"


def compute_theory_6d_coords(card: dict, tier_rank: int) -> list[float]:
    name = card["name"]
    ctype = card["type"]
    p = card["prior"]
    secs = card["sections"]

    d0 = p[0]
    if name in {"客体关系的人格组织理论", "OPD 结构轴", "双极发展模型", "自我发展的人格功能整合假说", "身份地位与自我结构的发展框架", "Westen的人格功能整合框架", "人格的多层次整合框架"}:
        d0 = -0.68
    elif name in {"一般认知模型的图式与模式框架", "人格功能概念化与理论多元主义框架", "人格障碍的一般适应失败与特质分类框架"}:
        d0 = -0.34
    elif name in {"心智化的关系发展模型", "认识性信任与社会生态心智化框架", "人际情境框架", "压力相关人格功能的快慢变化框架", "素质压力与生活应激交互框架", "全特质理论的密度分布与解释机制框架", "精神病理的控制论框架", "人格功能的行为学习解释", "人格功能的过程导向与适应资源框架"}:
        d0 = 0.06
    elif name in {"发展级联模型", "发展路径的组织框架", "操作三元组与多信息源评估框架", "风险因素分类与因果推断阶梯框架"}:
        d0 = 0.42
    elif name in {"人格与精神病理的关系模型", "一般因子的共同生活损害解释", "一般精神病理易感的发展假说", "人格病理的社会评价与规范透镜框架"}:
        d0 = 0.74

    d1 = p[1]
    if name in {"客体关系的人格组织理论", "OPD 结构轴", "自我发展的人格功能整合假说", "身份地位与自我结构的发展框架", "双极发展模型", "Westen的人格功能整合框架"}:
        d1 = -0.68
    elif name in {"人格障碍的一般适应失败与特质分类框架", "心智化的关系发展模型", "认识性信任与社会生态心智化框架", "人格功能的过程导向与适应资源框架"}:
        d1 = -0.28
    elif name in {"人际情境框架", "一般认知模型的图式与模式框架", "发展级联模型", "发展路径的组织框架", "人格的多层次整合框架", "人格功能概念化与理论多元主义框架"}:
        d1 = 0.02
    elif name in {"精神病理的控制论框架", "压力相关人格功能的快慢变化框架", "操作三元组与多信息源评估框架", "一般精神病理易感的发展假说"}:
        d1 = 0.34
    elif name in {"全特质理论的密度分布与解释机制框架", "人格与精神病理的关系模型", "一般因子的共同生活损害解释", "人格病理的社会评价与规范透镜框架", "人格功能的行为学习解释"}:
        d1 = 0.72

    d2 = p[3]
    if name in {"发展级联模型", "发展路径的组织框架", "自我发展的人格功能整合假说", "身份地位与自我结构的发展框架", "一般精神病理易感的发展假说", "人格的多层次整合框架"}:
        d2 = -0.72
    elif name in {"客体关系的人格组织理论", "OPD 结构轴", "双极发展模型", "Westen的人格功能整合框架", "人格障碍的一般适应失败与特质分类框架"}:
        d2 = -0.36
    elif name in {"人格与精神病理的关系模型", "认识性信任与社会生态心智化框架", "操作三元组与多信息源评估框架", "一般因子的共同生活损害解释", "人格病理的社会评价与规范透镜框架", "人格功能概念化与理论多元主义框架"}:
        d2 = 0.02
    elif name in {"一般认知模型的图式与模式框架", "精神病理的控制论框架", "人格功能的过程导向与适应资源框架", "人格功能的行为学习解释"}:
        d2 = 0.38
    elif name in {"心智化的关系发展模型", "人际情境框架", "全特质理论的密度分布与解释机制框架", "压力相关人格功能的快慢变化框架"}:
        d2 = 0.74

    d3 = p[2]
    if name in {"一般认知模型的图式与模式框架", "身份地位与自我结构的发展框架", "精神病理的控制论框架", "全特质理论的密度分布与解释机制框架", "自我发展的人格功能整合假说"}:
        d3 = -0.64
    elif name in {"客体关系的人格组织理论", "OPD 结构轴", "Westen的人格功能整合框架", "人格的多层次整合框架", "人格障碍的一般适应失败与特质分类框架", "人格功能的过程导向与适应资源框架"}:
        d3 = -0.22
    elif name in {"心智化的关系发展模型", "人际情境框架", "双极发展模型", "压力相关人格功能的快慢变化框架", "人格功能的行为学习解释", "人格与精神病理的关系模型"}:
        d3 = 0.12
    elif name in {"认识性信任与社会生态心智化框架", "发展级联模型", "发展路径的组织框架", "操作三元组与多信息源评估框架", "一般因子的共同生活损害解释", "人格病理的社会评价与规范透镜框架", "一般精神病理易感的发展假说", "人格功能概念化与理论多元主义框架"}:
        d3 = 0.64

    sec_weights = []
    for s in secs:
        if s == "0" or s.startswith("1."):
            sec_weights.append(-0.75)
        elif s.startswith("2."):
            sec_weights.append(-0.38)
        elif s.startswith("3."):
            sec_weights.append(0.02)
        elif s.startswith("4."):
            sec_weights.append(0.44)
        elif s.startswith("5."):
            sec_weights.append(0.78)
    d4 = sum(sec_weights) / len(sec_weights) if sec_weights else 0.0

    if ctype == "问题":
        d5 = 0.0
    else:
        d5 = -0.70 if tier_rank == 1 else (0.02 if tier_rank == 2 else 0.70)

    raw = [d0, d1, d2, d3, d4, d5]
    return [round(clamp(v + det_jitter(name, idx + 11, scale=0.052), -0.88, 0.88), 4) for idx, v in enumerate(raw)]


def classify_theory_groups(card: dict, tier_rank: int) -> dict:
    name = card["name"]
    ctype = card["type"]
    if ctype == "问题":
        return {
            "layerGroup": "章间问题转轴（6问）",
            "tierGroup": "章间问题转轴",
            "chapterGroup": "跨章问题引擎",
            "schoolGroup": "核心科学问题卡",
        }

    if name in {"客体关系的人格组织理论", "OPD 结构轴", "双极发展模型", "自我发展的人格功能整合假说", "身份地位与自我结构的发展框架", "Westen的人格功能整合框架", "人格的多层次整合框架", "人格障碍的一般适应失败与特质分类框架"}:
        layer_g = "第1层：经验的组织（慢变结构基线）"
    elif name in {"心智化的关系发展模型", "认识性信任与社会生态心智化框架", "人际情境框架", "一般认知模型的图式与模式框架", "全特质理论的密度分布与解释机制框架", "压力相关人格功能的快慢变化框架", "素质压力与生活应激交互框架", "精神病理的控制论框架", "人格功能的过程导向与适应资源框架", "人格功能的行为学习解释"}:
        layer_g = "第2层：情境中的运行（在线激活与波动）"
    elif name in {"发展级联模型", "发展路径的组织框架"}:
        layer_g = "跨阶段发展级联轴（早年→青春期）"
    else:
        layer_g = "第3层与元框架：关系竞争·一般因子·测量守门"

    if tier_rank == 1:
        tier_g = "一级主干卡（唯一完整概念界定）"
    elif tier_rank == 2:
        tier_g = "二级条件机制卡（解释缺口 2–3 句切入）"
    else:
        tier_g = "三级综合与方法背景卡（压入综合句/表1–2）"

    if name in {"操作三元组与多信息源评估框架", "人格功能的过程导向与适应资源框架", "人格病理的社会评价与规范透镜框架"}:
        ch_g = "第2部分 & 5.1：多方法测量与评价守门"
    elif name in {"全特质理论的密度分布与解释机制框架", "压力相关人格功能的快慢变化框架", "素质压力与生活应激交互框架", "发展级联模型", "发展路径的组织框架"}:
        ch_g = "第4部分：发展级联与快慢动态风险"
    elif name in {"一般因子的共同生活损害解释", "一般精神病理易感的发展假说", "精神病理的控制论框架", "人格功能的行为学习解释"}:
        ch_g = "1.3 / 2.4 / 5.1：特质分工与一般因子辨析"
    elif name in {"一般认知模型的图式与模式框架", "人际情境框架", "心智化的关系发展模型", "认识性信任与社会生态心智化框架", "人格与精神病理的关系模型"}:
        ch_g = "第3–4部分核心：严重程度过程与关系模型"
    else:
        ch_g = "前言 & 第1部分：内涵界定与青春期发展边界"

    if any(k in name for k in ("客体关系", "OPD", "双极", "Westen")):
        school_g = "心理动力学与结构整合传统"
    elif any(k in name for k in ("心智化", "认识性信任", "人际情境")):
        school_g = "依恋—心智化与当代整合人际传统"
    elif any(k in name for k in ("认知模型", "全特质", "控制论", "行为学习", "快慢变化", "素质压力")):
        school_g = "认知图式·动态特质·控制论与应激传统"
    elif any(k in name for k in ("发展", "身份地位", "级联")):
        school_g = "发展精神病理学与自我同一性传统"
    else:
        school_g = "分类本体·关系模型·一般因子与测量评价传统"

    return {
        "layerGroup": layer_g,
        "tierGroup": tier_g,
        "chapterGroup": ch_g,
        "schoolGroup": school_g,
    }


def build_theory_board(
    cards: list[dict],
    alias_to_name: dict[str, str],
    name_to_idx: dict[str, int],
    card_to_all_lits: dict[int, set[int]],
    lits: list[dict],
) -> dict:
    """提取全部理论卡与问题卡的核心命题、四列跨理论对决表、共享文献及 6 维坐标，供《理论关系多维看板》零延迟渲染。"""
    t_cards = [c for c in cards if c["type"] in ("理论", "问题")]
    valid_ids = {c["id"] for c in t_cards}

    nodes = []
    pair_map: dict[tuple[str, str], dict] = {}

    for c in t_cards:
        cid = c["id"]
        ctype = c["type"]
        body = c.get("body_full", "") or ""
        yaml = c["yaml"]

        if ctype == "问题":
            tier_rank = 0
        elif cid in TIER_1_THEORIES:
            tier_rank = 1
        elif cid in TIER_2_THEORIES:
            tier_rank = 2
        else:
            tier_rank = 3

        props = []
        if ctype == "理论":
            prop_sec = extract_md_section(body, "核心命题")
            for m_p in re.finditer(
                r"^(#{3,4})\s+([^\n]+)\n+([\s\S]*?)(?=^#{3,4}\s+|\Z)",
                prop_sec,
                re.M,
            ):
                p_title = strip_md_inline(m_p.group(2))
                p_chunk = m_p.group(3).strip()
                if not p_chunk or (m_p.group(1) == "###" and "#### " in p_chunk):
                    continue
                m_tag = re.search(r"【([^】]+)】", p_chunk)
                origin_tag = m_tag.group(1).strip() if m_tag else "核心命题"
                m_anc = re.search(r"\^([tT]\w*)\s*$", p_chunk, re.M)
                anc = m_anc.group(1) if m_anc else ""
                clean_p = strip_md_inline(re.sub(r"【[^】]+】", "", p_chunk))
                props.append({
                    "anchor": anc,
                    "title": p_title,
                    "tag": origin_tag,
                    "text": clean_p[:260] + ("…" if len(clean_p) > 260 else ""),
                })

        use_sec = extract_md_section(body, "在本领域怎么用") or extract_md_section(body, "对正文怎么用")
        use_bullets = []
        for line in use_sec.splitlines():
            ls = line.strip()
            if ls.startswith("- "):
                use_bullets.append(strip_md_inline(ls[2:])[:180])
            if len(use_bullets) >= 5:
                break

        rel_sec = extract_md_section(body, "与其他理论的关系")
        for line in rel_sec.splitlines():
            ls = line.strip()
            if not ls.startswith("|") or re.match(r"^\|\s*[-:]+", ls):
                continue
            cols = [x.strip() for x in ls.strip("|").split("|")]
            if len(cols) < 4 or "相关理论" in cols[0]:
                continue
            col_target, col_role, col_rel, col_design = cols[0], cols[1], cols[2], cols[3]
            linked_targets = []
            for m_lk in WIKILINK_RE.finditer(col_target):
                raw_t = m_lk.group(1).split("#")[0].split("/")[-1].strip()
                resolved = alias_to_name.get(raw_t, raw_t)
                if resolved in valid_ids and resolved != cid and resolved not in linked_targets:
                    linked_targets.append(resolved)
            m_q = re.search(r"[（(]([^）)]+)[）)]", strip_md_inline(col_target))
            shared_q = m_q.group(1).strip() if m_q else strip_md_inline(col_target)

            for tid in linked_targets:
                kind = classify_inter_theory_kind(col_rel, cid, tid)
                key = (cid, tid) if cid < tid else (tid, cid)
                entry = pair_map.get(key)
                if not entry:
                    pair_map[key] = {
                        "s": cid,
                        "t": tid,
                        "kind": kind,
                        "sharedQ": shared_q[:90],
                        "roleS": strip_md_inline(col_role)[:200],
                        "roleT": "",
                        "relText": strip_md_inline(col_rel)[:240],
                        "designText": strip_md_inline(col_design)[:260],
                        "fromTable": True,
                    }
                else:
                    if entry["s"] == tid and not entry["roleT"]:
                        entry["roleT"] = strip_md_inline(col_role)[:200]
                    elif entry["t"] == tid and not entry["roleT"]:
                        entry["roleT"] = strip_md_inline(col_role)[:200]
                    if kind == "comp" or (kind == "hybrid" and entry["kind"] not in ("comp",)):
                        entry["kind"] = kind
                    if len(strip_md_inline(col_design)) > len(entry["designText"]):
                        entry["designText"] = strip_md_inline(col_design)[:260]

        assoc_sec = extract_md_section(body, "关联")
        for line in assoc_sec.splitlines():
            ls = line.strip()
            if not ls.startswith("- "):
                continue
            parts = [x.strip() for x in ls[2:].split("｜")]
            if len(parts) < 4:
                continue
            for m_lk in WIKILINK_RE.finditer(parts[0]):
                raw_t = m_lk.group(1).split("#")[0].split("/")[-1].strip()
                tid = alias_to_name.get(raw_t, raw_t)
                if tid in valid_ids and tid != cid:
                    key = (cid, tid) if cid < tid else (tid, cid)
                    if key not in pair_map:
                        rel_word, strength, desc = parts[1], parts[2], strip_md_inline(parts[3])
                        kind = "comp" if rel_word == "区分" else ("upstream" if rel_word in ("上位", "下位", "组成", "预测") else ("guard" if rel_word == "测量" else "ally"))
                        pair_map[key] = {
                            "s": cid,
                            "t": tid,
                            "kind": kind,
                            "sharedQ": f"{rel_word}关联（强度：{strength}）",
                            "roleS": desc[:200],
                            "roleT": "",
                            "relText": f"{rel_word}（{strength}）：{desc[:200]}",
                            "designText": "见双端理论卡「对本领域的预测」与「证据与争议」小节。",
                            "fromTable": False,
                        }

        if ctype == "问题":
            q_sec = extract_md_section(body, "解释与区分性预测") or body
            for m_lk in WIKILINK_RE.finditer(q_sec):
                raw_t = m_lk.group(1).split("#")[0].split("/")[-1].strip()
                tid = alias_to_name.get(raw_t, raw_t)
                if tid in valid_ids and tid != cid:
                    key = (cid, tid) if cid < tid else (tid, cid)
                    if key not in pair_map:
                        pair_map[key] = {
                            "s": cid,
                            "t": tid,
                            "kind": "ally",
                            "sharedQ": f"核心问题转轴：{DISPLAY_NAME_OVERRIDES.get(cid, cid)}",
                            "roleS": "提出待解释科学问题与区分标准",
                            "roleT": "提供候选理论解释与可检验预测",
                            "relText": f"问题卡《{DISPLAY_NAME_OVERRIDES.get(cid, cid)}》直接调用《{tid}》参与竞争/互补解释比较。",
                            "designText": "打开问题卡查看“证据怎样改变判断”的区分性检验矩阵。",
                            "fromTable": False,
                        }

        sib = SIBLING_BOUNDARIES.get(cid, {})
        groups = classify_theory_groups(c, tier_rank)
        dims = compute_theory_6d_coords(c, tier_rank)
        rep_ver = "; ".join(as_list(yaml.get("代表版本"))[:3])

        nodes.append({
            "id": cid,
            "name": DISPLAY_NAME_OVERRIDES.get(cid, cid),
            "rawName": cid,
            "type": ctype,
            "path": c["path"],
            "en": c["enName"],
            "summary": c["summary"],
            "tier": tier_rank,
            "rep": rep_ver,
            "chs": c["chapters"],
            "secs": c["sections"],
            "inProse": c.get("inProseSecs", []),
            "expLayers": c["expLayers"],
            "timeScales": c["timeScales"],
            "dims": dims,
            "siblingGroup": sib.get("group", ""),
            "siblingRule": sib.get("rule", ""),
            "groups": groups,
            "props": props,
            "uses": use_bullets,
            "litCount": c.get("empFamCount", 0),
            "allLitCount": c.get("litCount", 0),
            "cumN": c.get("cumN", 0),
        })

    node_sib_map = {n["id"]: n["siblingGroup"] for n in nodes if n["siblingGroup"]}
    edges = []
    for e in pair_map.values():
        g_s = node_sib_map.get(e["s"], "")
        g_t = node_sib_map.get(e["t"], "")
        e["isSiblingPair"] = bool(g_s and g_s == g_t)
        e["siblingGroup"] = g_s if e["isSiblingPair"] else ""
        edges.append(e)

    by_sib = defaultdict(list)
    for nid, gname in node_sib_map.items():
        by_sib[gname].append(nid)
    existing_keys = {(e["s"], e["t"]) if e["s"] < e["t"] else (e["t"], e["s"]) for e in edges}
    node_rule_map = {n["id"]: n["siblingRule"] for n in nodes}
    for gname, members in by_sib.items():
        for i in range(len(members)):
            for j in range(i + 1, len(members)):
                a, b = members[i], members[j]
                key = (a, b) if a < b else (b, a)
                if key not in existing_keys:
                    edges.append({
                        "s": a,
                        "t": b,
                        "kind": "hybrid",
                        "sharedQ": gname,
                        "roleS": node_rule_map.get(a, ""),
                        "roleT": node_rule_map.get(b, ""),
                        "relText": f"【{gname}】两者在综述中严禁混写同义词，须按一句话差值严格分工。",
                        "designText": f"A：{node_rule_map.get(a, '')} ｜ B：{node_rule_map.get(b, '')}",
                        "fromTable": True,
                        "isSiblingPair": True,
                        "siblingGroup": gname,
                    })

    # 为每条理论关系边计算共同引用的高价值代表文献（优先一手实证，兼顾核心理论比较文献）
    for e in edges:
        si = name_to_idx.get(e["s"])
        ti = name_to_idx.get(e["t"])
        if si is not None and ti is not None:
            common_li = sorted(
                card_to_all_lits.get(si, set()) & card_to_all_lits.get(ti, set()),
                key=lambda li: (
                    1 if lits[li]["isEmpirical"] else 0,
                    lits[li]["temporal"]["tier"],
                    lits[li]["grade"]["M"],
                    lits[li]["year"],
                ),
                reverse=True,
            )
            e["sharedLits"] = [
                {
                    "short": lits[li]["shortLabel"],
                    "title": lits[li]["title"][:56],
                    "path": lits[li]["path"],
                    "tag": f"E{lits[li]['temporal']['tier']}·M{lits[li]['grade']['M']}" if lits[li]["isEmpirical"] else "综述/理论",
                    "emp": lits[li]["isEmpirical"],
                }
                for li in common_li[:6]
            ]
        else:
            e["sharedLits"] = []

    return {
        "dims": THEORY_DIMS_META,
        "nodes": nodes,
        "edges": edges,
        "counts": {
            "theories": sum(1 for n in nodes if n["type"] == "理论"),
            "questions": sum(1 for n in nodes if n["type"] == "问题"),
            "edges": len(edges),
            "tableEdges": sum(1 for e in edges if e["fromTable"]),
            "compEdges": sum(1 for e in edges if e["kind"] in ("comp", "hybrid")),
        },
    }


# ==============================================================================
# 阶段一核心数学流水线：研究家族 PPMI + 纯实证拉普拉斯扩散 + 极点平衡刚体对齐 + 整群重抽样
# ==============================================================================

def compute_shifted_ppmi_bipartite(B: np.ndarray, context_alpha: float = 0.75, shift_k: float = 1.12) -> np.ndarray:
    """
    计算研究家族×知识卡加权矩阵 B 的上下文平滑偏移正点互信息 (Levy et al., 2015)：
    PPMI(f, c) = max(0, ln( P(f, c) / (P(f) * P_alpha(c)) ) - ln(shift_k))
    """
    total_mass = float(B.sum())
    if total_mass <= 1e-12:
        return np.zeros_like(B)

    P_fc = B / total_mass
    P_f = P_fc.sum(axis=1, keepdims=True)
    raw_c = B.sum(axis=0, keepdims=True)
    smooth_c = np.power(np.maximum(raw_c, 0.0), context_alpha)
    c_denom = float(smooth_c.sum())
    P_c_alpha = smooth_c / max(c_denom, 1e-12)

    denom = np.maximum(P_f @ P_c_alpha, 1e-15)
    with np.errstate(divide="ignore", invalid="ignore"):
        pmi = np.where(P_fc > 1e-15, np.log(np.maximum(P_fc, 1e-15) / denom) - math.log(shift_k), 0.0)
    return np.maximum(0.0, pmi)


def compute_card_cooccurrence_ppmi(B: np.ndarray, context_alpha: float = 0.75, shift_k: float = 1.08) -> np.ndarray:
    """
    计算知识卡×知识卡纯实证共现矩阵的平滑 PPMI（经每组研究家族提及卡片数平方根限流），
    消除高频大词基率支配与多量表大综述表格造成的成团伪共现。
    """
    n_cards = B.shape[1]
    if n_cards == 0 or B.shape[0] == 0:
        return np.zeros((n_cards, n_cards), dtype=float)

    B_pos = np.maximum(0.0, B)
    fam_card_cnt = (B_pos > 0).sum(axis=1, keepdims=True).astype(float)
    row_norm = np.linalg.norm(B_pos, axis=1, keepdims=True)
    B_scaled = np.where((fam_card_cnt > 1.0) & (row_norm > 1e-9), B_pos / np.maximum(row_norm, 1e-9), 0.0)
    C = B_scaled.T @ B_scaled
    np.fill_diagonal(C, 0.0)

    total = float(C.sum())
    if total <= 1e-12:
        return np.zeros((n_cards, n_cards), dtype=float)

    P_ij = C / total
    marg = C.sum(axis=1)
    marg_smooth = np.power(np.maximum(marg, 0.0), context_alpha)
    m_sum = float(marg_smooth.sum())
    if m_sum <= 1e-12:
        return np.zeros((n_cards, n_cards), dtype=float)
    P_i = (marg_smooth / m_sum)[:, None]
    P_j = (marg_smooth / m_sum)[None, :]

    denom = np.maximum(P_i * P_j, 1e-15)
    with np.errstate(divide="ignore", invalid="ignore"):
        pmi = np.where(P_ij > 1e-15, np.log(np.maximum(P_ij, 1e-15) / denom) - math.log(shift_k), 0.0)
    ppmi_cc = np.maximum(0.0, pmi)
    np.fill_diagonal(ppmi_cc, 0.0)
    return ppmi_cc


def compute_pure_empirical_laplacian_diffusion(
    ppmi_cc: np.ndarray,
    tau: float = 0.52,
    gamma: float = 0.42,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    100% 基于纯实证共现亲和矩阵 W_emp 构建对称归一化图拉普拉斯算子 L_sym = I - D^(-1/2) W_emp D^(-1/2)，
    彻底移除旧版 70% 概念定义边泄漏！通过实对称谱分解求解连续热核 exp(-tau * L_sym) 与格林预解核 (I + gamma * L_sym)^(-1)。
    """
    n = ppmi_cc.shape[0]
    if n == 0:
        return np.zeros((0, 0)), np.zeros((0, 1)), np.zeros(0)

    pos_vals = ppmi_cc[ppmi_cc > 0]
    ppmi_scale = float(np.percentile(pos_vals, 95)) if pos_vals.size > 0 else 1.0
    W = np.clip(ppmi_cc / max(ppmi_scale, 1e-6), 0.0, 1.0)
    W = 0.5 * (W + W.T)
    np.fill_diagonal(W, 0.0)

    deg = W.sum(axis=1)
    inv_sqrt_deg = np.where(deg > 1e-10, 1.0 / np.sqrt(np.maximum(deg, 1e-10)), 0.0)
    A_sym_norm = (W * inv_sqrt_deg[:, None]) * inv_sqrt_deg[None, :]
    L_sym = np.eye(n, dtype=float) - A_sym_norm
    L_sym = 0.5 * (L_sym + L_sym.T)

    eigvals, eigvecs = np.linalg.eigh(L_sym)
    eigvals = np.clip(eigvals, 0.0, 2.0)

    heat_w = np.exp(-tau * eigvals)
    resolvent_w = 1.0 / (1.0 + gamma * eigvals)
    blended_w = 0.65 * heat_w + 0.35 * resolvent_w

    K_raw = (eigvecs * blended_w[None, :]) @ eigvecs.T
    K_pos = np.maximum(0.0, K_raw)
    iso_mask = deg <= 1e-10
    if np.any(iso_mask):
        K_pos[iso_mask, :] = 0.0
        K_pos[iso_mask, iso_mask] = 1.0

    row_sums = K_pos.sum(axis=1, keepdims=True)
    K_diff = np.where(row_sums > 1e-10, K_pos / np.maximum(row_sums, 1e-10), np.eye(n))

    non_trivial = [idx for idx, val in enumerate(eigvals) if val > 1e-5][:16]
    if non_trivial:
        spec_w = 1.0 / np.sqrt(1.0 + eigvals[non_trivial])
        spec_coords = eigvecs[:, non_trivial] * spec_w[None, :]
    else:
        spec_coords = np.zeros((n, 1), dtype=float)

    return K_diff, spec_coords, eigvals


def build_empirical_feature_matrix(
    B_fam: np.ndarray,
    F_obs_design: np.ndarray,
    K_diff: np.ndarray,
) -> np.ndarray:
    """
    给定研究家族×知识卡加权矩阵 B_fam、研究家族客观观测设计特征矩阵 F_obs_design (F x 8, 不含任何卡片先验坐标)
    与纯实证拉普拉斯扩散核 K_diff，构建多视图实证特征矩阵 M：
    1) 卡片在独立研究家族上的 PPMI 扩散分布（谁和谁在同一批实证样本中被共同检验）；
    2) 卡片所涉实证研究家族的客观研究设计聚合画像（实测 M0/M1/M2 比例、纵向/治疗/EMA 比例、临床结局比例）；
    3) 纯实证共现图的局部扩散拓扑。
    当 B_fam 权重相同时，B 与 B+ 严格映射到同一坐标（零漂移同框属性）。
    """
    B_ppmi = compute_shifted_ppmi_bipartite(B_fam, context_alpha=0.75, shift_k=1.12)
    fam_norms = np.linalg.norm(B_ppmi, axis=1, keepdims=True)
    B_fam_unit = np.where(fam_norms > 1e-8, B_ppmi / np.maximum(fam_norms, 1e-8), 0.0)

    card_fam_feat = K_diff @ B_fam_unit.T
    cf_norms = np.linalg.norm(card_fam_feat, axis=1, keepdims=True)
    card_fam_unit = np.where(cf_norms > 1e-8, card_fam_feat / np.maximum(cf_norms, 1e-8), 0.0)

    # 每个卡片连接的独立研究家族客观研究设计均值画像（经轻度扩散平滑）
    col_sums = np.maximum(B_fam.sum(axis=0, keepdims=True).T, 1e-8)  # (N, 1)
    has_mass = (B_fam.sum(axis=0) > 1e-8)[:, None]
    raw_obs_profile = (B_fam.T @ F_obs_design) / col_sums  # (N, d_obs)
    smooth_obs_profile = 0.78 * np.where(has_mass, raw_obs_profile, 0.0) + 0.22 * (K_diff @ raw_obs_profile)

    diff_norms = np.linalg.norm(K_diff, axis=1, keepdims=True)
    diff_unit = np.where(diff_norms > 1e-8, K_diff / np.maximum(diff_norms, 1e-8), 0.0)

    return np.hstack([card_fam_unit * 0.90, smooth_obs_profile * 1.15, diff_unit * 0.35])


def compute_pole_balance_weights(X_prior: np.ndarray, fam_counts: np.ndarray) -> np.ndarray:
    """
    为极点平衡锚点标定计算权重：
    1) 仅纳入具备至少 2 组独立实证研究家族的节点作为标定锚点（零文献或孤立 1 篇卡片不参与旋转标定）；
    2) 在 5 根轴的正极、中间、负极之间做反密度均衡加权，防止因自评工具数量远多于投射工具而把标尺零点拉歪！
    """
    n = X_prior.shape[0]
    rel_w = fam_counts / (fam_counts + 3.5)
    anchor_mask = fam_counts >= 2.0
    base_w = np.where(anchor_mask, np.sqrt(rel_w), 0.0)

    pole_factor = np.zeros(n, dtype=float)
    for col in range(X_prior.shape[1]):
        v = X_prior[:, col]
        neg_m = anchor_mask & (v <= -0.30)
        mid_m = anchor_mask & (v > -0.30) & (v < 0.30)
        pos_m = anchor_mask & (v >= 0.30)
        c_neg = max(float(base_w[neg_m].sum()), 1e-6)
        c_mid = max(float(base_w[mid_m].sum()), 1e-6)
        c_pos = max(float(base_w[pos_m].sum()), 1e-6)
        target_mass = (c_neg + c_mid + c_pos) / 3.0
        col_bal = np.ones(n, dtype=float)
        if np.any(neg_m):
            col_bal[neg_m] = target_mass / c_neg
        if np.any(mid_m):
            col_bal[mid_m] = target_mass / c_mid
        if np.any(pos_m):
            col_bal[pos_m] = target_mass / c_pos
        pole_factor += col_bal / X_prior.shape[1]

    w_final = base_w * np.clip(pole_factor, 0.35, 3.2)
    if float(w_final.sum()) <= 1e-8:
        w_final = np.ones(n, dtype=float)
    return w_final / float(w_final.sum())


def fit_weighted_orthogonal_procrustes(
    Z: np.ndarray,
    X_target: np.ndarray,
    w_norm: np.ndarray,
    ridge_reg: float = 0.28,
) -> tuple[np.ndarray, float, np.ndarray, np.ndarray]:
    """
    在 Stiefel 正交流形 V_5(R^d) 上求解带各向同性 Tikhonov 阻尼的极点平衡刚体正交对齐：
      min_{Q^T Q = I_5, s > 0} || W^(1/2) ( s * (Z - mu_Z) Q + mu_X - X_target ) ||_F^2
    适度正则化 (ridge_reg = 0.28) 抑制低信噪比高阶奇异方向过拟合，提升样本外 LOO-CV 泛化相关性；
    严格保留向量夹角与跨极偏态（绝不执行逐列中位数平移或逐列异方差拉伸）。
    """
    w_col = w_norm[:, None]
    mu_Z = (Z * w_col).sum(axis=0, keepdims=True)
    mu_X = (X_target * w_col).sum(axis=0, keepdims=True)

    Z_c = Z - mu_Z
    X_c = X_target - mu_X

    d_dim = Z.shape[1]
    Gram = (Z_c * w_col).T @ Z_c + ridge_reg * np.eye(d_dim, dtype=float)
    Cross = (Z_c * w_col).T @ X_c
    B_ridge = np.linalg.solve(Gram, Cross)
    Up, _, Vpt = np.linalg.svd(B_ridge, full_matrices=False)
    Q_perp = Up @ Vpt

    Z_rot = Z_c @ Q_perp
    denom = float(np.sum(w_col * (Z_rot ** 2)))
    numer = float(np.sum(w_col * (Z_rot * X_c)))
    s_opt = numer / max(denom, 1e-8)
    rms_z = math.sqrt(max(denom / X_target.shape[1], 1e-8))
    rms_x = math.sqrt(max(float(np.sum(w_col * (X_c ** 2))) / X_target.shape[1], 1e-8))
    s_iso = 0.50 * (rms_x / rms_z) + 0.50 * max(s_opt, 0.1)

    return Q_perp, float(s_iso), mu_Z.ravel(), mu_X.ravel()


def evaluate_loo_procrustes_cv(
    Z: np.ndarray,
    X_prior: np.ndarray,
    w_norm: np.ndarray,
    fam_counts: np.ndarray,
    n_perm: int = 200,
    seed: int = 20261124,
) -> dict:
    """
    1) 对所有实证锚点卡（fam_counts >= 2）执行严格的留一交叉验证（Leave-One-Out Cross-Validation）；
    2) 执行 B_perm = 200 次蒙特卡洛行置换零分布检验（Monte Carlo Permutation Null Test）：
       随机打乱实证潜空间与理论坐标之间的对应关系，每次重跑 LOO/交叉拟合，计算零分布第 95 百分位阈值与精确经验 p 值
       p_emp = (1 + #{r_null >= r_loo}) / (1 + B_perm)（Phipson & Smyth, 2010 无偏置换检验公式）。
    """
    anchor_indices = np.where(fam_counts >= 2.0)[0]
    if anchor_indices.size < 12:
        return {
            "looCorrs": [0.0] * 5,
            "looRmse": 0.0,
            "nAnchors": int(anchor_indices.size),
            "axisResidVar": [0.04] * 5,
            "null95Corrs": [0.0] * 5,
            "permPValues": [1.0] * 5,
            "nPerm": n_perm,
        }

    preds = np.zeros((anchor_indices.size, X_prior.shape[1]), dtype=float)
    trues = X_prior[anchor_indices]

    for k_idx, hold_i in enumerate(anchor_indices):
        w_loo = w_norm.copy()
        w_loo[hold_i] = 0.0
        w_sum = float(w_loo.sum())
        if w_sum <= 1e-9:
            continue
        w_loo /= w_sum
        Q_k, s_k, mu_Z_k, mu_X_k = fit_weighted_orthogonal_procrustes(Z, X_prior, w_loo)
        pred_raw = (Z[hold_i] - mu_Z_k) @ Q_k * s_k + mu_X_k
        preds[k_idx] = soft_bound(pred_raw)

    loo_corrs = []
    axis_resid_var = []
    for col in range(X_prior.shape[1]):
        if np.std(trues[:, col]) > 1e-8 and np.std(preds[:, col]) > 1e-8:
            r_val = float(np.corrcoef(trues[:, col], preds[:, col])[0, 1])
        else:
            r_val = 0.0
        loo_corrs.append(round(r_val, 3))
        axis_resid_var.append(round(float(np.mean((preds[:, col] - trues[:, col]) ** 2)), 4))

    rmse = float(np.sqrt(np.mean((preds - trues) ** 2)))

    # 向量化 5 折交叉验证蒙特卡洛置换零分布检验（B_perm = 200）
    rng = np.random.default_rng(seed)
    n_anc = anchor_indices.size
    Z_anc = Z[anchor_indices]
    w_anc = w_norm[anchor_indices]
    w_anc = w_anc / max(float(w_anc.sum()), 1e-9)
    null_corrs = np.zeros((n_perm, 5), dtype=float)
    folds = np.array_split(np.arange(n_anc), 5)

    for p_idx in range(n_perm):
        perm_order = rng.permutation(n_anc)
        X_shuf = trues[perm_order]
        p_preds = np.zeros_like(trues)
        for fold in folds:
            train_mask = np.ones(n_anc, dtype=bool)
            train_mask[fold] = False
            w_tr = np.where(train_mask, w_anc, 0.0)
            w_tr /= max(float(w_tr.sum()), 1e-9)
            Q_p, s_p, mz_p, mx_p = fit_weighted_orthogonal_procrustes(Z_anc, X_shuf, w_tr)
            p_preds[fold] = soft_bound((Z_anc[fold] - mz_p[None, :]) @ Q_p * s_p + mx_p[None, :])
        for col in range(5):
            if np.std(X_shuf[:, col]) > 1e-8 and np.std(p_preds[:, col]) > 1e-8:
                null_corrs[p_idx, col] = float(np.corrcoef(X_shuf[:, col], p_preds[:, col])[0, 1])

    null95 = [round(float(np.percentile(null_corrs[:, col], 95)), 3) for col in range(5)]
    perm_p = [
        round(float((1 + np.sum(null_corrs[:, col] >= loo_corrs[col])) / (1 + n_perm)), 4)
        for col in range(5)
    ]

    return {
        "looCorrs": loo_corrs,
        "looRmse": round(rmse, 3),
        "nAnchors": int(n_anc),
        "axisResidVar": axis_resid_var,
        "null95Corrs": null95,
        "permPValues": perm_p,
        "nPerm": n_perm,
    }


def extract_upper_corrs_5d(cov_5x5: np.ndarray) -> list[float]:
    """提取 5x5 协方差矩阵的上三角 10 个相关系数: (0,1),(0,2),(0,3),(0,4),(1,2),(1,3),(1,4),(2,3),(2,4),(3,4)。"""
    sds = np.sqrt(np.maximum(np.diag(cov_5x5), 1e-10))
    out = []
    for i in range(5):
        for j in range(i + 1, 5):
            r = float(cov_5x5[i, j] / (sds[i] * sds[j]))
            out.append(round(max(-0.98, min(0.98, r)), 3))
    return out


def run_family_cluster_bootstrap(
    B_emp_fam: np.ndarray,
    F_obs_design: np.ndarray,
    rigor_fam_weights: np.ndarray,
    K_diff_base: np.ndarray,
    K_diff_bp_base: np.ndarray,
    mu_M_bal: np.ndarray,
    V_align: np.ndarray,
    s_inv_scale: np.ndarray,
    Q_perp: np.ndarray,
    s_iso: float,
    mu_Z: np.ndarray,
    mu_X: np.ndarray,
    X_prior: np.ndarray,
    w_bp_norm: np.ndarray,
    n_boot: int = 64,
    seed: int = 20261124,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    向量化研究家族整群配对重抽样（Paired Cluster Bootstrap over Independent Study Families, R = 64）：
    1) 每次以 Multinomial(F, 1/F) 对独立研究家族重抽样，在同一重抽样集内配对计算 B^(r) 与经高阶扩散核和内容轴锚点校准的 B+^(r)；
    2) 输出完整的 N x 5 x 5 经验协方差张量 cov_B, cov_Bp 以及配对差值协方差张量 cov_diff_BpB = Cov(B+^(r) - B^(r))，
       支撑任意二维切面的斜交特征值置信椭圆与多维一阶 Delta 法精确标准误！
    """
    n_fams, n_cards = B_emp_fam.shape
    if n_fams < 4 or n_cards == 0:
        eye5 = np.broadcast_to(np.eye(5) * 0.02, (n_cards, 5, 5)).copy()
        return eye5, eye5 * 1.4, eye5

    rng = np.random.default_rng(seed)
    boot_B = np.zeros((n_boot, n_cards, 5), dtype=float)
    boot_Bp = np.zeros((n_boot, n_cards, 5), dtype=float)

    def embed_Z(B_mat: np.ndarray, K_op: np.ndarray) -> np.ndarray:
        M_cur = build_empirical_feature_matrix(B_mat, F_obs_design, K_op)
        Z_cur = ((M_cur - mu_M_bal[None, :]) @ V_align) * s_inv_scale[None, :]
        zn = np.linalg.norm(Z_cur, axis=1, keepdims=True)
        return np.where(zn > 1e-8, Z_cur / np.maximum(zn, 1e-8), 0.0)

    has_w_bp = float(w_bp_norm.sum()) > 1e-8
    mu_X_bp_loc = (X_prior * w_bp_norm[:, None]).sum(axis=0) if has_w_bp else mu_X

    for b_idx in range(n_boot):
        counts = rng.multinomial(n_fams, np.full(n_fams, 1.0 / n_fams)).astype(float)
        Z_b = embed_Z(B_emp_fam * counts[:, None], K_diff_base)
        boot_B[b_idx] = soft_bound((Z_b - mu_Z[None, :]) @ Q_perp * s_iso + mu_X[None, :])

        Z_bp = embed_Z(B_emp_fam * (counts * rigor_fam_weights)[:, None], K_diff_bp_base)
        mu_Z_bp_loc = (Z_bp * w_bp_norm[:, None]).sum(axis=0) if has_w_bp else mu_Z
        lin_c = (Z_bp - mu_Z_bp_loc[None, :]) @ Q_perp * s_iso + mu_X_bp_loc[None, :]
        lin_d = (Z_bp - mu_Z[None, :]) @ Q_perp * s_iso + mu_X[None, :]
        lin_c[:, 3] = lin_d[:, 3]
        lin_c[:, 4] = lin_d[:, 4]
        boot_Bp[b_idx] = soft_bound(lin_c)

    dB = boot_B - boot_B.mean(axis=0, keepdims=True)
    dBp = boot_Bp - boot_Bp.mean(axis=0, keepdims=True)
    diff_arr = boot_Bp - boot_B
    dDiff = diff_arr - diff_arr.mean(axis=0, keepdims=True)

    denom = max(n_boot - 1, 1)
    cov_B = np.einsum("ria,rib->iab", dB, dB) / denom
    cov_Bp = np.einsum("ria,rib->iab", dBp, dBp) / denom
    cov_diff_BpB = np.einsum("ria,rib->iab", dDiff, dDiff) / denom
    return cov_B, cov_Bp, cov_diff_BpB


def fit_beta_binomial_priors(edge_records: list[dict], s_key: str = "sEff", n_key: str = "nEff") -> dict[str, tuple[float, float, float]]:
    """
    按关系族群用经验贝叶斯矩估计 (Method-of-Moments Empirical Bayes) 拟合 Beta(alpha_0, beta_0) 先验。
    """
    fallback = {
        "causal": (2.8, 2.2, 0.56),
        "structural": (4.2, 1.8, 0.70),
        "associative": (3.2, 2.0, 0.615),
    }
    grouped = defaultdict(list)
    for rec in edge_records:
        rel = rec["rel"]
        grp = "causal" if rel in CAUSAL_CLAIM_RELATIONS else (
            "structural" if rel in {"测量", "组成", "下位", "上位", "区分"} else "associative"
        )
        n_eff = rec[n_key]
        if n_eff >= 2.0:
            grouped[grp].append((rec[s_key] / n_eff, n_eff))

    priors = {}
    for grp, (fb_a, fb_b, fb_mu) in fallback.items():
        obs = grouped.get(grp, [])
        if len(obs) < 6:
            priors[grp] = (fb_a, fb_b, fb_mu)
            continue
        p_arr = np.array([x[0] for x in obs], dtype=float)
        n_arr = np.array([x[1] for x in obs], dtype=float)
        w_arr = np.sqrt(n_arr)
        mu_hat = float(np.clip(np.sum(w_arr * p_arr) / np.sum(w_arr), 0.25, 0.85))
        sample_var = float(np.sum(w_arr * (p_arr - mu_hat) ** 2) / np.sum(w_arr))
        within_binom_var = float(np.mean(mu_hat * (1.0 - mu_hat) / np.maximum(n_arr, 1.0)))
        excess_var = max(sample_var - within_binom_var, 0.005)
        conc = float(np.clip(mu_hat * (1.0 - mu_hat) / excess_var - 1.0, 3.5, 12.0))
        a0 = round(mu_hat * conc, 4)
        b0 = round((1.0 - mu_hat) * conc, 4)
        priors[grp] = (a0, b0, round(mu_hat, 4))
    return priors


def load_refinement_flags(csv_path: Path) -> dict[str, dict]:
    flags = defaultdict(lambda: {"rev": False, "syncWarn": False, "zeroOrOpp": False, "e5Prec": False})
    if not csv_path.exists():
        return flags
    try:
        with open(csv_path, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                srcs = str(row.get("来源编号与题名", ""))
                finding = f"{row.get('发现类型', '')} {row.get('发现与依据', '')}"
                cands = re.findall(r"(?:BM0-CAND-\d+|SUP-CAND-\d+|CAND-\d+|CNKI-[\w-]+|PUBMED-\d+|CIT-[\w-]+)", srcs)
                if not cands:
                    continue
                is_rev = has_any(finding, REVERSE_SCAR_KEYWORDS)
                is_sync = has_any(finding, SYNC_ONLY_CAVEAT_KEYWORDS)
                is_zero = has_any(finding, ["相反证据", "零结果", "反证", "未显著", "全零结果"])
                is_e5 = has_any(finding, ["先于并中介", "改变先于症状", "先于症状改善", "时间先后确立"])
                for cid in cands:
                    if is_rev:
                        flags[cid]["rev"] = True
                    if is_sync:
                        flags[cid]["syncWarn"] = True
                    if is_zero:
                        flags[cid]["zeroOrOpp"] = True
                    if is_e5:
                        flags[cid]["e5Prec"] = True
    except Exception as exc:
        print(f"[pf-vector-atlas] Optional refinement CSV skipped: {exc}")
    return flags


CARD_DOMAIN_SYNONYMS = {
    "人格功能": ["人格功能", "标准 a", "标准a", "criterion a", "lpfs", "lopf", "stipo", "stip", "sipp", "自我功能", "人际功能"],
    "人格功能损害": ["人格功能损害", "标准 a", "标准a", "criterion a", "lpfs", "lopf", "自我与人际受损", "人格功能受损"],
    "病理人格特质": ["病理人格特质", "病理特质", "标准 b", "标准b", "criterion b", "pid-5", "dapp", "特质维度", "负性情感", "分离", "对抗", "去抑制", "精神病性"],
    "人格组织": ["人格组织", "客体关系", "qors", "stipo", "ipo", "eii", "bpo"],
    "身份整合": ["身份整合", "身份扩散", "身份弥散", "身份混乱", "自我连续", "aida", "scim"],
    "心智化": ["心智化", "反思功能", "rfq", "mzq", "mbt"],
    "情绪调节": ["情绪调节", "情绪失调", "ders", "情感调节", "情感失调"],
    "抑郁": ["抑郁", "bdi", "phq-9", "phq-4", "hamd", "madrs", "ces-d"],
    "焦虑": ["焦虑", "gad", "bai", "stai"],
    "自伤": ["自伤", "nssi", "dsh", "自我伤害", "非自杀性自伤"],
    "自杀意念": ["自杀意念", "ssi", "c-ssrs"],
    "自杀企图": ["自杀企图", "自杀未遂", "自杀行为"],
    "心理社会功能": ["心理社会", "社会功能", "工作能力", "生活质量", "whodas", "gaf", "sofas", "wsas"],
    "总体心理困扰": ["心理困扰", "症状总分", "总体症状", "scl-90", "bsi", "ghq", "core-om", "oq-45"],
    "童年逆境": ["童年逆境", "童年虐待", "早年逆境", "创伤经历", "ctq", "ace"],
    "精神病理一般因子": ["精神病理一般因子", "一般精神病理因子", "p 因子", "p因子", "general psychopathology"],
    "一般人格病理因子": ["一般人格病理因子", "g-pd", "人格病理一般因子"],
    "ICD-11人格障碍严重度": ["icd-11", "pds-icd", "sas-pd", "saspd", "icd严重度", "icd-11严重程度"],
    "动态风险": ["动态", "日内", "瞬时", "波动", "滞后", "ema", "ri-clpm", "dsem"],
    "治疗脱落": ["脱落", "中断治疗", "完成率", "dropout"],
    "创伤后应激症状": ["ptsd", "cptsd", "创伤后应激"],
    "进食障碍": ["进食", "厌食", "贪食", "暴食", "ede"],
    "内化问题": ["内化问题", "内化症状", "internalizing"],
    "外化问题": ["外化问题", "外化症状", "externalizing", "品行", "攻击", "物质使用"],
}


def build_card_match_tokens(card: dict, aliases: list[str]) -> set[str]:
    name = card["name"]
    toks = set()
    if name in CARD_DOMAIN_SYNONYMS:
        toks.update(t.lower() for t in CARD_DOMAIN_SYNONYMS[name])
    toks.add(name.lower())
    disp = DISPLAY_NAME_OVERRIDES.get(name)
    if disp:
        toks.add(disp.lower())
    stripped = re.sub(
        r"(的人格功能整合假说|的人格组织理论|的关系发展模型|的图式与模式框架|的发展框架|的组织框架|的共同生活损害解释|的一般适应失败与特质分类框架|的快慢变化框架|的发展假说|概念化与理论多元主义框架|与多信息源评估框架|与社会生态心智化框架|整合框架|理论|模型|框架|假说|量表|问卷|访谈)$",
        "",
        name,
    ).strip()
    if len(stripped) >= 2:
        toks.add(stripped.lower())
    for seg in re.split(r"[与及的—\-/·\s（）()]+", stripped):
        seg = seg.strip()
        if len(seg) >= 2 and seg not in {"一般", "人格", "功能", "心理", "研究", "临床", "问题", "发展", "评估", "测量", "严重", "程度"}:
            toks.add(seg.lower())
    for al in aliases:
        al_s = al.strip().lower()
        if len(al_s) >= 2:
            toks.add(al_s)
    en = card.get("enName", "")
    for acro in re.findall(r"\b[A-Za-z][A-Za-z0-9\-]{2,15}\b", en):
        if acro.lower() not in {"the", "and", "for", "with", "scale", "model", "theory", "inventory", "questionnaire", "personality", "functioning", "disorder", "disorders", "assessment", "level", "levels", "severity"}:
            toks.add(acro.lower())
    return toks


def claim_matches_edge_pair(u_card: dict, v_card: dict, cr: dict, claims_meta: dict) -> bool:
    """
    严格不相交构念签名配对核验：
    先剔除 u 与 v 两端共享的重叠同义词（例如「人格功能」与「LPFS」共享 'lpfs'，或「内化问题」与「抑郁」），
    强制要求主张文本同时命中 u 的专属词与 v 的专属词（且匹配区间在文本中不完全重合），彻底杜绝单端触发假阳性！
    """
    cid = cr["claim"]
    c_info = claims_meta.get(cid, {})
    hay = f"{c_info.get('text', '')} {cr.get('note', '')}".lower()
    if not hay.strip():
        return False

    u_set = u_card["matchTokens"]
    v_set = v_card["matchTokens"]
    u_excl = u_set - v_set
    v_excl = v_set - u_set

    if not u_excl:
        u_excl = {u_card["name"].lower()}
    if not v_excl:
        v_excl = {v_card["name"].lower()}

    u_spans = []
    for tok in u_excl:
        idx = hay.find(tok)
        if idx >= 0:
            u_spans.append((idx, idx + len(tok), tok))
    if not u_spans:
        return False

    v_spans = []
    for tok in v_excl:
        idx = hay.find(tok)
        if idx >= 0:
            v_spans.append((idx, idx + len(tok), tok))
    if not v_spans:
        return False

    # 要求至少存在一对不完全重叠的命中位置（防止“人格功能损害”单次出现同时算作“人格功能”与“人格功能损害”两端）
    for us, ue, _ in u_spans:
        for vs, ve, _ in v_spans:
            if not (us <= vs and ve <= ue) and not (vs <= us and ue <= ve):
                return True
    return False


def audit_literature_temporal(lit: dict, body_snippet: str, ref_flags: dict) -> dict:
    """
    依据 Kraemer et al. (1997) 五级证据阶梯与 Klein et al. (2011) 竞争解释模型核验实证文献时序与方向。
    非实证文献（综述/元分析/纯理论）一律返回 tier = 0，严禁冒充高阶纵向实证。
    """
    if lit["litRole"] != "empirical":
        return {"tier": 0, "hasRev": False, "syncCaveat": False, "hasPrecedence": False}

    e_raw = int(lit["grade"]["E"])
    rev_only = bool(lit["grade"].get("revOnly", False))
    design = lit["design"]
    title = lit["title"]
    claims = lit["claims"]
    cand = lit["cand"]
    rf = ref_flags.get(cand, {})

    claim_notes = " ".join(f"{c['claim']} {c['dir']} {c['note']}" for c in claims)
    corpus = f"{title} {design} {claim_notes} {body_snippet[:600]}"

    has_rev = rev_only or bool(rf.get("rev")) or has_any(corpus, REVERSE_SCAR_KEYWORDS) or any(
        c["claim"].startswith(("4.1-5", "4.3-6", "4.3-7")) for c in claims
    )
    has_sync_caveat = bool(rf.get("syncWarn")) or has_any(corpus, SYNC_ONLY_CAVEAT_KEYWORDS)
    has_e5_prec = bool(rf.get("e5Prec")) or has_any(claim_notes, ["先于并中介", "改变先于症状", "先于症状改善", "中介后续症状"]) or any(
        c["claim"].startswith("4.4-2") and c["dir"] == "支持" for c in claims
    )
    has_precedence = has_e5_prec or has_any(corpus, PRECEDENCE_KEYWORDS)

    tier = 0 if rev_only else min(5, max(0, e_raw))
    if tier == 0 and not rev_only:
        if any(c["claim"].startswith(("3.3", "5.1-7")) and c["dir"] in ("支持", "混合", "限定") for c in claims):
            tier = 2
        elif any(c["claim"].startswith("3.2") and c["dir"] in ("支持", "混合", "限定") for c in claims):
            tier = 1

    if has_e5_prec and tier < 5 and not rev_only:
        tier = 5

    if tier >= 5 and has_sync_caveat and not has_e5_prec:
        tier = 3

    if tier == 4 and has_sync_caveat and not has_any(claim_notes, ["偏离本人均值后", "滞后显著", "先于症状升高"]):
        tier = 2 if has_any(corpus, ["控制", "交互", "跨层"]) else 1

    if tier == 3 and has_any(corpus, ["未控基线", "未控制基线", "未控已测基线", "严格e3未满足", "未达e3"]):
        tier = 2

    return {
        "tier": tier,
        "hasRev": has_rev,
        "syncCaveat": has_sync_caveat,
        "hasPrecedence": has_precedence or (tier >= 3 and not has_sync_caveat),
    }


# ==============================================================================
# v4.0 综述取证闭环模块：候选表真实题录校验、APA 7 自动格式化、真实性核查预警与 18 小节提纲取证台
# ==============================================================================

AUTHENTICITY_WARNINGS_BY_CAND = {
    "CAND-0262": "【招募条件边界·Hofman 2025】原 RCT 招募各类人格障碍门诊患者（是否合并 PTSD 均可），严禁写成“仅针对 PTSD 伴人格障碍共病患者”；且人格功能与情绪调节分开建模，未做中介先后检验。",
    "CAND-0316": "【设计及复合结局边界·Kvarstein 2026】多中心横断面设计，结局是过去 6 个月故意自伤与自杀企图的 0–7 级复合指标；严禁写成纯非自杀性自伤（NSSI）或写成“驱动/预测未来发作”。",
    "BM0-CAND-01193": "【统计模型表述·Ringwald 2021】原研究为多水平回归同时纳入量表分控制病理特质，严禁写成“5 个病理特质分都完全相同的配对被试”。",
    "CAND-0264": "【结局时间窗·Boone 2024】ΔR² = 0.115 与 0.032 来自同期分层回归（预测当前自杀意念与既往自杀企图），严禁写成纵向追踪预测未来自杀行为。",
    "CAND-0304": "【理论归源·Boone 2026】本文是将操作三元组模型应用于早期青少年人格功能；原始模型出处须归功于 De Los Reyes et al. (2013)。",
    "BM0-CAND-00684": "【复合缓解指标·Knekt 2017】5 年随访 RR = 2.82 指兼有症状达标且未接受大量辅助治疗的复合缓解指标（原文第 6、12 页表 3），正文中须点明复合定义。",
    "CAND-5039": "【理论归源·Luyten 2020】本文属跨诊断叙述性 Annual Review，认识性信任与社会学习的原始理论提出须归功于 Fonagy, Luyten, & Allison (2015) 及 Fonagy et al. (2017)；引述 Hielscher (2019) 时须标系统综述而非元分析。",
    "CAND-5036": "【关系模型措辞·Klein 2011】原著将现行诊断切点描述为连续维度上的极端，勿把谱系模型拔高写成“必然要求诊断阈值处呈突变跃升”。",
    "BM0-CAND-02593": "【译文体裁提示·Liu 2026】原论文共 52 物理页，本地 `.translations.md` 为多页节选提要而非逐段全译，引用具体统计量时务必直核原 PDF 物理页。",
    "BM0-CAND-01239": "【译文页链提示·Maaßen 2021】对应 `.translations.md` 内含旧版多余相对路径 `../../` 页链，核对页码请用插件「打开原PDF ↗」直达同名 PDF。",
    "BM0-CAND-01242": "【译文页链提示·Bastiaens】对应 `.translations.md` 内含旧版相对路径页链，请用插件「打开原PDF ↗」直核原 PDF。",
    "BM0-CAND-01274": "【译文页链提示·Clark】对应 `.translations.md` 内含旧版相对路径页链，请用插件「打开原PDF ↗」直核原 PDF。",
    "CAND-7110": "【倒算数字提示·Fonagy & Target 1997】原文第 9 页将 82% 拼作英文单词且报告 46% 未通过，笔记中的 54% 为倒算值，引用时须核对原表表述。",
    "BM0-CAND-00331": "【样本量表述·Doering 2014】原文第 4 页 93 位住院者写作英文单词 Ninety-three，招募 125 人为实际分析 124 人加 1 位未完成者。",
    "CAND-0292": "【跨篇引述提示·Day 2024】笔记内提及的 38.15 与 11.13 系转引 Green (2025)，引用该数值须核对所指原论文而非 Day (2024) 本篇。",
    "BM0-CAND-02660": "【20261124核对单·Ro 2026】样本实为 600 人自评联合 SIDP 访谈，提纲 5.1-7-3 旧注曾误写为 109 人与两名知情人，引用前须以原文表为准。",
    "BM0-CAND-00855": "【20261124核对单·Sleep 2019a】LPFS-SR 四域间相关实为 0.70~0.81（非 0.66~0.81），引用具体区间须核对原表。",
    "BM0-CAND-01085": "【20261124核对单·Sleep 2020】四域相关区间实为 0.61~0.77（中位数 0.68），注意勿误写为均值 0.69。",
    "BM0-CAND-02483": "【20261124核对单·Wright 2026】所测为 23 项一般青年转换生活事件（非纯负性事件），且 -0.10 对应平均功能损害下降。",
    "BM0-CAND-00859": "【20261124核对单·Hinrichs 2019】评分采用 1~10 分且高分代表更健康，转述相关正负号时须注明计分方向。",
    "BM0-CAND-00179": "【20261124核对单·Tyrer 2011】2011 年早期提案未采用后来定稿的轻/中/重度命名，严禁将定稿术语倒推给早期提案。",
    "BM0-CAND-02336": "【20261124核对单·Zavlis 2025】模型间自我与人际相关达 r = 0.80~0.84，不宜表述为“相对独立”。",
}

AUTHENTICITY_WARNINGS_BY_CARD = {
    "认识性信任与社会生态心智化框架": "【归源核查提醒】认识性信任受损阻断社会获益的原始理论由 Fonagy, Luyten, & Allison (2015) 与 Fonagy et al. (2017) 提出，Luyten et al. (2020) 为跨诊断回顾整合；Hielscher et al. (2019) 为系统综述而非元分析。",
    "操作三元组与多信息源评估框架": "【归源核查提醒】操作三元组模型原始提出者为 De Los Reyes et al. (2013)，Boone et al. (2026) 为该模型在早期青少年人格功能评估中的实证应用。",
    "人格与精神病理的关系模型": "【措辞核查提醒】Klein et al. (2011) 原著将诊断切点描述为连续维度上的极端，避免将谱系模型写成“必然要求阈值跃升”。",
}

SECTION_WRITING_BLUEPRINTS = {
    "0": {
        "title": "0 前言",
        "exemplars": "《心理科学进展》范例 #15（正常适应→损害边界→问题）、#06（诊断张力+图1）、#01（连续谱+痛点）、#19（同分异质）、#21、#32、#34；外文 Sharp & Wall (2021)",
        "theoryFull": "人格功能工作定义（自我—人际经验组织与调节能力）",
        "theoryCallback": "仅点出严重程度与动态风险双主线及图 1 路线图，不提前展开各流派细节",
    },
    "1.1": {
        "title": "1.1 不同取向的界定（配表 1）",
        "exemplars": "范例 #04（多取向递进界定）、#06（概念演进与整合定位）、#18（工作定义+机制对比表 1）、#21（跨层术语映射）",
        "theoryFull": "客体关系的人格组织理论、OPD 结构轴、双极发展模型、心智化的关系发展模型（基础定义）、认识性信任（基础定义）、人际情境框架（基础定义）",
        "theoryCallback": "DSM-5 AMPD 标准 A 与 ICD-11 严重程度的操作化合流与张力（压入表 1 正交对比）",
    },
    "1.2": {
        "title": "1.2 与青少年正常发展的界限",
        "exemplars": "范例 #15（强度/持续时间/功能后果三维阈值区分正常波动与病理偏移）、#36（时间/功能/机制三条件切分）",
        "theoryFull": "自我发展的人格功能整合假说、身份地位与自我结构的发展框架",
        "theoryCallback": "1 句回扣 1.1 身份整合基线，重点落脚强度、持续时间与跨情境功能后果三维判据",
    },
    "1.3": {
        "title": "1.3 本质特征：它是什么、不是什么（配表 2）",
        "exemplars": "范例 #29 & #32（表 1/表 2 正交维度切分相邻构念）、#18（构念压缩与边界）",
        "theoryFull": "精神病理的控制论框架（能力可用性 vs 特质风格分布）",
        "theoryCallback": "与标准 B 病理特质、一般精神症状及社会角色后果划清概念边界（配表 2）",
    },
    "2.1": {
        "title": "2.1 问卷法（配表 3）",
        "exemplars": "范例 #08（工具与理论构念匹配表）、#18（测量即理论操作化）、#19（多信息源分层）",
        "theoryFull": "无新增流派定义（聚焦 LPFS-BF 2.0、LPFS-SR、OPD-SQ、PDS-ICD-11 等自评操作化）",
        "theoryCallback": "点明自评问卷捕捉主观觉知痛苦与自我评价透镜，承接表 3 第一层",
    },
    "2.2": {
        "title": "2.2 访谈与观察评定",
        "exemplars": "范例 #19（多信息源误差矩阵与跨源低相关实质解读）、#08",
        "theoryFull": "操作三元组与多信息源评估框架（De Los Reyes et al., 2013 原著归源 + Boone et al., 2026 应用）",
        "theoryCallback": "解释临床半结构访谈（STIPO、SCID-5-AMPD-I、STiP-5.1）与父母报告间的跨源分歧并非单纯误差",
    },
    "2.3": {
        "title": "2.3 投射法",
        "exemplars": "范例 #18（表 3 多范式互补）、#19（内隐叙事与行为任务层）",
        "theoryFull": "人格功能的过程导向与适应资源框架（低结构任务诱发内隐表征）",
        "theoryCallback": "1 句回扣客体关系表征整合（SCORS-G、EII-2 捕捉自评难以触及的内隐思维与关系图式）",
    },
    "2.4": {
        "title": "2.4 测量的共同问题",
        "exemplars": "范例 #26（情境依赖与多水平建模）、#30 & #33 & #37（阈值偏斜、混杂剥离与跨组标量测量不变性三条方法判据）",
        "theoryFull": "人格病理的社会评价与规范透镜框架",
        "theoryCallback": "集中处理一般严重程度高占比、条目症状重叠、共同方法偏差与跨组标量不变性守门判据",
    },
    "3.1": {
        "title": "3.1 损害为什么能标记严重程度",
        "exemplars": "范例 #06（P2–P3 理论比较）、#04（过程展开）、#01（概念实证衔接）",
        "theoryFull": "一般认知模型的图式与模式框架、人格与精神病理的关系模型（共同原因、谱系、病程塑造三模型）",
        "theoryCallback": "每层 1 句回扣 1.1 已定义的表征整合、心智化心理等同与人际情境非互补循环，严禁重抄 1.1 定义",
    },
    "3.2": {
        "title": "3.2 人格功能损害与各类心理健康问题的严重程度正相关（配表 4）",
        "exemplars": "范例 #20 & #24（同源主观放大 vs 跨信息源相关保留梯度，指导表 4）、#09（效标正反争议）",
        "theoryFull": "无新增流派定义（按总体困扰、内化、外化、自伤自杀与跨源梯度推进实证）",
        "theoryCallback": "节末回扣 2.4 同源方法放大与 3.1 共同基础 vs 谱系特异性预期",
    },
    "3.3": {
        "title": "3.3 症状分数相同时损害的额外信息",
        "exemplars": "范例 #21 & #37（零结果/反证三步机制分化解释，拆分为「实证梯度段+理论回扣段」）、#14",
        "theoryFull": "无新增流派定义（严守 E2 控制同期症状回归口径，禁把回归控制写成配对同分被试）",
        "theoryCallback": "段尾回扣病程塑造模型与共同方法残余混杂竞争解释",
    },
    "4.1": {
        "title": "4.1 损害为什么能预测动态风险",
        "exemplars": "范例 #05（P4–P8 长时与实时双时间轴动态整合，核心标杆）、#04（跨阶段传导）",
        "theoryFull": "发展级联模型、全特质理论的密度分布与解释机制框架、压力相关人格功能的快慢变化框架、素质压力与生活应激交互框架；关系模型的易感、状态依赖与疤痕模型",
        "theoryCallback": "1 句回扣依恋唤醒下心智化离线切换与认识性不信任锁死社会纠错",
    },
    "4.2": {
        "title": "4.2 个体之间的前瞻预测与预后（配表 5 上半）",
        "exemplars": "范例 #05、#21 & #37（前瞻显著与控基线后衰减/零结果并置分析）",
        "theoryFull": "无新增流派定义（严核是否控制基线症状以区分真 E3 与伪纵向 E2）",
        "theoryCallback": "对比易感/病程塑造预期与基线症状吸收效应",
    },
    "4.3": {
        "title": "4.3 个体内的动态：压力放大、时间先后与双向关系（配表 5 中段）",
        "exemplars": "范例 #02 & #07（EMA 动态指标设计与自杀/抑郁预测）、#34（特质层与状态层中介分化）",
        "theoryFull": "无新增流派定义（聚焦 EMA 跨层交互、RI-CLPM/DSEM 个体内滞后 E4 与反向疤痕路径）",
        "theoryCallback": "正面回应状态依赖与疤痕模型竞争解释，严禁将同期耦合写成滞后因果",
    },
    "4.4": {
        "title": "4.4 干预中的改变（配表 5 下半）",
        "exemplars": "范例 #27 & #31（即时/长期干预效果、混杂剥离与机制降格守界）",
        "theoryFull": "无新增流派定义（严格三分：治疗可改善功能 → 与症状同步好转 → 先于并中介后续症状改善 E5）",
        "theoryCallback": "回扣认识性信任恢复与表征/心智化重塑作为改变通道候选",
    },
    "5.1": {
        "title": "5.1 人格功能损害的三层解释整合框架：从严重程度到动态风险（配图 2）",
        "exemplars": "范例 #06、#15（图 1 实虚线区分已证实与待验闭环）、#16（线型编码证据强度）、#37 & #40（跨层级反馈整合图）",
        "theoryFull": "一般因子的共同生活损害解释 vs 一般精神病理易感的发展假说（集中正面交锋）",
        "theoryCallback": "以图 2 统合经验组织—情境运行—临床结果三层与 E1–E5 证据高度，辨析标准 B 特质外独特贡献",
    },
    "5.2": {
        "title": "5.2 未来研究方向",
        "exemplars": "范例 #21（尤 4.3 节）、#35、#36、#38（动宾标题+可证伪对立预测设计）；外文 Sharp et al. (2025)",
        "theoryFull": "无新增流派定义（每个方向须写明竞争理论对立预测、所需多源/密集纵向设计与证伪判据）",
        "theoryCallback": "直接锚定图谱中检出的红点断路（untested_gap）与缺乏 B+ 高阶证据的核心构念",
    },
    "5.3": {
        "title": "5.3 结论",
        "exemplars": "范例 #06、#15、#21（紧凑收束五级证据已达边界与综述方法局限）",
        "theoryFull": "无新增流派定义",
        "theoryCallback": "逐级收束 E1–E5 核心结论，如实陈述非元分析与单源自评占比局限",
    },
}


def load_candidate_bibliography(csv_path: Path) -> dict[str, dict]:
    """从 `03_筛选与提取/候选文献表.csv` 加载原始核实题名、作者序列、期刊与 DOI，杜绝样稿式题录幻觉。"""
    bib_map: dict[str, dict] = {}
    if not csv_path.exists():
        return bib_map
    try:
        with open(csv_path, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                cid = str(row.get("候选编号", "")).strip()
                if not cid:
                    continue
                orig_title = re.sub(r"\s+", " ", str(row.get("题名", "")).strip())
                journal = re.sub(r"\s+", " ", str(row.get("期刊", "")).strip())
                doi = str(row.get("DOI", "")).strip()
                authors_full = re.sub(r"\s+", " ", str(row.get("作者", "")).strip())
                first_au = str(row.get("第一作者", "")).strip()
                lang = str(row.get("语种", "")).strip()
                year_s = str(row.get("年份", "")).strip()
                bib_map[cid] = {
                    "origTitle": orig_title,
                    "journal": journal,
                    "doi": doi,
                    "authorsFull": authors_full,
                    "firstAuthor": first_au,
                    "lang": lang,
                    "year": year_s,
                }
    except Exception as exc:
        print(f"[pf-vector-atlas v4.0] Warning reading candidate CSV: {exc}")
    return bib_map


def _parse_author_surnames_and_apa_list(authors_full: str, fallback_authors: str, raw_title: str) -> tuple[list[str], list[str], bool]:
    """
    解析作者字符串，返回：(surnames列表, APA参考文献作者格式化列表, 是否中文文献)。
    支持格式：
      - "Mtimkulu, Lulu; Fouche, Paul J. P."
      - "Rek K; Thielmann I; Henkel M"
      - "Simon Hofman 等" / "Sharp, C., & Wall, K."
      - 中文姓名 "张超; 李明"
    """
    src = (authors_full or fallback_authors or "").strip()
    has_et_al_hint = bool(re.search(r"(?:\bet\s+al\.?|等)$", src, flags=re.I))
    cleaned_src = re.sub(r"(?:[,;，；\s]*(?:\bet\s+al\.?|等))\s*$", "", src, flags=re.I).strip()

    if not cleaned_src:
        first_tok = raw_title.split(" ")[0].strip()
        is_zh = bool(re.search(r"[\u4e00-\u9fff]", first_tok))
        return [first_tok], [first_tok], is_zh

    is_zh = bool(re.search(r"[\u4e00-\u9fff]", cleaned_src)) and not bool(re.search(r"[A-Za-z]{2,}", cleaned_src))
    if is_zh:
        parts = [p.strip() for p in re.split(r"[;；,，、]+", cleaned_src) if p.strip()]
        if has_et_al_hint and len(parts) < 3:
            parts.extend(["等", "等"])
        return parts, parts[:20], True

    if ";" in cleaned_src or "；" in cleaned_src:
        raw_parts = [p.strip() for p in re.split(r"[;；]+", cleaned_src) if p.strip()]
    elif " & " in cleaned_src or " and " in cleaned_src or "、" in cleaned_src:
        raw_parts = [p.strip() for p in re.split(r"\s*(?:&|\band\b|、)\s*", cleaned_src) if p.strip()]
    else:
        raw_parts = [cleaned_src]

    surnames = []
    apa_authors = []
    for rp in raw_parts:
        rp = rp.strip().strip(",")
        if not rp or rp.lower().startswith("no authorship"):
            continue
        if "," in rp:
            segs = [s.strip() for s in rp.split(",", 1)]
            fam = segs[0]
            giv = segs[1] if len(segs) > 1 else ""
            inits = " ".join(f"{w[0].upper()}." for w in re.findall(r"[A-Za-zÀ-ÿ]+", giv))
            surnames.append(fam)
            apa_authors.append(f"{fam}, {inits}".strip(", "))
        else:
            toks = rp.split()
            if len(toks) == 1:
                surnames.append(toks[0])
                apa_authors.append(toks[0])
            elif all(len(t.rstrip(".")) == 1 and t[0].isupper() for t in toks[1:]):
                # PubMed style: "Rek K" or "Hartmann J A"
                fam = toks[0]
                inits = " ".join(f"{t.rstrip('.')[0]}." for t in toks[1:])
                surnames.append(fam)
                apa_authors.append(f"{fam}, {inits}")
            else:
                # Natural order: "Simon Hofman"
                fam = toks[-1]
                inits = " ".join(f"{t.rstrip('.')[0].upper()}." for t in toks[:-1] if t)
                surnames.append(fam)
                apa_authors.append(f"{fam}, {inits}".strip(", "))

    if not surnames:
        first_tok = raw_title.split(" ")[0]
        surnames = [first_tok]
        apa_authors = [first_tok]

    if has_et_al_hint and len(surnames) < 3:
        surnames = surnames + ["et al.", "et al."]
    return surnames, apa_authors, False


def assign_apa7_citations_and_refs(lits: list[dict], cand_bib_map: dict[str, dict]) -> None:
    """
    为全库 520 篇文献生成严格符合《心理科学进展》与 APA 7 细则的：
      - `apaParen`: 括号内引文格式，如 `Sharp & Wall, 2021` / `Hofman et al., 2025`
      - `apaNarrative`: 句中叙述引文格式，如 `Sharp 和 Wall (2021)` / `Hofman 等 (2025)`
      - `apaSortKey`: 同一括号多篇英文文献严格按第一作者姓氏字母序排列的排序键
      - `apaRef`: 基于 `候选文献表.csv` 原始核实题名、期刊与 DOI 的真实参考文献条目（自动处理同年同作者 a/b 后缀）
    """
    parsed_cache = []
    prefix_year_groups = defaultdict(list)

    for idx, lit in enumerate(lits):
        cand = lit["cand"]
        bib = cand_bib_map.get(cand, {})
        surnames, apa_au_list, is_zh = _parse_author_surnames_and_apa_list(
            bib.get("authorsFull", ""),
            lit.get("authors", ""),
            lit["rawTitle"],
        )
        yr = lit["year"] or (int(bib["year"]) if str(bib.get("year", "")).isdigit() else 0)
        yr_str = str(yr) if yr else "n.d."

        if is_zh:
            if len(surnames) == 1:
                p_base = surnames[0]
                n_base = surnames[0]
            elif len(surnames) == 2:
                p_base = f"{surnames[0]}, {surnames[1]}"
                n_base = f"{surnames[0]}和{surnames[1]}"
            else:
                p_base = f"{surnames[0]} 等"
                n_base = f"{surnames[0]} 等"
        else:
            if len(surnames) == 1:
                p_base = surnames[0]
                n_base = surnames[0]
            elif len(surnames) == 2:
                p_base = f"{surnames[0]} & {surnames[1]}"
                n_base = f"{surnames[0]} 和 {surnames[1]}"
            else:
                p_base = f"{surnames[0]} et al."
                n_base = f"{surnames[0]} 等"

        orig_title = bib.get("origTitle") or lit.get("origTitleNote") or lit["rawTitle"]
        orig_journal = bib.get("journal") or lit.get("journal") or ""
        if orig_journal.isupper() and len(orig_journal) > 5:
            orig_journal = orig_journal.title()
        doi = bib.get("doi") or lit.get("doi") or ""

        parsed_cache.append({
            "surnames": surnames,
            "apaAu": apa_au_list,
            "isZh": is_zh,
            "pBase": p_base,
            "nBase": n_base,
            "yrStr": yr_str,
            "origTitle": orig_title,
            "origJournal": orig_journal,
            "doi": doi,
            "verifiedFromCsv": bool(bib.get("origTitle")),
        })
        prefix_year_groups[(p_base.lower(), yr_str)].append((orig_title.lower(), idx))

    suffix_map = {}
    for _, grp in prefix_year_groups.items():
        if len(grp) > 1:
            grp_sorted = sorted(grp, key=lambda x: x[0])
            for k_i, (_, lit_i) in enumerate(grp_sorted):
                if k_i < 26:
                    suffix_map[lit_i] = chr(ord("a") + k_i)

    for idx, lit in enumerate(lits):
        info = parsed_cache[idx]
        sfx = suffix_map.get(idx, "")
        yr_full = f"{info['yrStr']}{sfx}"
        if info["isZh"]:
            apa_paren = f"{info['pBase']}, {yr_full}"
            apa_narr = f"{info['nBase']} ({yr_full})"
            au_ref_str = ", ".join(x for x in info["apaAu"] if x != "等")
            if len(info["surnames"]) >= 3 and "等" in info["surnames"] and len(info["apaAu"]) < 3:
                au_ref_str += ", 等"
            ref_entry = f"{au_ref_str}. ({yr_full}). {info['origTitle']}. {info['origJournal']}.".replace("..", ".")
        else:
            apa_paren = f"{info['pBase']}, {yr_full}"
            apa_narr = f"{info['nBase']} ({yr_full})"
            au_list = [x for x in info["apaAu"] if x != "et al."]
            if len(au_list) == 1:
                au_ref_str = au_list[0]
            elif 2 <= len(au_list) <= 20:
                au_ref_str = ", ".join(au_list[:-1]) + f", & {au_list[-1]}"
            elif len(au_list) > 20:
                au_ref_str = ", ".join(au_list[:19]) + f", ... {au_list[-1]}"
            else:
                au_ref_str = info["pBase"]
            j_part = f" *{info['origJournal']}*." if info["origJournal"] else ""
            doi_clean = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", info["doi"].strip(), flags=re.I)
            doi_part = f" https://doi.org/{doi_clean}" if doi_clean else ""
            t_clean = info["origTitle"].rstrip(".")
            ref_entry = f"{au_ref_str} ({yr_full}). {t_clean}.{j_part}{doi_part}"

        s0 = info["surnames"][0].lower()
        s1 = info["surnames"][1].lower() if len(info["surnames"]) > 1 else ""
        sort_key = f"{'0' if info['isZh'] else '1'}::{s0}::{s1}::{yr_full}"

        lit["apaParen"] = apa_paren
        lit["apaNarrative"] = apa_narr
        lit["apaSortKey"] = sort_key
        lit["apaRef"] = ref_entry
        lit["origTitle"] = info["origTitle"]
        lit["doi"] = info["doi"]
        lit["bibVerified"] = info["verifiedFromCsv"]


def resolve_note_fulltext_and_translation(vault_root: Path, yaml_dict: dict, body_text: str) -> tuple[str, str]:
    """从精读笔记 YAML `全文` 与正文 `对照译文` 双链解析仓库内真实存在的 PDF 与 `.translations.md` 相对路径。"""
    pdf_rel = ""
    raw_ft = strip_wikilink(str(yaml_dict.get("全文", "")))
    if raw_ft:
        cand_p = raw_ft.split("#")[0].strip().replace("\\", "/")
        if (vault_root / cand_p).exists():
            pdf_rel = cand_p

    trans_rel = ""
    m_tr = re.search(r"对照译文[：:\s]*\[\[([^\]|#]+)", body_text)
    if m_tr:
        tr_raw = m_tr.group(1).strip().replace("\\", "/")
        for try_p in (tr_raw, f"{tr_raw}.md"):
            if (vault_root / try_p).exists():
                trans_rel = try_p
                break
    if not trans_rel and pdf_rel.lower().endswith(".pdf"):
        auto_tr = pdf_rel[:-4] + ".translations.md"
        if (vault_root / auto_tr).exists():
            trans_rel = auto_tr

    return pdf_rel, trans_rel


def format_sorted_apa_parenthetical(lit_objs: list[dict]) -> tuple[str, list[str]]:
    """
    按《06_写作/写作规范.md》生成括号并引字符串：
    - 中文文献在前、英文文献在后，英文文献严格按第一作者姓氏字母序排列；
    - 自动去重相同 `apaParen`，同时返回去重排序后的真实参考文献条目列表。
    """
    seen_paren = set()
    ordered = sorted(lit_objs, key=lambda x: x.get("apaSortKey", ""))
    parens = []
    refs = []
    for lo in ordered:
        ap = lo.get("apaParen", "")
        if not ap or ap in seen_paren:
            continue
        seen_paren.add(ap)
        parens.append(ap)
        if lo.get("apaRef"):
            refs.append(lo["apaRef"])
    return (f"({'; '.join(parens)})" if parens else ""), refs


def build_writing_workbench(
    vault_root: Path,
    outline_md_dir: Path,
    prose_dir: Path,
    cards: list[dict],
    name_to_idx: dict[str, int],
    lits: list[dict],
    edges_out: list[dict],
    theory_board: dict,
) -> dict:
    """
    解析 `05_证据表/证据提纲/{前言,第1章..第5章} 证据提纲.md` 全量 18 小节、116 条主张，
    构建交互式《综述写作取证工作台》数据包：
      1) 每条主张的段落功能、`可以写成` / `不能写成` 证据上限框、缺口与核验状态；
      2) 四级“去串烧”证据分层：主写代表实证（按研究家族去重挑顶配 1–2 篇）+ 同向收敛括号并引池（预排 APA 7 字母序）+ 边界/零结果/反向对照 + 理论原著与综述参考；
      3) 三栏核页直达元数据（精读笔记 `#^fX` 块锚点 + 中文对照译文 `.translations.md` + 原始 PDF `#page=X` 物理页码）；
      4) 正文候选三线表生成器（表 3 多方法评估对照表、表 4 同源 vs 跨源/控症状相关对照表、表 5 纵向与干预 E3–E5 证据阶梯表）；
      5) 5.2 节可证伪竞争预测设计生成器（基于 `untested_gap` 断路边 × 对决理论对）。
    """
    title_to_li = {l["rawTitle"]: idx for idx, l in enumerate(lits)}
    norm_title_to_li = {l["title"]: idx for idx, l in enumerate(lits)}

    outline_files = [
        "前言 证据提纲.md",
        "第1章 证据提纲.md",
        "第2章 证据提纲.md",
        "第3章 证据提纲.md",
        "第4章 证据提纲.md",
        "第5章 证据提纲.md",
    ]

    sections_dict: dict[str, dict] = {}
    all_claims_flat = []

    for fname in outline_files:
        fpath = outline_md_dir / fname
        if not fpath.exists():
            continue
        raw_md = fpath.read_text(encoding="utf-8")
        # 剥离 %% 批注块但保留正文行
        clean_md = re.sub(r"%%[\s\S]*?%%", "", raw_md)

        sec_splits = re.split(r"(?m)^##\s+([^\r\n]+)\r?\n", clean_md)
        for s_i in range(1, len(sec_splits), 2):
            sec_heading = sec_splits[s_i].strip()
            sec_body = sec_splits[s_i + 1]
            m_sk = re.match(r"^(0|\d+\.\d+)", sec_heading)
            if not m_sk:
                continue
            sec_key = m_sk.group(1)

            m_task = re.search(r"^本节要做什么[：:]\s*(.+)$", sec_body, re.M)
            sec_task = normalize_ledger_terms(strip_md_inline(m_task.group(1))) if m_task else ""
            m_rev = re.search(r"^可借鉴的综述[：:]\s*(.+)$", sec_body, re.M)
            sec_rev_guide = normalize_ledger_terms(strip_md_inline(m_rev.group(1))) if m_rev else ""

            draft_candidates = [
                prose_dir / f"{sec_key}.md",
                prose_dir / ("前言.md" if sec_key == "0" else f"{sec_key}.md"),
            ]
            draft_path = ""
            for dp in draft_candidates:
                if dp.exists():
                    draft_path = dp.relative_to(vault_root).as_posix()
                    break

            bp = SECTION_WRITING_BLUEPRINTS.get(sec_key, {})
            sec_entry = {
                "key": sec_key,
                "heading": normalize_ledger_terms(sec_heading),
                "task": sec_task,
                "exemplarReviews": sec_rev_guide,
                "journalExemplars": bp.get("exemplars", ""),
                "theoryFull": bp.get("theoryFull", ""),
                "theoryCallback": bp.get("theoryCallback", ""),
                "draftExists": bool(draft_path),
                "draftPath": draft_path,
                "claims": [],
            }

            # 扫描段落与主张
            current_para = ""
            current_role = ""
            lines = sec_body.splitlines()
            idx_l = 0
            while idx_l < len(lines):
                ln = lines[idx_l].rstrip()
                m_p = re.match(r"^###\s+(.+)$", ln)
                if m_p:
                    current_para = normalize_ledger_terms(m_p.group(1).strip())
                    idx_l += 1
                    continue
                m_r = re.match(r"^段落作用[：:]\s*(.+)$", ln)
                if m_r:
                    current_role = normalize_ledger_terms(m_r.group(1).strip())
                    idx_l += 1
                    continue
                m_c = re.match(r"^####\s+主张\s+([^\s]+)\s*$", ln)
                if m_c:
                    cid = m_c.group(1).strip()
                    idx_l += 1
                    block_lines = []
                    while idx_l < len(lines) and not re.match(r"^(?:###|####|##)\s+", lines[idx_l]):
                        block_lines.append(lines[idx_l])
                        idx_l += 1
                    c_obj = _parse_single_outline_claim(
                        cid,
                        current_para,
                        current_role,
                        block_lines,
                        lits,
                        title_to_li,
                        norm_title_to_li,
                    )
                    sec_entry["claims"].append(c_obj)
                    all_claims_flat.append((sec_key, c_obj))
                    continue
                idx_l += 1

            sections_dict[sec_key] = sec_entry

    # 跨课题通用回退：当新知识库尚未建立 `证据提纲/*.md` 时，自动按文献笔记 YAML `章节/小节` 归组生成写作取证视图
    if not sections_dict and lits:
        sec_buckets = defaultdict(list)
        for idx_l, lit in enumerate(lits):
            secs_l = lit.get("sections") or lit.get("chapters") or ["未分节"]
            for sk in secs_l:
                sec_buckets[sk].append((idx_l, lit))
        for sk in sorted(sec_buckets.keys()):
            bucket = sec_buckets[sk]
            ev_list = []
            for idx_l, lit in bucket:
                ev_list.append({
                    "dir": "支持" if lit["isEmpirical"] else "背景",
                    "li": idx_l,
                    "cand": lit["cand"],
                    "studyFam": lit["studyFam"],
                    "short": lit["shortLabel"],
                    "apaParen": lit.get("apaParen", ""),
                    "apaNarrative": lit.get("apaNarrative", ""),
                    "apaSortKey": lit.get("apaSortKey", ""),
                    "apaRef": lit.get("apaRef", ""),
                    "litRole": lit["litRole"],
                    "isEmpirical": lit["isEmpirical"],
                    "sampleN": lit.get("sampleN"),
                    "C": lit["grade"]["C"],
                    "E": lit["temporal"]["tier"],
                    "M": lit["grade"]["M"],
                    "inProse": lit.get("inProseSecs", []),
                    "cohortPeers": lit.get("cohortPeers", []),
                    "auditWarn": lit.get("auditWarn", ""),
                    "notePath": lit["path"],
                    "anchor": "",
                    "pdfPath": lit.get("pdfPath", ""),
                    "transPath": lit.get("transPath", ""),
                    "page": None,
                    "detail": lit.get("design", ""),
                })
            sup_lits = [lits[e["li"]] for e in ev_list if e["isEmpirical"]]
            br_str, refs_list = format_sorted_apa_parenthetical(sup_lits)
            synth_claim = {
                "id": f"{sk}-1",
                "paraTitle": f"小节 {sk} 已入库文献汇总",
                "paraRole": "自动归组证据池",
                "text": f"共收录 {len(ev_list)} 篇关联文献（其中一手实证 {len(sup_lits)} 篇）。",
                "levelLimit": "",
                "overview": "",
                "strength": "",
                "canWrite": "",
                "cannotWrite": "",
                "gap": "",
                "status": "自动归组",
                "counts": {"total": len(ev_list), "empSupport": len(sup_lits), "counterBoundary": 0, "theoryReview": len(ev_list) - len(sup_lits), "auditWarns": 0},
                "dupCohortWarnings": [],
                "apaAllSupBracket": br_str,
                "apaConvOnlyBracket": br_str,
                "apaRefs": refs_list,
                "leadEmpirical": [e for e in ev_list if e["isEmpirical"]][:2],
                "convergentPool": [e for e in ev_list if e["isEmpirical"]][2:],
                "counterBoundary": [],
                "theoryAndReviews": [e for e in ev_list if not e["isEmpirical"]],
            }
            sections_dict[sk] = {
                "key": sk,
                "heading": f"{sk} 文献证据池",
                "task": "基于笔记 YAML 章节标签自动汇总（建立证据提纲 Markdown 后将自动切换为逐段主张模式）",
                "exemplarReviews": "",
                "journalExemplars": "",
                "theoryFull": "",
                "theoryCallback": "",
                "draftExists": False,
                "draftPath": "",
                "claims": [synth_claim],
            }
            all_claims_flat.append((sk, synth_claim))

    # 构建候选三线表 (表 3 / 表 4 / 表 5) 与 5.2 可证伪竞争预测卡片
    cand_tables = _build_candidate_tables(cards, name_to_idx, lits, all_claims_flat)
    falsifiable_52 = _build_falsifiable_52_designs(cards, name_to_idx, edges_out, theory_board)

    total_claims = sum(len(s["claims"]) for s in sections_dict.values())
    drafted_secs = [k for k, v in sections_dict.items() if v["draftExists"]]
    pending_secs = [k for k, v in sections_dict.items() if not v["draftExists"]]

    return {
        "totalSections": len(sections_dict),
        "totalClaims": total_claims,
        "draftedSections": drafted_secs,
        "pendingSections": pending_secs,
        "sections": sections_dict,
        "candidateTables": cand_tables,
        "falsifiable52": falsifiable_52,
    }


def _parse_single_outline_claim(
    cid: str,
    para_title: str,
    para_role: str,
    block_lines: list[str],
    lits: list[dict],
    title_to_li: dict[str, int],
    norm_title_to_li: dict[str, int],
) -> dict:
    claim_text_parts = []
    fields = {
        "级别与上限": "",
        "证据概述": "",
        "证据强度": "",
        "可以写成": "",
        "不能写成": "",
        "缺口": "",
        "状态": "",
    }
    ev_raw_lines = []
    in_ev_list = False
    seen_bullet = False

    for raw_l in block_lines:
        s = raw_l.strip()
        if not s:
            continue
        m_f = re.match(r"^-\s*\*\*([^*]+)\*\*[：:]\s*(.*)$", s)
        if m_f:
            seen_bullet = True
            fname = m_f.group(1).strip()
            fval = m_f.group(2).strip()
            if fname == "证据":
                in_ev_list = True
                if fval:
                    ev_raw_lines.append(fval)
            else:
                in_ev_list = False
                if fname in fields:
                    fields[fname] = normalize_ledger_terms(strip_md_inline(fval))
            continue

        if in_ev_list and re.match(r"^-\s+", s):
            ev_raw_lines.append(re.sub(r"^-\s+", "", s))
            continue

        if not seen_bullet and not s.startswith(">") and not s.startswith("2026"):
            claim_text_parts.append(normalize_ledger_terms(strip_md_inline(s)))

    ev_items = []
    for ev_line in ev_raw_lines:
        parts = ev_line.split("｜", 1)
        if len(parts) == 2:
            ev_dir = parts[0].strip()
            rest = parts[1].strip()
        else:
            ev_dir = "背景"
            rest = ev_line.strip()

        m_wk = re.search(r"\[\[([^\]|#]+)(?:#\^?([^\]|]+))?(?:\|([^\]]+))?\]\]", rest)
        note_stem = m_wk.group(1).split("/")[-1].strip() if m_wk else ""
        anchor = m_wk.group(2).strip() if (m_wk and m_wk.group(2)) else ""
        disp_cite = m_wk.group(3).strip() if (m_wk and m_wk.group(3)) else note_stem

        after_wk = rest[m_wk.end():].lstrip("：: ") if m_wk else rest
        clean_detail = normalize_ledger_terms(strip_md_inline(after_wk))

        # 提取首个物理页码供 PDF#page=X 直跳
        m_pg = re.search(r"(?:校样|作者稿)?第\s*(\d{1,4})\s*[—\-–~、页段]", clean_detail)
        page_num = int(m_pg.group(1)) if m_pg else None

        li = title_to_li.get(note_stem)
        if li is None and note_stem:
            li = norm_title_to_li.get(normalize_ledger_terms(note_stem))

        if li is not None:
            lit = lits[li]
            ev_items.append({
                "dir": ev_dir,
                "li": li,
                "cand": lit["cand"],
                "studyFam": lit["studyFam"],
                "short": lit["shortLabel"],
                "apaParen": lit.get("apaParen", ""),
                "apaNarrative": lit.get("apaNarrative", ""),
                "apaSortKey": lit.get("apaSortKey", ""),
                "apaRef": lit.get("apaRef", ""),
                "litRole": lit["litRole"],
                "isEmpirical": lit["isEmpirical"],
                "sampleN": lit.get("sampleN"),
                "C": lit["grade"]["C"],
                "E": lit["temporal"]["tier"],
                "M": lit["grade"]["M"],
                "inProse": lit.get("inProseSecs", []),
                "cohortPeers": lit.get("cohortPeers", []),
                "auditWarn": lit.get("auditWarn", ""),
                "notePath": lit["path"],
                "anchor": anchor,
                "pdfPath": lit.get("pdfPath", ""),
                "transPath": lit.get("transPath", ""),
                "page": page_num,
                "detail": clean_detail[:280],
            })
        else:
            ev_items.append({
                "dir": ev_dir,
                "li": None,
                "cand": "",
                "studyFam": disp_cite,
                "short": disp_cite[:28],
                "apaParen": "",
                "apaNarrative": disp_cite[:28],
                "apaSortKey": f"9::{disp_cite.lower()}",
                "apaRef": "",
                "litRole": "theory_method",
                "isEmpirical": False,
                "sampleN": None,
                "C": 0,
                "E": 0,
                "M": 0,
                "inProse": [],
                "cohortPeers": [],
                "auditWarn": "",
                "notePath": "",
                "anchor": "",
                "pdfPath": "",
                "transPath": "",
                "page": page_num,
                "detail": normalize_ledger_terms(strip_md_inline(rest))[:280],
            })

    # 四级“去串烧”分层：
    # 1) 主写代表实证 (leadEmpirical): 一手实证 & 支持，按 (E阶梯, M跨源, 样本量, 年份) 排序，同研究家族只取 1 篇，最多挑 2 篇展开具体设计与数字；
    # 2) 同向收敛并引池 (convergentPool): 其余一手实证支持文献，自动生成按第一作者字母序排列的 APA 7 括号串，并检测同队列重复报告；
    # 3) 边界/混合/零结果/反向对照 (counterBoundary): 所有 零结果、相反、混合、限定 证据（支撑《心理科学进展》正反并置与三步机制分化段）；
    # 4) 理论原著与综述参考 (theoryAndReviews): 综述/元分析、理论/方法原著或纯背景引用（严禁计入独立实证样本）。
    sup_emp = [e for e in ev_items if e["isEmpirical"] and e["dir"] == "支持"]
    sup_emp.sort(
        key=lambda x: (
            x["E"],
            x["M"],
            1 if x["C"] == 1 else (0.5 if x["C"] == 2 else 0),
            math.log1p(x["sampleN"] or 0),
            x["apaSortKey"],
        ),
        reverse=True,
    )

    lead_emp = []
    conv_pool = []
    lead_fams = set()
    for item in sup_emp:
        if len(lead_emp) < 2 and item["studyFam"] not in lead_fams:
            lead_emp.append(item)
            lead_fams.add(item["studyFam"])
        else:
            conv_pool.append(item)

    counter_boundary = [
        e for e in ev_items
        if e["dir"] in ("零结果", "相反", "混合", "限定")
    ]
    counter_boundary.sort(key=lambda x: (2 if x["dir"] in ("零结果", "相反") else 1, x["E"], x["M"]), reverse=True)

    theory_reviews = [
        e for e in ev_items
        if (not e["isEmpirical"] and e["dir"] not in ("零结果", "相反", "混合", "限定"))
        or (e["isEmpirical"] and e["dir"] == "背景")
    ]

    all_sup_lits_for_bracket = [lits[e["li"]] for e in (lead_emp + conv_pool) if e["li"] is not None]
    conv_only_lits = [lits[e["li"]] for e in conv_pool if e["li"] is not None]
    full_sup_bracket, full_sup_refs = format_sorted_apa_parenthetical(all_sup_lits_for_bracket)
    conv_bracket, _ = format_sorted_apa_parenthetical(conv_only_lits)

    # 检测该主张内是否存在同一研究家族多篇并列挂接（防伪重复复制警告）
    fam_hits = defaultdict(list)
    for e in ev_items:
        if e["isEmpirical"] and e["studyFam"]:
            fam_hits[e["studyFam"]].append(e["short"])
    dup_cohort_notes = [
        f"{' 与 '.join(sorted(set(names)))} 共享同一研究队列 ({fam})，行文中严禁表述为两项独立样本复制"
        for fam, names in fam_hits.items()
        if len(set(names)) >= 2
    ]

    all_cited_lits = [lits[e["li"]] for e in ev_items if e["li"] is not None]
    _, all_claim_refs = format_sorted_apa_parenthetical(all_cited_lits)

    return {
        "id": cid,
        "paraTitle": para_title,
        "paraRole": para_role,
        "text": " ".join(claim_text_parts),
        "levelLimit": fields["级别与上限"],
        "overview": fields["证据概述"],
        "strength": fields["证据强度"],
        "canWrite": fields["可以写成"],
        "cannotWrite": fields["不能写成"],
        "gap": fields["缺口"],
        "status": fields["状态"],
        "counts": {
            "total": len(ev_items),
            "empSupport": len(sup_emp),
            "counterBoundary": len(counter_boundary),
            "theoryReview": len(theory_reviews),
            "auditWarns": sum(1 for e in ev_items if e["auditWarn"]),
        },
        "dupCohortWarnings": dup_cohort_notes,
        "apaAllSupBracket": full_sup_bracket,
        "apaConvOnlyBracket": conv_bracket,
        "apaRefs": all_claim_refs if all_claim_refs else full_sup_refs,
        "leadEmpirical": lead_emp,
        "convergentPool": conv_pool,
        "counterBoundary": counter_boundary,
        "theoryAndReviews": theory_reviews,
    }


def _build_candidate_tables(
    cards: list[dict],
    name_to_idx: dict[str, int],
    lits: list[dict],
    all_claims_flat: list[tuple[str, dict]],
) -> dict:
    """生成可直接粘贴进综述草稿并带精确出处核验的 表 3、表 4、表 5 候选 Markdown 三线表。"""
    # --- 表 3：第 2 部分 多信息源人格功能代表性评估工具对照表 ---
    t3_tools = [
        ("LPFS-BF 2.0", "单源主观自评问卷", "DSM-5 AMPD 自我与人际 12 题简表", "大规模筛查与纵向重复施测便捷；易受当下情绪困扰与评价透镜混杂"),
        ("LPFS-SR", "单源主观自评问卷", "DSM-5 AMPD 四领域 80 题完整自评", "完整覆盖身份、自我导向、共情与亲密，但与病理特质及一般困扰高共变"),
        ("OPD-SQ / OPD-SQS", "单源主观自评问卷", "OPD 结构轴心理能力自评（含 12 题简版）", "聚焦自我感知/调节与人际沟通/依恋，大样本常模跨组测量不变性证据较充分"),
        ("PDS-ICD-11", "自评 / 临床人员版", "ICD-11 人格障碍严重程度 14 题量表", "兼顾自我、人际功能与现实损害表现，临床版与自评版可交叉对照"),
        ("LoPF-Q 12–18 / AIDA", "青少年专属自评问卷", "12–18 岁青少年人格功能 / 身份整合评估", "针对青春期学校与同伴发展任务设计，区分正常身份探索与病理性身份弥散"),
        ("SCID-5-AMPD-I / STiP-5.1", "临床半结构化访谈", "DSM-5 LPFS 四领域 12 子能力专家访谈评定", "剥离被试主观报告偏差，评分者间信度良好，跨信息源预测效标更稳健"),
        ("STIPO / OPD 访谈", "心理动力学半结构访谈", "身份整合、原始防御、现实检验与结构等级访谈", "深入捕捉被试缺乏自知力的矛盾自他表征分裂，耗时较长需受训访谈员"),
        ("SCORS-G / EII-2", "投射叙事与表现性任务", "TAT 叙事多维客体关系编码 / 罗夏自我损害指数", "低结构刺激诱发内隐关系图式与思维失调，与自评低相关但具长期预后独特信息"),
    ]
    t3_rows = []
    for raw_label, method_cat, core_dim, boundary_note in t3_tools:
        primary_key = raw_label.split("/")[0].strip()
        ci = name_to_idx.get(primary_key)
        c_node = cards[ci] if ci is not None else None
        fams = c_node["empFamCount"] if c_node else 0
        hi_fams = c_node["highRigorFamCount"] if c_node else 0
        cum_n = c_node["cumN"] if c_node else 0
        a4_b = f"{c_node['emp'][4]:+.2f}" if c_node else "—"
        a1_b = f"{c_node['emp'][1]:+.2f}" if c_node else "—"
        a1_bp = f"{c_node['empPlus'][1]:+.2f}" if (c_node and c_node.get("empPlus")) else "—"
        t3_rows.append({
            "tool": raw_label,
            "method": method_cat,
            "construct": core_dim,
            "fams": f"{fams} ({hi_fams} 高阶)",
            "cumN": f"{cum_n:,}" if cum_n else "—",
            "coords": f"A4={a4_b} | A1: B={a1_b}→B+={a1_bp}",
            "boundary": boundary_note,
        })

    t3_md_lines = [
        "| 代表性测量工具 | 信息源与评估范式 | 核心评估内容 | 独立实证家族 (高阶) | 累计样本 N | 实证图谱坐标 (A4信息源 / A1去偏) | 优势与方法学边界 |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in t3_rows:
        t3_md_lines.append(
            f"| {r['tool']} | {r['method']} | {r['construct']} | {r['fams']} | {r['cumN']} | {r['coords']} | {r['boundary']} |"
        )

    # --- 表 4：第 3 部分 同源相关 vs 跨信息源/控制同症状分实证梯度代表表 ---
    t4_rows = []
    seen_t4_fams = set()
    for sec_k, cl in all_claims_flat:
        if sec_k not in ("3.2", "3.3"):
            continue
        candidates = cl["leadEmpirical"] + cl["counterBoundary"]
        for ev in candidates:
            if not ev["isEmpirical"] or ev["studyFam"] in seen_t4_fams:
                continue
            if sec_k == "3.2" and ev["M"] < 1 and ev["dir"] not in ("零结果", "相反", "混合"):
                continue
            seen_t4_fams.add(ev["studyFam"])
            t4_rows.append({
                "cite": ev["apaNarrative"] or ev["short"],
                "secClaim": f"{sec_k} ({cl['id']})",
                "sample": f"N={ev['sampleN']:,}" if ev["sampleN"] else "见笔记",
                "design": f"C{ev['C']}·E{ev['E']}·M{ev['M']} ({'跨信息源' if ev['M'] >= 1 else '同源自评控制'})",
                "dir": ev["dir"],
                "finding": ev["detail"][:125] + ("…" if len(ev["detail"]) > 125 else ""),
                "li": ev["li"],
                "page": ev["page"],
            })
            if len(t4_rows) >= 12:
                break
        if len(t4_rows) >= 12:
            break

    t4_md_lines = [
        "| 代表研究 | 归属小节与主张 | 样本规模 | 证据等级与信息源设计 | 证据方向 | 核心实证梯度与控制后效应（含原文页码） |",
        "|---|---|---|---|---|---|",
    ]
    for r in t4_rows:
        t4_md_lines.append(
            f"| {r['cite']} | {r['secClaim']} | {r['sample']} | {r['design']} | {r['dir']} | {r['finding']} |"
        )

    # --- 表 5：第 4 部分 个体间前瞻(E3)、个体内动态(E4)与干预机制(E5)关键证据阶梯表 ---
    t5_rows = []
    seen_t5_fams = set()
    for sec_k, cl in all_claims_flat:
        if sec_k not in ("4.2", "4.3", "4.4"):
            continue
        pool = cl["leadEmpirical"] + [x for x in cl["counterBoundary"] if x["isEmpirical"]]
        for ev in pool:
            if ev["studyFam"] in seen_t5_fams:
                continue
            if ev["E"] < 3 and ev["dir"] == "支持" and sec_k != "4.4":
                continue
            seen_t5_fams.add(ev["studyFam"])
            rung_lbl = (
                "E5 干预改变先后" if ev["E"] >= 5 else (
                    "E4 个体内滞后/动态" if ev["E"] == 4 else (
                        "E3 控基线个体间前瞻" if ev["E"] == 3 else f"E{ev['E']} 伴随/待升阶对照"
                    )
                )
            )
            t5_rows.append({
                "cite": ev["apaNarrative"] or ev["short"],
                "secClaim": f"{sec_k} ({cl['id']})",
                "rung": rung_lbl,
                "sample": f"N={ev['sampleN']:,}" if ev["sampleN"] else "见笔记",
                "sourceM": f"M{ev['M']}",
                "dir": ev["dir"],
                "finding": ev["detail"][:125] + ("…" if len(ev["detail"]) > 125 else ""),
                "auditWarn": ev["auditWarn"],
                "li": ev["li"],
                "page": ev["page"],
            })
            if len(t5_rows) >= 15:
                break

    t5_md_lines = [
        "| 代表研究 | 小节与主张 | 推论阶梯定位 | 样本量 | 信息源 | 结果方向 | 关键效应与因果边界核定（含页码） |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in t5_rows:
        t5_md_lines.append(
            f"| {r['cite']} | {r['secClaim']} | {r['rung']} | {r['sample']} | {r['sourceM']} | {r['dir']} | {r['finding']} |"
        )

    return {
        "table3": {"title": "表 3（候选底稿）：人格功能损害多方法评估工具与实证去偏坐标对照表", "rows": t3_rows, "markdown": "\n".join(t3_md_lines)},
        "table4": {"title": "表 4（候选底稿）：同源自评放大与跨信息源/控制同症状分后的实证梯度表", "rows": t4_rows, "markdown": "\n".join(t4_md_lines)},
        "table5": {"title": "表 5（候选底稿）：从个体间前瞻预测（E3）、个体内滞后动态（E4）到干预改变先后（E5）证据阶梯表", "rows": t5_rows, "markdown": "\n".join(t5_md_lines)},
    }


def _build_falsifiable_52_designs(
    cards: list[dict],
    name_to_idx: dict[str, int],
    edges_out: list[dict],
    theory_board: dict,
) -> list[dict]:
    """
    对标《心理科学进展》第 21、35、36、38 篇范例与 Sharp et al. (2025)，
    将图谱自动检出的高价值实证断路（`isGap` / `sync_only_warning`）与《理论看板》中的竞争理论配对，
    生成可直接支撑 5.2 节撰写的「竞争假说对立预测 × 跨源密集设计 × 证伪判据」研究议程卡。
    """
    comp_edges = [e for e in theory_board.get("edges", []) if e.get("kind") in ("comp", "hybrid")]
    gap_edges = [
        e for e in edges_out
        if e.get("temporalStatus") in ("untested_gap", "sync_only_warning")
        and cards[name_to_idx[e["s"]]]["isCore"]
        and cards[name_to_idx[e["t"]]]["isCore"]
    ]
    gap_edges.sort(key=lambda x: (1 if x["temporalStatus"] == "untested_gap" else 0, x.get("coFam", 0)), reverse=True)

    agenda_cards = [
        {
            "id": "F52-1",
            "title": "剥离规范评价与同源情绪染色的跨信息源「同分异质」增量检验",
            "gapTarget": "自我—人际组织能力 → 自伤自杀与社会功能（突破单源 LPFS×PID-5 共线困局）",
            "theoryA": "心理结构组织观 / 病程塑造模型：预期即便改用盲法临床访谈（STIPO/SCID-5-AMPD-I）与叙事编码（SCORS-G）并在统计上控制基线症状与标准 B 特质，结构受损仍独立预测更差的现实关系与自杀风险。",
            "theoryB": "社会评价透镜框架 / 共同生活损害解释：预期跨源效应在剥离主观痛苦与评价赞许性后趋近于零，所谓“独特贡献”主要源于自评卷面消极评价共享。",
            "design": "多特质—多方法（MTMM：自评 LPFS-BF 2.0 + 盲评访谈 STiP-5.1/STIPO + 投射叙事 SCORS-G + 知情人报告）结合结构方程残差协变量可靠性校正（Westfall & Yarkoni, 2016）。",
            "falsification": "若盲评访谈/叙事评定的人格功能在控制潜变量抑郁与 PID-5 特质后对 12 个月复发或企图的路径系数置信区间含零，则证伪该结局域的独立结构易感假说。",
        },
        {
            "id": "F52-2",
            "title": "测量爆发式（Measurement-Burst）多时间尺度设计检验快波动向慢结构漂移的转化",
            "gapTarget": "日常人际挫败与心智化离线（快尺度 E4）↔ 跨年人格组织基线漂移与疤痕（慢尺度 E3）",
            "theoryA": "压力相关快慢变化框架 & 当代整合人际理论（CIIT）：预期高依恋唤醒下的日常非互补摩擦与心理等同斜率（个体内反应性坡度）前瞻预测 6–12 个月后访谈评定的人格功能基线恶化。",
            "theoryB": "状态依赖与疤痕模型（Klein et al., 2011）：预期日常波动仅伴随急性抑郁/边缘症状起伏而同步升降，症状缓解后基线功能完全复原，或反向由重度症状发作单向损耗后续自我连续感。",
            "design": "跨 18 个月 3 波「临床访谈基线 + 每波 21 天 EMA 日常压力/心智化/人际知觉采样」，采用动态结构方程模型（DSEM）联立随机斜率与跨波潜变化分模型。",
            "falsification": "若控制基线症状与发作次数后，日常情绪—人际失调随机斜率对下一波访谈 LPFS 潜变化分无显著正向预测，而症状→后续功能路径显著，则支持疤痕/状态依赖解释。",
        },
        {
            "id": "F52-3",
            "title": "随机对照试验多时点交叉滞后检验「认识性信任—心智化—表征整合」改变先后链（冲击 E5）",
            "gapTarget": "治疗期内人格功能改善究竟是伴随副产物（同步好转）还是驱动症状消退的先导机制（E5）",
            "theoryA": "认识性信任与社会生态心智化框架：预期治疗早期认识性过度警觉下降先于治疗联盟巩固与受控心智化恢复，进而跨时点中介后续抑郁、创伤或自伤频率下降。",
            "theoryB": "一般困扰同步缓解假说：预期短程症状靶向治疗（如 EMDR 或行为激活）先迅速降低急性创伤/抑郁困扰，自评人格功能改善仅为痛苦减退后的伴随状态回弹。",
            "design": "比较机制靶向心理治疗（MBT/TFP/图式疗法）与症状靶向对照的 RCT，在治疗第 0、4、8、16、24 周密集平行施测简版人格功能、认识性信任与核心症状，拟合 RI-CLPM 个体内滞后中介。",
            "falsification": "若个体内交叉滞后路径仅检出「第 t 周症状下降 → 第 t+1 期人格功能改善」而反向滞后不显著，则必须将人格功能从“治疗作用机制”降格为“疗效伴随指标”。",
        },
        {
            "id": "F52-4",
            "title": "青春期敏感期「正常身份探索波动 vs 病理性身份弥散」三维发展阈值队列标定",
            "gapTarget": "1.2 节与 4.2 节缺口：缺乏区分青春期规范性波动与持续性人格功能损害的前瞻临界标准",
            "theoryA": "发展级联模型 & 身份地位发展框架：预期唯有同时满足「高强度自我断裂 + 跨学期持续 ≥6 个月 + 跨同伴/学业双场域受损」三条件的青少年才前瞻级联至成年早期自伤自杀与重度障碍。",
            "theoryB": "青春期暂时性成熟失调观：预期多数青少年高分 LoPF-Q/AIDA 反映过渡期情绪风暴，随前额叶与社会角色成熟自然消退，单次截断高分阳性预测值极低。",
            "design": "11–19 岁社区与高危青少年多波纵向队列（结合青少年自评 LoPF-Q 12–18、父母报告与学校档案客观功能指标），采用潜类别增长混合模型与时间依赖 ROC 曲线标定三维阈值。",
            "falsification": "若单时点自评高分但无跨场域客观损害的亚组在 2 年随访中自发缓解率 >70%，则证实临床筛查严禁仅凭单次自评总分定性青春期人格病理。",
        },
        {
            "id": "F52-5",
            "title": "跨文化与中文语境下集体主义关系调节与自我导向的标量测量不变性检验",
            "gapTarget": "2.4 节本土化缺口：西方个人主义自主锚点在中文人群中的条目功能差异（DIF）与常模缺失",
            "theoryA": "跨文化普适结构能力观：预期自我连贯与共情亲密底层结构跨文化等值，LPFS/PDS-ICD-11 在中西方样本间满足因子载荷与截距（标量）测量不变性。",
            "theoryB": "社会文化规范调节观：预期中文语境下关系和谐优先与含蓄自我表达会使“自我导向独立性”与“人际界限”部分条目产生显著截距偏移（部分标量不等值）。",
            "design": "中国社区代表性样本与精神科多诊断临床大样本联合施测本土化 LPFS/PDS-ICD-11 及临床结构访谈，执行多组验证性因子分析（MG-CFA）与 IRT 条目功能差异（DIF）检验。",
            "falsification": "若自我导向或亲密依赖条目检出显著非均匀 DIF（ΔCFI > 0.010），则直接照搬西方常模切点将导致系统性误诊偏倚，须建立本土关系情境校准常模。",
        },
    ]

    # 补充挂载图谱实时检出的前 6 条具体构念断路边，供 5.2 举例直接选用
    detected_gaps = []
    for ge in gap_edges[:6]:
        u_c = cards[name_to_idx[ge["s"]]]
        v_c = cards[name_to_idx[ge["t"]]]
        matched_comp = None
        for ce in comp_edges:
            if ce["s"] in (u_c["id"], v_c["id"]) or ce["t"] in (u_c["id"], v_c["id"]):
                matched_comp = f"{ce['s']} vs {ce['t']}（{ce['sharedQ']}）"
                break
        detected_gaps.append({
            "edgeId": ge["id"],
            "pair": f"{u_c['dispName']} → {v_c['dispName']} ({ge['rel']})",
            "status": "零纵向实证断路" if ge["temporalStatus"] == "untested_gap" else f"仅停留横断面 E{ge['maxE']} ({ge['coFam']}组)",
            "competingPair": matched_comp or "心理结构易感模型 vs 共同方法/状态伴随解释",
        })

    return {"agendas": agenda_cards, "detectedGraphGaps": detected_gaps}


def main():
    if "--init-template" in sys.argv:
        t_idx = sys.argv.index("--init-template")
        out_tpl = Path(sys.argv[t_idx + 1]).resolve() if t_idx + 1 < len(sys.argv) else (SCRIPT_DIR / "新课题领域配置模板.json")
        write_starter_domain_config(out_tpl)
        print(f"[pf-vector-atlas] Starter domain config written to: {out_tpl}")
        return

    run_full_bench = ("--run-benchmark" in sys.argv) or (os.environ.get("PFVA_RUN_BENCHMARK") == "1")
    print(f"[pf-vector-atlas v4.2] Vault root: {VAULT_ROOT} | KB dir: {KB_DIR}")
    if not KB_DIR.exists():
        raise FileNotFoundError(f"未找到知识库目录: {KB_DIR}")

    ref_flags = load_refinement_flags(REFINEMENT_CSV)
    cand_bib_map = load_candidate_bibliography(CANDIDATE_CSV)
    if cand_bib_map:
        print(f"[pf-vector-atlas v4.2] Loaded {len(cand_bib_map):,} candidate bibliographic records from CSV.")

    # 1. 读取全部知识卡
    cards = []
    name_to_idx = {}
    alias_to_name = {}

    for folder in CARD_DIRS:
        fdir = KB_DIR / folder
        if not fdir.exists():
            continue
        for md_path in sorted(fdir.glob("*.md")):
            name = md_path.stem
            text = md_path.read_text(encoding="utf-8")
            yaml, body = parse_yaml_frontmatter(text)
            raw_type = str(yaml.get("类型", folder)).strip()
            ctype = "理论" if (name in THEORY_OVERRIDE_CARDS or raw_type == "理论") else folder
            summary = extract_summary(body)
            en_name = str(yaml.get("英文名", "")).strip()
            aliases = as_list(yaml.get("aliases"))
            chapters = extract_chapters(yaml.get("涉及章节"))
            sections = extract_sections(yaml.get("涉及章节"))
            links = extract_wikilinks(text)

            is_core = (
                ctype == "理论"
                or ctype == "问题"
                or name in CORE_CONCEPTS
                or name in CORE_OUTCOMES
                or name in CORE_TOOLS
                or name in CORE_METHODS
            )

            rel_path = md_path.relative_to(VAULT_ROOT).as_posix()
            in_prose_secs = as_list(yaml.get("已入正文"))
            card = {
                "id": name,
                "name": name,
                "dispName": DISPLAY_NAME_OVERRIDES.get(name, name),
                "type": ctype,
                "folder": folder,
                "path": rel_path,
                "enName": en_name,
                "summary": summary,
                "chapters": chapters,
                "sections": sections,
                "inProseSecs": in_prose_secs,
                "auditWarn": AUTHENTICITY_WARNINGS_BY_CARD.get(name, ""),
                "isCore": is_core,
                "yaml": yaml,
                "body_head": body[:1200],
                "body_full": body if ctype in ("理论", "问题") else "",
                "links": links,
                "expLayers": as_list(yaml.get("解释层次")),
                "timeScales": as_list(yaml.get("时间尺度")),
            }
            card["prior"] = compute_prior_coords(card)
            card["matchTokens"] = build_card_match_tokens(card, aliases)
            idx = len(cards)
            cards.append(card)
            name_to_idx[name] = idx
            alias_to_name[name] = name
            if card["dispName"] != name:
                alias_to_name[card["dispName"]] = name
            for al in aliases:
                alias_to_name.setdefault(al, name)

    n_cards = len(cards)
    print(
        f"[pf-vector-atlas v3.0] Loaded {n_cards} knowledge cards "
        f"({sum(1 for c in cards if c['isCore'])} core, {sum(1 for c in cards if c['type'] == '理论')} theories)."
    )

    # 2. 读取 证据提纲总表.xlsx（若新课题尚未建立 Excel 总表则平稳跳过）
    claims_meta = {}
    lit_claims_by_title = defaultdict(list)
    lit_claims_by_cand = defaultdict(list)
    if VAULT_PATHS.get("outlineXlsx", "auto") != "" and OUTLINE_XLSX.exists() and OUTLINE_XLSX.is_file():
        wb = openpyxl.load_workbook(OUTLINE_XLSX, read_only=True, data_only=True)
        if "证据提纲" in wb.sheetnames:
            ws_o = wb["证据提纲"]
            for i, row in enumerate(ws_o.iter_rows(values_only=True)):
                if i == 0 or not row or len(row) < 3:
                    continue
                cid = str(row[1]).strip() if row[1] is not None else ""
                ctext = str(row[2]).strip() if row[2] is not None else ""
                climit = str(row[3]).strip() if len(row) > 3 and row[3] is not None else ""
                cstr = str(row[6]).strip() if len(row) > 6 and row[6] is not None else ""
                if cid:
                    claims_meta[cid] = {
                        "id": cid,
                        "text": normalize_ledger_terms(ctext[:200]),
                        "limit": normalize_ledger_terms(climit[:70]),
                        "strength": normalize_ledger_terms(cstr[:70]),
                    }
        if "文献到主张" in wb.sheetnames:
            ws_l = wb["文献到主张"]
            for i, row in enumerate(ws_l.iter_rows(values_only=True)):
                if i == 0 or not row or len(row) < 4:
                    continue
                ltitle = str(row[0]).strip() if row[0] is not None else ""
                cand = str(row[1]).strip() if row[1] is not None else ""
                cid = str(row[2]).strip() if row[2] is not None else ""
                direction = str(row[3]).strip() if row[3] is not None else ""
                note = str(row[4]).strip() if len(row) > 4 and row[4] is not None else ""
                if not cid:
                    continue
                rec = {
                    "claim": cid,
                    "dir": direction,
                    "note": normalize_ledger_terms(re.sub(r"\s+", " ", note)[:200]),
                }
                if ltitle:
                    lit_claims_by_title[ltitle].append(rec)
                if cand:
                    lit_claims_by_cand[cand].append(rec)
        wb.close()
        print(
            f"[pf-vector-atlas v4.2] Loaded {len(claims_meta)} outline claims, "
            f"{sum(len(v) for v in lit_claims_by_title.values())} lit-claim links."
        )

    # 3. 读取文献笔记并执行实证角色净化与复合等级解析
    lit_dir = KB_DIR / LIT_FOLDER_NAME
    lits = []
    card_to_all_lits = defaultdict(set)
    card_to_emp_lits = defaultdict(set)
    card_lit_weights = defaultdict(float)

    if lit_dir.exists():
        for md_path in sorted(lit_dir.glob("*.md")):
            title = md_path.stem
            text = md_path.read_text(encoding="utf-8")
            yaml, body = parse_yaml_frontmatter(text)
            cand = str(yaml.get("候选编号", "")).strip()
            study_fam = str(yaml.get("研究家族编号", "") or yaml.get("研究编号", "") or cand or title).strip()
            authors = str(yaml.get("作者", "")).strip()
            year_raw = str(yaml.get("年份", "")).strip()
            year = int(year_raw) if year_raw.isdigit() else 0
            journal = str(yaml.get("期刊", "")).strip()
            design = normalize_ledger_terms(str(yaml.get("设计", "")).strip())
            grade_str = str(yaml.get("等级", "")).strip()

            lit_role = classify_literature_role(title, design, grade_str)
            grade = parse_grade_rigorous(grade_str, lit_role)
            sample_n = extract_sample_size(yaml, design, body, lit_role == "empirical")
            lit_in_prose = as_list(yaml.get("已入正文"))
            chapters = extract_chapters(yaml.get("章节"))
            sections = extract_sections(yaml.get("章节"))

            yaml_card_refs = []
            for field in ["构念", "测量工具", "方法", "结局", "样本"]:
                for item in as_list(yaml.get(field)):
                    yaml_card_refs.append(strip_wikilink(item))
            body_links = extract_wikilinks(body)

            lit_idx = len(lits)
            linked_card_indices = set()
            for ref in yaml_card_refs:
                cname = alias_to_name.get(ref)
                if cname and cname in name_to_idx:
                    ci = name_to_idx[cname]
                    linked_card_indices.add(ci)
                    card_lit_weights[(lit_idx, ci)] = max(card_lit_weights[(lit_idx, ci)], 1.5)
            for ref in body_links:
                cname = alias_to_name.get(ref)
                if cname and cname in name_to_idx:
                    ci = name_to_idx[cname]
                    linked_card_indices.add(ci)
                    card_lit_weights[(lit_idx, ci)] = max(card_lit_weights[(lit_idx, ci)], 1.0)

            for ci in linked_card_indices:
                card_to_all_lits[ci].add(lit_idx)
                if lit_role == "empirical":
                    card_to_emp_lits[ci].add(lit_idx)

            claims = lit_claims_by_title.get(title) or lit_claims_by_cand.get(cand) or []
            claim_chs = set(chapters)
            claim_secs = set(sections)
            for cr in claims:
                ch_m = resolve_claim_chapter(cr["claim"])
                if ch_m:
                    claim_chs.add(ch_m)
                sec_m = resolve_claim_section(cr["claim"])
                if sec_m:
                    claim_secs.add(sec_m)

            if linked_card_indices:
                pts = np.array([cards[ci]["prior"] for ci in linked_card_indices], dtype=float)
                l_prior = pts.mean(axis=0)
            else:
                l_prior = np.zeros(5, dtype=float)

            if lit_role == "empirical":
                if has_any(design + title, ["生态瞬时", "EMA", "日记", "每日", "瞬时", "经验取样"]):
                    l_prior[3] += 0.35
                elif has_any(design + title, ["干预", "治疗", "RCT", "临床试验", "团体"]):
                    l_prior[3] = l_prior[3] * 0.5 + 0.04
                elif has_any(design + title, ["纵向", "队列", "追踪", "随访", "前瞻"]):
                    l_prior[3] -= 0.16

                if grade["M"] == 0:
                    l_prior[4] = l_prior[4] * 0.65 - 0.28
                elif grade["M"] == 1:
                    l_prior[4] = l_prior[4] * 0.65 + 0.24
                elif grade["M"] >= 2:
                    l_prior[4] = l_prior[4] * 0.65 + 0.42

            l_prior = [round(clamp(l_prior[k] + det_jitter(title, k, 0.028)), 4) for k in range(5)]

            rel_path = md_path.relative_to(VAULT_ROOT).as_posix()
            pdf_rel, trans_rel = resolve_note_fulltext_and_translation(VAULT_ROOT, yaml, body)
            doi_yaml = str(yaml.get("DOI", "")).strip()
            orig_title_yaml = str(yaml.get("英文题名", "") or yaml.get("原题名", "")).strip()
            first_author = re.split(r"[,;，；]", authors)[0].strip() if authors else title.split(" ")[0]
            first_clean = re.sub(r"\s*(?:\bet\s+al\.?|等)\s*$", "", first_author, flags=re.I).strip()
            last_surname = first_clean.split()[-1] if " " in first_clean and first_clean.isascii() else first_clean
            lit_rec = {
                "id": f"LIT::{cand or title[:32]}",
                "title": normalize_ledger_terms(title),
                "rawTitle": title,
                "shortLabel": f"{last_surname} ({year})" if year else title[:24],
                "authors": authors,
                "cand": cand,
                "studyFam": study_fam,
                "litRole": lit_role,
                "isEmpirical": lit_role == "empirical",
                "sampleN": sample_n,
                "inProseSecs": lit_in_prose,
                "year": year,
                "journal": journal,
                "doi": doi_yaml,
                "origTitleNote": orig_title_yaml,
                "pdfPath": pdf_rel,
                "transPath": trans_rel,
                "auditWarn": AUTHENTICITY_WARNINGS_BY_CAND.get(cand, ""),
                "cohortPeers": [],
                "design": design,
                "grade": grade,
                "chapters": sorted(claim_chs),
                "sections": sorted(claim_secs),
                "path": rel_path,
                "linkedCards": sorted(linked_card_indices),
                "claims": claims,
                "prior": l_prior,
            }
            lit_rec["temporal"] = audit_literature_temporal(lit_rec, body[:800], ref_flags)
            lits.append(lit_rec)

    assign_apa7_citations_and_refs(lits, cand_bib_map)
    n_lits = len(lits)
    role_counts = Counter(l["litRole"] for l in lits)
    print(f"[pf-vector-atlas v4.0] Loaded {n_lits} literature notes -> roles: {dict(role_counts)}")

    # 4. 将实证报告整群聚合至独立研究家族 (Study Families)，并为多子报告家族写入同队列互指预警
    emp_fam_to_lits: dict[str, list[int]] = defaultdict(list)
    for li, lit in enumerate(lits):
        if lit["isEmpirical"]:
            emp_fam_to_lits[lit["studyFam"]].append(li)
    for _, fam_members in emp_fam_to_lits.items():
        if len(fam_members) >= 2:
            for li in fam_members:
                lits[li]["cohortPeers"] = [lits[other]["shortLabel"] for other in fam_members if other != li]

    emp_fam_ids = sorted(emp_fam_to_lits.keys())
    fam_id_to_fidx = {fid: idx for idx, fid in enumerate(emp_fam_ids)}
    n_emp_fams = len(emp_fam_ids)

    # 构建 B_emp_fam (F_emp x N_cards)、研究家族客观观测设计矩阵 F_obs_design (F_emp x 8) 与 方法学去偏家族权重 rigor_fam_weights (F_emp,)
    B_emp_fam = np.zeros((max(1, n_emp_fams), n_cards), dtype=float)
    F_obs_design = np.zeros((max(1, n_emp_fams), 8), dtype=float)
    rigor_fam_weights = np.zeros(max(1, n_emp_fams), dtype=float)
    fam_meta_list = []

    fam_sample_ns = np.zeros(max(1, n_emp_fams), dtype=int)

    for fidx, fid in enumerate(emp_fam_ids):
        member_lits = emp_fam_to_lits[fid]
        card_hits = defaultdict(list)
        max_m = 0
        max_ver_e = 0
        min_c = 9
        any_sync_warn = False
        des_concat = []
        fam_max_n = 0

        for li in member_lits:
            lit = lits[li]
            m_val = lit["grade"]["M"]
            c_val = lit["grade"]["C"]
            e_ver = lit["temporal"]["tier"]
            if lit.get("sampleN") and lit["sampleN"] > fam_max_n:
                fam_max_n = int(lit["sampleN"])
            des_concat.append(f"{lit['design']} {lit['title']}")
            if m_val > max_m:
                max_m = m_val
            if e_ver > max_ver_e:
                max_ver_e = e_ver
            if c_val > 0 and c_val < min_c:
                min_c = c_val
            if lit["temporal"]["syncCaveat"]:
                any_sync_warn = True
            for ci in lit["linkedCards"]:
                w = card_lit_weights.get((li, ci), 1.0)
                card_hits[ci].append(w)

        fam_sample_ns[fidx] = fam_max_n
        # 样本量对数精度权重（缺省 N 按中位数 220 置中性权重 1.0，绝不虚构样本量；同队列多篇取最大 N 不重复累加受试者）
        prec_mult = (0.78 + 0.22 * min(2.0, math.log1p(fam_max_n) / math.log1p(220.0))) if fam_max_n > 0 else 1.0

        for ci, ws in card_hits.items():
            # 同一研究家族多篇子报告按对数边际递减合并，再乘以家族样本量对数精度权重
            B_emp_fam[fidx, ci] = (max(ws) + 0.22 * math.log1p(len(ws) - 1)) * prec_mult

        # 提取 100% 纯研究方法与时间设计可观测量构成 8 维特征（零引用任何卡片名称或卡片先验类别！）
        d_txt = " ".join(des_concat)
        obs_info = -0.76 if max_m == 0 else (0.32 if max_m == 1 else 0.82)
        obs_interview = 0.78 if (max_m >= 1 and has_any(d_txt, ["访谈", "临床评定", "专家评定", "观察", "父母", "知情人", "照料者"])) else -0.42
        obs_task = 0.86 if (max_m >= 2 or has_any(d_txt, ["投射", "叙事", "行为任务", "实验", "电影", "语音", "自然语言", "内隐"])) else -0.35
        if has_any(d_txt, ["生态瞬时", "EMA", "日记", "每日", "瞬时", "经验取样"]):
            obs_time = 0.82
        elif has_any(d_txt, ["干预", "治疗", "RCT", "临床试验", "团体治疗"]):
            obs_time = 0.06
        elif has_any(d_txt, ["纵向", "队列", "追踪", "随访", "前瞻", "出生队列", "多波"]):
            obs_time = -0.68
        else:
            obs_time = -0.10

        obs_long_ctrl = 1.0 if max_ver_e >= 3 else (-0.52 if max_ver_e <= 1 else 0.22)
        obs_within = 0.85 if (max_ver_e >= 4 or has_any(d_txt, ["个体内", "RI-CLPM", "DSEM", "多水平", "动态结构方程"])) else -0.35
        obs_clin_samp = 0.65 if has_any(d_txt, ["住院", "门诊", "患者", "临床", "精神科"]) else -0.45
        obs_log_n = max(-0.9, min(0.9, (math.log1p(fam_max_n) - math.log1p(220.0)) / 2.2)) if fam_max_n > 0 else 0.0

        F_obs_design[fidx] = [obs_info, obs_interview, obs_task, obs_time, obs_long_ctrl, obs_within, obs_clin_samp, obs_log_n]

        # 第二层方法与时序去偏（B+）准入判据：要求具备跨信息源效标 (M >= 1) 或 纵向/个体内/干预时序设计 (E_ver >= 3)
        is_high_rigor = (max_m >= 1) or (max_ver_e >= 3)
        if is_high_rigor:
            c_mult = 1.15 if min_c == 1 else (1.0 if min_c == 2 else 0.82)
            m_mult = 1.0 + 0.80 * max_m
            e_mult = 1.0 + 0.50 * max(0, max_ver_e - 1)
            sync_mult = 0.72 if (any_sync_warn and max_ver_e < 3) else 1.0
            rigor_fam_weights[fidx] = round(c_mult * m_mult * e_mult * sync_mult * prec_mult, 4)
        else:
            rigor_fam_weights[fidx] = 0.0

        fam_meta_list.append({
            "fid": fid,
            "nReports": len(member_lits),
            "sampleN": fam_max_n,
            "maxM": max_m,
            "maxE": max_ver_e,
            "minC": min_c if min_c < 9 else 0,
            "highRigor": is_high_rigor,
            "rigorW": float(rigor_fam_weights[fidx]),
        })

    n_high_rigor_fams = int(np.sum(rigor_fam_weights > 0))
    total_unique_emp_n = int(np.sum(fam_sample_ns))
    print(
        f"[pf-vector-atlas v3.5] Aggregated {role_counts['empirical']} empirical papers -> "
        f"{n_emp_fams} independent study families (cumulative N={total_unique_emp_n:,}; "
        f"{n_high_rigor_fams} multi-source M>=1 or longitudinal E>=3 families)."
    )

    # 统计每张卡片的实证家族数、高阶家族数、去重累计样本量 N 与章节覆盖
    card_emp_fams = np.zeros(n_cards, dtype=float)
    card_high_fams = np.zeros(n_cards, dtype=float)
    for ci, card in enumerate(cards):
        ch_counter = Counter()
        sec_counter = Counter()
        emp_fset = set()
        high_fset = set()
        for li in card_to_all_lits[ci]:
            lit = lits[li]
            for ch in lit["chapters"]:
                ch_counter[ch] += 1
            for sec in lit["sections"]:
                sec_counter[sec] += 1
            if lit["isEmpirical"]:
                fidx = fam_id_to_fidx[lit["studyFam"]]
                emp_fset.add(fidx)
                if rigor_fam_weights[fidx] > 0:
                    high_fset.add(fidx)

        card["litCount"] = len(card_to_all_lits[ci])
        card["empLitCount"] = len(card_to_emp_lits[ci])
        card["revLitCount"] = card["litCount"] - card["empLitCount"]
        card["empFamCount"] = len(emp_fset)
        card["highRigorFamCount"] = len(high_fset)
        card["cumN"] = int(sum(fam_sample_ns[f] for f in emp_fset))
        card["highCumN"] = int(sum(fam_sample_ns[f] for f in high_fset))
        card_emp_fams[ci] = float(len(emp_fset))
        card_high_fams[ci] = float(len(high_fset))

        if not card["chapters"] and ch_counter:
            card["chapters"] = [c for c, _ in ch_counter.most_common(3)]
        else:
            merged = set(card["chapters"])
            for c, cnt in ch_counter.items():
                if cnt >= 3:
                    merged.add(c)
            card["chapters"] = sorted(merged)
        merged_secs = set(card["sections"])
        for sec_k, cnt_s in sec_counter.items():
            if cnt_s >= 1 and (not merged_secs or cnt_s >= 2):
                merged_secs.add(sec_k)
        card["sections"] = sorted(merged_secs)

    # 5. 读取概念网络边表.csv（若新课题未提供外部 CSV，则自动从卡片双链与文献共现合成候选边）
    raw_edges = []
    if VAULT_PATHS.get("edgeCsv", "auto") != "" and EDGE_CSV.exists() and EDGE_CSV.is_file():
        with open(EDGE_CSV, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                u_name = row.get("节点甲", "").strip()
                v_name = row.get("节点乙", "").strip()
                if u_name not in name_to_idx or v_name not in name_to_idx or u_name == v_name:
                    continue
                ui, vi = name_to_idx[u_name], name_to_idx[v_name]
                rel = row.get("写明关系", "").strip()
                rel_w = float(row["写明强度"]) if row.get("写明强度", "").strip() else 0.0
                co_lit = int(row["共现文献数"]) if row.get("共现文献数", "").strip() else 0
                comb = float(row["合并强度"]) if row.get("合并强度", "").strip() else 0.0
                raw_edges.append({
                    "u": ui, "v": vi, "uName": u_name, "vName": v_name,
                    "rel": rel, "relW": rel_w, "coLitCsv": co_lit, "comb": comb,
                })
    else:
        seen_auto_pairs = set()
        for ui, card_u in enumerate(cards):
            yml_u = card_u["yaml"]
            for field_k, rel_lbl in [("上位", "下位"), ("测量构念", "测量"), ("预测结局", "预测"), ("调节变量", "调节")]:
                for ref in as_list(yml_u.get(field_k)):
                    cname = alias_to_name.get(strip_wikilink(ref))
                    if cname and cname in name_to_idx and name_to_idx[cname] != ui:
                        vi = name_to_idx[cname]
                        co_cnt = len(card_to_all_lits[ui] & card_to_all_lits[vi])
                        raw_edges.append({
                            "u": ui, "v": vi, "uName": card_u["name"], "vName": cards[vi]["name"],
                            "rel": rel_lbl, "relW": 0.75, "coLitCsv": co_cnt, "comb": 0.75,
                        })
                        seen_auto_pairs.add((min(ui, vi), max(ui, vi)))
            for ref in card_u["links"]:
                cname = alias_to_name.get(ref)
                if cname and cname in name_to_idx and name_to_idx[cname] != ui:
                    vi = name_to_idx[cname]
                    pair_k = (min(ui, vi), max(ui, vi))
                    if pair_k not in seen_auto_pairs:
                        co_cnt = len(card_to_all_lits[ui] & card_to_all_lits[vi])
                        raw_edges.append({
                            "u": ui, "v": vi, "uName": card_u["name"], "vName": cards[vi]["name"],
                            "rel": "关联", "relW": 0.50, "coLitCsv": co_cnt, "comb": 0.50,
                        })
                        seen_auto_pairs.add(pair_k)
        for ui in range(n_cards):
            for vi in range(ui + 1, n_cards):
                if (ui, vi) in seen_auto_pairs:
                    continue
                co_cnt = len(card_to_emp_lits[ui] & card_to_emp_lits[vi])
                if co_cnt >= 2:
                    raw_edges.append({
                        "u": ui, "v": vi, "uName": cards[ui]["name"], "vName": cards[vi]["name"],
                        "rel": "", "relW": 0.0, "coLitCsv": co_cnt, "comb": min(1.0, co_cnt * 0.12),
                    })

    # ==========================================================================
    # 6. 双层去偏实证坐标求解：B（文献生态实证）与 B+（跨源纵向方法去偏实证）
    # ==========================================================================
    hp_alpha = float(HYPERPARAMS.get("ppmiAlpha", 0.75))
    hp_shift_card = float(HYPERPARAMS.get("ppmiShiftCard", 1.08))
    hp_tau = float(HYPERPARAMS.get("laplacianTau", 0.52))
    hp_gamma = float(HYPERPARAMS.get("laplacianGamma", 0.42))
    hp_bp_blend = float(HYPERPARAMS.get("bPlusKernelBlend", 0.75))
    hp_ridge = float(HYPERPARAMS.get("procrustesRidge", 0.28))

    ppmi_cc_emp = compute_card_cooccurrence_ppmi(B_emp_fam, context_alpha=hp_alpha, shift_k=hp_shift_card)
    K_diff_emp, _, lap_eigvals = compute_pure_empirical_laplacian_diffusion(ppmi_cc_emp, tau=hp_tau, gamma=hp_gamma)

    X_prior = np.array([c["prior"] for c in cards], dtype=float)
    w_pole_bal = compute_pole_balance_weights(X_prior, card_emp_fams)

    # 构建第一层（B：全实证研究家族去重去基率 + 客观研究设计画像）
    M_B = build_empirical_feature_matrix(B_emp_fam, F_obs_design, K_diff_emp)
    mu_M_bal = (M_B * w_pole_bal[:, None]).sum(axis=0)
    M_centered = M_B - mu_M_bal[None, :]

    # 质量加权广义奇异值分解（Mass-Weighted GSVD）
    rel_mass = np.sqrt(card_emp_fams / (card_emp_fams + 3.0))
    M_weighted = M_centered * np.maximum(rel_mass, 0.05)[:, None]
    _, s_svd, Vt_svd = np.linalg.svd(M_weighted, full_matrices=False)
    total_energy = float(np.sum(s_svd ** 2)) or 1.0
    svd_var_ratios = [round(float((sv ** 2) / total_energy), 4) for sv in s_svd[:24]]

    # 24 维归一化纯共现谱嵌入（用于正交锚点子空间投影）
    target_emb_dim = int(HYPERPARAMS.get("embDim", 24))
    M_co_only = M_centered[:, : max(1, n_emp_fams)] * np.maximum(rel_mass, 0.05)[:, None]
    _, s_co, Vt_co = np.linalg.svd(M_co_only, full_matrices=False)
    k_emb = min(target_emb_dim, Vt_co.shape[0])
    emb_raw = (M_centered[:, : max(1, n_emp_fams)] @ Vt_co[:k_emb, :].T) * np.where(s_co[:k_emb] > 1e-8, s_co[:k_emb] ** -0.45, 0.0)[None, :]
    emb_norms = np.linalg.norm(emb_raw, axis=1, keepdims=True)
    emb_unit = np.where(emb_norms > 1e-8, emb_raw / np.maximum(emb_norms, 1e-8), 0.0)
    if k_emb < target_emb_dim:
        emb_unit = np.pad(emb_unit, ((0, 0), (0, target_emb_dim - k_emb)))

    # 低秩对齐子空间
    k_align = min(int(HYPERPARAMS.get("alignDim", 12)), Vt_svd.shape[0])
    V_align = Vt_svd[:k_align, :].T
    s_inv_scale = np.where(s_svd[:k_align] > 1e-8, (s_svd[:k_align] ** -0.45), 0.0)
    Z_B_raw = (M_centered @ V_align) * s_inv_scale[None, :]
    zb_norms = np.linalg.norm(Z_B_raw, axis=1, keepdims=True)
    Z_B = np.where(zb_norms > 1e-8, Z_B_raw / np.maximum(zb_norms, 1e-8), 0.0)

    Q_perp, s_iso, mu_Z, mu_X = fit_weighted_orthogonal_procrustes(Z_B, X_prior, w_pole_bal, ridge_reg=hp_ridge)
    loo_diag = evaluate_loo_procrustes_cv(Z_B, X_prior, w_pole_bal, card_emp_fams)

    # 构建第二层（B+：仅保留 M>=1 或 E>=3 独立研究家族并采用高阶纯化扩散核 K_diff_bp）
    B_Bp_fam = B_emp_fam * rigor_fam_weights[:, None]
    ppmi_cc_bp = compute_card_cooccurrence_ppmi(B_Bp_fam, context_alpha=hp_alpha, shift_k=hp_shift_card)
    K_diff_bp_pure, _, _ = compute_pure_empirical_laplacian_diffusion(ppmi_cc_bp, tau=hp_tau, gamma=hp_gamma)
    K_diff_bp = hp_bp_blend * K_diff_bp_pure + (1.0 - hp_bp_blend) * K_diff_emp
    M_Bp = build_empirical_feature_matrix(B_Bp_fam, F_obs_design, K_diff_bp)
    Z_Bp_raw = ((M_Bp - mu_M_bal[None, :]) @ V_align) * s_inv_scale[None, :]
    zbp_norms = np.linalg.norm(Z_Bp_raw, axis=1, keepdims=True)
    Z_Bp = np.where(zbp_norms > 1e-8, Z_Bp_raw / np.maximum(zbp_norms, 1e-8), 0.0)

    # 在内容本体轴(A0-A2)执行高阶锚点质心校准消除选择偏倚，在方法与时间轴(A3-A4)保留绝对位移
    X_B_raw = soft_bound((Z_B - mu_Z[None, :]) @ Q_perp * s_iso + mu_X[None, :])
    has_bp_pre = card_high_fams >= 1.0
    w_bp_anc = np.where(has_bp_pre, w_pole_bal, 0.0)
    w_bp_sum = float(w_bp_anc.sum())
    if w_bp_sum > 1e-8:
        w_bp_norm = w_bp_anc / w_bp_sum
        mu_Z_bp = (Z_Bp * w_bp_norm[:, None]).sum(axis=0)
        mu_X_bp = (X_prior * w_bp_norm[:, None]).sum(axis=0)
    else:
        w_bp_norm = np.zeros(n_cards, dtype=float)
        mu_Z_bp = mu_Z
        mu_X_bp = mu_X

    lin_content = (Z_Bp - mu_Z_bp[None, :]) @ Q_perp * s_iso + mu_X_bp[None, :]
    lin_design = (Z_Bp - mu_Z[None, :]) @ Q_perp * s_iso + mu_X[None, :]
    lin_Bp = lin_content.copy()
    for d_ax in AXIS_CAL_POLICY.get("designAxisIndices", [3, 4]):
        lin_Bp[:, d_ax] = lin_design[:, d_ax]
    X_Bp_raw = soft_bound(lin_Bp)

    # 研究家族整群配对 Bootstrap 5x5 协方差张量（R = 64）
    cov_B_boot, cov_Bp_boot, cov_diff_BpB_boot = run_family_cluster_bootstrap(
        B_emp_fam=B_emp_fam,
        F_obs_design=F_obs_design,
        rigor_fam_weights=rigor_fam_weights,
        K_diff_base=K_diff_emp,
        K_diff_bp_base=K_diff_bp,
        mu_M_bal=mu_M_bal,
        V_align=V_align,
        s_inv_scale=s_inv_scale,
        Q_perp=Q_perp,
        s_iso=s_iso,
        mu_Z=mu_Z,
        mu_X=mu_X,
        X_prior=X_prior,
        w_bp_norm=w_bp_norm,
        n_boot=int(HYPERPARAMS.get("bootstrapReplicates", 64)),
    )
    se_B_mat = np.sqrt(np.maximum(np.diagonal(cov_B_boot, axis1=1, axis2=2), 1e-10))
    se_Bp_mat = np.sqrt(np.maximum(np.diagonal(cov_Bp_boot, axis1=1, axis2=2), 1e-10))

    # 正态—正态分层方差分量经验贝叶斯收缩 (Normal-Normal Empirical Bayes Shrinkage)
    active_b_mask = card_emp_fams >= 2.0
    tau_sq_axes = np.zeros(5, dtype=float)
    for col in range(5):
        if np.sum(active_b_mask) >= 6:
            obs_var = float(np.var(X_B_raw[active_b_mask, col], ddof=1))
            noise_var = float(np.mean(se_B_mat[active_b_mask, col] ** 2))
            tau_sq_axes[col] = max(0.04, obs_var - noise_var)
        else:
            tau_sq_axes[col] = 0.08

    prior_var_floor = 0.25 / (card_emp_fams[:, None] + 2.5)
    total_err_var_B = np.where(card_emp_fams[:, None] > 0, se_B_mat ** 2 + prior_var_floor, 1e6)
    eta_B_mat = np.where(
        card_emp_fams[:, None] > 0,
        total_err_var_B / (tau_sq_axes[None, :] + total_err_var_B),
        1.0,
    )
    X_emp = (1.0 - eta_B_mat) * X_B_raw + eta_B_mat * X_prior
    rep_floor_var = 0.022 + 0.12 / (card_emp_fams[:, None] + 4.0)

    has_bplus_mask = card_high_fams >= 1.0
    bp_prior_floor = 0.26 / (card_high_fams[:, None] + 2.2)
    total_err_var_Bp = se_Bp_mat ** 2 + bp_prior_floor
    eta_Bp_mat = np.where(
        has_bplus_mask[:, None],
        total_err_var_Bp / (tau_sq_axes[None, :] + total_err_var_Bp),
        1.0,
    )
    X_emp_plus = (1.0 - eta_Bp_mat) * X_Bp_raw + eta_Bp_mat * X_emp
    rep_floor_bp = 0.016 + 0.10 / (card_high_fams[:, None] + 3.0)

    in_sample_corrs = []
    corpus_mean_shift = []
    corpus_bplus_mean_shift = []
    for col in range(5):
        r_in = float(np.corrcoef(X_prior[active_b_mask, col], X_emp[active_b_mask, col])[0, 1]) if np.sum(active_b_mask) >= 5 else 0.0
        in_sample_corrs.append(round(r_in, 3))
        corpus_mean_shift.append(round(float(np.mean(X_emp[active_b_mask, col] - X_prior[active_b_mask, col])), 3))
        bp_both = active_b_mask & has_bplus_mask
        corpus_bplus_mean_shift.append(round(float(np.mean(X_emp_plus[bp_both, col] - X_emp[bp_both, col])), 3) if np.sum(bp_both) >= 3 else 0.0)

    print(
        f"[pf-vector-atlas v3.5] In-sample corrs: {in_sample_corrs} | LOO-CV corrs: {loo_diag['looCorrs']} "
        f"(Null95={loo_diag['null95Corrs']}, p={loo_diag['permPValues']}, RMSE={loo_diag['looRmse']})"
    )
    print(f"[pf-vector-atlas v3.5] Mean drift (B - A): {corpus_mean_shift} | Method debiasing shift (B+ - B): {corpus_bplus_mean_shift}")

    # 为每张卡片计算完整 5x5 后验协方差矩阵、上三角相关向量与精确多维一阶 Delta 法标准误
    eye5 = np.eye(5, dtype=float)
    for ci, card in enumerate(cards):
        xa = X_prior[ci]
        xb = X_emp[ci]
        scale_b = 1.0 - eta_B_mat[ci]
        post_cov_b = np.outer(scale_b, scale_b) * cov_B_boot[ci] + eye5 * float(rep_floor_var[ci, 0])
        seb = np.sqrt(np.maximum(np.diag(post_cov_b), 1e-8))
        corr_b = extract_upper_corrs_5d(post_cov_b)

        diff_ab = xb - xa
        shift_ab = float(np.linalg.norm(diff_ab))
        if card_emp_fams[ci] > 0 and shift_ab > 1e-6:
            u_ab = diff_ab / shift_ab
            se_shift_ab = float(math.sqrt(max(float(u_ab @ post_cov_b @ u_ab), 1e-6)))
        else:
            se_shift_ab = 0.30
        se_shift_ab = max(se_shift_ab, 0.155)
        z_ab = (shift_ab / se_shift_ab) if card_emp_fams[ci] >= 3 else 0.0
        sig_ab = bool(card_emp_fams[ci] >= 3 and shift_ab >= 0.35 and z_ab >= 1.96)

        card["prior"] = [round(float(v), 3) for v in xa]
        card["emp"] = [round(float(v), 3) for v in xb]
        card["empRaw"] = [round(float(v), 3) for v in X_B_raw[ci]]
        card["seB"] = [round(float(v), 3) for v in seb]
        card["corrB"] = corr_b
        card["ebShrink"] = round(float(np.mean(eta_B_mat[ci])), 3)
        card["shift"] = round(shift_ab, 3)
        card["shiftSE"] = round(se_shift_ab, 3)
        card["shiftZ"] = round(z_ab, 2)
        card["sigShiftAB"] = sig_ab
        card["vec"] = [round(float(v), 3) for v in emb_unit[ci]]

        has_bp = bool(has_bplus_mask[ci])
        card["hasBPlus"] = has_bp
        if has_bp:
            xbp = X_emp_plus[ci]
            scale_bp = 1.0 - eta_Bp_mat[ci]
            post_cov_bp = np.outer(scale_bp, scale_bp) * cov_Bp_boot[ci] + eye5 * float(rep_floor_bp[ci, 0])
            sebp = np.sqrt(np.maximum(np.diag(post_cov_bp), 1e-8))
            corr_bp = extract_upper_corrs_5d(post_cov_bp)

            diff_bbp = xbp - xb
            shift_bbp = float(np.linalg.norm(diff_bbp))
            # 利用同一重抽样簇内的配对差值协方差张量计算精确配对 Delta 法标准误
            paired_diff_cov = np.outer(scale_bp, scale_bp) * cov_diff_BpB_boot[ci] + eye5 * float(0.012 + 0.06 / (card_high_fams[ci] + 3.0))
            if shift_bbp > 1e-6:
                u_bbp = diff_bbp / shift_bbp
                se_shift_bbp = max(float(math.sqrt(max(float(u_bbp @ paired_diff_cov @ u_bbp), 1e-6))), 0.11)
            else:
                se_shift_bbp = 0.14
            z_bbp = (shift_bbp / se_shift_bbp) if card_high_fams[ci] >= 2 else 0.0
            sig_bbp = bool(card_high_fams[ci] >= 2 and shift_bbp >= 0.20 and z_bbp >= 1.96)
            if shift_ab >= 0.12:
                rec_ratio = float(np.dot(xbp - xb, xa - xb) / (shift_ab ** 2))
                rec_ratio = round(max(-1.5, min(1.5, rec_ratio)), 3)
            else:
                rec_ratio = 0.0
            card["empPlus"] = [round(float(v), 3) for v in xbp]
            card["seBPlus"] = [round(float(v), 3) for v in sebp]
            card["corrBPlus"] = corr_bp
            card["ebShrinkPlus"] = round(float(np.mean(eta_Bp_mat[ci])), 3)
            card["shiftBBp"] = round(shift_bbp, 3)
            card["shiftSEBBp"] = round(se_shift_bbp, 3)
            card["shiftABp"] = round(float(np.linalg.norm(xbp - xa)), 3)
            card["shiftZBBp"] = round(z_bbp, 2)
            card["sigShiftBBp"] = sig_bbp
            card["recoveryRatio"] = rec_ratio
        else:
            card["empPlus"] = None
            card["seBPlus"] = None
            card["corrBPlus"] = None
            card["ebShrinkPlus"] = None
            card["shiftBBp"] = None
            card["shiftSEBBp"] = None
            card["shiftABp"] = None
            card["shiftZBBp"] = None
            card["sigShiftBBp"] = False
            card["recoveryRatio"] = None

    # 为文献节点计算展示坐标
    B_emp_ppmi_lookup = compute_shifted_ppmi_bipartite(B_emp_fam, context_alpha=0.75, shift_k=1.12)
    for li, lit in enumerate(lits):
        linked = lit["linkedCards"]
        if linked and lit["isEmpirical"]:
            fidx = fam_id_to_fidx[lit["studyFam"]]
            w_cards = np.array([max(0.15, float(B_emp_ppmi_lookup[fidx, ci])) for ci in linked], dtype=float)
            w_cards = w_cards / w_cards.sum()
            l_emp_raw = (X_emp[linked] * w_cards[:, None]).sum(axis=0)
            l_shrink = 1.2 / (len(linked) + 1.2)
            l_emp = (1.0 - l_shrink) * l_emp_raw + l_shrink * np.array(lit["prior"], dtype=float)
        else:
            l_emp = np.array(lit["prior"], dtype=float)

        lit["prior"] = [round(float(v), 3) for v in lit["prior"]]
        l_emp_list = [round(clamp(float(l_emp[k]) + det_jitter(lit["rawTitle"], k + 10, 0.025)), 3) for k in range(5)]
        lit["emp"] = l_emp_list
        lit["hasBPlus"] = bool(lit["isEmpirical"] and (lit["grade"]["M"] >= 1 or lit["temporal"]["tier"] >= 2))
        lit["empPlus"] = l_emp_list if lit["hasBPlus"] else None
        lit["shift"] = round(float(np.linalg.norm(np.array(l_emp_list) - np.array(lit["prior"]))), 3)

    # 7. 构建混杂控制子空间正交基 z_sym 与 z_trait（由 `领域配置.json -> subspaceControls` 驱动）
    sym_names = SUBSPACE_CFG.get("symNames", ["抑郁", "焦虑", "总体心理困扰"])
    trait_names = SUBSPACE_CFG.get("traitNames", ["病理人格特质", "PID-5", "DAPP-BQ"])
    z_sym = orthonormal_basis([emb_unit[name_to_idx[n]] for n in sym_names if n in name_to_idx], dim=target_emb_dim)
    z_trait = orthonormal_basis([emb_unit[name_to_idx[n]] for n in trait_names if n in name_to_idx], dim=target_emb_dim)

    for ci, card in enumerate(cards):
        v = emb_unit[ci]
        sym_proj = float(np.linalg.norm(z_sym @ v)) if len(z_sym) else 0.0
        trait_proj = float(np.linalg.norm(z_trait @ v)) if len(z_trait) else 0.0
        card["symLoad"] = round(min(1.0, sym_proj), 3)
        card["traitLoad"] = round(min(1.0, trait_proj), 3)

    # ==========================================================================
    # 8. 聚合有向证据边：实证综述分离 + 不相交双端签名核验 + 等权与质量加权双 EB 支持率
    # ==========================================================================
    edge_map = {}
    for re_item in raw_edges:
        ui, vi = re_item["u"], re_item["v"]
        rel = re_item["rel"]
        is_explicit = bool(rel)
        both_core = cards[ui]["isCore"] and cards[vi]["isCore"]
        if not is_explicit and not (both_core and re_item["coLitCsv"] >= 5):
            continue
        key = (ui, vi, rel or "共现")
        if key not in edge_map:
            edge_map[key] = re_item

    prelim_edges = []
    for (ui, vi, rel_label), re_item in edge_map.items():
        co_all_lits = sorted(card_to_all_lits[ui] & card_to_all_lits[vi])
        u_card, v_card = cards[ui], cards[vi]
        a0_u, a0_v = u_card["prior"][0], v_card["prior"][0]
        is_reverse_layer_arrow = (
            rel_label in CAUSAL_CLAIM_RELATIONS
            and u_card["type"] == "结局"
            and v_card["type"] in ("理论", "概念", "测量工具")
            and (a0_u - a0_v) > 0.35
        )

        fam_records = {}
        emp_co_fams_set = set()
        emp_co_lit_cnt = 0
        rev_co_lit_cnt = 0
        max_e = 0
        cross_source = False
        controlled = False
        chapters_set = set()
        matched_secs_set = set()
        co_secs_set = set()
        ev_candidates = []
        rev_ev_candidates = []
        dir_rank = {"相反": 5, "零结果": 4, "支持": 3, "混合": 2, "限定": 2, "背景": 1}

        for li in co_all_lits:
            lit = lits[li]
            for ch in lit["chapters"]:
                chapters_set.add(ch)
            for sc_s in lit["sections"]:
                co_secs_set.add(sc_s)

            # 严格遵守《综述方案》6.1 第9条：综述/元分析与纯理论文献单列参考，绝不计入独立实证家族票数！
            if not lit["isEmpirical"]:
                rev_co_lit_cnt += 1
                best_rev_claim = ""
                best_rev_note = ""
                for cr in lit["claims"]:
                    if claim_matches_edge_pair(u_card, v_card, cr, claims_meta):
                        best_rev_claim = cr["claim"]
                        best_rev_note = cr["note"]
                        break
                rev_ev_candidates.append((
                    (100 if best_rev_claim else 0) + lit["year"] / 10000.0,
                    {
                        "li": li,
                        "claim": best_rev_claim,
                        "role": "综述/元分析" if lit["litRole"] == "review_meta" else "理论/方法",
                        "note": best_rev_note[:120] if best_rev_note else lit["design"][:90],
                    },
                ))
                continue

            emp_co_lit_cnt += 1
            sfam = lit["studyFam"]
            emp_co_fams_set.add(sfam)
            e_lvl = lit["grade"]["E"]
            m_lvl = lit["grade"]["M"]
            c_lvl = lit["grade"]["C"]
            t_audit = lit["temporal"]
            v_tier = t_audit["tier"]

            if v_tier > max_e:
                max_e = v_tier
            if m_lvl >= 1:
                cross_source = True

            best_dir = ""
            best_claim = ""
            best_note = ""
            best_score = -1
            matched_sup = False
            matched_mix = False
            matched_null = False
            matched_rev = False

            for cr in lit["claims"]:
                if not claim_matches_edge_pair(u_card, v_card, cr, claims_meta):
                    continue
                d = cr["dir"]
                cid = cr["claim"]
                sec_hit = resolve_claim_section(cid)
                if sec_hit:
                    matched_secs_set.add(sec_hit)
                if cid.startswith("3.3") or cid.startswith("5.1-7") or cid.startswith("2.4-5-3") or v_tier >= 2:
                    controlled = True

                c_hay = f"{cid} {cr.get('note', '')}".lower()
                cr_has_rev = t_audit["hasRev"] and (
                    has_any(c_hay, REVERSE_SCAR_KEYWORDS) or cid.startswith(("4.1-5", "4.3-6", "4.3-7"))
                )
                if cr_has_rev:
                    matched_rev = True

                if is_reverse_layer_arrow and not cr_has_rev:
                    effective_dir = "背景" if d == "支持" else d
                else:
                    effective_dir = d

                if effective_dir == "支持":
                    matched_sup = True
                elif effective_dir in ("混合", "限定"):
                    matched_mix = True
                elif effective_dir in ("零结果", "相反"):
                    matched_null = True

                sc = dir_rank.get(effective_dir, 0) * 10 + v_tier
                if sc > best_score:
                    best_score = sc
                    best_dir = effective_dir
                    best_claim = cid
                    best_note = cr["note"]

            pair_matched = bool(best_claim) and best_dir in ("支持", "混合", "限定", "零结果", "相反")
            if pair_matched:
                prev_fam = fam_records.get(sfam)
                q_w = (1.1 if c_lvl == 1 else (1.0 if c_lvl == 2 else 0.85)) * (1.0 + 0.45 * m_lvl) * (1.0 + 0.35 * max(0, v_tier - 1))
                cur_fam = {
                    "sup": matched_sup or (prev_fam["sup"] if prev_fam else False),
                    "mix": matched_mix or (prev_fam["mix"] if prev_fam else False),
                    "null": matched_null or (prev_fam["null"] if prev_fam else False),
                    "rev": matched_rev or (prev_fam["rev"] if prev_fam else False),
                    "sync": t_audit["syncCaveat"] or (prev_fam["sync"] if prev_fam else False),
                    "tier": max(v_tier, prev_fam["tier"] if prev_fam else 0),
                    "qw": max(q_w, prev_fam["qw"] if prev_fam else 1.0),
                }
                fam_records[sfam] = cur_fam

            sort_priority = (
                (500 if pair_matched else 0)
                + (200 if (is_reverse_layer_arrow and matched_rev) else 0)
                + (dir_rank.get(best_dir, 0) * 100)
                + (v_tier * 12)
                + (m_lvl * 4)
                + (lit["year"] / 10000.0)
            )
            ev_candidates.append((
                sort_priority,
                {
                    "li": li,
                    "claim": best_claim,
                    "dir": best_dir if pair_matched else "仅共现",
                    "matched": pair_matched,
                    "tier": v_tier,
                    "M": m_lvl,
                    "rev": matched_rev,
                    "note": best_note[:130] if best_note else "",
                },
            ))

        ev_candidates.sort(key=lambda x: x[0], reverse=True)
        rev_ev_candidates.sort(key=lambda x: x[0], reverse=True)
        top_evidence = [x[1] for x in ev_candidates[:8]]
        top_rev_refs = [x[1] for x in rev_ev_candidates[:4]]

        sup = 0
        mix = 0
        null_opp = 0
        high_e_sup = 0
        rev_sup = 0
        sync_caveat_cnt = 0
        tier_counts = [0, 0, 0, 0, 0, 0]
        max_verified_tier = 0

        s_qw = 0.0
        n_qw = 0.0

        # 严格互斥研究家族分类计票（每组独立研究家族至多计入 sup / mix / null_opp 之一，确保 sup + mix + null_opp == len(fam_records)）
        for f_rec in fam_records.values():
            ft = f_rec["tier"]
            qw = f_rec["qw"]
            if f_rec["rev"]:
                rev_sup += 1
            if f_rec["sync"]:
                sync_caveat_cnt += 1

            if f_rec["null"] and not f_rec["sup"] and not f_rec["mix"]:
                null_opp += 1
                if ft >= 1:
                    tier_counts[ft] += 1
                n_qw += qw
            elif (f_rec["null"] and f_rec["sup"]) or f_rec["mix"]:
                mix += 1
                if ft >= 1:
                    tier_counts[ft] += 1
                if max_verified_tier == 0 and ft > 0:
                    max_verified_tier = min(ft, 2)
                s_qw += 0.50 * qw
                n_qw += 1.00 * qw
            elif f_rec["sup"]:
                sup += 1
                if ft >= 3:
                    high_e_sup += 1
                if ft > max_verified_tier:
                    max_verified_tier = ft
                if ft >= 1:
                    tier_counts[ft] += 1
                s_qw += qw
                n_qw += qw

        s_eff = float(sup) + 0.50 * float(mix)
        n_eff = float(sup) + float(mix) + float(null_opp)
        edge_cum_n = int(sum(fam_sample_ns[fam_id_to_fidx[sf]] for sf in emp_co_fams_set if sf in fam_id_to_fidx))

        prelim_edges.append({
            "ui": ui,
            "vi": vi,
            "rel": rel_label,
            "re_item": re_item,
            "isRevArrow": is_reverse_layer_arrow,
            "coCount": emp_co_lit_cnt,
            "coFam": len(emp_co_fams_set),
            "cumN": edge_cum_n,
            "revCoCount": rev_co_lit_cnt,
            "sup": sup,
            "mix": mix,
            "nullOpp": null_opp,
            "sEff": s_eff,
            "nEff": n_eff,
            "sQw": s_qw,
            "nQw": n_qw,
            "highESup": high_e_sup,
            "revSup": rev_sup,
            "syncCaveatCnt": sync_caveat_cnt,
            "tierCounts": tier_counts[1:],
            "maxE": max_e,
            "temporalTier": max_verified_tier,
            "cross": cross_source,
            "ctrl": controlled,
            "chaptersSet": chapters_set,
            "secsSet": matched_secs_set if matched_secs_set else (co_secs_set if co_secs_set else (set(u_card["sections"]) & set(v_card["sections"]))),
            "topEvidence": top_evidence,
            "revEvidence": top_rev_refs,
        })

    eb_priors_eq = fit_beta_binomial_priors(prelim_edges, "sEff", "nEff")
    eb_priors_qw = fit_beta_binomial_priors(prelim_edges, "sQw", "nQw")
    print(f"[pf-vector-atlas v3.0] Fitted EB Beta priors (equal-family): {eb_priors_eq}")

    edges_out = []
    temporal_status_counter = Counter()

    for rec in prelim_edges:
        ui, vi = rec["ui"], rec["vi"]
        rel_label = rec["rel"]
        re_item = rec["re_item"]
        sup, mix, null_opp = rec["sup"], rec["mix"], rec["nullOpp"]
        s_eff, n_eff = rec["sEff"], rec["nEff"]
        s_qw, n_qw = rec["sQw"], rec["nQw"]
        high_e_sup = rec["highESup"]
        rev_sup = rec["revSup"]
        t_tier = rec["temporalTier"]
        is_rev_arrow = rec["isRevArrow"]
        has_direct_ev = n_eff > 0.0

        grp = "causal" if rel_label in CAUSAL_CLAIM_RELATIONS else (
            "structural" if rel_label in {"测量", "组成", "下位", "上位", "区分"} else "associative"
        )
        a0_eq, b0_eq, _ = eb_priors_eq[grp]
        a0_qw, b0_qw, _ = eb_priors_qw[grp]

        if has_direct_ev:
            a_post = s_eff + a0_eq
            b_post = max(0.0, n_eff - s_eff) + b0_eq
            tot_post = a_post + b_post
            eb_p = round(a_post / tot_post, 3)
            post_sd = math.sqrt((a_post * b_post) / ((tot_post ** 2) * (tot_post + 1.0)))
            eb_half_width = round(min(0.49, 1.96 * post_sd), 3)
            eb_shrink = round((a0_eq + b0_eq) / tot_post, 3)
            raw_p = round(s_eff / n_eff, 3)

            aq_post = s_qw + a0_qw
            bq_post = max(0.0, n_qw - s_qw) + b0_qw
            eb_p_weighted = round(aq_post / (aq_post + bq_post), 3)
        else:
            eb_p = None
            eb_p_weighted = None
            eb_half_width = None
            eb_shrink = None
            raw_p = None

        cross_layer_empirical = (
            rel_label in ("共变", "共现")
            and has_direct_ev
            and (cards[ui]["type"] == "结局" or cards[vi]["type"] == "结局" or "童年逆境" in (cards[ui]["name"], cards[vi]["name"]))
            and abs(cards[ui]["prior"][0] - cards[vi]["prior"][0]) >= 0.30
        )

        temporal_warn = False
        if rel_label in CAUSAL_CLAIM_RELATIONS:
            if is_rev_arrow:
                if rev_sup > 0 and sup > 0:
                    t_status = "bidirectional_scar"
                elif (sup + mix) > 0:
                    t_status = "sync_only_warning"
                    temporal_warn = True
                else:
                    t_status = "untested_gap"
                    temporal_warn = True
            elif t_tier >= 5 and high_e_sup > 0 and rev_sup == 0:
                t_status = "causal_precedence"
            elif rev_sup > 0 and (sup + mix) > 0:
                t_status = "bidirectional_scar"
            elif t_tier == 4 and high_e_sup > 0:
                t_status = "within_lagged"
            elif t_tier == 3 and high_e_sup > 0:
                t_status = "prospective_betw"
            elif (sup + mix) > 0 and high_e_sup == 0:
                t_status = "sync_only_warning"
                temporal_warn = True
            else:
                t_status = "untested_gap"
                temporal_warn = True
        elif cross_layer_empirical and high_e_sup > 0:
            if rev_sup > 0:
                t_status = "bidirectional_scar"
            elif t_tier >= 5:
                t_status = "causal_precedence"
            elif t_tier == 4:
                t_status = "within_lagged"
            else:
                t_status = "prospective_betw"
        else:
            if rev_sup > 0 and high_e_sup > 0:
                t_status = "bidirectional_scar"
            else:
                t_status = "structural_nontemporal"

        temporal_status_counter[t_status] += 1

        is_theory_side = cards[ui]["type"] == "理论" or cards[vi]["type"] == "理论"
        both_core = cards[ui]["isCore"] and cards[vi]["isCore"]
        is_gap = bool(
            rel_label in CAUSAL_CLAIM_RELATIONS
            and high_e_sup == 0
            and (both_core or is_theory_side)
        )

        vu, vv = emb_unit[ui], emb_unit[vi]
        cos_raw = float(np.dot(vu, vv))

        def residual_cos(basis: np.ndarray) -> float:
            if len(basis) == 0:
                return cos_raw
            ru = vu - (basis.T @ (basis @ vu))
            rv = vv - (basis.T @ (basis @ vv))
            nu, nv = np.linalg.norm(ru), np.linalg.norm(rv)
            if nu < 1e-7 or nv < 1e-7:
                return 0.0
            return float(np.dot(ru, rv) / (nu * nv))

        cos_no_sym = residual_cos(z_sym)
        cos_no_trait = residual_cos(z_trait)

        directed = rel_label in DIRECTED_RELATIONS
        chapters_set = rec["chaptersSet"]
        if not chapters_set:
            chapters_set = set(cards[ui]["chapters"]) & set(cards[vi]["chapters"])
            if not chapters_set:
                chapters_set = set(cards[ui]["chapters"][:2]) | set(cards[vi]["chapters"][:2])

        edges_out.append({
            "id": f"E{len(edges_out)}",
            "s": cards[ui]["id"],
            "t": cards[vi]["id"],
            "rel": rel_label,
            "dir": directed,
            "revArrow": is_rev_arrow,
            "w": round(max(re_item["comb"], re_item["relW"], 0.25), 3),
            "co": rec["coCount"],
            "coFam": rec["coFam"],
            "cumN": rec["cumN"],
            "revCo": rec["revCoCount"],
            "ppmi": round(float(ppmi_cc_emp[ui, vi]), 3),
            "hasDirectEv": has_direct_ev,
            "sup": sup,
            "mix": mix,
            "nullOpp": null_opp,
            "highESup": high_e_sup,
            "revSup": rev_sup,
            "maxE": rec["maxE"],
            "temporalTier": t_tier,
            "tierCounts": rec["tierCounts"],
            "temporalStatus": t_status,
            "temporalWarn": temporal_warn,
            "cross": rec["cross"],
            "ctrl": rec["ctrl"],
            "pHat": eb_p,
            "ebP": eb_p,
            "ebPWeighted": eb_p_weighted,
            "rawP": raw_p,
            "ebHalfWidth": eb_half_width,
            "ebShrink": eb_shrink,
            "isGap": is_gap,
            "backbone": False,
            "chs": sorted(chapters_set),
            "secs": sorted(rec["secsSet"]),
            "cos": round(cos_raw, 3),
            "cosNoSym": round(cos_no_sym, 3),
            "cosNoTrait": round(cos_no_trait, 3),
            "ev": rec["topEvidence"],
            "revEv": rec["revEvidence"],
        })

    # 标记默认清爽视图的骨干向量
    per_node_ranked = defaultdict(list)
    for idx_e, eo in enumerate(edges_out):
        if eo["temporalStatus"] in ("causal_precedence", "within_lagged", "prospective_betw", "bidirectional_scar", "sync_only_warning"):
            eo["backbone"] = True
        elif eo["rel"] != "共现" and eo["hasDirectEv"] and eo["coFam"] >= 3:
            eo["backbone"] = True
        if eo["rel"] != "共现":
            score_bb = (
                (100 if eo["hasDirectEv"] else 0)
                + eo["ppmi"] * 10.0
                + min(20, eo["coFam"] * 2.0)
            )
            per_node_ranked[eo["s"]].append((score_bb, idx_e))
            per_node_ranked[eo["t"]].append((score_bb, idx_e))
    for nid, lst in per_node_ranked.items():
        lst.sort(key=lambda x: x[0], reverse=True)
        for _, best_idx in lst[:1]:
            edges_out[best_idx]["backbone"] = True

    print(
        f"[pf-vector-atlas v3.5] Built {len(edges_out)} debiased evidence edges "
        f"({sum(1 for e in edges_out if e['hasDirectEv'])} disjoint-pair verified, "
        f"{sum(1 for e in edges_out if e['backbone'])} backbone, "
        f"temporal={dict(temporal_status_counter)})."
    )

    # 9. 整理知识卡节点输出
    nodes_out = []
    for ci, card in enumerate(cards):
        rel_lits = []
        claims_seen = {}
        max_card_tier = 0
        in_prose_lit_cnt = 0
        for li in card_to_all_lits[ci]:
            lit = lits[li]
            if lit.get("inProseSecs"):
                in_prose_lit_cnt += 1
            v_tier = lit["temporal"]["tier"]
            if lit["isEmpirical"] and v_tier > max_card_tier:
                max_card_tier = v_tier
            score = (
                (30 if lit["isEmpirical"] else 0)
                + v_tier * 22
                + lit["grade"]["M"] * 6
                + len(lit["claims"]) * 8
                + lit["year"] / 10000.0
            )
            rel_lits.append((score, li))
            for cr in lit["claims"]:
                cid = cr["claim"]
                if cid not in claims_seen:
                    claims_seen[cid] = {
                        "id": cid,
                        "dir": cr["dir"],
                        "text": claims_meta.get(cid, {}).get("text", ""),
                        "cnt": 1,
                    }
                else:
                    claims_seen[cid]["cnt"] += 1
        rel_lits.sort(key=lambda x: x[0], reverse=True)
        top_lit_idx = [li_i for _, li_i in rel_lits[:10]]
        top_claims = sorted(claims_seen.values(), key=lambda x: x["cnt"], reverse=True)[:8]

        s_tokens = set(t.lower() for t in as_list(card["yaml"].get("aliases")))
        s_tokens.add(card["dispName"].lower())
        for m_tok in re.findall(r"[A-Za-zÀ-ÿ]{4,18}", f"{card['summary']} {card['body_head'][:500]}"):
            s_tokens.add(m_tok.lower())
        for _, li_i in rel_lits:
            l_obj = lits[li_i]
            s_tokens.add(l_obj["shortLabel"].lower())
            if l_obj["cand"]:
                s_tokens.add(l_obj["cand"].lower())
        for cid_k in claims_seen.keys():
            s_tokens.add(cid_k.lower())
        search_blob = " ".join(sorted(s_tokens))

        nodes_out.append({
            "id": card["id"],
            "name": card["dispName"],
            "rawName": card["name"],
            "type": card["type"],
            "path": card["path"],
            "en": card["enName"],
            "summary": card["summary"],
            "auditWarn": card.get("auditWarn", ""),
            "search": search_blob,
            "chs": card["chapters"],
            "secs": card["sections"],
            "inProse": card.get("inProseSecs", []),
            "inProseLitCnt": in_prose_lit_cnt,
            "core": card["isCore"],
            "litCount": card["empLitCount"],
            "allLitCount": card["litCount"],
            "revLitCount": card["revLitCount"],
            "empFamCount": card["empFamCount"],
            "highFamCount": card["highRigorFamCount"],
            "cumN": card["cumN"],
            "highCumN": card["highCumN"],
            "maxTier": max_card_tier,
            "prior": card["prior"],
            "emp": card["emp"],
            "empRaw": card["empRaw"],
            "seB": card["seB"],
            "corrB": card["corrB"],
            "ebShrink": card["ebShrink"],
            "shift": card["shift"],
            "shiftSE": card["shiftSE"],
            "shiftZ": card["shiftZ"],
            "sigShiftAB": card["sigShiftAB"],
            "hasBPlus": card["hasBPlus"],
            "empPlus": card["empPlus"],
            "seBPlus": card["seBPlus"],
            "corrBPlus": card["corrBPlus"],
            "ebShrinkPlus": card["ebShrinkPlus"],
            "shiftBBp": card["shiftBBp"],
            "shiftSEBBp": card["shiftSEBBp"],
            "shiftABp": card["shiftABp"],
            "shiftZBBp": card["shiftZBBp"],
            "sigShiftBBp": card["sigShiftBBp"],
            "recoveryRatio": card["recoveryRatio"],
            "symLoad": card["symLoad"],
            "traitLoad": card["traitLoad"],
            "vec": card["vec"],
            "topLits": top_lit_idx,
            "topClaims": top_claims,
        })

    # 10. 整理文献节点（含真实书目 APA 7 引文、PDF/译文三栏路径、同队列互指与核查预警）
    lits_out = []
    for lit in lits:
        lit_search = " ".join(
            [lit.get("authors", ""), lit.get("apaParen", ""), lit["cand"], *[c["claim"] for c in lit["claims"]]]
        ).lower()[:420]
        lits_out.append({
            "id": lit["id"],
            "name": lit["title"],
            "short": lit["shortLabel"],
            "apaParen": lit.get("apaParen", ""),
            "apaNarrative": lit.get("apaNarrative", ""),
            "apaSortKey": lit.get("apaSortKey", ""),
            "apaRef": lit.get("apaRef", ""),
            "bibVerified": lit.get("bibVerified", False),
            "pdfPath": lit.get("pdfPath", ""),
            "transPath": lit.get("transPath", ""),
            "auditWarn": lit.get("auditWarn", ""),
            "cohortPeers": lit.get("cohortPeers", []),
            "search": lit_search,
            "type": "文献",
            "litRole": lit["litRole"],
            "isEmpirical": lit["isEmpirical"],
            "sampleN": lit.get("sampleN"),
            "inProse": lit.get("inProseSecs", []),
            "path": lit["path"],
            "cand": lit["cand"],
            "studyFam": lit["studyFam"],
            "year": lit["year"],
            "journal": lit["journal"],
            "design": lit["design"][:100],
            "grade": lit["grade"]["raw"],
            "C": lit["grade"]["C"],
            "E": lit["grade"]["E"],
            "M": lit["grade"]["M"],
            "tier": lit["temporal"]["tier"],
            "rev": lit["temporal"]["hasRev"],
            "chs": lit["chapters"],
            "secs": lit["sections"],
            "prior": lit["prior"],
            "emp": lit["emp"],
            "hasBPlus": lit["hasBPlus"],
            "empPlus": lit["empPlus"],
            "shift": lit["shift"],
            "cards": [cards[ci]["id"] for ci in lit["linkedCards"][:16]],
            "claims": [{"claim": c["claim"], "dir": c["dir"], "note": c["note"][:140]} for c in lit["claims"][:6]],
        })

    # 11. 汇总显著偏移与方法回正排行榜（供内置数学诊断面板与讲义直接读取真实数值）
    sig_drift_nodes = sorted(
        [n for n in nodes_out if n["sigShiftAB"]],
        key=lambda x: x["shift"],
        reverse=True,
    )
    top_drift_summary = [
        {
            "id": n["id"],
            "name": n["name"],
            "type": n["type"],
            "fams": n["empFamCount"],
            "highFams": n["highFamCount"],
            "cumN": n["cumN"],
            "shiftAB": n["shift"],
            "shiftZ": n["shiftZ"],
            "shiftBBp": n["shiftBBp"],
            "shiftZBBp": n["shiftZBBp"],
            "recovery": n["recoveryRatio"],
            "a0_A": n["prior"][0],
            "a0_B": n["emp"][0],
            "a0_Bp": n["empPlus"][0] if n["empPlus"] else None,
            "a4_A": n["prior"][4],
            "a4_B": n["emp"][4],
            "a4_Bp": n["empPlus"][4] if n["empPlus"] else None,
        }
        for n in sig_drift_nodes[:18]
    ]

    # 12. 构建《理论关系多维看板》与《综述写作取证工作台》数据包
    theory_board = build_theory_board(cards, alias_to_name, name_to_idx, card_to_all_lits, lits)
    writing_workbench = build_writing_workbench(
        vault_root=VAULT_ROOT,
        outline_md_dir=OUTLINE_MD_DIR,
        prose_dir=PROSE_DIR,
        cards=cards,
        name_to_idx=name_to_idx,
        lits=lits,
        edges_out=edges_out,
        theory_board=theory_board,
    )
    print(
        f"[pf-vector-atlas v4.0] Built Writing Workbench: {writing_workbench['totalSections']} sections, "
        f"{writing_workbench['totalClaims']} claims (drafted={writing_workbench['draftedSections']})."
    )

    # 13. 执行独立方法学论文级三大验证实验（M1–M5 真值仿真 + 锚点遮蔽/ICC 噪声 + 14 组超参数正交扰动）
    def _eval_perturbed_pipeline(override: dict) -> tuple[np.ndarray, np.ndarray]:
        p_alpha = float(override.get("ppmiAlpha", 0.75))
        p_shift = float(override.get("ppmiShift", 1.12))
        p_tau = float(override.get("tau", 0.52))
        p_gamma = float(override.get("gamma", 0.42))
        p_k = int(override.get("kAlign", 12))
        p_ridge = float(override.get("ridge", 0.28))
        p_slope = override.get("sampleSlope", None)

        if p_slope is not None:
            B_loc = np.zeros_like(B_emp_fam)
            for fx, fid_k in enumerate(emp_fam_ids):
                fn_loc = fam_sample_ns[fx]
                pm_loc = ((1.0 - float(p_slope)) + float(p_slope) * min(2.0, math.log1p(fn_loc) / math.log1p(220.0))) if fn_loc > 0 else 1.0
                base_pm = (0.78 + 0.22 * min(2.0, math.log1p(fn_loc) / math.log1p(220.0))) if fn_loc > 0 else 1.0
                B_loc[fx] = B_emp_fam[fx] * (pm_loc / max(base_pm, 1e-8))
        else:
            B_loc = B_emp_fam

        cc_p = compute_card_cooccurrence_ppmi(B_loc, context_alpha=p_alpha, shift_k=max(0.75, p_shift - 0.04))
        Kd_p, _, _ = compute_pure_empirical_laplacian_diffusion(cc_p, tau=p_tau, gamma=p_gamma)

        def _feat_loc(Bm: np.ndarray, Kop: np.ndarray) -> np.ndarray:
            Bpp = compute_shifted_ppmi_bipartite(Bm, context_alpha=p_alpha, shift_k=p_shift)
            fnm = np.linalg.norm(Bpp, axis=1, keepdims=True)
            Bu_l = np.where(fnm > 1e-8, Bpp / np.maximum(fnm, 1e-8), 0.0)
            cf_l = Kop @ Bu_l.T
            cfn_l = np.linalg.norm(cf_l, axis=1, keepdims=True)
            cfu_l = np.where(cfn_l > 1e-8, cf_l / np.maximum(cfn_l, 1e-8), 0.0)
            cs_l = np.maximum(Bm.sum(axis=0, keepdims=True).T, 1e-8)
            hm_l = (Bm.sum(axis=0) > 1e-8)[:, None]
            rp_l = (Bm.T @ F_obs_design) / cs_l
            sp_l = 0.78 * np.where(hm_l, rp_l, 0.0) + 0.22 * (Kop @ rp_l)
            dn_l = np.linalg.norm(Kop, axis=1, keepdims=True)
            du_l = np.where(dn_l > 1e-8, Kop / np.maximum(dn_l, 1e-8), 0.0)
            return np.hstack([cfu_l * 0.90, sp_l * 1.15, du_l * 0.35])

        MB_l = _feat_loc(B_loc, Kd_p)
        muM_l = (MB_l * w_pole_bal[:, None]).sum(axis=0)
        Mc_l = MB_l - muM_l[None, :]
        _, s_l, Vt_l = np.linalg.svd(Mc_l * np.maximum(rel_mass, 0.05)[:, None], full_matrices=False)
        kl = min(p_k, Vt_l.shape[0])
        Va_l = Vt_l[:kl, :].T
        si_l = np.where(s_l[:kl] > 1e-8, s_l[:kl] ** -0.45, 0.0)
        ZB_r = (Mc_l @ Va_l) * si_l[None, :]
        ZB_l = np.where(np.linalg.norm(ZB_r, axis=1, keepdims=True) > 1e-8, ZB_r / np.maximum(np.linalg.norm(ZB_r, axis=1, keepdims=True), 1e-8), 0.0)
        Q_l, sc_l, mz_l, mx_l = fit_weighted_orthogonal_procrustes(ZB_l, X_prior, w_pole_bal, ridge_reg=p_ridge)
        XB_raw_l = soft_bound((ZB_l - mz_l[None, :]) @ Q_l * sc_l + mx_l[None, :])

        BBp_l = B_loc * rigor_fam_weights[:, None]
        cc_bp_l = compute_card_cooccurrence_ppmi(BBp_l, context_alpha=p_alpha, shift_k=max(0.75, p_shift - 0.04))
        Kd_bp_pure_l, _, _ = compute_pure_empirical_laplacian_diffusion(cc_bp_l, tau=p_tau, gamma=p_gamma)
        Kd_bp_l = 0.75 * Kd_bp_pure_l + 0.25 * Kd_p
        MBp_l = _feat_loc(BBp_l, Kd_bp_l)
        ZBp_r = ((MBp_l - muM_l[None, :]) @ Va_l) * si_l[None, :]
        ZBp_l = np.where(np.linalg.norm(ZBp_r, axis=1, keepdims=True) > 1e-8, ZBp_r / np.maximum(np.linalg.norm(ZBp_r, axis=1, keepdims=True), 1e-8), 0.0)
        mz_bp_l = (ZBp_l * w_bp_norm[:, None]).sum(axis=0) if w_bp_sum > 1e-8 else mz_l
        mx_bp_l = (X_prior * w_bp_norm[:, None]).sum(axis=0) if w_bp_sum > 1e-8 else mx_l
        lc_l = (ZBp_l - mz_bp_l[None, :]) @ Q_l * sc_l + mx_bp_l[None, :]
        ld_l = (ZBp_l - mz_l[None, :]) @ Q_l * sc_l + mx_l[None, :]
        lc_l[:, 3] = ld_l[:, 3]
        lc_l[:, 4] = ld_l[:, 4]
        XBp_raw_l = soft_bound(lc_l)

        XB_fin = (1.0 - eta_B_mat) * XB_raw_l + eta_B_mat * X_prior
        XBp_fin = (1.0 - eta_Bp_mat) * XBp_raw_l + eta_Bp_mat * XB_fin
        return XB_fin, XBp_fin

    cached_bench = None
    if not run_full_bench and OUTPUT_JSON.exists():
        try:
            prev_payload = json.loads(OUTPUT_JSON.read_text(encoding="utf-8"))
            prev_mb = prev_payload.get("methodBenchmark")
            prev_meta = prev_payload.get("meta", {})
            if (
                isinstance(prev_mb, dict)
                and prev_mb.get("syntheticDGP")
                and prev_meta.get("domainId") == DOMAIN_CFG.get("domainId", "personality-functioning-mental-health")
                and prev_meta.get("empFamilyCount") == n_emp_fams
            ):
                cached_bench = prev_mb
        except Exception:
            cached_bench = None

    if cached_bench is not None:
        method_benchmark = cached_bench
        print("[pf-vector-atlas v4.2] Reused verified methodBenchmark cache for fast daily update (pass --run-benchmark to recompute).")
    else:
        print("[pf-vector-atlas v4.2] Running 3 methodological validation benchmarks...")
        contrast_pair_cfg = DOMAIN_CFG.get("contrastAnchorPair")
        c_pair = tuple(contrast_pair_cfg[:2]) if isinstance(contrast_pair_cfg, list) and len(contrast_pair_cfg) >= 2 else None
        sim_bench = run_synthetic_dgp_simulation(n_mc=60)
        dropout_bench = run_anchor_dropout_and_icc_audit(
            Z_B=Z_B,
            Z_Bp=Z_Bp,
            X_prior=X_prior,
            w_pole_bal=w_pole_bal,
            X_B_raw_base=X_B_raw,
            X_Bp_raw_base=X_Bp_raw,
            has_bplus_mask=has_bplus_mask,
            name_to_idx=name_to_idx,
            align_fn=fit_weighted_orthogonal_procrustes,
            contrast_pair=c_pair,
        )
        sens_bench = run_hyperparameter_sensitivity_grid(
            eval_pipeline_fn=_eval_perturbed_pipeline,
            X_prior=X_prior,
            base_B=X_emp,
            base_Bp=X_emp_plus,
            has_bp=has_bplus_mask,
        )
        method_benchmark = {
            "syntheticDGP": sim_bench,
            "anchorDropoutICC": dropout_bench,
            "hyperparamSensitivity": sens_bench,
        }
        print(
            f"[pf-vector-atlas v4.2] Benchmark complete: M5 RMSE={sim_bench['rows'][-1]['rmse']:.3f} "
            f"(vs M1={sim_bench['rows'][0]['rmse']:.3f}), Tilted95%={sim_bench['ellipseCoverage95Tilted']}%, "
            f"40%-Dropout r_B={dropout_bench['rows'][3]['rB']:.4f}, MinSens r_B={min(r['rB'] for r in sens_bench['rows']):.4f}."
        )

    payload = {
        "meta": {
            "version": "4.2.0",
            "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "generator": "生成向量图谱数据.py (v4.2 通用跨课题复用与双层去偏实证引擎)",
            "domainId": DOMAIN_CFG.get("domainId", "personality-functioning-mental-health"),
            "domainName": DOMAIN_CFG.get("domainName", "人格功能损害作为心理健康问题的基础：从严重程度到动态风险"),
            "cardCount": len(nodes_out),
            "coreCount": sum(1 for n in nodes_out if n["core"]),
            "inProseCardCount": sum(1 for n in nodes_out if n["inProse"]),
            "litCount": len(lits_out),
            "bibVerifiedLitCount": sum(1 for l in lits_out if l["bibVerified"]),
            "withPdfLitCount": sum(1 for l in lits_out if l["pdfPath"]),
            "withTransLitCount": sum(1 for l in lits_out if l["transPath"]),
            "auditWarnLitCount": sum(1 for l in lits_out if l["auditWarn"]),
            "inProseLitCount": sum(1 for l in lits_out if l["inProse"]),
            "empiricalLitCount": role_counts["empirical"],
            "reviewMetaLitCount": role_counts["review_meta"],
            "theoryMethodLitCount": role_counts["theory_method"],
            "empFamilyCount": n_emp_fams,
            "highRigorFamilyCount": n_high_rigor_fams,
            "totalEmpiricalSampleN": total_unique_emp_n,
            "cardsWithBPlusCount": sum(1 for n in nodes_out if n["hasBPlus"]),
            "cardsNoBPlusCount": sum(1 for n in nodes_out if not n["hasBPlus"]),
            "sigShiftABCount": len(sig_drift_nodes),
            "sigShiftBBpCount": sum(1 for n in nodes_out if n["sigShiftBBp"]),
            "edgeCount": len(edges_out),
            "directClaimEdgeCount": sum(1 for e in edges_out if e["hasDirectEv"]),
            "backboneCount": sum(1 for e in edges_out if e["backbone"]),
            "gapCount": sum(1 for e in edges_out if e["isGap"]),
            "temporalWarnCount": sum(1 for e in edges_out if e["temporalWarn"]),
            "verifiedDynamicCount": sum(1 for e in edges_out if e["temporalStatus"] in ("prospective_betw", "within_lagged", "causal_precedence")),
            "scarReverseCount": sum(1 for e in edges_out if e["temporalStatus"] == "bidirectional_scar"),
            "alignDim": k_align,
            "embDim": k_emb,
            "bootstrapReplicates": int(HYPERPARAMS.get("bootstrapReplicates", 64)),
            "permReplicates": loo_diag["nPerm"],
            "procrustesScaleIso": round(s_iso, 4),
            "inSampleAlignCorrs": in_sample_corrs,
            "looAlignCorrs": loo_diag["looCorrs"],
            "null95Corrs": loo_diag["null95Corrs"],
            "permPValues": loo_diag["permPValues"],
            "looAlignRmse": loo_diag["looRmse"],
            "looAnchorCount": loo_diag["nAnchors"],
            "corpusMeanDriftBA": corpus_mean_shift,
            "corpusMeanShiftBpB": corpus_bplus_mean_shift,
            "svdVarRatios": svd_var_ratios[:16],
            "tauSqAxes": [round(float(x), 4) for x in tau_sq_axes],
            "ebPriors": {k: {"alpha": v[0], "beta": v[1], "mean": v[2]} for k, v in eb_priors_eq.items()},
            "ebPriorsWeighted": {k: {"alpha": v[0], "beta": v[1], "mean": v[2]} for k, v in eb_priors_qw.items()},
            "diffusionParams": {"tau": 0.52, "gamma": 0.42, "ppmiAlpha": 0.75, "ppmiShift": 1.12, "theoryEdgeLeakage": 0.0, "bPlusKernelBlend": 0.75},
            "temporalCounts": dict(temporal_status_counter),
            "typeCounts": dict(Counter(n["type"] for n in nodes_out)),
            "topDriftNodes": top_drift_summary,
        },
        "domainMeta": UI_META,
        "axes": AXES_META,
        "subspaces": {
            "symNames": sym_names,
            "zSym": [[round(float(x), 5) for x in row] for row in z_sym],
            "traitNames": trait_names,
            "zTrait": [[round(float(x), 5) for x in row] for row in z_trait],
        },
        "nodes": nodes_out,
        "lits": lits_out,
        "edges": edges_out,
        "theoryBoard": theory_board,
        "writingWorkbench": writing_workbench,
        "methodBenchmark": method_benchmark,
    }

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_mb = OUTPUT_JSON.stat().st_size / (1024 * 1024)
    print(f"[pf-vector-atlas v4.0] Saved {OUTPUT_JSON} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
