# 人体解剖图谱当前状态

- **核对日期** 2026-12-02（北京时间）
- **当前阶段** **CODE-24** 移动端布局与触屏交互：**布局与手势已合入草稿 [PR #2](https://github.com/codehyd/human-structure-atlas/pull/2)**（尖端 `02d1a22`）；**代码审查与浏览器 QA 并行进行中**（QA 已交浏览器截图与 `qa-report.json`；审查待收口）。**CODE-16** 仍待产品负责人决定 [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) 合并及 Pages；公网仍为 CODE-15 已发布构建。
- **当前负责人** 交付负责人（CODE-24 派工与验收节奏）。实现（前端布局 + Web 3D 手势）已交回；审查工程师、QA 并行复核 **未改实现**。
- **Multica 任务** **CODE-24**（移动端适配｜响应式布局与触屏交互，`01a235eb-fdc6-7133-be5f-0bc8099d82cd`）；**CODE-16** 样式重构验收完成；**CODE-15** 首轮站立图谱已上线。
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## CODE-24 移动端（进行中）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 开发分支 | 已推送 | `agent/frontend/code-24-mobile-layout`，自 `32a230a`（CODE-16 链） |
| 草稿 PR | 开放 | [PR #2](https://github.com/codehyd/human-structure-atlas/pull/2) → base `agent/frontend/code-16-style-refactor` |
| 布局交付 | **已落地** | `0bf59a1` 窄屏底栏/面板；`c943992` 搜索焦点与关面板焦点回顶栏（回应 2303885822 复测） |
| 触屏手势 | **已落地** | `02d1a22`：`pointer-gesture` 轻点/旋转/捏合与列表互斥；**未改**窄屏布局模块 |
| 单元测试 | **通过** | `npm test` **12 files / 41 passed**（含 `pointer-gesture.test.ts`）；`npm ci`、`npm run build` 通过（前端/Web 3D/QA 自报） |
| 浏览器 QA | **布局侧通过，手势待实机** | Chromium Playwright 触屏模拟：五种视口无横滚、390×844 面板搜「胸」焦点保持、桌面侧栏回归、生产 `glb` HTTP 200；旋转/捏合/误选与 iOS 安全区标 **待实机或高保真触摸**（见 CODE-24 issue QA 评论与附件） |
| 代码审查 | **进行中** | 并行复核规范与手势单测回归；**不改实现** |
| 阶段汇报 | 布局已发 | 前端技术负责人在 CODE-24 issue 已向 2303885822 发布局阶段汇报；**手势阶段汇报**待审查与 QA 确认后由 Web 3D 发送 |
| 合并 / Pages | **待产品决策** | 与 CODE-16 决策独立；草稿 PR 未合并 |

### CODE-24 提交链（摘要）

| 提交 | 说明 |
| --- | --- |
| `0bf59a1` | `useCompactLayout`、`MuscleListSheet`、顶栏入口与安全区 |
| `c943992` | 面板打开/关闭焦点与稳定 `onClose` |
| `02d1a22` | 触屏手势内核与 OrbitControls 接线 |

### CODE-24 待验证（非布局阻塞，需证据收口）

- 浏览器或实机：单指旋转流畅度、双指捏合、拖动/捏合结束不误选、列表滚动与画布手势互不抢占
- 代码审查结论与剩余问题清单
- 手势阶段对用户的正式汇报（Web 3D）

## CODE-16 / CODE-15（基线与公开站）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 产品和首期范围 | 已确定 | [接手入口](START-HERE.md)、CODE-15 / CODE-16 issue 描述 |
| 代码架构和注释规范 | 已落地 | [架构规则](../../.cursor/rules/anatomy-atlas-architecture.mdc)、[注释规则](../../.cursor/rules/anatomy-atlas-comments.mdc) |
| Multica 小队 | 12 位成员已配置 | [团队配置清单](team.json) |
| 项目仓库 | 已选定 | [human-structure-atlas](https://github.com/codehyd/human-structure-atlas) |
| 模型选型 | 已锁定 | Body Explorer 提交 `cd2a6391` 的 `anatomy.glb`、`skeleton.glb` 与 `mesh_mapping.json` |
| **CODE-16 实现分支** | 已推送，**验收完成** | `agent/frontend/code-16-style-refactor`，验收尖端 **`c5bb385`** |
| **CODE-16 PR** | 开放，待合并决策 | [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) → `agent/web-3d/8b2621ec70de` |
| CODE-15 实现分支 | 已推送（Pages 来源） | `agent/web-3d/8b2621ec70de` |
| GitHub Pages 发布 | **仍为 CODE-15** | [公开页面](https://codehyd.github.io/human-structure-atlas/)（`gh-pages`）。CODE-16 / CODE-24 **未**发布 |

### CODE-16 样式分工（审查已确认）

| 层级 | 位置 |
| --- | --- |
| 主题色、`@theme`、html/body 基底 | `src/styles.css`（无 Preflight） |
| 顶栏、主布局、署名区 | Tailwind 工具类（`top-bar.tsx`、`main.tsx`） |
| 名称列表、搜索、视口标注 | `name-panel.module.css`、`viewport-structure-label.module.css` |
| 行 `hovered/selected/focused` | `clsx` + CSS Modules |

## 已知缺口（产品范围）

- 产品设计第 3 层：区域放大与**引线**细粒度标签未实现。
- 名称面板「**背面**」分组/行标记未做；441 行仍为全量 DOM + 滚动（无虚拟列表）。
- **术语待核验项**按术语编辑线程后续处理。
- 浅深层未按层次隐藏（顶栏浅深层仍 disabled，与约定一致）。
- CODE-24 手势在浏览器层的旋转/捏合/误选仍依赖实机或高保真触摸证据（见上表）。

## 运行与验证（接手用）

**CODE-24 验收尖端（移动端 PR）**

```bash
git fetch origin agent/frontend/code-24-mobile-layout
git checkout agent/frontend/code-24-mobile-layout   # 尖端 02d1a22
npm ci
npm test
npm run build
npm run preview   # 默认 http://127.0.0.1:4173/
```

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

## 下一件工作

1. **代码审查工程师**：在 `02d1a22` / PR #2 上完成规范与手势单测回归，问题交回 issue（不改实现）。
2. **QA / 产品**：对手势待办项补实机或高保真证据后更新 CODE-24 issue；审查与 QA 收口后由 **Web 3D** 发送手势阶段汇报。
3. **产品负责人**：审阅 PR #2 与 PR #1，分别决定合并基线与是否更新 GitHub Pages。
4. 合并或阶段转换后由文档维护者更新本文件中的尖端提交与验证证据。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化：阶段、负责人、分支与提交、验证证据、待决定项与已知缺口。