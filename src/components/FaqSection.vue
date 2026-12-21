<script setup lang="ts">
import { questions } from '../faq'
import Icon from './Icon.vue'
</script>

<template>
  <section id="faq" class="container section faq">
    <h2>常见问题</h2>
    <div id="compare">
      <details v-for="[question, answer] in questions" :key="question">
        <summary>{{ question }}<Icon name="plus" /></summary>
        <p>{{ answer }}</p>
      </details>
    </div>
  </section>
</template>
