> **作者**: Antigravity | **时间**: 2026-12-06 | **来源**: Google DeepMind Agent

# 多维向量图谱与综述写作取证台（`pf-vector-atlas` v4.2.0）

支持跨课题配置复用的 Obsidian 学术研究插件，提供 2D/3D 双层去偏谱嵌入向量图谱、理论关系看板、综述写作取证工作台（快捷键 `W`）、APA 7 题录核对以及笔记·译文·PDF 联读工作台。

## 文件说明

- `manifest.json` / `main.js` / `styles.css`：Obsidian 插件运行核心（零前端构建依赖，可直接安装）
- `领域配置模板.json`：通用跨课题领域配置起点模板（使用时复制为 `领域配置.json` 并按你的研究课题修改五维坐标与分类配置）
- `生成向量图谱数据.py`：离线矩阵计算、质量加权 GSVD、阻尼 Stiefel 对齐、Bootstrap 协方差估计与 APA 7 题录核对脚本
- `验证去偏方法学.py`：蒙特卡洛潜空间恢复与稳健性验证脚本

## 快速使用

1. 将本目录复制到你的 Obsidian 仓库 `.obsidian/plugins/pf-vector-atlas/`；
2. 将 `领域配置模板.json` 复制并重命名为 `领域配置.json`，按课题填写维度与文献映射配置；
3. 运行离线数据生成脚本（会在本地插件目录下生成 `graph-data.json`，该文件属于课题私有计算产物，不纳入本开源仓库）：

```bash
python -B 生成向量图谱数据.py
```

4. 重载 Obsidian 并在第三方插件中启用「多维向量图谱与综述写作取证台」。
