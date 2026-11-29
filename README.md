# 人体结构图谱

面向锻炼者和解剖学习者的交互式 3D 人体图谱。首版计划展示全身骨骼肌和骨骼，支持旋转、缩放、中文区域标签、悬停高亮和骨骼层切换。

## 开发方向

- 使用 React、TypeScript 和 Three.js 构建静态前端。先用肩胸区域验证模型覆盖和交互，再扩展全身。
- 后续加入 3D 训练动作库，按动作变式查看相关肌群。目标设备上的播放流畅度纳入验收。
- 预留扩展血管、循环系统等人体结构的空间，发布目标为 GitHub Pages。

## 开发与交接

- [项目接手入口](docs/anatomy-atlas/START-HERE.md)
- [当前状态和下一项工作](docs/anatomy-atlas/STATUS.md)
- [换机和 Multica 迁移手册](docs/anatomy-atlas/HANDOFF.md)
- [前端架构规则](.cursor/rules/anatomy-atlas-architecture.mdc)和[注释规则](.cursor/rules/anatomy-atlas-comments.mdc)

当前实现分支加载 Body Explorer `cd2a6391` 的肌肉和骨骼网格。名称面板和完整工具链仍由前端在同一分支上继续。

## 本地运行

```bash
npm install
npm test
npm run dev
```

`npm run dev` 打开全身站立场景。重置视角回到垂直视野 32°、身高约占视口 85% 的正面机位。悬停只点亮命中的那一片网格。
