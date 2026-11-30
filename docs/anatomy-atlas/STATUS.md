# 人体解剖图谱当前状态

- **核对日期** 2026-11-30（北京时间）
- **当前阶段** CODE-15 首轮站立肌肉图谱已发布到 GitHub Pages，团队 QA 和代码审查已通过。
- **当前负责人** 产品负责人（合并与后续范围决策）。实现分支由人体解剖图谱小队交付完毕。
- **Multica 任务** **CODE-15**（首轮开发｜全身站立 3D 肌肉图谱）
- **记录维护** 项目文档与交接维护；阶段转换由交付负责人复核

## 可核对的现状

| 项目 | 状态 | 接手依据 |
| --- | --- | --- |
| 产品和首期范围 | 已确定 | [接手入口](START-HERE.md)、CODE-15 issue 描述 |
| 代码架构和注释规范 | 已落地 | [架构规则](../../.cursor/rules/anatomy-atlas-architecture.mdc)、[注释规则](../../.cursor/rules/anatomy-atlas-comments.mdc) |
| Multica 小队 | 12 位成员已配置 | [团队配置清单](team.json) |
| 项目仓库 | 已选定 | [human-structure-atlas](https://github.com/codehyd/human-structure-atlas) |
| 模型选型 | 已锁定 | Body Explorer 提交 `cd2a6391` 的 `anatomy.glb`、`skeleton.glb` 与 `mesh_mapping.json` |
| 实现分支 | 已推送 | `agent/web-3d/8b2621ec70de`，功能验收提交 `3f6efc9`，发布构建来源 `fdd2410` |
| 提交链（摘要） | 已推送 | `5e5082f` 场景贴地与灯光 → `8b5e488` 名称面板 → `4e0a9b1` 审查修复（标注性能、骨骼「常显」、行内方向键）→ `3f6efc9` 预挂选中、背后标注隐藏、韧带材质 → `912e2bb` 及之后为文档提交 |
| 自动化测试 | 通过 | `npm test` **27/27**（QA 与 Web 3D 在 `3f6efc9` 自报/复跑） |
| 浏览器 QA | **已通过** | `8b5e488` 首轮（1440×900、1280×800）；`3f6efc9` 复查六项：预挂选中、转背面标注隐藏、「骨骼（常显）」、名称行方向键、悬停只亮一片等（issue 线程截图与 Playwright 只读脚本） |
| 代码审查 | **已通过** | 首轮 `5e5082f`…`8b5e488`；修复复查 `4e0a9b1`…`3f6efc9` 确认四项缺陷已盖住 |
| 站姿与署名 | 首轮已发布 | 保留源模型站姿。公开页面展示 BodyParts3D CC BY 4.0 与 Z-Anatomy CC BY-SA 4.0，并链接到模型来源和许可详情。 |
| 合并 | **待产品负责人** | 交付负责人请其在 `3f6efc9` 上本地 `npm run dev` 看后决定是否合并入 `main`；合并前建议人工点一遍**左右胸大肌三分部** |
| GitHub Pages 发布 | **已上线** | 从 `gh-pages` 根目录部署，产物提交 `df61819`。公网实测全身模型、中文搜索与左胸大肌选中高亮。[公开页面](https://codehyd.github.io/human-structure-atlas/) · [部署记录](https://github.com/codehyd/human-structure-atlas/actions/runs/46333646867) |

## 已知缺口（留后续，非合并阻塞）

- 产品设计第 3 层：区域放大与**引线**细粒度标签未实现。
- 名称面板「**背面**」分组/行标记未做；441 行仍为全量 DOM + 滚动（无虚拟列表）。
- **术语待核验项**按术语编辑线程后续处理。
- 浅深层未按层次隐藏（顶栏浅深层仍 disabled，与约定一致）。
- 1280 宽下面板仍为约 320px（审查记为低优先级，本轮未改）。

## 运行与验证（接手用）

```bash
git fetch origin agent/web-3d/8b2621ec70de
git checkout agent/web-3d/8b2621ec70de
git checkout fdd2410   # 与首轮公开构建的源码一致
npm install
npm run dev
```

自动化：`npm test`（27 项，见上表）。

## 下一件工作

1. **产品负责人**体验公开页面，决定是否将实现合并至 `main`。
2. 后续规划引线、「背面」标记、术语核验和新版 Pages 发布节奏。

## 更新格式

每次阶段交接、阻塞变化、合并、发布或换机前，将上方状态改为最新事实。仅记录对接手有影响的变化：阶段、负责人、分支与提交、验证证据、待决定项与已知缺口。
