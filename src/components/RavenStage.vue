<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Raven } from '../three/raven'
import { clamp, useLoop } from '../composables/useMotion'
import { useVoice } from '../composables/useVoice'
import poster from '../assets/raven.webp'

defineProps<{ eager?: boolean }>()
const host = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const live = ref(false)
const { level } = useVoice()
let raven: Raven | undefined
let resizer: ResizeObserver | undefined
let loading = false, gone = false
let gazeX = -.35, gazeY = 0, lastMove = -10, now = 0
let entered = false

function resize() {
  const el = host.value
  if (!el?.clientWidth) return
  raven?.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio || 1, 2))
}

async function load() {
  if (loading) return
  loading = true
  try {
    const { createRaven } = await import('../three/raven')
    if (gone || !canvas.value) return
    raven = createRaven(canvas.value)
    resize()
    resizer = new ResizeObserver(resize)
    resizer.observe(host.value!)
  } catch {
    // 没有 WebGL 时保留静态图
  }
}

useLoop(host, (dt, t) => {
  now = t
  if (!raven) return void load()
  // 一阵子没有指针动作，就自己左右看看
  const alone = t - lastMove > 4
  const x = alone ? Math.sin(t * .45) * .55 : gazeX
  const y = alone ? Math.sin(t * .31) * .25 : gazeY
  // 首帧直接摆成静态图的姿势，接管时看不出切换
  raven.render(dt, t, { x, y, voice: level() }, !entered)
  entered = true
  live.value = true
}, () => { live.value = false })

function look(event: PointerEvent) {
  const box = host.value?.getBoundingClientRect()
  if (!box) return
  gazeX = clamp((event.clientX - box.left - box.width / 2) / (innerWidth * .42), -1, 1)
  gazeY = clamp(-(event.clientY - box.top - box.height * .5) / (innerHeight * .6), -1, 1)
  lastMove = now
}
function poke() { raven?.poke() }
defineExpose({ poke })

onMounted(() => window.addEventListener('pointermove', look, { passive: true }))
onBeforeUnmount(() => {
  gone = true
  window.removeEventListener('pointermove', look)
  resizer?.disconnect()
  raven?.dispose()
})
</script>

<template>
  <div ref="host" class="raven" :class="{ live }" aria-hidden="true">
    <img :src="poster" width="1400" height="1280" alt="" :fetchpriority="eager ? 'high' : undefined"
      :loading="eager ? undefined : 'lazy'">
    <canvas ref="canvas"></canvas>
  </div>
</template>
