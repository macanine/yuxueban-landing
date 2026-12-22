<script setup lang="ts">
import { ref } from 'vue'
import { cards } from '../lessons'
import { useStudy } from '../composables/useStudy'
import EchoRings from './EchoRings.vue'
import Icon from './Icon.vue'
import RavenStage from './RavenStage.vue'

const { start } = useStudy()
const raven = ref<InstanceType<typeof RavenStage>>()
const colors = ['#ff9d42', '#fff6d8', '#ffe794', '#ffdc6b', '#ffd354', '#ffcb3d']
const radii = [.6, .745, .885, 1.2, 1.7]
const lines = [['your turn', 'say it out loud'], cards.map(c => c.question.replace('___', c.term))]
</script>

<template>
  <section class="finale" id="cta" aria-labelledby="cta-title">
    <EchoRings :colors="colors" :radii="radii" :lines="lines" ink="#07281c" anchor=".raven" />
    <div class="finale-copy">
      <h2 id="cta-title">下一句，换你来说。</h2>
      <p>用五张语境闪卡，开始第一次练习。</p>
      <button type="button" class="button big" @pointerenter="raven?.poke()" @click="start()">免费开始体验 <Icon name="right" /></button>
    </div>
    <div class="finale-bird"><RavenStage ref="raven" /></div>
  </section>
</template>
