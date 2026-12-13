# 换机与交接

1. 旧电脑用 `git status -sb` 核对变更。在 STATUS.md 记录任务、已做内容、验证、阻塞、下一步和发布状态。只把需要迁移的源码、资源与文档纳入提交。换机前确认目标提交已推送至获授权的分支，或通过私有渠道转移完整项目。未提交的编辑和对话不会随 clone 迁移。
2. 新电脑可用 `git clone https://github.com/codehyd/human-structure-atlas.git` 取得 main。如需未合并版本，切换到对应分支并核对提交。打开仓库根目录，运行 `npm run context`。没有命令执行能力时从 AGENTS.md 开始读。无需连接 Multica，archive 仅用于追溯。
3. 使用 Node.js 24，首次运行 `npm ci`，再用 `npm run dev` 预览。依赖和构建目录在本机生成。不要迁移令牌或个人 AI 配置。
4. 运行 `npm test` 和 `npm run build`。界面变更还要在浏览器验收。首屏分别检查缓存命中、慢下载、失败重试与首帧交互。选择功能检查列表和画布双向同步、重复点击和空白处保留。
5. 用户要求发布时，核对目标 GitHub 仓库与分支。main 保存源码，gh-pages 保存构建产物。用 `VITE_BASE=/human-structure-atlas/ npm run build` 构建（PowerShell 先设置 `$env:VITE_BASE='/human-structure-atlas/'`）。核对 dist 中入口、图片、GLB 与许可文件后再部署。验证线上资源和模型，分别记录源码与站点结果。
