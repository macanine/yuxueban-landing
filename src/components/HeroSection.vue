<script setup lang="ts">
import { computed, ref } from 'vue'
import { cards, sources } from '../lessons'
import { useStudy } from '../composables/useStudy'
import { useVoice } from '../composables/useVoice'
import EchoRings from './EchoRings.vue'
import Icon from './Icon.vue'
import RavenStage from './RavenStage.vue'

const { start } = useStudy()
const { speaking, failed, speak, toggle } = useVoice()
const raven = ref<InstanceType<typeof RavenStage>>()
const heard = computed(() => cards.find(c => c.id === speaking.value))
const headline = ['把遇见的英语，', '变成你的表达。']
const lines = [
  cards.map(c => c.term),
  cards.map(c => c.example.join('')),
]
const colors = ['#ffcb3d', '#f1fff7', '#a5f5cd', '#66e6a9', '#35d88c', '#16cb78', '#0dbd6d']
const radii = [.6, .745, .885, 1.12, 1.5, 2.05]
let next = 0

function poke() {
  raven.value?.poke()
  void speak(cards[next++ % cards.length].id)
}
</script>

<template>
  <header class="hero">
    <EchoRings :colors="colors" :radii="radii" :lines="lines" ink="#07281c" anchor=".raven" :avoid="['.hero-copy', '.hero-words']" />
    <div class="hero-inner">
      <h1 aria-label="把遇见的英语，变成你的表达。">
        <span v-for="(line, i) in headline" :key="line" class="headline" aria-hidden="true">
          <span v-for="(char, j) in line" :key="j" class="glyph" :class="{ mark: '，。'.includes(char) }"
            :style="{ '--i': i * 7 + j }"><span>{{ char }}</span></span>
        </span>
      </h1>
      <div class="hero-copy">
        <p>随手收藏视频、播客和文章里的好英语，AI 自动生成语境闪卡，陪你从看懂练到会用。</p>
        <noscript>启用 JavaScript 后即可听发音、收藏闪卡和练习。</noscript>
        <div class="hero-actions">
          <button type="button" class="button big" @click="start()">免费开始体验 <Icon name="right" /></button>
          <a class="button ghost" href="#workflow">看它怎么工作</a>
        </div>
        <ul class="hero-sources" aria-label="素材来源示例">
          <li><img :src="sources.youtube" alt="YouTube"></li>
          <li><img :src="sources.spotify" alt="Spotify"></li>
          <li class="wide"><img :src="sources.ted" alt="TED"></li>
          <li><img :src="sources.podcasts" alt="Apple Podcasts"></li>
          <li><img :src="sources.instagram" alt="Instagram"></li>
          <li><img :src="sources.bilibili" alt="bilibili"></li>
        </ul>
      </div>
      <div class="hero-words">
        <p>点一个，听它念</p>
        <ul>
          <li v-for="card in cards" :key="card.id">
            <button type="button" :class="{ playing: speaking === card.id }"
              :aria-label="(speaking === card.id ? '停止播放 ' : '听发音 ') + card.term" @click="toggle(card.id)">
              <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
              <span lang="en">{{ card.term }}</span>
            </button>
          </li>
        </ul>
        <span v-if="failed" class="listen-error" role="status">播放失败，请重试</span>
      </div>
      <div class="hero-bird">
        <RavenStage ref="raven" eager />
        <button type="button" class="bird-hit" tabindex="-1" aria-hidden="true" @click="poke"></button>
        <Transition name="caption">
          <p v-if="heard" :key="heard.id" class="caption" aria-live="polite">
            <b lang="en">{{ heard.term }}</b>{{ heard.meaning }}
          </p>
        </Transition>
      </div>
    </div>
  </header>
</template>
