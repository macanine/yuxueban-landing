<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useStudy } from '../composables/useStudy'
import { useVoice } from '../composables/useVoice'
import { cards, type Card } from '../lessons'
import Icon from './Icon.vue'
import ListenButton from './ListenButton.vue'

const { activity, saved, start } = useStudy()
const { stop } = useVoice()
const dialog = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const savedCards = cards.filter(c => saved.value.includes(c.id))
const entry = activity.value
const singleCard = entry && typeof entry === 'object' ? entry : null
const deck = ref<Card[]>(singleCard ? [singleCard] : entry === 'saved' ? savedCards : cards)
const question = ref(0)
const current = computed(() => deck.value[question.value])
const parts = computed(() => current.value.question.split('___'))
const answer = ref('')
const errors = ref<Card[]>([])
const right = computed(() => answer.value === current.value?.term)

onMounted(() => dialog.value?.showModal())
function close() {
  stop()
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
    :class="{ right: answer && right, missed: answer && !right, finished: !current }">
    <div class="study-bar">
      <ol class="study-progress" :aria-label="current ? `第 ${question + 1} 题，共 ${deck.length} 题` : '已完成'">
        <li v-for="(item, i) in deck" :key="item.id"
          :class="{ done: i < question || (i === question && answer), bad: errors.includes(item), now: i === question }"></li>
      </ol>
      <button type="button" class="round" aria-label="关闭" @click="close"><Icon name="close" /></button>
    </div>

    <div v-if="current" class="study-main" :key="current.id">
      <h2 id="study-heading" ref="heading" tabindex="-1">选出合适的表达</h2>
      <p class="question" lang="en">{{ parts[0] }}<span class="blank" :class="{ filled: answer }"><span
        :key="answer">{{ answer ? current.term : '　　　' }}</span></span>{{ parts[1] }}</p>
      <div class="options">
        <button v-for="(choice, i) in current.choices" :key="choice" type="button" class="option" lang="en"
          :style="{ '--i': i }" :disabled="!!answer"
          :class="{ correct: answer && choice === current.term, wrong: answer === choice && choice !== current.term }"
          @click="submit(choice)">
          <span>{{ ['A', 'B', 'C'][i] }}</span>{{ choice }}
          <Icon v-if="answer && (answer === choice || choice === current.term)" :name="choice === current.term ? 'check' : 'close'" />
        </button>
      </div>
      <div class="study-foot">
        <div aria-live="polite">
          <div v-if="answer" class="feedback">
            <ListenButton :card="current" />
            <div>
              <strong>{{ right ? '答对了！' : '正确答案是 ' }}<span lang="en">{{ current.term }}</span></strong>
              <p>{{ current.hint }}</p>
            </div>
          </div>
          <p v-else>根据句子选择一项，即可查看答案。</p>
        </div>
        <button v-if="answer" type="button" class="button big" @click="advance">
          {{ question + 1 === deck.length ? '查看结果' : '下一题' }} <Icon name="right" />
        </button>
        <button v-else-if="!question && savedCards.length && deck.length === cards.length && deck.length !== savedCards.length"
          type="button" class="button ghost" @click="restart(savedCards)">只练收藏（{{ savedCards.length }}）<Icon name="bookmark" /></button>
      </div>
    </div>

    <div v-else class="study-main result">
      <p class="score" aria-hidden="true"><b>{{ deck.length - errors.length }}</b>/{{ deck.length }}</p>
      <div>
        <h2 id="study-heading" ref="heading" tabindex="-1">本轮答对 {{ deck.length - errors.length }} / {{ deck.length }} 题</h2>
        <p>{{ errors.length ? '再练一遍没掌握的表达。' : '全部答对！试着用今天学到的表达说一句话吧。' }}</p>
        <ul class="review-list">
          <li v-for="card in (errors.length ? errors : deck)" :key="card.id"><b lang="en">{{ card.term }}</b>{{ card.meaning }}</li>
        </ul>
        <div class="study-actions">
          <button type="button" class="button big" @click="restart(errors.length ? [...errors] : cards)">
            {{ errors.length ? '重练错题' : '再练一组' }} <Icon name="flip" />
          </button>
          <button type="button" class="button ghost" @click="close">完成</button>
        </div>
      </div>
    </div>
  </dialog>
</template>
