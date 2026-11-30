# 人体解剖图谱当前状态

- **核对日期** 2026-11-30（北京时间）
- **当前阶段** **CODE-16** 样式重构已交回审查：**独立代码审查**与 **QA 补核**并行；**未**发布新版 GitHub Pages（公网仍为 CODE-15 已验收构建）。
- **当前负责人** 交付负责人协调审查、QA 与文档；实现由前端技术负责人在 `9410920` 交回。产品负责人仍决定 CODE-15 合并与后续发布节奏。
- **Multica 任务** **CODE-16**（重构 React 样式｜Tailwind CSS 4、CSS Modules 与 clsx）；**CODE-15** 首轮站立图谱已上线，合并入 `main` 待产品负责人。
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## 可核对的现状

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 产品和首期范围 | 已确定 | [接手入口](START-HERE.md)、CODE-15 / CODE-16 issue 描述 |
| 代码架构和注释规范 | 已落地 | [架构规则](../../.cursor/rules/anatomy-atlas-architecture.mdc)、[注释规则](../../.cursor/rules/anatomy-atlas-comments.mdc) |
| Multica 小队 | 12 位成员已配置 | [团队配置清单](team.json) |
| 项目仓库 | 已选定 | [human-structure-atlas](https://github.com/codehyd/human-structure-atlas) |
| 模型选型 | 已锁定 | Body Explorer 提交 `cd2a6391` 的 `anatomy.glb`、`skeleton.glb` 与 `mesh_mapping.json` |
| **CODE-16 实现分支** | 已推送，待审查 | `agent/frontend/code-16-style-refactor`，功能提交 **`9410920`**（基线 `204e5c8` / 实现线 `agent/web-3d/8b2621ec70de`） |
| **CODE-16 PR** | 开放 | [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) → `agent/web-3d/8b2621ec70de` |
| CODE-15 实现分支 | 已推送（Pages 来源） | `agent/web-3d/8b2621ec70de`，功能验收 `3f6efc9`，公开构建链 `fdd2410` |
| 自动化测试（CODE-16） | **待复核为通过** | 前端在 `9410920` 自报：`npm ci`、`npm test` **27/27**、`npm run build` 及 `VITE_BASE=/human-structure-atlas/ npm run build` |
| 浏览器 QA（CODE-16） | **进行中** | 实现方在 preview 产物上截 1440×900、1280×800、960×800（issue 附件 `qa-screenshots-style.zip`）；**待 QA** 在 `npm run dev` 补核单片悬停、键盘导航、标注翻转及断点两侧 |
| 代码审查（CODE-16） | **进行中** | 对照架构/注释规则审 PR `9410920`：Tailwind / CSS Modules / clsx 归属、相机动画帧不刷新 React 列表 |
| 站姿与署名 | 未改 | 三维场景与 `public/` 模型资产未动；署名与 CODE-15 一致 |
| CODE-15 合并 | **待产品负责人** | 建议在 `3f6efc9` 上本地体验后决定是否合并 `main` |
| GitHub Pages 发布 | **仍为 CODE-15** | [公开页面](https://codehyd.github.io/human-structure-atlas/)（`gh-pages`，产物 `df61819`）。CODE-16 **未**部署 |

### CODE-16 样式分工（实现方摘要，审查待确认）

| 层级 | 位置 |
| --- | --- |
| 主题色、`@theme`、html/body 基底 | `src/styles.css`（无 Preflight） |
| 顶栏、主布局、署名区 | Tailwind 工具类（`top-bar.tsx`、`main.tsx`） |
| 名称列表、搜索、视口标注 | `name-panel.module.css`、`viewport-structure-label.module.css` |
| 行 `hovered/selected/focused` | `clsx` + CSS Modules |

## 已知缺口（产品范围，非 CODE-16 合并阻塞）

- 产品设计第 3 层：区域放大与**引线**细粒度标签未实现。
- 名称面板「**背面**」分组/行标记未做；441 行仍为全量 DOM + 滚动（无虚拟列表）。
- **术语待核验项**按术语编辑线程后续处理。
- 浅深层未按层次隐藏（顶栏浅深层仍 disabled，与约定一致）。
- 1280 宽下面板仍为约 320px（审查记为低优先级，CODE-16 未改布局意图）。

## 运行与验证（接手用）

**CODE-16 样式重构（审查 / QA）**

```bash
git fetch origin agent/frontend/code-16-style-refactor
git checkout agent/frontend/code-16-style-refactor
npm ci
npm run dev          # QA 补核交互项
npm test             # 27 项
npm run build
VITE_BASE=/human-structure-atlas/ npm run build   # Pages 子路径构建核对
```

**CODE-15 公开站对照（可选）**

```bash
git fetch origin agent/web-3d/8b2621ec70de
git checkout fdd2410
npm install
npm run dev
```

## 下一件工作

1. **代码审查**：对 [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) `9410920` 出具结论（只读，不改样式实现）。
2. **QA**：在 `agent/frontend/code-16-style-refactor` 上 `npm run dev` 完成 CODE-15 清单剩余项，附证据至 CODE-16 issue。
3. **前端技术负责人**：审查与 QA 接手后向产品负责人发**一次**阶段汇报；勿再改产品代码。
4. **产品负责人**：CODE-15 合并决定；CODE-16 合并与是否更新 Pages 在审查与 QA 通过后决策。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化：阶段、负责人、分支与提交、验证证据、待决定项与已知缺口。