import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base 用相对路径 './'：构建产物里全部资源引用都是相对的，
// 部署在根路径或任何子路径（页面与资源同目录）都能直接跑，不预设托管平台。
export default defineConfig({
  base: './',
  plugins: [vue()],
  ssgOptions: {
    // Vite 的服务端构建把组件内的本地图像写成根路径。单页预渲染后还原相对引用。
    onPageRendered(_, html) {
      return html.replace(/(<img\b[^>]*?\ssrc=")\/(?!\/)/g, '$1./')
        // 三维渡鸦等首屏画完才加载。预加载不但抢带宽，Worker 也用不上，会下载两遍
        .replace(/<link rel="modulepreload"[^>]*\/(?:raven|driver)[^>]*>/g, '')
    },
  },
})
