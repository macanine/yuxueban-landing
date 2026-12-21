<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStudy } from '../composables/useStudy'
import { cards } from '../lessons'
import Icon from './Icon.vue'

const { saved, start } = useStudy()
const scenes = [
  {
    label: '情景对话', title: '和新同事聊天', prompt: 'Everyone was so quiet at first. What did you do?',
    options: ['I told a joke to break the ice.', 'I lost track of time.'], answer: 0,
    tip: '大家都很拘谨，讲个笑话正好可以缓和气氛。', skill: '选出适合用来解释如何打破沉默的回答。',
  },
  {
    label: '雅思阅读', title: '理解作者的观点', prompt: 'Researchers define resilience as the ability to recover from adversity, even when the original problem persists.',
    options: ['Avoiding difficult situations.', 'Recovering from setbacks.'], answer: 1,
    tip: '原文中 recover from adversity 指从逆境中恢复。', skill: '根据原文，resilience 最接近哪个意思？',
  },
  {
    label: '高考英语', title: '完形填空', prompt: 'In her new school, she decided to make ___ and try out for the drama club.',
    options: ['a fresh start', 'a loud noise'], answer: 0,
    tip: 'make a fresh start 表示重新开始，符合转学的语境。', skill: '选出最符合句意的短语。',
  },
  { label: '日常复习', title: '回顾收藏的表达' },
]
const current = ref(0)
const selected = ref<number>()
const scene = computed(() => scenes[current.value])
const review = computed(() => saved.value.length ? cards.filter(c => saved.value.includes(c.id)) : cards.slice(0, 3))
</script>

<template>
  <section class="section wash" id="scenes">
    <div class="container split">
      <div>
        <div class="label">使用场景</div>
        <h2>今天想练什么？</h2>
        <p class="lead">用积累的表达练对话、做阅读，或花几分钟复习收藏夹里的句子。</p>
        <div class="scene-tabs" role="group" aria-label="选择练习场景">
          <button v-for="(s,i) in scenes" :key="s.label" :aria-pressed="i === current" type="button"
            @click="current = i; selected = undefined">{{ s.label }}</button>
        </div>
      </div>
      <div class="scene-panel" :key="current" aria-live="polite">
        <h3>{{ scene.title }}</h3>
        <template v-if="scene.options">
          <p class="prompt" lang="en">{{ scene.prompt }}</p>
          <p>{{ scene.skill }}</p>
          <button v-for="(option, i) in scene.options" :key="option" type="button" class="option" lang="en"
            :class="{ correct: selected === i && i === scene.answer, wrong: selected === i && i !== scene.answer }"
            @click="selected = i">
            <span>{{ i === 0 ? 'A' : 'B' }}</span>{{ option }}
            <Icon v-if="selected === i" :name="i === scene.answer ? 'check' : 'close'" />
          </button>
          <p class="response">{{ selected == null ? '' : selected === scene.answer ? '答对了！' + scene.tip : '再想想，试试另一个选项。' }}</p>
        </template>
        <template v-else>
          <p>{{ saved.length ? '来自你在本机的收藏' : '还没有收藏？可以先用示例卡片复习。' }}</p>
          <ul class="review-list">
            <li v-for="card in review" :key="card.id"><b lang="en">{{ card.term }}</b>{{ card.meaning }}</li>
          </ul>
          <button type="button" class="text-button" @click="start(saved.length ? 'saved' : 'practice')">
            开始复习 <Icon name="right" />
          </button>
        </template>
      </div>
    </div>
  </section>
</template>
