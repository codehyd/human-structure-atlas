# 人体解剖图谱当前状态

- **核对日期** 2026-12-05（北京时间）
- **当前阶段** **CODE-25** 按身体部位浏览肌肉：**实现与复验已完成**；**代码审查与 QA 已通过**（含清空搜索抢焦点修复）。**产品代码尖端**见下表 SHA。**草稿 PR 尚未创建** — issue **blocked**，恢复条件：产品负责人在 GitHub 开立 Draft（base `agent/frontend/code-24-mobile-layout`，head `agent/frontend/code-25-body-part-browse`）。[比较页](https://github.com/codehyd/human-structure-atlas/compare/agent/frontend/code-24-mobile-layout...agent/frontend/code-25-body-part-browse?expand=1)。合并与 GitHub Pages 仍待产品负责人拍板。**CODE-24** [PR #2](https://github.com/codehyd/human-structure-atlas/pull/2)、**CODE-16** [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) 与公开站决策不变。
- **当前负责人** 产品负责人（开 Draft PR、合并与 Pages）。交付负责人在 CODE-25 issue 已记录阻塞与交接。
- **Multica 任务** **CODE-25**（`01a244f1-df8c-71ba-ad0d-ae365361c25b`，issue 状态 **blocked**）；**CODE-24**（`01a235eb-fdc6-7133-be5f-0bc8099d82cd`）；**CODE-16** / **CODE-15** 见下表。
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## CODE-25 部位浏览（实现完成，待开草稿 PR）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 开发分支 | 已推送 | `agent/frontend/code-25-body-part-browse`，自 CODE-24 `agent/frontend/code-24-mobile-layout` @ `398458c` |
| 产品代码尖端 | **`2904376`**（完整 `290437632931acec449d3d6b1d78258d2aa51f29`） | 含清空搜索抢焦点等收口；实现与复验可在该提交核对 |
| 草稿 PR | **未创建** | 计划 base `agent/frontend/code-24-mobile-layout` → head `agent/frontend/code-25-body-part-browse`；本机 `gh` 未登录，需产品负责人在比较页开 Draft |
| 代码审查 | **通过** | issue 线程记录；末轮含搜索清空焦点行为 |
| 浏览器 QA | **通过** | issue 附件与 QA 报告（窄屏/桌面、搜索、部位导航、署名入口等） |
| 单元测试 / 构建 | **已通过**（实现阶段） | `npm ci`、`npm test`、`npm run build` 与 Pages 子路径验证见 issue |
| GitHub Pages | **未发布** | 公网仍为 CODE-15 |

### 待核验（解剖内容，勿写成定论）

- 胸肋部与腹部分界
- 棘肌分区
- 甲杓肌是否含声带肌

### CODE-25 验收尖端

```bash
git fetch origin agent/frontend/code-25-body-part-browse
git checkout agent/frontend/code-25-body-part-browse   # 尖端见上表 SHA
npm ci
npm test
npm run build
npm run preview   # 子路径与 glb 200 见 issue
```

## CODE-24 移动端（待产品审核）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 开发分支 | 已推送 | `agent/frontend/code-24-mobile-layout`，自 `32a230a` |
| 草稿 PR | 开放，**待合并决策** | [PR #2](https://github.com/codehyd/human-structure-atlas/pull/2) → base `agent/frontend/code-16-style-refactor`，尖端 **`76b36d8`** |
| 窄屏布局 | **审查 + QA 收口** | `0bf59a1` / `c943992` 初版；`465c2ed` 修审查项（列表滚动、面板全宽、Escape 保选中、对话框焦点、`inert`、44px 搜索、左右 safe-area） |
| 触屏手势 | **单测 + 审查通过** | `02d1a22` 分类与 OrbitControls 隔离；`76b36d8` 越过 10px 从当前位累计（单测 `dx: 12, dy: 4`） |
| 单元测试 | **通过** | `npm test` **12 files / 41 passed**；`npm ci`、`npm run build` 多轮通过 |
| 浏览器 QA | **布局/焦点通过；手势与实机待办** | Chromium：`qa-report.json` + `465c2ed` 复测 `qa-retest-report.json` 与截图（列表滚动、全宽、Escape、Tab、844×390）；旋转/捏合/误选 **未** 高保真覆盖 |
| 代码审查 | **布局 + 起步修复通过** | `465c2ed` 五项收口；`76b36d8` 手势改动只动 `pointer-gesture*` |
| 阶段汇报 | **已发** | 布局与手势阶段均由负责人在 CODE-24 issue 向产品汇报 |
| GitHub Pages | **未发布** | 公网仍为 CODE-15 |
| 与 CODE-25 | **作 PR base** | CODE-25 草稿 PR 以本分支为 base（非替代 PR #2 的合并决策） |

### CODE-24 提交链（摘要）

| 提交 | 说明 |
| --- | --- |
| `0bf59a1` | 紧凑布局、`MuscleListSheet`、顶栏与安全区 |
| `c943992` | 面板搜索焦点与关闭回顶栏 |
| `02d1a22` | 触屏手势内核 |
| `b2961d8` | 本文件 CODE-24 进度记录（文档） |
| `465c2ed` | 审查布局/可访问性修复 |
| `76b36d8` | 旋转越过阈值位移累计修复 |

### CODE-24 待实机 / 浏览器高保真（不阻塞交审核）

- 单指旋转、双指捏合、拖动/捏合结束是否误选；列表滚动与画布手势互斥（Playwright 难稳定双指）
- 刘海或非零 `safe-area-inset` 下顶栏按钮与署名观感（代码已声明 inset，Chromium `env()` 常为 0）
- 可选：实机一张照片闭环横屏安全区（QA 建议）

## CODE-16 / CODE-15（基线与公开站）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 产品和首期范围 | 已确定 | [接手入口](START-HERE.md) |
| 代码架构和注释规范 | 已落地 | [.cursor/rules](../../.cursor/rules/) |
| 项目仓库 | 已选定 | [human-structure-atlas](https://github.com/codehyd/human-structure-atlas) |
| **CODE-16 PR** | 开放，待合并决策 | [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1)，尖端 `c5bb385` |
| **CODE-16 / CODE-24 / CODE-25 Pages** | **仍为 CODE-15** | [公开页面](https://codehyd.github.io/human-structure-atlas/) |

## 已知缺口（产品范围）

- 区域放大与引线标签、背面分组、虚拟列表、术语核验、浅深层隐藏等同前。
- CODE-25 上表「待核验」解剖项需内容/术语侧后续核对。
- CODE-24 上表「待实机」项在合并前建议由产品或 QA 补证据。

## 运行与验证（接手用）

**CODE-25** — 见上文「CODE-25 验收尖端」。

**CODE-24 验收尖端**

```bash
git fetch origin agent/frontend/code-24-mobile-layout
git checkout agent/frontend/code-24-mobile-layout   # 尖端 76b36d8
npm ci
npm test
npm run build
npm run preview   # http://127.0.0.1:4173/ — 核对 glb 200
```

**CODE-16 验收尖端**

```bash
git fetch origin agent/frontend/code-16-style-refactor
git checkout agent/frontend/code-16-style-refactor   # c5bb385
npm ci && npm run dev && npm test && npm run build
```

## 下一件工作

1. **产品负责人（2303885822）**：用 [CODE-25 比较页](https://github.com/codehyd/human-structure-atlas/compare/agent/frontend/code-24-mobile-layout...agent/frontend/code-25-body-part-browse?expand=1) 创建 **Draft PR**；解除 CODE-25 阻塞后进入合并与 Pages 决策。
2. **产品负责人**：CODE-24 PR #2、CODE-16 PR #1 与 CODE-15 合并决策（可与 CODE-25 分开）。
3. Draft 创建、合并或发布后更新本文件尖端 SHA 与 Pages 状态。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化。