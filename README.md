> **作者**: Antigravity | **时间**: 2026-12-06 | **来源**: Google DeepMind Agent

# obsidian-usebetter

面向学术研究、文献精读、综述写作与人机协作的 Obsidian 插件套件（Monorepo），整合 **协作批注与 Agent 回复**、**类 Zotero 全能文献管理与沉浸阅读**、**多维向量图谱与综述写作取证台** 三大插件，全部支持自由配置自定义 API（OpenAI / DeepSeek / Gemini / Claude / Ollama / 本地 CLI）且零供应商绑定。

---

## 插件矩阵与联动关系

```mermaid
flowchart LR
  SL["scholar-library\n全能文献管理与沉浸阅读"] -->|"划词译文 / 摘要 / AI拆解\n直连写入原位批注"| CA["collab-annotations v2\n协作批注与智能体回复"]
  CA -->|"共享多模型 API 预设\n(OpenAI 兼容 / 本地 CLI)"| SL
  SL -->|"生成标准论文精读证据卡\nAPA 7 / GB/T 7714 引文"| PF["pf-vector-atlas\n多维向量图谱与综述写作取证台"]
  CA -->|"原位折叠 Callout +\n待办索引协议"| AG["外部 Agent / 人类协作者\n(Antigravity · Claude Code · Codex)"]
```

| 插件目录 | 插件 ID | 版本 | 核心定位 |
| :--- | :--- | :--- | :--- |
| [plugins/collab-annotations](plugins/collab-annotations) | `collab-annotations` | `2.0.0` | **协作批注与智能体回复**：Markdown（阅读/编辑视图）、PDF（划词 + 框选裁切截图）及外部译文面板统一原位折叠 Callout 批注；分类多色标记、悬停预览气泡、单条编辑/删除、一键采纳写回正文、汇总导出、多模型 API 预设共享中心 |
| [plugins/scholar-library](plugins/scholar-library) | `scholar-library` | `1.0.0` | **全能文献管理与沉浸阅读**：类 Zotero 三栏管理台（收藏夹树、可定制多维文献表格、彩色期刊分区与 IF、阅读进度条与统计看板）；DOI/arXiv/PMID/BibTeX/RIS/知网 `.enw`/本地 PDF/Zotero 7 Local API 多源入库；三层期刊分区（离线表 + EasyScholar + OpenAlex）；划词与整页双语翻译、AI 实证拆解、OpenAlex 引文网络、APA 7 / GB/T 7714 / IEEE 参考文献生成 |
| [plugins/pf-vector-atlas](plugins/pf-vector-atlas) | `pf-vector-atlas` | `4.2.0` | **多维向量图谱与综述写作取证台**：跨课题可配置 2D/3D 双层去偏谱嵌入图谱、理论关系看板、综述写作取证工作台（快捷键 `W`）、APA 7 题录核对与方法学验证脚本 |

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

1. 打开 Obsidian 设置 → **协作批注与智能体回复** → **多模型 API 预设中心**；
2. 点击「+ 添加 OpenAI 兼容 API」或「+ 添加本地 CLI」，支持任意兼容 `/v1/chat/completions` 的云端或本地服务（OpenAI、DeepSeek、Gemini、Claude、OpenRouter、Ollama 等）以及本地 `claude` / `codex` CLI；
3. 开启 `scholar-library` 中的「优先共享协作批注插件模型预设」（默认开启），文献划词翻译、整页双语对照与 AI 实证拆解会自动复用同一套模型列表，无需重复填写 API Key。

---

## 本地构建与自动化测试

```bash
# 1. 构建并测试协作批注插件 v2
cd plugins/collab-annotations
npm install
npm run typecheck
npm run build
npm test

# 2. 构建并测试文献管理与阅读插件
cd ../scholar-library
npm install
npm run typecheck
npm run build
npm test
```

> 隐私安全说明：本仓库 `.gitignore` 默认排除所有 `data.json`、`library-db.json`、`graph-data.json` 与个人课题配置，避免 API Key 或私有研究数据意外提交至公开仓库。

## License

[MIT](LICENSE)
