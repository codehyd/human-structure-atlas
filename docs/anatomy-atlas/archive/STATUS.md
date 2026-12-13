> 历史存档。旧派工已取消，当前工作以[项目状态](../STATUS.md)为准。

# 人体解剖图谱当前状态

- 2026-12-13 产品负责人指定以本地审核版为准，源码使用 main，静态站点使用 gh-pages。旧版交付和派工记录仅供追溯。
- 已取消图谱项目未结束的 Multica 任务 CODE-15、16、24–41。没有继续派工。
- 本版直接列出身体部位，支持子肌肉多选、再次点击取消和空白处保留已选项。高亮使用受光肉红色，周围组织保持不透明。聚焦、独立查看和透明度控件尚未接入。
- 发布前已通过 80 项测试与 Pages 子路径构建。

## 历史记录


- **核对日期** 2026-12-13（北京时间）
- **当前交付** 产品已确认肌肉工具栏与部位浮层方案。**CODE-27** 跟踪正式实现的审查与验收，交付负责人协调，产品代码为 **`1122fd2`**。
- **当前阶段** **CODE-26** 分栏分类浏览与离岛式布局：**R2 待产品审核**（**in_review**）。**12/9 体验反馈轮（R2）** 验收尖端 **`6841373`**（壳层 `3f09830`、场景 `656369e`，多块接线修复后 QA 已通过）。**已发布** [GitHub Pages](https://codehyd.github.io/human-structure-atlas/) 产品代码锚点仍为 **`94f0d30`**（见下表，不因 R2 改写）。开发分支 `agent/frontend/code-26-island-browse`，base **CODE-25** @ **`0e1fa12`**。R1 四档路径与审查/Web 3D 锚点 `94f0d30`；草稿 PR 仍待以 CODE-25 为 base 创建。**CODE-25** 仍为 **产品审核中**（[PR #3](https://github.com/codehyd/human-structure-atlas/pull/3)）。**CODE-24** [PR #2](https://github.com/codehyd/human-structure-atlas/pull/2)、**CODE-16** [PR #1](https://github.com/codehyd/human-structure-atlas/pull/1) 决策不变。
- **当前负责人** 产品负责人（CODE-26 与 CODE-25 审阅、合并与发布决策）。交付负责人在 CODE-26 issue 已将任务交产品审核。
- **Multica 任务** **CODE-26**（`01a254c7-d99a-7f1c-81c5-af9fbbe2f52a`，**in_review**）；**CODE-25**（`01a244f1-df8c-71ba-ad0d-ae365361c25b`，**in_review**）；**CODE-24**（`01a235eb-fdc6-7133-be5f-0bc8099d82cd`）；**CODE-16** / **CODE-15** 见下表。
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## CODE-27 肌肉工具栏与部位浮层

- **开发分支** `agent/frontend/code-26-muscle-toolbar`，产品代码 **`1122fd2`**，基于 CODE-26 分支的 **`0597295`**。[查看变更](https://github.com/codehyd/human-structure-atlas/compare/agent/frontend/code-26-island-browse...agent/frontend/code-26-muscle-toolbar)
- **产品确认** 右侧保留独立的 3D 主场景，桌面宽度下约占页面八成。左侧窄工具栏显示大类、部位与肌肉数量。悬停部位可展开浮层，点击可固定，选择具体肌肉会联动 3D 高亮。
- **已验证** `npm test` 通过 55 项，`VITE_BASE=/human-structure-atlas/ npm run build` 通过。本地生产预览的两份 GLB 均返回 HTTP 200。
- **待验收** 代码审查与桌面、窄窗、手机宽度回归。重点复测鼠标和键盘操作、胸区双选、全局搜索和 3D 场景手势。窄预览窗的浮层可能覆盖部分模型。

## CODE-26 离岛分栏浏览（R2 待产品审核）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 开发分支 | 已推送 | `agent/frontend/code-26-island-browse`，自 **CODE-25** `agent/frontend/code-25-body-part-browse` @ **`0e1fa12`**；尖端 **`6841373`** |
| 已发布产品代码（公网 Pages） | **`94f0d30`** | **保持不动** — R1 离岛分栏与单块高亮；见本表 GitHub Pages 行 |
| R2 验收尖端（待产品审核） | **`6841373`** | 紧凑浏览壳 **`3f09830`** + 多结构场景 **`656369e`** + 多块接线修复（`9ff09db` / `6841373`）；上肢分类、胸双选、右锁骨下肌正面高亮等路径 QA 已通过 |
| R1 产品代码（已发布链） | **`94f0d30`** | 顶部大类 + 左列部位 + 右列肌肉离岛布局；四档 QA / 审查 / Web 3D @ `94f0d30` |
| 草稿 PR | **待创建** | base 须为 `agent/frontend/code-25-body-part-browse`（非 `main`）；head 为本分支 |
| 代码审查（R1） | **通过** | issue 线程：针对 `94f0d30` |
| Web 3D 联动（R1） | **通过** | issue 线程：部位/肌肉高亮与 `94f0d30` 一致 |
| 浏览器 QA（R1 四档） | **通过** | 1440×900、390×844、320×568、844×390 @ `94f0d30` |
| 浏览器 QA（R2） | **通过** | issue 线程：三条验收路径 @ **`6841373`** |
| 单元测试 / 构建（发布轮） | **已通过** | 源构建 `d2262c1`：`npm test` **53/53**；`npm run build` 通过（公网发布轮，产品 `94f0d30`） |
| GitHub Pages | **已发布（当前公网）** | [公开页面](https://codehyd.github.io/human-structure-atlas/) · **12/9** 产品确认 · 产品代码 **`94f0d30`** · 源构建 **`d2262c1f7b43a9fe7709577a9307c150938d85c0`** · 部署提交 **`690cc8417be5a4196fb234edfac1bde92c5c9cf1`**（`gh-pages`）；Pages **built**；首页/脚本/样式/胸缩略图/两份 GLB/署名与构建一致 |

### 产品知悉（不挡验收）

- 桌面键盘：**Escape** 关闭搜索后面板焦点若仍落在肌肉卡片上，3D **预览色**需焦点离开卡片后才回到当前部位高亮；交付负责人裁定不另开修复。

### CODE-26 验收尖端

**R2（当前审核）**

```bash
git fetch origin agent/frontend/code-26-island-browse
git checkout agent/frontend/code-26-island-browse   # R2 尖端 6841373
npm ci
npm test
npm run build
npm run preview
```

**R1 / 已发布公网（产品 `94f0d30`）**

```bash
git checkout 94f0d30   # 或发布源构建 d2262c1
npm ci && npm test && npm run build && npm run preview
```

## CODE-25 部位浏览（产品审核中）

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 开发分支 | 已推送 | `agent/frontend/code-25-body-part-browse`，自 CODE-24 `agent/frontend/code-24-mobile-layout` @ `398458c` |
| 产品代码（12/6 轮） | **`ceb91b5`**（完整 `ceb91b52d785431a69520e7eb9ba67fc79fd1460`） | 宫格、返回栏、3D 联动高亮、静态部位缩略图；父提交前端 `5620fef` |
| 草稿 PR | **开放，待合并决策** | [PR #3](https://github.com/codehyd/human-structure-atlas/pull/3) → base `agent/frontend/code-24-mobile-layout` |
| 代码审查 | **通过**（12/6 轮） | issue 线程：`ceb91b5` 高亮 API、静态缩略图与面板边界 |
| 浏览器 QA | **通过**（12/6 轮） | macOS Chromium：宫格导航、胸区域/单块高亮补拍；无实机 iOS |
| 单元测试 / 构建 | **已通过** | `ceb91b5`：`npm test` **48/48**；`npm run build` 通过 |
| 上一轮产品代码 | `2904376` | 12/5 首轮部位浏览；已被 12/6 轮取代为审核尖端 |
| GitHub Pages | **此前公网版本** | **12/8～12/9 前** 为站点的 CODE-25 链（产品 `ceb91b5`，源构建 `9f267e1`，`gh-pages` `0d98eb9`）；**12/9** 起由 CODE-26 取代 |

### 待核验（解剖内容，勿写成定论）

- 胸大肌胸肋部与腹部分界
- 棘肌属于头、颈还是胸
- 甲杓肌分片是否含声带肌
- 腰外侧、腰内侧横突间肌名录仍为目视前值（界面已按目视覆盖）

### CODE-25 验收尖端

```bash
git fetch origin agent/frontend/code-25-body-part-browse
git checkout agent/frontend/code-25-body-part-browse   # 产品代码 ceb91b5；尖端可含 STATUS 文档提交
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
| GitHub Pages | **公网为 CODE-26** | 见 CODE-26 表；本分支内容经 CODE-25 → CODE-26 链路上线 |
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
| **公网 Pages** | **CODE-26（12/9）** | [公开页面](https://codehyd.github.io/human-structure-atlas/) · 部署提交 `690cc84` · 源构建 `d2262c1`（产品 `94f0d30`）；此前 CODE-25 · `0d98eb9` / `9f267e1` |

## 已知缺口（产品范围）

- 区域放大与引线标签、背面分组、虚拟列表、术语核验、浅深层隐藏等同前。
- CODE-25 上表「待核验」解剖项需内容/术语侧后续核对。
- CODE-24 上表「待实机」项在合并前建议由产品或 QA 补证据。

## 运行与验证（接手用）

**CODE-26** — 见上文「CODE-26 验收尖端」。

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

1. **产品负责人（2303885822）**：审阅 **CODE-26 R2** @ **`6841373`**（公网仍为 `94f0d30`）；开立/审阅草稿 PR 与 CODE-25 [PR #3](https://github.com/codehyd/human-structure-atlas/pull/3) 等待产品决策。
2. **CODE-26 Pages**：公网 **12/9** 链不变（`94f0d30`）；R2 确认上线后再记新部署 SHA。
3. 合并或再发版后更新本文件尖端与 Pages 行。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化。
