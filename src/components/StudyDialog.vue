<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useStudy } from '../composables/useStudy'
import { cards, steps, type Card } from '../lessons'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'
import StageVisual from './StageVisual.vue'

const { activity, saved, start } = useStudy()
const dialog = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const tour = computed(() => activity.value === 'tour')
const slide = ref(0)
const autoplay = ref(false)
let timer: number | undefined
const savedCards = cards.filter(c => saved.value.includes(c.id))
const entry = activity.value
const singleCard = entry && typeof entry === 'object' ? entry : null
const deck = ref<Card[]>(singleCard ? [singleCard] : entry === 'saved' ? savedCards : cards)
const question = ref(0)
const current = computed(() => deck.value[question.value])
const answer = ref('')
const errors = ref<Card[]>([])

function moveTo(index: number) {
  autoplay.value = false
  slide.value = index
}
function schedule() {
  window.clearTimeout(timer)
  if (!autoplay.value || document.hidden || !tour.value) return
  timer = window.setTimeout(() => {
    slide.value++
    if (slide.value === steps.length - 1) autoplay.value = false
    else schedule()
  }, 5500)
}
watch(autoplay, schedule)
onMounted(() => {
  dialog.value?.showModal()
  if (tour.value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) autoplay.value = true
  document.addEventListener('visibilitychange', schedule)
})
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  document.removeEventListener('visibilitychange', schedule)
})
function close() {
  dialog.value?.close()
  activity.value = null
}
function submit(choice: string) {
  if (answer.value) return
  answer.value = choice
  if (choice !== current.value.term) errors.value.push(current.value)
}
function advance() {
  answer.value = ''
  question.value++
  nextTick(() => heading.value?.focus())
}
function restart(group: Card[]) {
  autoplay.value = false
  start('practice')
  deck.value = group
  errors.value = []
  answer.value = ''
  question.value = 0
  nextTick(() => heading.value?.focus())
}
</script>

<template>
  <dialog ref="dialog" class="study" aria-labelledby="study-heading" @cancel.prevent="close"
    @click.self="close">
    <div class="study-inner">
      <button type="button" class="round dismiss" aria-label="关闭" @click="close"><Icon name="close" /></button>
      <template v-if="tour">
        <div class="label">产品演示 · {{ slide + 1 }} / {{ steps.length }}</div>
        <h2 id="study-heading" aria-live="polite">{{ steps[slide].title }}</h2>
        <p>{{ steps[slide].detail }}</p>
        <StageVisual :step="slide" />
        <div class="study-actions">
          <button v-if="slide < steps.length - 1" type="button" class="round" :aria-label="autoplay ? '暂停演示' : '播放演示'"
            @click="autoplay = !autoplay"><Icon :name="autoplay ? 'pause' : 'play'" /></button>
          <button v-else type="button" class="round" aria-label="重新播放" @click="slide = 0; autoplay = true"><Icon name="flip" /></button>
          <button v-if="slide > 0" class="text-button" type="button" @click="moveTo(slide - 1)">上一步</button>
          <button v-if="slide < steps.length - 1" type="button" class="button compact" @click="moveTo(slide + 1)">下一步 <Icon name="right" /></button>
          <button v-else type="button" class="button compact" @click="restart(cards)">试试练习 <Icon name="right" /></button>
        </div>
      </template>
      <template v-else-if="current">
        <div class="label">示例练习 · {{ question + 1 }} / {{ deck.length }}</div>
        <h2 id="study-heading" ref="heading" tabindex="-1">选出合适的表达</h2>
        <p class="question" lang="en">{{ current.question }}</p>
        <div class="options">
          <button type="button" class="option" v-for="(choice, i) in current.choices" :key="choice"
            :disabled="!!answer" :class="{ correct: answer && choice === current.term, wrong: answer === choice && choice !== current.term }"
            @click="submit(choice)">
            <span>{{ ['A', 'B', 'C'][i] }}</span>{{ choice }}
            <Icon v-if="answer && (answer === choice || choice === current.term)" :name="choice === current.term ? 'check' : 'close'" />
          </button>
        </div>
        <div aria-live="polite">
          <div v-if="answer" class="feedback">
            <strong>{{ answer === current.term ? '答对了！' : '正确答案是 ' }}{{ current.term }} <ListenButton :card="current" /></strong>
            <p>{{ current.hint }}</p>
          </div>
          <p v-else class="practice-tip">根据句子选择一项，即可查看答案。</p>
        </div>
        <div class="study-actions">
          <button v-if="!answer && !question && savedCards.length && deck.length === cards.length && deck.length !== savedCards.length" type="button"
            class="text-button" @click="restart(savedCards)">只练收藏（{{ savedCards.length }}）<Icon name="bookmark" /></button>
          <button v-if="answer" type="button" class="button compact" @click="advance">
            {{ question + 1 === deck.length ? '查看结果' : '下一题' }} <Icon name="right" />
          </button>
        </div>
      </template>
      <div v-else class="result">
        <img src="../assets/spark.webp" alt="" width="55">
        <h2 id="study-heading" ref="heading" tabindex="-1">本轮答对 {{ deck.length - errors.length }} / {{ deck.length }} 题</h2>
        <p>{{ errors.length ? '再练一遍没掌握的表达。' : '全部答对！试着用今天学到的表达说一句话吧。' }}</p>
        <ul class="review-list">
          <li v-for="card in (errors.length ? errors : deck)" :key="card.id">
            <b lang="en">{{ card.term }}</b>{{ card.meaning }}
          </li>
        </ul>
        <div class="study-actions">
          <button type="button" class="text-button" @click="close">完成</button>
          <button type="button" class="button compact" @click="restart(errors.length ? errors : cards)">
            {{ errors.length ? '重练错题' : '再练一组' }} <Icon name="flip" />
          </button>
        </div>
      </div>
    </div>
  </dialog>
</template>
