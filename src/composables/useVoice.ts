import { readonly, ref, shallowRef } from 'vue'
import cues from '../assets/voice/cues.json'

const recordings = import.meta.glob<string>('../assets/voice/*.mp3', { eager: true, import: 'default' })

// 全站同一时刻只播一段录音，渡鸦、声波圈和字母动画都读这里的音量
const speaking = ref<string | null>(null)
const failed = ref<string | null>(null)
const clip = shallowRef<HTMLAudioElement>()

function stop() {
  clip.value?.pause()
  clip.value = undefined
  speaking.value = null
}

async function speak(id: string) {
  stop()
  failed.value = null
  const audio = new Audio(recordings[`../assets/voice/${id}.mp3`])
  clip.value = audio
  speaking.value = id
  audio.onended = () => { if (audio === clip.value) stop() }
  try {
    await audio.play()
  } catch {
    if (audio === clip.value) {
      stop()
      failed.value = id
    }
  }
}

function toggle(id: string) {
  if (speaking.value === id) stop()
  else void speak(id)
}

/** 当前音量 0..1。delay 为秒，用来让声音一圈一圈传出去 */
function level(delay = 0) {
  const audio = clip.value
  if (!audio || !speaking.value) return 0
  const samples = cues[speaking.value as keyof typeof cues]
  const position = (audio.currentTime - delay) * 25
  if (!samples || position < 0) return 0
  const index = Math.floor(position)
  const a = samples[index] ?? 0
  return (a + ((samples[index + 1] ?? 0) - a) * (position - index)) / 11
}

export function useVoice() {
  return { speaking: readonly(speaking), failed: readonly(failed), speak, stop, toggle, level }
}
