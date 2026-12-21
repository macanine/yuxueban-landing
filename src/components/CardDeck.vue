<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { cards } from '../lessons'
import { useStudy } from '../composables/useStudy'
import Icon from './Icon.vue'
import RavenMotion from './RavenMotion.vue'
import ListenButton from './ListenButton.vue'

const { toggleSaved, saved, sessionOnly, start } = useStudy()
const current = ref(0)
const card = computed(() => cards[current.value])
const marked = computed(() => saved.value.includes(card.value.id))
const audio = shallowRef<HTMLAudioElement>()
const backward = ref(false)
const motion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: no-preference)')

function onPlayback(clip: HTMLAudioElement, playing: boolean) {
  if (playing) audio.value = clip
  else if (audio.value === clip) audio.value = undefined
}

function move(direction: number) {
  if (!direction) return
  audio.value?.pause()
  audio.value = undefined
  backward.value = direction < 0
  current.value = (current.value + direction + cards.length) % cards.length
}
let origin = 0
function swipe(event: TouchEvent) {
  const offset = event.changedTouches[0].clientX - origin
  if (Math.abs(offset) > 55) move(offset < 0 ? 1 : -1)
}
</script>

<template>
  <div class="deck" role="region" aria-label="语境闪卡示例" aria-roledescription="轮播"
    @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
    <div class="deck-art" :class="{ speaking: audio }">
      <div class="stack" @touchstart.passive="origin = $event.touches[0].clientX" @touchend="swipe">
        <div class="paper back" aria-hidden="true"></div>
        <div class="paper middle" aria-hidden="true"></div>
        <Transition :css="motion && motion.matches" :name="backward ? 'previous' : 'next'"
          @before-leave="el => el.setAttribute('inert', '')">
          <article class="paper face" :key="card.id">
            <div class="card-content" aria-live="polite" aria-atomic="true">
              <div class="card-text">
                <div class="term">
                  <h2 lang="en">{{ card.term }}</h2>
                  <ListenButton :card="card" @playback="onPlayback" />
                </div>
                <div class="phonetic" lang="en">{{ card.phonetic }}</div>
                <div class="meaning"><i lang="en">{{ card.pos }}</i> {{ card.meaning }}</div>
                <div class="example" lang="en">{{ card.example[0] }}<mark>{{ card.example[1] }}</mark>{{ card.example[2] }}</div>
                <div class="translation">{{ card.translation }}</div>
              </div>
            </div>
            <div class="origin">
              <img :src="card.icon" :class="card.id" :alt="card.iconLabel || ''">
              <span>{{ card.source }}</span>
              <span class="saved-text" role="status">
                <button v-if="marked" type="button" :aria-label="'已收藏，练习 ' + card.term" @click="start(card)">
                  练这张 <Icon name="right" />
                </button>
                <span v-if="marked && sessionOnly">仅本次有效</span>
              </span>
              <button type="button" class="save" :aria-pressed="marked" :aria-label="'收藏 ' + card.term"
                :title="marked ? '取消收藏' : '收藏到本机'" @click="toggleSaved(card.id)"><Icon name="bookmark" /></button>
            </div>
          </article>
        </Transition>
        <RavenMotion :audio="audio" :word="card.id" />
      </div>
      <img src="../assets/spark.webp" class="spark" alt="">
      <img src="../assets/jade.webp" class="jade" alt="">
      <svg class="accent" viewBox="0 0 60 52" fill="none" aria-hidden="true">
        <path d="M6 31 13 5M20 37 41 13M28 48 54 41" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      </svg>
    </div>
    <div class="deck-controls">
      <button type="button" class="round" aria-label="上一张闪卡" @click="move(-1)"><Icon name="left" /></button>
      <div class="pagination">
        <button v-for="(item, i) in cards" :key="item.id" type="button" :aria-label="`第 ${i + 1} 张，${item.term}`"
          :aria-current="i === current ? 'true' : undefined" @click="move(i - current)"></button>
      </div>
      <button type="button" class="round" aria-label="下一张闪卡" @click="move(1)"><Icon name="right" /></button>
    </div>
  </div>
</template>
