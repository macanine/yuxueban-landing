<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cards } from '../lessons'
import { useStudy } from '../composables/useStudy'
import { useCalm, useLoop } from '../composables/useMotion'
import { useVoice } from '../composables/useVoice'
import { acts, type Act, type Letter, type Stage } from '../theatre/acts'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'

const hues: Record<string, string> = {
  serendipity: '#ff9ccb', ice: '#58c4ff', fresh: '#4be38a', resilience: '#ff8f3a', track: '#ab8dff',
}
const hints: Record<string, string> = {
  serendipity: '点一下，再碰一次运气', ice: '敲三下，把冰敲碎', fresh: '点一下，重新开始',
  resilience: '用力点，看它弹回来', track: '点一下，回过神来',
}

const { saved, toggleSaved, sessionOnly, start } = useStudy()
const { level, speaking, stop } = useVoice()
const calm = useCalm()
const current = ref(0)
const card = computed(() => cards[current.value])
const marked = computed(() => saved.value.includes(card.value.id))
const words = computed(() => {
  let index = 0
  return card.value.term.split(' ').map(word => [...word].map(char => ({ char, index: index++ })))
})
const longest = computed(() => Math.max(...card.value.term.split(' ').map(word => word.length)))

const root = ref<HTMLElement>()
const stageEl = ref<HTMLElement>()
const wordEl = ref<HTMLElement>()
const back = ref<HTMLCanvasElement>()
const front = ref<HTMLCanvasElement>()
const wipe = ref<HTMLElement>()
const tabs = ref<HTMLElement>()
const ground = ref(hues[cards[0].id])
let stage: Stage | undefined
let act: Act | undefined
let resizer: ResizeObserver | undefined
let wiping: Animation | undefined
const pointer = { x: 0, y: 0, inside: false }

