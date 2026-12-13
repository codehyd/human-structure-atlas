# 人体结构图谱

面向锻炼者的中文 3D 肌肉图谱。支持按身体部位浏览、点击模型和多选肌肉高亮。[在线查看](https://codehyd.github.io/human-structure-atlas/)

## 换电脑或换 AI

打开包含本文件和 package.json 的仓库根目录。项目指令集中在 [AGENTS.md](AGENTS.md)，Claude 和 Gemini 的入口引用同一份规则。若工具未自动读取，发一句「先按 AGENTS.md 接手，再继续当前任务」即可。

使用 Node.js 24 和 npm。在新电脑上获取所需分支后执行下列命令。第一条无需安装项目依赖。

```sh
npm run context
npm ci
npm run dev
```

打开终端显示的本地地址。浏览器需支持 WebGL 2。日常开发直接使用仓库中的模型。

[项目地图](docs/anatomy-atlas/START-HERE.md) · [当前状态](docs/anatomy-atlas/STATUS.md) · [测试、迁移和发布](docs/anatomy-atlas/HANDOFF.md)
