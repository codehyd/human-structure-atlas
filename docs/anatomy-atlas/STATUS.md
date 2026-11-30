# 人体解剖图谱当前状态

- **核对日期** 2026-11-30（北京时间）
- **当前阶段** **CODE-16** 样式重构**验收完成**；**待产品负责人**决定 [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) 合并及是否更新 GitHub Pages。公网仍为 CODE-15 已发布构建，**未**部署 CODE-16。
- **当前负责人** 产品负责人（合并 CODE-15 / CODE-16 与 Pages 节奏）。实现与审查、QA 已在 `c5bb385` 交回。
- **Multica 任务** **CODE-16**（重构 React 样式｜Tailwind CSS 4、CSS Modules 与 clsx）；**CODE-15** 首轮站立图谱已上线，合并入 `main` 仍待产品负责人。
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## 可核对的现状

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 产品和首期范围 | 已确定 | [接手入口](START-HERE.md)、CODE-15 / CODE-16 issue 描述 |
| 代码架构和注释规范 | 已落地 | [架构规则](../../.cursor/rules/anatomy-atlas-architecture.mdc)、[注释规则](../../.cursor/rules/anatomy-atlas-comments.mdc) |
| Multica 小队 | 12 位成员已配置 | [团队配置清单](team.json) |
| 项目仓库 | 已选定 | [human-structure-atlas](https://github.com/codehyd/human-structure-atlas) |
| 模型选型 | 已锁定 | Body Explorer 提交 `cd2a6391` 的 `anatomy.glb`、`skeleton.glb` 与 `mesh_mapping.json` |
| **CODE-16 实现分支** | 已推送，**验收完成** | `agent/frontend/code-16-style-refactor`，验收尖端 **`c5bb385`**（`9410920` 样式重构 + `08a11d8` 文档 + 审查修复） |
| **CODE-16 PR** | 开放，待合并决策 | [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) → `agent/web-3d/8b2621ec70de` |
| CODE-15 实现分支 | 已推送（Pages 来源） | `agent/web-3d/8b2621ec70de`，功能验收 `3f6efc9`，公开构建链 `fdd2410` |
| 自动化测试（CODE-16） | **通过** | 多轮自报 / QA 复跑：`npm test` **27/27**；`npm ci`、`npm run build`、`VITE_BASE=/human-structure-atlas/` 构建（见 CODE-16 issue） |
| 代码审查（CODE-16） | **通过** | `9410920`：Tailwind / CSS Modules / clsx 归属、相机帧不刷新名称列表；两处中等问题于 `c5bb385` 修复并复审通过 |
| 浏览器 QA（CODE-16） | **通过** | `9410920` 上 `npm run dev` 补核布局/搜索/悬停/键盘/单片高亮等（附件 `qa-screenshots-code16-dev.zip`）；`c5bb385` 复测选中行悬停、顶栏字色字体；标注翻转见下表 |
| 标注翻转（`c5bb385`） | **通过** | 右肱二头肌短头；画布宽 **1119px**；投影 x **821.388**（阈值 **805.68**）；类名 `_flip_7s47a_27`；`transform` `matrix(1, 0, 0, 1, -118, -15.4453)` 与 `translate(-100%, -50%)` 一致（交付负责人 issue 记录为准） |
| 站姿与署名 | 未改 | 三维场景与 `public/` 模型资产未动 |
| CODE-15 合并 | **待产品负责人** | 建议在 `3f6efc9` 上本地体验后决定是否合并 `main` |
| GitHub Pages 发布 | **仍为 CODE-15** | [公开页面](https://codehyd.github.io/human-structure-atlas/)（`gh-pages`，产物 `df61819`）。CODE-16 **未**发布 |

### CODE-16 样式分工（审查已确认）

| 层级 | 位置 |
| --- | --- |
| 主题色、`@theme`、html/body 基底 | `src/styles.css`（无 Preflight） |
| 顶栏、主布局、署名区 | Tailwind 工具类（`top-bar.tsx`、`main.tsx`） |
| 名称列表、搜索、视口标注 | `name-panel.module.css`、`viewport-structure-label.module.css` |
| 行 `hovered/selected/focused` | `clsx` + CSS Modules |

### CODE-16 提交链（摘要）

| 提交 | 说明 |
| --- | --- |
| `9410920` | Tailwind 4、CSS Modules、clsx 主交付 |
| `08a11d8` | `STATUS.md` 审查并行阶段记录 |
| `c5bb385` | 审查修复：选中背景压过悬停；顶栏按钮继承字色与字体 |

## 已知缺口（产品范围，非 CODE-16 合并阻塞）

- 产品设计第 3 层：区域放大与**引线**细粒度标签未实现。
- 名称面板「**背面**」分组/行标记未做；441 行仍为全量 DOM + 滚动（无虚拟列表）。
- **术语待核验项**按术语编辑线程后续处理。
- 浅深层未按层次隐藏（顶栏浅深层仍 disabled，与约定一致）。
- 1280 宽下面板仍为约 320px（审查记为低优先级，CODE-16 未改布局意图）。

## 运行与验证（接手用）

**CODE-16 验收尖端（产品体验 / 合并前）**

```bash
git fetch origin agent/frontend/code-16-style-refactor
git checkout agent/frontend/code-16-style-refactor   # 尖端 c5bb385
npm ci
npm run dev
npm test
npm run build
VITE_BASE=/human-structure-atlas/ npm run build
```

**CODE-15 公开站对照（可选）**

```bash
git fetch origin agent/web-3d/8b2621ec70de
git checkout fdd2410
npm install
npm run dev
```

## 下一件工作

1. **产品负责人**：审阅 [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) `c5bb385` 与 CODE-16 issue 证据，决定是否合并入 `agent/web-3d/8b2621ec70de` / `main`，以及是否在合并后更新 GitHub Pages。
2. **产品负责人**：CODE-15 实现分支合并入 `main` 的既有待决项（与 CODE-16 决策可分开进行）。
3. 合并后由团队按约定更新本文件中的分支、Pages 产物与下阶段任务。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化：阶段、负责人、分支与提交、验证证据、待决定项与已知缺口。