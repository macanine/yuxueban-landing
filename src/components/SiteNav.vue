<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import RavenLogo from './RavenLogo.vue'
import Icon from './Icon.vue'
import { useStudy } from '../composables/useStudy'

const { start } = useStudy()
const links = [
  { id: 'workflow', label: '产品功能' },
  { id: 'cards', label: '互动闪卡' },
  { id: 'scenes', label: '使用场景' },
  { id: 'faq', label: '常见问题' },
]
const stuck = ref(false)
const open = ref(false)
const active = ref('')
const toggle = ref<HTMLButtonElement>()
const nav = ref<HTMLElement>()
let sections: HTMLElement[] = []
function update() {
  stuck.value = window.scrollY > 8
  active.value = sections.find(el => el.getBoundingClientRect().top <= window.innerHeight * .37)?.id || ''
  if (open.value) open.value = false
}
function closeMenu() {
  if (!open.value) return
  open.value = false
  toggle.value?.focus()
}
function outside(event: Event) {
  if (!nav.value?.contains(event.target as Node)) open.value = false
}
onMounted(() => {
  sections = links.map(({ id }) => document.getElementById(id)!).filter(Boolean).reverse()
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
})
onUnmounted(() => {
  window.removeEventListener('scroll', update)
  window.removeEventListener('resize', update)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
})
</script>

<template>
  <nav class="nav" ref="nav" aria-label="主导航" :class="{ stuck, open }" @keydown.esc="closeMenu">
    <div class="container nav-inner">
      <RavenLogo @click="open = false" />
      <div class="nav-actions">
        <button type="button" class="button compact" @click="open = false; start()">
          免费体验 <Icon name="diagonal" />
        </button>
        <button type="button" class="nav-toggle" ref="toggle" :aria-label="open ? '关闭菜单' : '打开菜单'"
          :aria-expanded="open" aria-controls="menu" @click="open = !open">
          <span></span><span></span>
        </button>
      </div>
      <div class="nav-links" id="menu">
        <a v-for="l in links" :key="l.id" :href="'#' + l.id"
          :aria-current="active === l.id ? 'location' : undefined" @click="open = false">{{ l.label }}</a>
      </div>
    </div>
  </nav>
</template>
