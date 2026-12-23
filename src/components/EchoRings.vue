<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { clamp, useLoop } from '../composables/useMotion'
import { useVoice } from '../composables/useVoice'

const props = defineProps<{
  /** 由内到外的色带。最后一种颜色铺满底面 */
  colors: string[]
  /** 与 colors 对应的半径，以渡鸦宽度为单位，比 colors 少一项 */
  radii: number[]
  /** 沿第二圈起排布的英文 */
  lines: string[][]
  ink: string
  /** 圆心元素的选择器，在父元素内查找 */
  anchor: string
  /** 圆周文字要避开的元素 */
  avoid?: string[]
}>()

const host = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const orbits = ref<HTMLElement[]>([])
const ready = ref(false)
const { speaking, level } = useVoice()
let context: CanvasRenderingContext2D | null = null
let resizer: ResizeObserver | undefined
let width = 0, height = 0, unit = 300, cx = 0, cy = 0, age = 0, clock = 0

function measure() {
  const el = canvas.value, box = host.value
  const bird = box?.parentElement?.querySelector<HTMLElement>(props.anchor)
  if (!el || !box || !bird) return
  const ratio = Math.min(devicePixelRatio || 1, 2)
  width = box.clientWidth
  height = box.clientHeight
  el.width = Math.round(width * ratio)
  el.height = Math.round(height * ratio)
  context = el.getContext('2d', { alpha: false })
  context?.setTransform(ratio, 0, 0, ratio, 0, 0)
  // 渡鸦和文案都有入场位移，所以用布局尺寸定位，不受 transform 影响
  const locate = (el: HTMLElement) => {
    let x = 0, y = 0
    for (let node: HTMLElement | null = el; node && node !== box.parentElement; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft
      y += node.offsetTop
    }
    return { x, y }
  }
  const { x, y } = locate(bird)
  const keepOut = (props.avoid || []).flatMap((selector) => {
    const el = box.parentElement!.querySelector<HTMLElement>(selector)
    if (!el?.offsetWidth) return []
    const at = locate(el)
    return [{ left: at.x, top: at.y, right: at.x + el.offsetWidth, bottom: at.y + el.offsetHeight }]
  })
  unit = bird.offsetWidth
  cx = x + unit / 2
  cy = y + bird.offsetHeight * .54
  props.lines.forEach((units, ring) => letter(units, ring, ratio, keepOut))
}

/** 把一圈文字画进自己的画布。之后的旋转交给合成器，不再逐帧重画 */
function letter(units: string[], ring: number, ratio: number, keepOut: { left: number, right: number, top: number, bottom: number }[]) {
  const orbit = orbits.value[ring]
  const sheet = orbit?.querySelector('canvas')
  const ctx = sheet?.getContext('2d')
  if (!orbit || !sheet || !ctx) return
  const band = (props.radii[ring + 1] - props.radii[ring]) * unit
  const size = band * .5, radius = props.radii[ring] * unit + band * .3, half = Math.ceil(radius + size)
  orbit.style.cssText = `left:${cx - half}px;top:${cy - half}px;width:${half * 2}px;height:${half}px`
  sheet.style.width = sheet.style.height = half * 2 + 'px'
  sheet.width = sheet.height = Math.round(half * 2 * ratio)
  const font = `750 ${size}px "Yuban Sans", "Helvetica Neue", sans-serif`
  ctx.setTransform(ratio, 0, 0, ratio, half * ratio, half * ratio)
  ctx.font = font
  ctx.fillStyle = props.ink
  ctx.textAlign = 'center'
  const advance = (char: string) => ctx.measureText(char).width + size * (char === ' ' ? .1 : .012)
  const widths = units.map(text => [...text].reduce((sum, char) => sum + advance(char), 0))
  // 只排完整的几轮，同一个词不会挨着重复。剩余空隙平均分到词与词之间
  const around = 2 * Math.PI * radius
  const cycle = widths.reduce((sum, w) => sum + w + size * .8, 0)
  const turns = Math.max(1, Math.floor(around / cycle))
  const row = Array.from({ length: turns * units.length }, (_, i) => i % units.length)
  const space = (around - turns * widths.reduce((sum, w) => sum + w, 0)) / row.length
  const stamp = (char: string, at: number) => {
    ctx.save()
    ctx.rotate(at / radius)
    ctx.fillText(char, 0, -radius)
    ctx.restore()
  }
  let offset = 0
  for (const index of row) {
    for (const char of units[index]) {
      const w = advance(char)
      stamp(char, offset + w / 2)
      offset += w
    }
    if (ring === 0) stamp('•', offset + space / 2)
    offset += space
  }
  // 文字只在上方的拱形里露出，靠近文案时淡出。遮罩固定不动，字在下面转
  const stops: string[] = []
  for (let degree = -90; degree <= 90; degree += 2) {
    const a = degree * Math.PI / 180
    const gx = cx + Math.sin(a) * radius, gy = cy - Math.cos(a) * radius
    let alpha = clamp((1.3 - Math.abs(a)) / .22)
    for (const r of keepOut) {
      const distance = Math.hypot(Math.max(r.left - gx, 0, gx - r.right), Math.max(r.top - gy, 0, gy - r.bottom))
      alpha = Math.min(alpha, clamp((distance - size * .7) / (size * 1.4)))
    }
    stops.push(`rgb(0 0 0 / ${alpha.toFixed(2)}) ${degree + 90}deg`)
  }
  const mask = `conic-gradient(from -90deg at 50% 100%, ${stops.join(',')}, transparent 0)`
  orbit.style.maskImage = mask
  orbit.style.setProperty('-webkit-mask-image', mask)
}

