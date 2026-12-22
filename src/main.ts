import { ViteSSG } from 'vite-ssg/single-page'
import { schema } from './faq'
import App from './App.vue'
import './styles/base.css'
import './styles/nav.css'
import './styles/hero.css'
import './styles/journey.css'
import './styles/theatre.css'
import './styles/scenes.css'
import './styles/closing.css'
import './styles/study.css'

export const createApp = ViteSSG(App, ({ head }) => {
  head?.push({
    htmlAttrs: { lang: 'zh-CN' },
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(schema) }],
  })
}, { hydration: import.meta.env.PROD })
