<script setup lang="ts">
import { cards } from '../lessons'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'

defineProps<{ step: number }>()
const card = cards[1]
const wave = [14,22,10,30,49,32,40,18,14,12,24,38,43,32,50,58,34,25,17,12,22,31,48,30,24,16,20,43,35,51,67,36,24,17,10,16,26,14,20,30,42,49,40,23,28,32,14,22,12]
</script>

<template>
  <div class="stage">
    <div class="stage-card" :key="step">
      <template v-if="step === 0">
        <div class="stage-label"><img :src="card.icon" alt="">{{ card.source }}</div>
        <div class="wave" aria-hidden="true"><i v-for="(height, i) in wave" :key="i" :style="{ height: height + '%' }"></i></div>
        <p lang="en">“A joke can <mark>break the ice</mark>.”</p>
        <div class="stage-meta"><Icon name="check" /> 已提取字幕 · 02:16</div>
      </template>
      <template v-else-if="step === 1">
        <div class="stage-label"><Icon name="layers" /> 语境闪卡</div>
        <p class="stage-term" lang="en">{{ card.term }} <ListenButton :card="card" /></p>
        <span>{{ card.meaning }}</span>
        <div class="stage-meta"><img :src="card.icon" alt=""> {{ card.source }} · 02:16</div>
      </template>
      <template v-else>
        <div class="stage-label"><Icon name="chat" /> 口语练习 · 认识新同事</div>
        <div class="dialogue" lang="en">
          <p>How did the first meeting go?</p>
          <p>I told a joke to <b>break the ice</b>.</p>
        </div>
        <div class="stage-meta"><Icon name="check" /> 我讲了个笑话来活跃气氛。</div>
      </template>
    </div>
  </div>
</template>
