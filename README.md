# 语学伴官网

Vite、Vue 3 和 vite-ssg 单页预渲染。源码和生成的网页不依赖外部字体、音频服务或模型密钥。

## 本地使用

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

发布时只部署 `dist/` 中的静态文件。相对资源路径支持根目录和子目录。切换域名时更新 `index.html` 和 `src/faq.ts` 的分享、规范网址及结构化数据。分享图为 `public/og.png`。

## 当前体验

- 首屏可切换五张示例卡、听发音、收藏、直接练当前卡。支持按钮、左右键和移动端滑动。
- “免费体验”打开五题练习。已收藏时可单独练习收藏集。结果页可重练错题。
- “观看演示”与下方产品功能使用同一组内容。开启减少动态效果后，演示由用户逐步切换。
- 只将收藏的示例编号写入本地浏览器。无法写入时仅在当前页面会话内保留。没有注册、上传、云同步或 AI 请求。

## 维护入口

| 路径 | 用途 |
| --- | --- |
| `src/lessons.ts` | 闪卡、原句、情景题和三步演示数据。正确选项必须与 term 一致 |
| `src/composables/useStudy.ts` | 收藏和练习入口 |
| `src/components/CardDeck.vue` | 首屏切卡与单卡操作 |
| `src/components/StudyDialog.vue` | 演示、计分与重练 |
| `src/faq.ts` | 常见问题、FAQPage 和 SoftwareApplication |
| `src/styles/` | 基础样式、分区、响应式布局和减弱动态效果 |
| `src/assets/voice/` | 与卡片 id 同名的英语发音，由 Kokoro-82M 本地合成 |
| `src/assets/sources/` | 素材来源图标取自 Simple Icons，商标归各自权利人所有 |
| `src/assets/*.webp` | 为语学伴建模并渲染的渡鸦和星形装饰 |
| `public/fonts/` | MiSans 本地子集，更新方法见目录内 README |

## 发布前检查

在根目录和子目录分别访问构建后的站点。检查图片、发音、菜单锚点、切卡、刷新后恢复收藏、练这张、整组得分及错题重练。另用禁用本地存储和关闭 JavaScript 的浏览器查看降级表现。

## 动效维护

渡鸦采用 Blender 渲染的 32 个姿势，合并在 `src/assets/raven-motion.webp`。上排是转头，下排是发音和眨眼。`RavenMotion.vue` 仅在可见且用户允许动画时加载图集。发音根据播放位置读取 `src/assets/voice/cues.json`，每 40 毫秒取一个 0 到 11 的姿势编号。更新录音时同步更新该词的节奏数据。首屏入场、换卡与翻面动效遵循系统减少动态效果设置。