function paint(t: number, still: boolean) {
  if (!context || !width) return
  const ctx = context
  const { colors, radii } = props
  ctx.fillStyle = colors[colors.length - 1]
  ctx.fillRect(0, 0, width, height)
  const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))
  for (let i = radii.length - 1; i >= 0; i--) {
    const open = still ? 1 : clamp((age - i * .07) / 1.15)
    // 保留预渲染的构图，圆环只做一次轻微扩张，避免首帧突然缩到圆心。
    const spring = 1 - .12 * (1 - open) ** 4
    const force = still ? 0 : level(i * .075)
    const radius = (radii[i] * spring + force * .022) * unit
    if (i < orbits.value.length && !still) {
      orbits.value[i].style.transform = `scale(${(radius / (radii[i] * unit)).toFixed(4)})`
    }
    if (radius <= 0) continue
    ctx.fillStyle = colors[i]
    // 圆已经盖满画面，直接铺底色
    if (radius > reach) {
      ctx.fillRect(0, 0, width, height)
      continue
    }
    ctx.beginPath()
    if (force < .01) ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    else {
      // 声音经过这一圈时，圆边被振成波形。只画看得见的上半圈
      const lobes = 12 + i * 4, swing = force * unit * .032, steps = 150
      for (let s = 0; s <= steps; s++) {
        const a = Math.PI * (.75 + s / steps * 1.5)
        const wave = Math.sin(a * lobes + t * 8) * .7
        const r = radius + wave * swing
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      }
      ctx.lineTo(cx, cy + radius * 1.6)
    }
    ctx.fill()
  }
  ready.value = true
}

const { active, wake } = useLoop(host, (dt, t) => {
  age += dt
  clock = t
  paint(t, false)
  // 声音停了就不再重画
  if (age > 1.6 && !speaking.value) return false
}, () => {
  for (const orbit of orbits.value) orbit.style.transform = ''
  paint(0, true)
})

watch(speaking, wake)

function refresh() {
  measure()
  paint(clock, !active.value)
}
onMounted(() => {
  resizer = new ResizeObserver(refresh)
  resizer.observe(host.value!)
  // 字体到位后重排圆周文字
  void document.fonts?.load('750 40px "Yuban Sans"').then(refresh)
})
onBeforeUnmount(() => {
  resizer?.disconnect()
})
</script>

<template>
  <div ref="host" class="rings" aria-hidden="true">
    <canvas ref="canvas" :style="{ opacity: ready ? 1 : 0 }"></canvas>
    <div v-for="(_, i) in lines" :key="i" ref="orbits" class="orbit" :class="{ back: i % 2, paused: !active }">
      <div><canvas></canvas></div>
    </div>
  </div>
</template>
