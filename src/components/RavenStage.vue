<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { clamp, useLoop } from '../composables/useMotion'
import { useVoice } from '../composables/useVoice'
import { command, perchedOn, ready, settle } from '../three/perch'
import poster from '../assets/raven.webp'

defineProps<{ eager?: boolean }>()
const host = ref<HTMLElement>()
const here = ref(false)
const live = computed(() => ready.value && here.value)
const { speaking, level } = useVoice()
let resizer: ResizeObserver | undefined
let waiting = 0

// 这个循环只在说话时转，把音量送给渡鸦，其余时间休眠
const { active, wake } = useLoop(host, () => {
  if (!here.value) return false
  command({ type: 'voice', level: speaking.value ? level() : 0 })
  if (!speaking.value) return false
})
watch(speaking, wake)

function arrive() {
  if (!active.value || !host.value) return
  settle(host.value)
  here.value = true
  command({ type: 'run', on: true })
}
watch(active, (on) => {
  if (on) {
    // 首屏文字和图片先画完，再请渡鸦
    if (ready.value) arrive()
    else if ('requestIdleCallback' in window) waiting = requestIdleCallback(arrive, { timeout: 900 })
    else waiting = setTimeout(arrive, 300) as unknown as number
  } else {
    if ('cancelIdleCallback' in window) cancelIdleCallback(waiting)
    else clearTimeout(waiting)
    if (perchedOn(host.value)) command({ type: 'run', on: false })
    here.value = false
  }
})

let box: DOMRect | undefined, sent = 0
function look(event: PointerEvent) {
  if (!here.value || event.timeStamp - sent < 24) return
  sent = event.timeStamp
  box ??= host.value!.getBoundingClientRect()
  command({
    type: 'look',
    x: clamp((event.clientX - box.left - box.width / 2) / (innerWidth * .42), -1, 1),
    y: clamp(-(event.clientY - box.top - box.height * .5) / (innerHeight * .6), -1, 1),
  })
}
const forget = () => { box = undefined }
defineExpose({ poke: () => command({ type: 'poke' }) })

onMounted(() => {
  window.addEventListener('pointermove', look, { passive: true })
  window.addEventListener('scroll', forget, { passive: true })
  resizer = new ResizeObserver(() => {
    forget()
    if (here.value) settle(host.value!)
  })
  resizer.observe(host.value!)
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', look)
  window.removeEventListener('scroll', forget)
  resizer?.disconnect()
})
</script>

<template>
  <div ref="host" class="raven" :class="{ live }" aria-hidden="true">
    <img :src="poster" width="1400" height="1280" alt="" :fetchpriority="eager ? 'high' : undefined"
      :loading="eager ? undefined : 'lazy'">
  </div>
</template>
