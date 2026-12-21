<script setup lang="ts">
import { ref } from 'vue'
import { cards } from '../lessons'
import { useStudy } from '../composables/useStudy'
import Icon from './Icon.vue'

const { saved, start } = useStudy()
const flipped = ref<Set<string>>(new Set())
function flip(id: string) {
  if (flipped.value.has(id)) flipped.value.delete(id)
  else flipped.value.add(id)
}
</script>

<template>
  <section class="section container" id="cards">
    <div class="section-title">
      <div>
        <div class="label">互动闪卡</div>
        <h2>还记得它的意思吗？</h2>
      </div>
      <button type="button" class="text-button" @click="start(saved.length ? 'saved' : 'practice')">
        {{ saved.length ? '练习我的收藏（' + saved.length + '）' : '试试语境练习' }} <Icon name="right" />
      </button>
    </div>
    <div class="flips">
      <button type="button" v-for="card in cards.slice(2)" :key="card.id" class="flip" @click="flip(card.id)"
        :aria-expanded="flipped.has(card.id)" :aria-label="flipped.has(card.id) ? card.term + '，' + card.meaning + '。' + card.example.join('') + card.translation : '翻开 ' + card.term">
        <span class="flip-side front">
          <span class="flip-source"><img :src="card.icon" :alt="card.iconLabel || ''">{{ card.source }}</span>
          <span class="flip-term" lang="en">{{ card.term }}</span>
          <span class="flip-hint">点击翻面<Icon name="flip" /></span>
        </span>
        <span class="flip-side reverse">
          <span class="flip-source" lang="en">{{ card.term }}</span>
          <span class="flip-meaning">
            <strong>{{ card.meaning }}</strong>
            <span lang="en">{{ card.example[0] }}<b>{{ card.example[1] }}</b>{{ card.example[2] }}</span>
            {{ card.translation }}
          </span>
          <span class="flip-hint">返回正面<Icon name="flip" /></span>
        </span>
      </button>
    </div>
  </section>
</template>
