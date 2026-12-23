<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import RavenLogo from './RavenLogo.vue'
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
const pill = ref<HTMLElement>()
let sections: HTMLElement[] = []
let queued = false
/** 高亮块滑到当前栏目 */
function slide() {
  const link = nav.value?.querySelector<HTMLElement>('[aria-current=location]')
  const el = pill.value
  if (!el) return
  el.style.opacity = link ? '1' : '0'
  if (!link) return
  el.style.width = link.offsetWidth + 'px'
  el.style.transform = `translateX(${link.offsetLeft}px)`
}
watch(active, slide, { flush: 'post' })
function onScroll() {
  if (queued) return
  queued = true
  requestAnimationFrame(() => { queued = false; update() })
}
function onResize() {
  update()
  slide()
}
function update() {
  stuck.value = window.scrollY > 40
  const at = window.innerHeight * .37
  active.value = sections.find(el => {
    const box = el.getBoundingClientRect()
    return box.top <= at && box.bottom > at
  })?.id || ''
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
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
})
</script>

<template>
  <nav class="nav" ref="nav" aria-label="主导航" :class="{ stuck, open }" @keydown.esc="closeMenu">
    <div class="nav-inner">
      <RavenLogo @click="open = false" />
      <div class="nav-links" id="menu">
        <i ref="pill" class="nav-pill" aria-hidden="true"></i>
        <a v-for="l in links" :key="l.id" :href="'#' + l.id"
          :aria-current="active === l.id ? 'location' : undefined" @click="open = false">{{ l.label }}</a>
      </div>
      <div class="nav-actions">
        <button type="button" class="button compact" @click="open = false; start()">免费体验</button>
        <button type="button" class="nav-toggle" ref="toggle" :aria-label="open ? '关闭菜单' : '打开菜单'"
          :aria-expanded="open" aria-controls="menu" @click="open = !open">
          <span></span><span></span>
        </button>
      </div>
    </div>
  </nav>
</template>
