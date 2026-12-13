# 肌肉图谱协作入口

这是面向锻炼者的中文 3D 人体图谱。默认用中文交流。用户可以直接提出需求，无需复述背景。

1. 先在仓库根目录运行 `npm run context`，读取项目地图、当前状态和 Git 现场。无终端时直接读 [项目地图](docs/anatomy-atlas/START-HERE.md) 和 [当前状态](docs/anatomy-atlas/STATUS.md)。以用户最新要求和实际工作区为准，保留已有改动。
2. 用户只说“继续”时，优先接续状态中未完成且已授权的工作。若已完成，说明现状和建议，不自动恢复旧 Multica 任务、制作新模型或发布。
3. 开发或审查前读 [架构](.cursor/rules/anatomy-atlas-architecture.mdc) 和 [注释](.cursor/rules/anatomy-atlas-comments.mdc) 规则。使用严格 TypeScript、命名导出、中文注释。新资产需核对来源、许可、署名、版本和结构覆盖。
4. 按 [交接手册](docs/anatomy-atlas/HANDOFF.md) 验证改动。交接、阻塞变化或发布时同步更新 STATUS.md，写明已完成、验证、剩余工作和发布边界。使用仓库相对路径，排除凭据、私有参考和机器专属配置。
