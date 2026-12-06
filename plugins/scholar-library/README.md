> **作者**: Antigravity | **时间**: 2026-12-06 | **来源**: Google DeepMind Agent

# 全能文献管理与沉浸阅读（`scholar-library` v1.0.0）

在 Obsidian 中构建类 Zotero 的全链路学术文献管理与精读工作台，支持独立原生库与 Zotero 兼容同步，并与 `collab-annotations`（协作批注与智能体回复）无缝共享多模型 API 预设与译文区划词批注能力。

## 核心功能

1. **类 Zotero 三栏文献管理台**：左侧多级收藏夹树/状态/高分区/标签筛选；中间可定制可排序多维文献表格（彩色期刊分区与 IF、阅读进度条、星级评分、批量操作与阅读统计看板）；右侧元数据实时编辑、摘要译文、引文导出与 OpenAlex 免费引文网络。
2. **多源一键入库与 Zotero 同步**：支持 DOI / arXiv / PubMed PMID / 标题搜索、粘贴 BibTeX / RIS / 知网 `.enw` / CSL-JSON、直连 Zotero 7 Local API 同步收藏夹与条目、扫描本地 PDF 目录自动提取 DOI 补全元数据并按零下划线规则归档。
3. **三层期刊分区与 IF 引擎**：内置心理学/临床精神病学/统计/AI/中文核心离线高频表 + 支持粘贴导入自定义 CSV/JSON 完整表 + 可选 EasyScholar SecretKey 在线查全量中科院/JCR/CSSCI/北大核心/CCF + OpenAlex 免费公开指标兜底。
4. **沉浸阅读、划词与双语对照翻译**：PDF/Markdown 选区下方紧凑「译」胶囊（避开上方批注按钮）+ 右侧「双语对照与 AI 实证拆解」伴读面板 + 自定义学术术语词表；**在摘要、双语译文与 AI 拆解区划词可直接调用 `collab-annotations` 写入原位批注**。
5. **写作引文插入与参考文献生成**：快捷键检索插入 `[@citekey]` 或 `[[精读卡]]`，侧栏实时解析文稿引文并一键复制 **APA 7th / GB/T 7714 / IEEE / BibTeX** 参考文献表。
