<script setup lang="ts">
import { sources } from '../lessons'
</script>

<template>
  <div class="container source-strip">
    <p>从你喜欢的内容里学英语</p>
    <ul aria-label="素材来源示例">
      <li class="yt"><img :src="sources.youtube" alt="">YouTube</li>
      <li class="spotify"><img :src="sources.spotify" alt="">Spotify</li>
      <li class="ted"><img :src="sources.ted" alt="TED"></li>
      <li class="podcasts"><img :src="sources.podcasts" alt="">Podcasts</li>
      <li class="insta"><img :src="sources.instagram" alt="">Instagram</li>
      <li class="bili"><img :src="sources.bilibili" alt="">bilibili</li>
    </ul>
  </div>
</template>
