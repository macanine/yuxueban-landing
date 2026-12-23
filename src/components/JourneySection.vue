<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cards, steps } from '../lessons'
import { useStudy } from '../composables/useStudy'
import { clamp, easeInOut, easeOut, mix, span, useCalm, useLoop } from '../composables/useMotion'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'

const card = cards[1]
const { start } = useStudy()
const calm = useCalm()

// 字幕河。中间一行是主角，其余来自别的素材
const river = [
  { icon: cards[0].icon, text: 'Honestly, finding this café was pure serendipity.', from: -24, to: -4 },
  null,
  { icon: cards[2].icon, text: 'New city, new job. It felt like a fresh start.', from: 22, to: 2 },
]
/** 三个章节停稳时的动画进度 */
const stops = [.22, .57, 1]
/** 滚过固定区域的多少时，进入第二、第三章 */
const gates = [.28, .64]

const root = ref<HTMLElement>()
const pin = ref<HTMLElement>()
const phrase = ref<HTMLElement>()
const live = ref(false)
const chapter = ref(0)
let progress = 0, speed = 0, goal = 0, drawn = -1
let worlds: HTMLElement[] = []
let anchors: { x: number, y: number, size: number }[] = []
let resizer: ResizeObserver | undefined
let compact: MediaQueryList

function measure() {
  const el = pin.value
  if (!el || !live.value) return
  drawn = -1
  worlds = [...el.querySelectorAll<HTMLElement>('.world')]
  anchors = [...el.querySelectorAll<HTMLElement>('.anchor')].map((node) => {
    let x = 0, y = 0
    for (let at: HTMLElement | null = node; at && at !== el; at = at.offsetParent as HTMLElement | null) {
      x += at.offsetLeft
      y += at.offsetTop
    }
    return { x: x + node.offsetWidth / 2, y: y + node.offsetHeight / 2, size: parseFloat(getComputedStyle(node).fontSize) }
  })
}

const written: Record<string, string> = {}
/** 数值没变就不写，避免无谓的样式重算 */
function set(name: string, value: number) {
  const text = value.toFixed(4)
  if (written[name] === text) return
  written[name] = text
  pin.value!.style.setProperty(name, text)
}

/** 圆形揭幕。完全合上或完全展开时不留裁剪，省掉多余的合成 */
function reveal(index: number, open: number, reach: number, from: { x: number, y: number }) {
  const { style } = worlds[index]
  style.visibility = open > 0 ? 'visible' : 'hidden'
  style.clipPath = open > 0 && open < 1 ? `circle(${(open * reach).toFixed(1)}px at ${from.x.toFixed(1)}px ${from.y.toFixed(1)}px)` : 'none'
}

