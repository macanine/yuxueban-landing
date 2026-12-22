<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import type { Card } from '../lessons'
import { useVoice } from '../composables/useVoice'
import Icon from './Icon.vue'

const props = defineProps<{ card: Card }>()
const { speaking, failed, toggle, stop } = useVoice()
const playing = computed(() => speaking.value === props.card.id)
onBeforeUnmount(() => { if (playing.value) stop() })
</script>

<template>
  <button class="listen" type="button" :class="{ playing }"
    :aria-label="(playing ? '停止播放 ' : '听发音 ') + card.term" @click="toggle(card.id)">
    <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <Icon name="volume" />
    <span v-if="failed === card.id" class="listen-error" role="status">播放失败，请重试</span>
  </button>
</template>