function setup() {
  act = stage = undefined
  const host = stageEl.value, word = wordEl.value
  if (!host || !word || !back.value || !front.value || !host.clientWidth) return
  const ratio = Math.min(devicePixelRatio || 1, 1.75)
  const width = host.clientWidth, height = host.clientHeight
  const contexts = [back.value, front.value].map((canvas) => {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    const context = canvas.getContext('2d')!
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    return context
  })
  const style = getComputedStyle(word)
  const em = parseFloat(style.fontSize)
  const measure = contexts[0]
  measure.font = `${style.fontWeight} ${em}px ${style.fontFamily}`
  const letters = [...word.querySelectorAll<HTMLElement>('.letter')].map((el): Letter => {
    const char = el.textContent || ''
    const metrics = measure.measureText(char)
    const w = el.offsetWidth, h = el.offsetHeight
    // 行高为 1 时，基线落在盒子里的位置
    const baseline = (h - metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2 + metrics.fontBoundingBoxAscent
    let x = 0, y = 0
    for (let node: HTMLElement | null = el; node && node !== host; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft
      y += node.offsetTop
    }
    const grounded = card.value.id === 'fresh' || card.value.id === 'resilience'
    el.style.transformOrigin = `50% ${grounded ? baseline : h / 2}px`
    return {
      el, char, hx: x + w / 2, hy: y + h / 2, w, h, base: baseline - h / 2,
      x: 0, y: 0, r: 0, sx: 1, sy: 1, alpha: 1, vx: 0, vy: 0, vr: 0, vs: 0,
      a: metrics.actualBoundingBoxAscent / h, b: 0,
    }
  })
  if (!letters.length) return
  stage = {
    letters, back: contexts[0], front: contexts[1], width, height, em, pointer,
    box: {
      left: Math.min(...letters.map(l => l.hx - l.w / 2)),
      right: Math.max(...letters.map(l => l.hx + l.w / 2)),
      top: Math.min(...letters.map(l => l.hy + l.base - l.a * l.h)),
      bottom: Math.max(...letters.map(l => l.hy + l.base)),
    },
  }
  act = acts[card.value.id](stage)
}

function rest() {
  if (!stage) return
  stage.back.clearRect(0, 0, stage.width, stage.height)
  stage.front.clearRect(0, 0, stage.width, stage.height)
  for (const { el } of stage.letters) el.style.transform = el.style.opacity = ''
}

const { active: running, wake } = useLoop(stageEl, (dt, t) => {
  if (!act) setup()
  if (!stage || !act) return
  stage.back.clearRect(0, 0, stage.width, stage.height)
  stage.front.clearRect(0, 0, stage.width, stage.height)
  const playing = act.step(dt, t)
  stage.letters.forEach((l, i) => {
    const voice = level(i * .022)
    l.el.style.transform = `translate3d(${l.x}px, ${l.y - voice * l.h * .16}px, 0) rotate(${l.r}rad) scale(${l.sx * (1 + voice * .06)}, ${l.sy * (1 + voice * .12)})`
    l.el.style.opacity = String(l.alpha)
  })
  if (playing === false && !speaking.value) return false
}, rest)

function finishWipe() {
  wiping?.cancel()
  wiping = undefined
  ground.value = hues[card.value.id]
}
watch(calm, value => { if (value) finishWipe() })

function show(index: number, event?: Event) {
  const next = (index + cards.length) % cards.length
  if (next === current.value) return
  stop()
  // 新底色从点击的位置一圈漫开
  const hue = hues[cards[next].id]
  const box = root.value!.getBoundingClientRect()
  const source = (event?.currentTarget as HTMLElement | undefined)?.getBoundingClientRect?.()
  const x = source ? source.left + source.width / 2 - box.left : box.width / 2
  const y = source ? source.top + source.height / 2 - box.top : box.height / 2
  finishWipe()
  current.value = next
  const tab = tabs.value?.children[next] as HTMLElement | undefined
  if (tab) tabs.value!.scrollTo({ left: tab.offsetLeft - (tabs.value!.clientWidth - tab.offsetWidth) / 2, behavior: running.value ? 'smooth' : 'auto' })
  if (running.value && wipe.value) {
    const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))
    wipe.value.style.background = hue
    wiping = wipe.value.animate(
      [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)` }],
      { duration: 560, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'forwards' })
    const animation = wiping
    animation.onfinish = () => {
      if (animation !== wiping) return
      ground.value = hue
      void nextTick(() => animation.cancel())
    }
  } else ground.value = hue
}
function resetStage() {
  act = undefined
  wake()
}
watch(current, resetStage, { flush: 'sync' })
watch(speaking, wake)

function playAtCenter() {
  if (stage) act?.poke(stage.width / 2, stage.height / 2)
  wake()
}

function move(event: PointerEvent) {
  const box = stageEl.value!.getBoundingClientRect()
  pointer.x = event.clientX - box.left
  pointer.y = event.clientY - box.top
  pointer.inside = event.pointerType !== 'touch' || event.buttons > 0
  wake()
}
let origin: { x: number, y: number } | undefined
function down(event: PointerEvent) {
  origin = { x: event.clientX, y: event.clientY }
}
function up(event: PointerEvent) {
  if (!origin) return
  const dx = event.clientX - origin.x, dy = event.clientY - origin.y
  origin = undefined
  if (event.pointerType === 'touch' && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) return show(current.value + (dx < 0 ? 1 : -1))
  if (Math.hypot(dx, dy) > 12) return
  move(event)
  act?.poke(pointer.x, pointer.y)
  if (event.pointerType === 'touch') pointer.inside = false
}

onMounted(() => {
  resizer = new ResizeObserver(resetStage)
  resizer.observe(stageEl.value!)
  void document.fonts?.load('800 100px "Yuban Sans"').then(resetStage)
})
onBeforeUnmount(() => {
  resizer?.disconnect()
  wiping?.cancel()
})
</script>

<template>
  <section id="cards" ref="root" class="theatre" :style="{ background: ground }" aria-labelledby="theatre-title"
    @keydown.left.prevent="show(current - 1)" @keydown.right.prevent="show(current + 1)">
    <div ref="wipe" class="theatre-wipe" aria-hidden="true"></div>
    <div class="theatre-inner">
      <header class="theatre-head" data-reveal>
        <h2 id="theatre-title"><span>每个表达，</span><span>都会演给你看</span></h2>
        <div ref="tabs" class="theatre-tabs" role="group" aria-label="选择一张闪卡">
          <button v-for="(item, i) in cards" :key="item.id" type="button" lang="en"
            :aria-pressed="i === current" @click="show(i, $event)">{{ item.term }}</button>
        </div>
      </header>

      <div ref="stageEl" class="stage" :class="{ live: running }" @pointermove="move" @pointerleave="pointer.inside = false"
        :role="running ? 'button' : undefined" :tabindex="running ? 0 : undefined"
        :aria-label="running ? card.term + '，' + hints[card.id] : undefined"
        @keydown.enter.prevent="playAtCenter" @keydown.space.prevent="playAtCenter"
        @pointerdown="down" @pointerup="up" @pointercancel="origin = undefined">
        <canvas ref="back" aria-hidden="true"></canvas>
        <p ref="wordEl" :key="card.id" class="stage-word" lang="en" :style="{ '--all': card.term.length, '--longest': longest }">
          <span class="visually-hidden">{{ card.term }}</span>
          <span v-for="(word, i) in words" :key="i" class="stage-group" aria-hidden="true">
            <span v-for="l in word" :key="l.index" class="letter">{{ l.char }}</span>
          </span>
        </p>
        <canvas ref="front" aria-hidden="true"></canvas>
      </div>
      <div class="stage-controls">
        <button type="button" class="round" aria-label="上一张" @click="show(current - 1, $event)"><Icon name="left" /></button>
        <div class="stage-hint">
          <span lang="en">0{{ current + 1 }} / 0{{ cards.length }}</span>
          <p v-if="running" :key="card.id">{{ hints[card.id] }}</p>
        </div>
        <button type="button" class="round" aria-label="下一张" @click="show(current + 1, $event)"><Icon name="right" /></button>
      </div>

      <div class="theatre-foot" data-reveal>
        <div :key="card.id" class="theatre-meaning" aria-live="polite">
          <p class="meaning">{{ card.meaning }}</p>
          <p class="phonetic" lang="en">{{ card.phonetic }} <i>{{ card.pos }}</i></p>
        </div>
        <div :key="card.id + '-example'" class="theatre-example">
          <p lang="en">{{ card.example[0] }}<mark>{{ card.example[1] }}</mark>{{ card.example[2] }}</p>
          <p>{{ card.translation }}</p>
          <p class="origin"><img :src="card.icon" :alt="card.iconLabel || ''" :class="card.id">{{ card.source }}</p>
        </div>
        <div class="theatre-actions">
          <ListenButton :card="card" />
          <button type="button" class="round save" :aria-pressed="marked" :aria-label="'收藏 ' + card.term"
            :title="marked ? '取消收藏' : '收藏到本机'" @click="toggleSaved(card.id)"><Icon name="bookmark" /></button>
          <button type="button" class="button" @click="start(card)">练这张 <Icon name="right" /></button>
          <p class="save-note" role="status">{{ marked ? (sessionOnly ? '已收藏，仅本次有效' : '已收藏到本机') : '' }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
