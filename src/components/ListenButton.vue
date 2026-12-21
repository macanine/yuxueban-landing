<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import type { Card } from '../lessons'
import Icon from './Icon.vue'

const emit = defineEmits<{ playback: [clip: HTMLAudioElement, playing: boolean] }>()
const props = defineProps<{ card: Card }>()
const recordings = import.meta.glob<string>('../assets/voice/*.mp3', { eager: true, import: 'default' })
const playing = ref(false)
const failed = ref(false)
let audio: HTMLAudioElement | undefined

function stop() {
  if (audio) emit('playback', audio, false)
  audio?.pause()
  audio = undefined
  playing.value = false
  failed.value = false
}

async function listen() {
  if (playing.value) return stop()
  const clip = new Audio(recordings[`../assets/voice/${props.card.id}.mp3`])
  audio = clip
  playing.value = true
  failed.value = false
  clip.onended = () => { if (clip === audio) stop() }
  try {
    await clip.play()
    if (clip === audio) emit('playback', clip, true)
  } catch {
    if (clip === audio) {
      stop()
      failed.value = true
    }
  }
}

watch(() => props.card, stop)
onBeforeUnmount(stop)
</script>

<template>
  <button class="listen" type="button" :aria-label="(playing ? '停止播放 ' : '听发音 ') + card.term"
    :class="{ playing }" @click="listen">
    <Icon name="volume" />
    <span v-if="failed" role="status">播放失败，请重试</span>
  </button>
</template>
