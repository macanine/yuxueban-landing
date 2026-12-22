<script setup lang="ts">
import { ref } from 'vue'
import { useStudy } from '../composables/useStudy'
import EchoRings from './EchoRings.vue'
import Icon from './Icon.vue'
import RavenStage from './RavenStage.vue'

const { start } = useStudy()
const raven = ref<InstanceType<typeof RavenStage>>()
const colors = ['#ffd21f', '#7af0a6', '#35dc7a', '#00c853']
const radii = [.6, .86, 1.25]
</script>

<template>
  <section class="finale" id="cta" aria-labelledby="cta-title">
    <EchoRings :colors="colors" :radii="radii" :lines="[]" ink="#07281c" anchor=".raven" />
    <div class="finale-copy" data-reveal>
      <h2 id="cta-title">下一句，换你来说。</h2>
      <p>用五张语境闪卡，开始第一次练习。</p>
      <button type="button" class="button big" @pointerenter="raven?.poke()" @click="start()">免费开始体验 <Icon name="right" /></button>
    </div>
    <div class="finale-bird" data-reveal><RavenStage ref="raven" /></div>
  </section>
</template>
