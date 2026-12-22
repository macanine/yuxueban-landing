<script setup lang="ts">
import Landing from './pages/Landing.vue'
import SiteNav from './components/SiteNav.vue'
import SiteFooter from './components/SiteFooter.vue'
import StudyDialog from './components/StudyDialog.vue'
import { provideStudy } from './composables/useStudy'
import { useReveal } from './composables/useReveal'

const { activity } = provideStudy()
useReveal()
</script>

<template>
  <a class="skip-link" href="#hero">跳到主要内容</a>
  <SiteNav />
  <main id="hero" tabindex="-1"><Landing /></main>
  <SiteFooter />
  <StudyDialog v-if="activity" />
</template>
