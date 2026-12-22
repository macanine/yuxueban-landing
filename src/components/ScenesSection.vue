<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStudy } from '../composables/useStudy'
import { useCalm } from '../composables/useMotion'
import { cards } from '../lessons'
import Icon from './Icon.vue'

const { saved, start } = useStudy()
const calm = useCalm()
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
const picks = ref<Record<number, number>>({})
const review = computed(() => saved.value.length ? cards.filter(c => saved.value.includes(c.id)) : cards.slice(0, 3))

function open(index: number) {
  if (index === current.value) return
  current.value = index
  delete picks.value[index]
}

/** 答对时，答案里的字母从选项上蹦出来 */
function burst(button: HTMLElement, text: string) {
  const box = button.getBoundingClientRect()
  const colors = ['#07281c', '#ff7e14', '#ffcb3d', '#00a862', '#ffffff']
  text.replace(/[^a-z]/gi, '').split('').forEach((char, i, all) => {
    const el = document.createElement('span')
    el.textContent = char
    el.className = 'confetti'
    el.setAttribute('aria-hidden', 'true')
    el.style.left = `${box.left + box.width * (i + .5) / all.length}px`
    el.style.top = `${box.top + box.height / 2}px`
    el.style.color = colors[i % colors.length]
    document.body.append(el)
    const x = (i / all.length - .5) * 520 + (Math.random() - .5) * 160, up = 160 + Math.random() * 230, turn = (Math.random() - .5) * 900
    el.animate([
      { transform: 'translate(-50%,-50%) scale(.3)', easing: 'cubic-bezier(.1,.7,.4,1)' },
      { transform: `translate(calc(-50% + ${x * .6}px), calc(-50% - ${up}px)) rotate(${turn * .5}deg) scale(1.15)`, offset: .38, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(calc(-50% + ${x}px), ${innerHeight * .75}px) rotate(${turn}deg)` },
    ], { duration: 1500 + Math.random() * 500, fill: 'forwards' }).onfinish = () => el.remove()
  })
}
function pick(index: number, option: number, event: MouseEvent) {
  picks.value[index] = option
  const scene = scenes[index]
  if (option === scene.answer && !calm.value) burst(event.currentTarget as HTMLElement, scene.options![option])
}
</script>

<template>
  <section class="scenes" id="scenes" aria-labelledby="scenes-title">
    <div class="scenes-head container">
      <h2 id="scenes-title">今天想练什么？</h2>
      <p>用积累的表达练对话、做阅读，或花几分钟复习收藏夹里的句子。</p>
    </div>
    <div class="container panels-box">
      <div class="panels" :data-open="current">
        <article v-for="(scene, i) in scenes" :key="scene.label" class="panel" :class="{ open: i === current }">
          <h3><button type="button" :aria-expanded="i === current" :aria-controls="'scene-' + i" @click="open(i)">
            <span>{{ scene.label }}</span><Icon name="plus" />
          </button></h3>
          <div :id="'scene-' + i" class="panel-body" :inert="i !== current">
            <div class="panel-inner">
              <h4>{{ scene.title }}</h4>
              <template v-if="scene.options">
                <p class="prompt" lang="en">{{ picks[i] === scene.answer ? scene.prompt.replace('___', scene.options[scene.answer!]) : scene.prompt }}</p>
                <p class="skill">{{ scene.skill }}</p>
                <div class="options">
                  <button v-for="(option, k) in scene.options" :key="option" type="button" class="option" lang="en"
                    :class="{ correct: picks[i] === k && k === scene.answer, wrong: picks[i] === k && k !== scene.answer }"
                    @click="pick(i, k, $event)">
                    <span>{{ k === 0 ? 'A' : 'B' }}</span>{{ option }}
                    <Icon v-if="picks[i] === k" :name="k === scene.answer ? 'check' : 'close'" />
                  </button>
                </div>
                <p class="response" aria-live="polite">{{ picks[i] == null ? '' : picks[i] === scene.answer ? '答对了！' + scene.tip : '再想想，试试另一个选项。' }}</p>
              </template>
              <template v-else>
                <p class="skill">{{ saved.length ? '来自你在本机的收藏' : '还没有收藏？可以先用示例卡片复习。' }}</p>
                <ul class="review-list">
                  <li v-for="card in review" :key="card.id"><b lang="en">{{ card.term }}</b>{{ card.meaning }}</li>
                </ul>
                <button type="button" class="button" @click="start(saved.length ? 'saved' : 'practice')">
                  开始复习 <Icon name="right" />
                </button>
              </template>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
