<script setup lang="ts">
import { questions } from '../faq'
import Icon from './Icon.vue'
</script>

<template>
  <section id="faq" class="faq container" aria-labelledby="faq-title">
    <h2 id="faq-title" data-reveal>常见问题</h2>
    <div data-reveal>
      <details v-for="([question, answer], i) in questions" :key="question" name="faq" :style="{ '--n': i }">
        <summary>{{ question }}<Icon name="plus" /></summary>
        <p>{{ answer }}</p>
      </details>
    </div>
  </section>
</template>
