# 项目地图

- 这是 React、TypeScript、Three.js 和 Vite 构建的静态网页。左侧窄栏列出身体部位，右侧大场景是操作主体，移动端使用抽屉。保留深灰背景、浅色人体和有光影的肉红色高亮。
- `src/main.tsx` 管理选择集合、部位预览、性别按钮、场景加载与重试。性别默认男，切换只改变按钮状态，暂缓男女模型。
- `src/features/anatomy-viewer/components/` 包含列表、子菜单和加载界面。列表与模型共享多选，重复点击取消。空白处保留已选肌肉，取消最后一块后允许无选中。不要恢复常亮分类或整组回选。
- `src/anatomy/` 管理术语和稳定结构 ID。`src/features/anatomy-viewer/scene/` 管理模型下载、拾取、渲染与高亮。React 通过场景接口交互，Three.js 运行时集中在 `src/core/three/`。
- `model-download.ts` 按轻量肌肉与骨骼两个 GLB 已读取的字节总量计算下载进度。100% 后仍可能在解析和绘制。以 `anatomy-scene.ts` 的 onReady 为首帧完成信号。高清按设备条件或手动加载，单独处理。
- 模型来源和署名见 `public/model-source.json`、`public/model-attribution.txt`。仅在更新源模型或打包方式时运行 `npm run models`，同步核对 `public/models/`、场景的 `models.json` 和映射测试。器械和训练动作尚未接入本网页。
