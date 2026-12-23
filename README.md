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

- 首屏点任一表达即可听渡鸦跟读。单词剧场里五张闪卡各自演出词义，可听、可收藏、可直接练，支持按钮、左右键和移动端滑动。聚焦单词后，按空格或回车可以触发表演。
- “免费体验”打开五题练习。已收藏时可单独练习收藏集。结果页可重练错题。
- “看它怎么工作”滚动到产品演示。滚动触发换章，过场按固定节奏播放，与滚动快慢无关。同一个短语从字幕搬进闪卡，再搬进对话。也可点击底部的三段进度条跳转。开启减少动态效果或视口高度不超过 600 像素时，三个画面依次平铺。
- 只将收藏的示例编号写入本地浏览器。无法写入时仅在当前页面会话内保留。没有注册、上传、云同步或 AI 请求。

## 维护入口

| 路径 | 用途 |
| --- | --- |
| `src/lessons.ts` | 闪卡、原句、填空题和三步演示文案。正确选项必须与 term 一致 |
| `src/composables/useStudy.ts` | 收藏和练习入口 |
| `src/composables/useVoice.ts` | 全站唯一的录音播放器，按播放进度提供音量 |
| `src/composables/useMotion.ts` | 减少动态效果开关，以及只在可见时运行的帧循环 |
| `src/three/raven.ts` | 三维渡鸦的模型、灯光、弹簧与口型 |
| `src/three/perch.ts`、`driver.ts`、`raven.worker.ts` | 全站共用一只渡鸦，在 Worker 里渲染，页面只发指令 |
| `public/logo.svg` | 标志，一只白鸟加绿底。`public/apple-touch-icon.png` 由它导出 |
| `src/components/EchoRings.vue` | 首屏和结尾的声波圆环与圆周文字 |
| `src/components/JourneySection.vue` | 产品演示，滚动触发换章 |
| `src/components/WordTheatre.vue`、`src/theatre/acts.ts` | 单词剧场与五段表演 |
| `src/components/StudyDialog.vue` | 练习、计分与重练 |
| `src/faq.ts` | 常见问题、FAQPage 和 SoftwareApplication |
| `src/styles/` | 基础样式、分区、响应式布局和减弱动态效果 |
| `src/assets/voice/` | 与卡片 id 同名的英语发音，由 Kokoro-82M 本地合成 |
| `src/assets/sources/` | 素材来源图标取自 Simple Icons，商标归各自权利人所有 |
| `src/assets/raven.webp` | 渡鸦静态图，由 `raven.ts` 渲染，在三维加载前和无 WebGL 时显示 |
| `public/fonts/` | MiSans 本地子集和 由 Mona Sans 裁剪的 Yuban Sans 可变字体，更新方法见目录内 README |

## 发布前检查

在根目录和子目录分别访问构建后的站点。检查图片、发音、菜单锚点、切卡、刷新后恢复收藏、练这张、整组得分及错题重练。另用禁用本地存储和关闭 JavaScript 的浏览器查看降级表现。

## 动效维护

- 渡鸦由 Three.js 在 Worker 里实时渲染，首屏画完才加载。16 秒没人理会打瞌睡。修改 `raven.ts` 的外形后，需按姿势 `{ x: -.35, y: 0, voice: 0, drowsy: 0 }`、1400 × 1280 透明背景重新导出 `raven.webp`，否则接管时会跳一下。
- 口型、声波圆环和字母起伏都读取 `src/assets/voice/cues.json`，每 40 毫秒一个 0 到 11 的音量。更新录音时同步更新该词的数据。
- 新增闪卡时，在 `acts.ts` 增加同名表演，并在 `WordTheatre.vue` 补上底色和提示。
- 声波圆环只在有声音时重画。圆周文字画一次，之后由 CSS 旋转。
- 首屏圆环的半径以渡鸦宽度为单位。改动 `radii` 时，同步 `hero.css` 里的静态渐变和 `--bird` 算式。
- 绿色是主色，用在标志、首屏和结尾。中间区块各用一种亮色，每个区块只保留一个主要动作。
- 不要把动画进度直接绑在滚动距离上。滚动只用来触发，播放时长由动画自己决定。
- 所有动画遵循系统减少动态效果设置，内容在静态下保持完整。
- 首屏标题逐字落位，只位移不淡入。其余区块进入视口时，直接子元素依次上移淡入。
