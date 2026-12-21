import { ViteSSG } from 'vite-ssg/single-page'
import { schema } from './faq'
import App from './App.vue'
import './styles/base.css'
import './styles/nav.css'
import './styles/hero.css'
import './styles/sections.css'
import './styles/showcase.css'
import './styles/footer.css'
import './styles/responsive.css'
import './styles/motion.css'

export const createApp = ViteSSG(App, ({ head }) => {
  head?.push({
    htmlAttrs: { lang: 'zh-CN' },
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(schema) }],
  })
}, { hydration: import.meta.env.PROD })
