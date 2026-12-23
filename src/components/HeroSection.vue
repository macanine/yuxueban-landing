<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { cards, type Card } from '../lessons'
import { useStudy } from '../composables/useStudy'
import { useVoice } from '../composables/useVoice'
import EchoRings from './EchoRings.vue'
import Icon from './Icon.vue'
import RavenStage from './RavenStage.vue'

const { start } = useStudy()
const { speaking, failed, speak, toggle } = useVoice()
const raven = ref<InstanceType<typeof RavenStage>>()
const heard = ref<Card>()
let dismiss: number | undefined
// 录音很短，读完释义再收起字幕。其他区块的播放不触发首屏字幕。
function listen(card: Card, replay = false) {
  window.clearTimeout(dismiss)
  heard.value = card
  if (replay) void speak(card.id)
  else toggle(card.id)
}
watch(speaking, id => {
  if (heard.value && id !== heard.value.id) {
    window.clearTimeout(dismiss)
    dismiss = window.setTimeout(() => { heard.value = undefined }, failed.value ? 0 : 1400)
  }
})
onBeforeUnmount(() => window.clearTimeout(dismiss))
const headline = ['把遇见的英语，', '变成你的表达。']
// 两行标题的字按顺序入场，第二行接着第一行数
const lead = headline[0].length
const lines = [cards.map(c => c.term)]
const colors = ['#ffd21f', '#ffffff', '#7af0a6', '#35dc7a', '#00c853']
const radii = [.6, .76, 1.05, 1.5]
let next = 0

function poke() {
  raven.value?.poke()
  listen(cards[next++ % cards.length], true)
}
</script>

<template>
  <header class="hero">
    <EchoRings :colors="colors" :radii="radii" :lines="lines" ink="#07281c" anchor=".raven" :avoid="['.hero-copy', '.hero-words']" />
    <div class="hero-inner">
      <h1 aria-label="把遇见的英语，变成你的表达。">
        <span v-for="(line, i) in headline" :key="line" class="headline" aria-hidden="true">
          <span v-for="(char, j) in line" :key="j" class="glyph" :class="{ mark: '，。'.includes(char) }"
            :style="{ '--i': (i ? lead : 0) + j }">{{ char }}</span>
          <svg v-if="i" class="underline" viewBox="0 0 240 28" fill="none">
            <path pathLength="1" d="M5 20Q89 1 232 8Q156 11 102 23" />
          </svg>
        </span>
      </h1>
      <div class="hero-copy">
        <p>随手收藏视频、播客和文章里的好英语，AI 自动生成语境闪卡，陪你从看懂练到会用。</p>
        <noscript>启用 JavaScript 后即可听发音、收藏闪卡和练习。</noscript>
        <div class="hero-actions">
          <button type="button" class="button big" @click="start()">免费开始体验 <Icon name="right" /></button>
          <a class="hero-more" href="#workflow"><Icon name="up" />看它怎么工作</a>
        </div>
      </div>
      <div class="hero-words">
        <p>点一个，听它念
          <svg viewBox="0 0 65 54" fill="none" aria-hidden="true">
            <path pathLength="1" d="M3 4C68 0 52 40 36 25S71 4 55 49M44 39L55 49L63 36" />
          </svg>
        </p>
        <ul>
          <li v-for="(card, i) in cards" :key="card.id" :style="{ '--i': i }">
            <button type="button" :class="{ playing: speaking === card.id }"
              :aria-label="(speaking === card.id ? '停止播放 ' : '听发音 ') + card.term" @click="listen(card)">
              <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
              <span lang="en">{{ card.term }}</span>
            </button>
          </li>
        </ul>
        <span v-if="failed" class="listen-error" role="status">播放失败，请重试</span>
      </div>
      <div class="hero-bird">
        <svg class="sparkles" viewBox="0 0 500 200" aria-hidden="true">
          <path d="M73 32Q76 73 108 80Q76 84 73 128Q70 85 38 80Q70 73 73 32"/>
          <path d="M120 12Q123 34 141 37Q123 40 120 62Q117 40 99 37Q117 34 120 12"/>
          <path d="M430 82Q435 115 461 120Q434 124 430 158Q426 124 399 120Q425 115 430 82"/>
        </svg>
        <RavenStage ref="raven" eager />
        <button type="button" class="bird-hit" aria-label="听下一个表达" @click="poke"></button>
        <Transition name="caption">
          <p v-if="heard" :key="heard.id" class="caption" aria-live="polite">
            <b lang="en">{{ heard.term }}</b>{{ heard.meaning }}
          </p>
        </Transition>
      </div>
    </div>
  </header>
</template>
