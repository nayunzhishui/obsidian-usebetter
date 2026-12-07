> **作者**: Antigravity | **时间**: 2026-12-07 | **来源**: Google DeepMind Agent

# obsidian-usebetter

面向学术研究、文献精读、综述写作与人机即时协作的 Obsidian 插件套件（Monorepo），整合 **协作批注与即时伴聊**、**类 Zotero 全能文献管理与沉浸阅读**、**多维向量图谱与综述写作取证台** 三大插件，全部支持自由配置自定义 API（DeepSeek / Gemini / OpenAI / 通义千问 / Ollama / 本地 CLI）且零供应商绑定。

---

## 插件矩阵与联动关系

```mermaid
flowchart LR
  SL["scholar-library v1.1\n全能文献管理与沉浸阅读"] -->|"划词译文 / 摘要 / AI拆解\n带选区坐标唤醒就地批注浮窗"| CA["collab-annotations v2.1\n协作批注与即时伴聊"]
  CA -->|"共享多模型 API 预设\n(OpenAI 兼容 / 本地 CLI)"| SL
  SL -->|"生成标准论文精读证据卡\nAPA 7 / GB/T 7714 引文"| PF["pf-vector-atlas v4.2\n多维向量图谱与综述写作取证台"]
  CA -->|"SSE 流式伴聊 + 自主查库/联网\n+ 原位折叠 Callout 落盘"| AG["内置流式代理 / 外部 Agent\n(DeepSeek · Gemini · Claude Code · Codex)"]
```

| 插件目录 | 插件 ID | 版本 | 核心定位 |
| :--- | :--- | :--- | :--- |
| [plugins/collab-annotations](plugins/collab-annotations) | `collab-annotations` | `2.1.0` | **协作批注与即时伴聊**：Linear × Notion 极简编辑风界面；划词/PDF框选/译文划词直接弹出**就地流式对话浮窗**，支持 `即时伴聊`/`静默批注` 一键切换、`SSE` 实时流式输出与可折叠思考过程、自主 Tool Calling 检索全库（`search_vault` / `read_note`）与联网检索（OpenAlex/Wikipedia/DuckDuckGo 或可选 Tavily/博查）、单线程升级至本地 CLI、干净结论原位 Callout 落盘（思考链不污染笔记） |
| [plugins/scholar-library](plugins/scholar-library) | `scholar-library` | `1.1.0` | **全能文献管理与沉浸阅读**：极简编辑风类 Zotero 三栏管理台（收拢单行顶栏、原生菜单、克制低饱和分区徽章与无框双语伴读流）；DOI/arXiv/PMID/BibTeX/RIS/知网 `.enw`/本地 PDF/Zotero 7 Local API 多源入库；三层期刊分区与 IF；划词与整页双语对照翻译，译文/摘要划词带精确坐标直连 `collab-annotations` 就地流式浮窗 |
| [plugins/pf-vector-atlas](plugins/pf-vector-atlas) | `pf-vector-atlas` | `4.3.0` | **多维向量图谱与综述写作取证台**：跨课题可配置 2D/3D 双层去偏谱嵌入图谱（3D 安全区居中与自由平移）、理论关系看板、综述写作取证工作台（快捷键 `W`，含 PDF 原页荧光高光 + 双语译文/精读笔记三端持久联动高亮）、APA 7 题录核对与方法学验证脚本 |

---

## 快速安装

### 方式一：一键脚本安装（Windows PowerShell）

```powershell
git clone https://github.com/nayunzhishui/obsidian-usebetter.git
cd obsidian-usebetter
.\安装插件脚本.ps1 -VaultPath "D:\你的Obsidian知识库路径"
```

可按需只安装部分插件，例如仅安装批注与文献插件：

```powershell
.\安装插件脚本.ps1 -VaultPath "D:\你的Obsidian知识库路径" -Plugins collab-annotations,scholar-library
```

安装完成后，在 Obsidian 中按 `Ctrl+P` 执行 **重新加载而不保存** 即可生效。

### 方式二：手动复制安装

将 `plugins/<插件名>/` 下的 `manifest.json`、`main.js`、`styles.css`（`pf-vector-atlas` 另含 `.py` 与 `领域配置模板.json`）复制到你的 Obsidian 仓库 `.obsidian/plugins/<插件名>/`，然后在 Obsidian 设置 → 第三方插件中启用即可。

---

## 自由配置自定义 API（一次配置，多插件共享）

1. 打开 Obsidian 设置 → **协作批注与即时伴聊** → **多模型预设中心**；
2. 点击顶部一键预设模板（`+ DeepSeek` / `+ Gemini Flash` / `+ 通义千问` / `+ Ollama 本地` / `+ 自定义 API` / `+ 本地 CLI`）并填入 API Key，支持任意兼容 `/v1/chat/completions` 的云端或本地流式服务及本地 `claude` / `codex` CLI；
3. 开启 `scholar-library` 中的「优先共享协作批注插件模型预设」（默认开启），文献划词翻译、整页双语对照与 AI 实证拆解会自动复用同一套模型列表，无需重复填写 API Key。

---

## 本地构建与自动化测试

```bash
# 1. 构建并测试协作批注与即时伴聊插件 v2.1
cd plugins/collab-annotations
npm install
npm run typecheck
npm run build
npm test

# 2. 构建并测试文献管理与阅读插件 v1.1
cd ../scholar-library
npm install
npm run typecheck
npm run build
npm test
```

> 隐私安全说明：本仓库 `.gitignore` 默认排除所有 `data.json`、`library-db.json`、`graph-data.json` 与个人课题配置，避免 API Key 或私有研究数据意外提交至公开仓库。

## License

[MIT](LICENSE)
