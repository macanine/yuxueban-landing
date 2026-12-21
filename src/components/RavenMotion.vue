<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import sheetUrl from '../assets/raven-motion.webp'
import cues from '../assets/voice/cues.json'

const props = defineProps<{ word: string, audio?: HTMLAudioElement }>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)

// 3D 渲染帧按两行排布。上排是歪头，下排是跟读和眨眼。
const tilt = Array.from({ length: 16 }, (_, index) => index)
const blink = [28, 29, 30, 31, 30, 29, 28, 0]
const gestures = [tilt, [...tilt].reverse(), blink, blink]
const rests = [920, 1600, 2300, 860]
let gesture = 0
let frame = 0
let timer: number | undefined
let sheet: HTMLImageElement | undefined
let viewport: IntersectionObserver | undefined
let visible = true
let reduced: MediaQueryList | undefined

function draw(index: number) {
  const el = canvas.value
  const context = el?.getContext('2d')
  if (!el || !context || !sheet?.naturalWidth) return
  const { width, height } = el
  context.clearRect(0, 0, width, height)
  context.drawImage(sheet, (index % 16) * width, Math.floor(index / 16) * height,
    width, height, 0, 0, width, height)
  ready.value = true
}

function animate() {
  window.clearTimeout(timer)
  if (!visible || document.hidden || reduced?.matches || !sheet?.naturalWidth) return
  if (props.audio) {
    // 本地音频每 40 ms 的音量映射到 12 个姿势，按播放进度取帧，避免计时漂移。
    const samples = cues[props.word as keyof typeof cues]
    draw(16 + (samples?.[Math.floor(props.audio.currentTime * 25)] ?? 0))
    timer = window.setTimeout(animate, 40)
    return
  }
  const frames = gestures[gesture]
  draw(frames[frame++])
  let wait = gesture < 2 ? 34 : 23
  if (frame === frames.length) {
    wait = rests[gesture]
    gesture = (gesture + 1) % gestures.length
    frame = 0
  }
  timer = window.setTimeout(animate, wait)
}

function resume() {
  window.clearTimeout(timer)
  ready.value = false
  gesture = frame = 0
  if (!visible || document.hidden || reduced?.matches) return
  if (!sheet) {
    sheet = new Image()
    sheet.onload = resume
    sheet.src = sheetUrl
  } else if (sheet.naturalWidth) {
    if (props.audio) animate()
    else timer = window.setTimeout(animate, 900)
  }
}

watch(() => props.audio, resume)
onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.addEventListener('change', resume)
  document.addEventListener('visibilitychange', resume)
  if ('IntersectionObserver' in window) {
    viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      resume()
    })
    viewport.observe(canvas.value!)
  } else resume()
})
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  if (sheet) sheet.onload = null
  viewport?.disconnect()
  reduced?.removeEventListener('change', resume)
  document.removeEventListener('visibilitychange', resume)
})
</script>

<template>
  <div class="perch" aria-hidden="true">
    <div class="bird">
      <img v-show="!ready" src="../assets/bird.webp" fetchpriority="high" alt="">
      <canvas ref="canvas" width="400" height="320" :style="{ opacity: ready ? 1 : 0 }"></canvas>
    </div>
  </div>
</template>
