<script setup lang="ts">
import { ref } from 'vue'
import { steps } from '../lessons'
import StageVisual from './StageVisual.vue'
import Icon from './Icon.vue'

const active = ref(0)
</script>

<template>
  <section class="section wash" id="workflow">
    <div class="container split" id="capture">
      <div>
        <div class="label">产品功能</div>
        <h2>从听到一句，到说出一句</h2>
        <ol class="steps">
          <li v-for="(step, index) in steps" :key="step.title">
            <button type="button" :aria-pressed="active === index" aria-controls="stage" @click="active = index">
              <span>0{{ index + 1 }}</span>
              <strong>{{ step.title }}</strong>
              <Icon name="right" />
            </button>
            <p v-show="active === index">{{ step.detail }}</p>
          </li>
        </ol>
      </div>
      <div id="stage" aria-live="polite"><StageVisual :step="active" /></div>
    </div>
  </section>
</template>
