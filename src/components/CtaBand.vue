<script setup lang="ts">
import Icon from './Icon.vue'
import { useStudy } from '../composables/useStudy'
const { start } = useStudy()
</script>

<template>
  <section class="container cta" id="cta">
    <div id="quote">
      <h2>下一句，换你来说。</h2>
      <p>用五张语境闪卡，开始第一次练习。</p>
    </div>
    <button type="button" class="button" @click="start()">免费开始体验 <Icon name="right" /></button>
  </section>
</template>
