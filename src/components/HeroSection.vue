<script setup lang="ts">
import Icon from './Icon.vue'
import CardDeck from './CardDeck.vue'
import SourceStrip from './SourceStrip.vue'
import { useStudy } from '../composables/useStudy'

const { start } = useStudy()
</script>

<template>
  <header class="hero">
    <div class="container hero-inner">
      <div class="hero-copy">
        <div class="eyebrow"><Icon name="spark" /> AI 英语知识库</div>
        <h1>把遇见的英语，<br>变成<span>你的表达<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M3 16C54 5 204 -7 295 10Q302 13 296 14C196 6 90 11 7 20Q-2 21 3 16Z" />
        </svg></span>。</h1>
        <p>随手收藏视频、播客和文章里的好英语，<br>AI 自动生成语境闪卡，陪你从看懂练到会用。</p>
        <noscript>启用 JavaScript 后即可听发音、收藏闪卡和练习。</noscript>
        <div class="hero-actions">
          <button type="button" class="button primary" @click="start()">免费开始体验 <Icon name="right" /></button>
          <button type="button" class="button outline" @click="start('tour')"><Icon name="play" /> 观看演示</button>
        </div>
      </div>
      <CardDeck />
    </div>
    <SourceStrip />
  </header>
</template>
