<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { clamp, useLoop } from '../composables/useMotion'
import { useVoice } from '../composables/useVoice'

const props = defineProps<{
  /** 由内到外的色带。最后一种颜色铺满底面 */
  colors: string[]
  /** 与 colors 对应的半径，以渡鸦宽度为单位，比 colors 少一项 */
  radii: number[]
  /** 沿第二、三圈排布的英文 */
  lines: string[][]
  ink: string
  /** 圆心元素的选择器，在父元素内查找 */
  anchor: string
  /** 圆周文字要避开的元素 */
  avoid?: string[]
}>()

const host = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
const { level } = useVoice()
let context: CanvasRenderingContext2D | null = null
let resizer: ResizeObserver | undefined
let width = 0, height = 0, unit = 300, cx = 0, cy = 0, age = 0
let keepOut: { left: number, right: number, top: number, bottom: number }[] = []
let glyphs: { char: string, at: number }[][] = []

function measure() {
  const el = canvas.value, box = host.value
  const bird = box?.parentElement?.querySelector<HTMLElement>(props.anchor)
  if (!el || !box || !bird) return
  const ratio = Math.min(devicePixelRatio || 1, 2)
  width = box.clientWidth
  height = box.clientHeight
  el.width = Math.round(width * ratio)
  el.height = Math.round(height * ratio)
  context = el.getContext('2d')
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
  keepOut = (props.avoid || []).flatMap((selector) => {
    const el = box.parentElement!.querySelector<HTMLElement>(selector)
    if (!el?.offsetWidth) return []
    const at = locate(el)
    return [{ left: at.x, top: at.y, right: at.x + el.offsetWidth, bottom: at.y + el.offsetHeight }]
  })
  unit = bird.offsetWidth
  cx = x + unit / 2
  cy = y + bird.offsetHeight * .54
  layout()
}

function fontSize(ring: number) {
  return (props.radii[ring + 1] - props.radii[ring]) * unit * .5
}

function layout() {
  if (!context) return
  const ctx = context
  glyphs = props.lines.map((units, ring) => {
    const size = fontSize(ring)
    ctx.font = `750 ${size}px "Mona Sans Variable", "Helvetica Neue", sans-serif`
    const radius = (props.radii[ring] + (props.radii[ring + 1] - props.radii[ring]) * .3) * unit
    const advance = (char: string) => ctx.measureText(char).width + size * (char === ' ' ? .1 : .012)
    const widths = units.map(text => [...text].reduce((sum, char) => sum + advance(char), 0))
    // 一句接一句排满整圈，剩余的空隙平均分到句与句之间
    const around = 2 * Math.PI * radius, gap = size * .8
    const row: number[] = []
    let used = 0
    for (let i = 0; row.length < 60; i++) {
      const next = widths[i % units.length] + gap
      if (row.length && used + next > around) break
      row.push(i % units.length)
      used += next
    }
    const space = gap + (around - used) / row.length
    const result: { char: string, at: number }[] = []
    let offset = 0
    for (const index of row) {
      for (const char of units[index]) {
        const w = advance(char)
        result.push({ char, at: (offset + w / 2) / radius })
        offset += w
      }
      if (ring === 0) result.push({ char: '•', at: (offset + space / 2) / radius })
      offset += space
    }
    return result
  })
}

function paint(t: number, still: boolean) {
  if (!context || !width) return
  const ctx = context
  const { colors, radii, lines } = props
  ctx.fillStyle = colors[colors.length - 1]
  ctx.fillRect(0, 0, width, height)
  const reach = Math.hypot(width, height)
  const sizes = radii.map((base, i) => {
    const wait = i * .07
    const open = still ? 1 : clamp((age - wait) / 1.15)
    // 先冲过头再回落，像水波
    const spring = open >= 1 ? 1 : 1 - Math.cos(open * Math.PI * 2.4) * Math.exp(-open * 5.2)
    const breathing = still ? 0 : Math.sin(t * 1.1 - i * .75) * .008
    return Math.max(0, (base * spring + breathing) * unit)
  })
  for (let i = radii.length - 1; i >= 0; i--) {
    const radius = sizes[i]
    if (radius <= 0 || radius > reach * 1.4) continue
    const force = still ? 0 : level(i * .075)
    ctx.fillStyle = colors[i]
    ctx.beginPath()
    if (force < .01) ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    else {
      // 声音经过这一圈时，圆边被振成波形
      const lobes = 14 + i * 5
      const swing = force * unit * (.042 - i * .002)
      const steps = 220
      for (let s = 0; s <= steps; s++) {
        const a = s / steps * Math.PI * 2
        const wave = Math.sin(a * lobes + t * 9) * .55 + Math.sin(a * (lobes * 2 + 3) - t * 13) * .3
        const r = radius + force * unit * .03 + wave * swing
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
        if (s) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
    }
    ctx.fill()
  }
  ctx.fillStyle = props.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  lines.forEach((_, ring) => {
    const inner = sizes[ring], outer = sizes[ring + 1]
    const radius = inner + (outer - inner) * .3
    const size = fontSize(ring) * clamp((outer - inner) / ((radii[ring + 1] - radii[ring]) * unit), 0, 1.2)
    if (size < 3 || radius < 5) return
    const spin = (ring % 2 ? -1 : 1) * t * (.055 - ring * .012) + ring * .9
      + (still ? 0 : (1 - clamp(age / 2)) ** 3 * (ring % 2 ? 2 : -2))
    ctx.font = `750 ${size}px "Mona Sans Variable", "Helvetica Neue", sans-serif`
    const beat = still ? 0 : level(ring * .075 + .04) * unit * .012
    for (const { char, at } of glyphs[ring] || []) {
      const a = at + spin
      // 文字只在上方的拱形里出现，两侧留给文案
      const tilt = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))
      const gx = cx + Math.sin(a) * radius, gy = cy - Math.cos(a) * radius
      let alpha = clamp((1.3 - tilt) / .22)
      for (const r of keepOut) {
        const gap = Math.hypot(Math.max(r.left - gx, 0, gx - r.right), Math.max(r.top - gy, 0, gy - r.bottom))
        alpha = Math.min(alpha, clamp((gap - size * .7) / (size * 1.4)))
      }
      if (!alpha) continue
      ctx.globalAlpha = alpha
      ctx.save()
      ctx.translate(cx + Math.sin(a) * (radius + beat), cy - Math.cos(a) * (radius + beat))
      ctx.rotate(a)
      ctx.fillText(char, 0, 0)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  })
  ready.value = true
}

const running = useLoop(host, (dt, t) => {
  age += dt
  paint(t, false)
}, () => paint(0, true))

onMounted(() => {
  resizer = new ResizeObserver(() => {
    measure()
    if (!running.value) paint(0, true)
  })
  resizer.observe(host.value!)
  measure()
  // 字体到位后重排圆周文字
  void document.fonts?.load('750 40px "Mona Sans Variable"').then(() => {
    layout()
    if (!running.value) paint(0, true)
  })
})
onBeforeUnmount(() => resizer?.disconnect())
</script>

<template>
  <div ref="host" class="rings" aria-hidden="true">
    <canvas ref="canvas" :style="{ opacity: ready ? 1 : 0 }"></canvas>
  </div>
</template>
