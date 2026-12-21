<script setup lang="ts">
import { computed, ref } from 'vue'
import { cards } from '../lessons'
import { useStudy } from '../composables/useStudy'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'

const { toggleSaved, saved, sessionOnly, start } = useStudy()
const current = ref(0)
const card = computed(() => cards[current.value])
const marked = computed(() => saved.value.includes(card.value.id))
function move(direction: number) {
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
    <div class="deck-art">
      <div class="stack" @touchstart.passive="origin = $event.touches[0].clientX" @touchend="swipe">
        <div class="paper back" aria-hidden="true"></div>
        <div class="paper middle" aria-hidden="true"></div>
        <article class="paper face">
          <img class="bird" src="../assets/bird.webp" alt="" fetchpriority="high">
          <div class="card-content" aria-live="polite" aria-atomic="true">
            <div :key="card.id" class="card-text">
              <div class="term"><h2 lang="en">{{ card.term }}</h2><ListenButton :card="card" /></div>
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
          :aria-current="i === current ? 'true' : undefined" @click="current = i"></button>
      </div>
      <button type="button" class="round" aria-label="下一张闪卡" @click="move(1)"><Icon name="right" /></button>
    </div>
  </div>
</template>
