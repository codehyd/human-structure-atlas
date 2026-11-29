# 人体解剖图谱接手入口

本项目是面向锻炼者和解剖学习者的中文 3D 人体图谱。接手时先读 [当前状态](STATUS.md)，根据其中的任务、分支和证据确定当前阶段。换电脑、切换运行环境或换 Multica 服务端时，读 [交接与迁移](HANDOFF.md)。

## 已确认的产品范围

- 首期用 React、TypeScript 和 Three.js 做静态网页。全身肌肉可旋转、缩放，常驻中文区域标签，逐块悬停高亮，并可切换骨骼层。
- 首屏采用自然站姿、双臂略张、深灰场景和浅色人体。参考图中橙色或金色用于重点肌肉。先用肩胸核对标签、左右侧、骨骼和深层结构，再按资产覆盖扩至全身。
- 训练动作在后续阶段。动作衔接、循环和目标设备上的掉帧须实测。GitHub Pages 是发布目标，公开发布由产品负责人决定。
- 视觉参考的仓库相对路径为 `references/anatomy-atlas-visual-reference.png`。参考图走私有交接渠道，公开站点使用经过核实的可分发资产。

## 技术与资料

- Three.js 接入集中在 `src/core/three/`。图谱场景通过公开接口与 React 页面交互。标签、搜索和网格共享稳定结构 ID。[前端架构规则](../../.cursor/rules/anatomy-atlas-architecture.mdc)
- 公开方法在定义上方写接口文档，函数体按逻辑段留空行，为关键原因和约束加注释。[代码注释规则](../../.cursor/rules/anatomy-atlas-comments.mdc)
- 优先评估 Body Explorer 的模型、参考 Anatomy Explorer 的肌肉交互，以及 Human Atlas 的 React 工程。采用资产前核对来源、许可、署名、缺项和左右侧。[Body Explorer](https://github.com/JohanBellander/BodyExplorer) · [Anatomy Explorer](https://github.com/ArianArsenal/anatomy-explorer) · [Human Atlas](https://github.com/ashemag/human-atlas)
- Git 记录代码和可迁移的项目状态。Multica issue 记录派工、讨论、验收结果和通知。状态文档汇总恢复工作所需的证据，关联实际任务或提交。

## 团队协作

交付负责人负责派工、依赖和阻塞判断。项目文档与交接维护负责核对关键进度、更新状态和准备换机交接。每阶段由指定负责人发一次简短的成员提及通知。内部可以解决的阻塞由队长协调，确实需要产品负责人操作或决定时再提及。

需要在另一套 Multica 服务端重建小队时，可读取 [团队配置清单](team.json) 获取角色、模型、指令和小队分工。账号、权限、运行环境与通知接收人按目标服务重新核对。