function render(p: number) {
  if (!pin.value || anchors.length < 3) return
  const width = pin.value.clientWidth, height = pin.value.clientHeight
  const flow = easeOut(span(p, 0, .2))
  set('--flow', flow)
  set('--focus', span(p, .1, .22))
  set('--drop', easeInOut(span(p, .27, .36)))
  // 每一段在该章停稳时填满，反向切换时按原路径收回。
  stops.forEach((end, i) => set('--step-' + i, span(p, stops[i - 1] ?? 0, end)))
  const second = easeInOut(span(p, .33, .5)), third = easeInOut(span(p, .68, .84))
  const reach = Math.hypot(width, height)
  const [a, b, c] = anchors
  reveal(1, second, reach, a)
  reveal(2, third, reach, b)
  set('--card', easeOut(span(p, .4, .52)))
  set('--detail', span(p, .47, .57))
  set('--ask', easeOut(span(p, .76, .85)))
  set('--reply', easeOut(span(p, .82, .92)))
  set('--gloss', span(p, .92, .98))

  // 同一个短语在三个画面之间搬家
  const lift = easeInOut(span(p, .3, .46)), move = easeInOut(span(p, .7, .86))
  const x = mix(mix(a.x, b.x, lift), c.x, move)
  const y = mix(mix(a.y, b.y, lift), c.y, move)
  const size = mix(mix(a.size, b.size, lift), c.size, move)
  const largest = Math.max(a.size, b.size, c.size)
  const el = phrase.value!
  el.style.fontSize = largest + 'px'
  el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${size / largest})`
  const taken = p > .265 && p !== stops[1] && p !== stops[2]
  el.style.visibility = taken ? 'visible' : 'hidden'
  pin.value.classList.toggle('taken', taken)
  chapter.value = p < .4 ? 0 : p < .75 ? 1 : 2
}

/** 滚动只决定该演到哪一章，不决定演得多快 */
function aim() {
  const box = root.value!.getBoundingClientRect()
  if (box.top > innerHeight * .45) goal = 0
  else {
    const at = span(-box.top, 0, box.height - innerHeight)
    // 往回滚时门槛低一点，停在边界上不会来回切
    const reached = gates.filter(gate => at >= gate - (goal > stops[gates.indexOf(gate)] ? .05 : 0)).length
    goal = stops[reached]
  }
  // 整段都在画面外时直接就位，回来不用补演
  if (box.top >= innerHeight || box.bottom <= 0) return true
}

const { wake } = useLoop(root, (dt) => {
  if (!live.value) return false
  if (aim() || drawn < 0) {
    progress = goal
    speed = 0
  }
  // 匀速播放，起步加速、到站前减速。中途改变方向也能平顺接上
  const gap = goal - progress, distance = Math.abs(gap)
  const cruise = distance > .5 ? .8 : .38, pull = 1.5
  const wanted = Math.sign(gap) * Math.min(cruise, Math.sqrt(2 * pull * distance))
  speed += clamp(wanted - speed, -pull * 1.6 * dt, pull * 1.6 * dt)
  progress += speed * dt
  if (Math.abs(goal - progress) < .0015 && Math.abs(speed) < .08) {
    progress = goal
    speed = 0
  }
  if (progress === drawn) return speed ? undefined : false
  render(clamp(progress))
  drawn = progress
})

function jump(index: number) {
  const el = root.value!
  if (!live.value) return el.querySelectorAll('.world')[index].scrollIntoView()
  const top = el.getBoundingClientRect().top + scrollY
  scrollTo({ top: top + (el.offsetHeight - innerHeight) * [.1, .46, .84][index], behavior: 'smooth' })
}

function syncLayout() {
  live.value = !calm.value && !compact.matches
}
watch(calm, syncLayout)
watch(live, () => {
  for (const { style } of worlds) style.clipPath = style.visibility = ''
  phrase.value!.style.visibility = ''
  void nextTick(() => { measure(); wake() })
})
onMounted(() => {
  compact = matchMedia('(max-height: 600px)')
  compact.addEventListener('change', syncLayout)
  syncLayout()
  window.addEventListener('scroll', wake, { passive: true })
  resizer = new ResizeObserver(() => { measure(); wake() })
  resizer.observe(pin.value!)
  void document.fonts?.ready.then(() => { measure(); wake() })
})
onBeforeUnmount(() => {
  compact.removeEventListener('change', syncLayout)
  window.removeEventListener('scroll', wake)
  resizer?.disconnect()
})
</script>

<template>
  <section id="workflow" ref="root" class="journey" :class="{ live }" aria-labelledby="journey-title">
    <div ref="pin" class="journey-pin" :data-chapter="live ? chapter : undefined">
      <h2 id="journey-title" class="visually-hidden">从听到一句，到说出一句</h2>

      <div class="world hear" :inert="live && chapter !== 0">
        <div class="world-copy">
          <h3>{{ steps[0].title }}</h3>
          <p>{{ steps[0].detail }}</p>
        </div>
        <div class="world-stage river">
          <template v-for="(line, i) in river" :key="i">
            <p v-if="line" class="river-line" lang="en" aria-hidden="true" :style="{ '--from': line.from, '--to': line.to }">
              <img :src="line.icon" alt="">{{ line.text }}
            </p>
            <p v-else class="river-line lead" lang="en">
              <img :src="card.icon" alt=""><span class="rest">{{ card.example[0] }}</span><span class="anchor">{{ card.example[1] }}</span><span class="rest">{{ card.example[2] }}</span>
            </p>
          </template>
        </div>
      </div>

      <div class="world read" :inert="live && chapter !== 1">
        <div class="world-copy">
          <h3>{{ steps[1].title }}</h3>
          <p>{{ steps[1].detail }}</p>
        </div>
        <div class="world-stage">
          <article class="sheet">
            <p class="sheet-term" lang="en"><span class="anchor">{{ card.term }}</span></p>
            <div class="sheet-detail">
              <p class="phonetic" lang="en">{{ card.phonetic }} <i>{{ card.pos }}</i></p>
              <p class="meaning">{{ card.meaning }}</p>
              <p class="sheet-example" lang="en">{{ card.example[0] }}<b>{{ card.example[1] }}</b>{{ card.example[2] }}</p>
              <div class="sheet-foot">
                <span class="origin"><img :src="card.icon" alt="">{{ card.source }} · 02:16</span>
                <ListenButton :card="card" />
              </div>
            </div>
          </article>
        </div>
      </div>

      <div class="world speak" :inert="live && chapter !== 2">
        <div class="world-copy">
          <h3>{{ steps[2].title }}</h3>
          <p>{{ steps[2].detail }}</p>
        </div>
        <div class="world-stage talk">
          <p class="bubble ask" lang="en">How did the first meeting go?</p>
          <p class="bubble reply" lang="en">I told a joke to <span class="anchor">break the ice</span>.</p>
          <div class="talk-foot">
            <p>我讲了个笑话来活跃气氛。</p>
            <button type="button" class="button" @click="start(card)">换我来练 <Icon name="right" /></button>
          </div>
        </div>
      </div>

      <span ref="phrase" class="phrase" lang="en" aria-hidden="true">{{ card.term }}</span>

      <div class="scrub" role="group" aria-label="演示进度">
        <div class="scrub-chapters">
          <button v-for="(step, i) in steps" :key="step.title" type="button"
            :style="{ '--fill-step': 'var(--step-' + i + ', 0)' }"
            :aria-current="chapter === i ? 'step' : undefined" @click="jump(i)">
            <span class="scrub-line" aria-hidden="true"></span>
            <span class="step-number" lang="en" aria-hidden="true">0{{ i + 1 }}</span>{{ step.title }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
