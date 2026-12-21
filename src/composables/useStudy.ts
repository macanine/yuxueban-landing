import { inject, onMounted, provide, ref, type InjectionKey } from 'vue'
import { cards, type Card } from '../lessons'

type Activity = 'tour' | 'practice' | 'saved' | Card
const key: InjectionKey<ReturnType<typeof provideStudy>> = Symbol('study')
const storageKey = 'yuxueban:saved:v1'

export function provideStudy() {
  const saved = ref<string[]>([])
  const activity = ref<Activity | null>(null)
  const sessionOnly = ref(false)
  onMounted(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (Array.isArray(ids)) saved.value = cards.filter(c => ids.includes(c.id)).map(c => c.id)
    } catch {
      sessionOnly.value = true
    }
  })
  function toggleSaved(id: string) {
    saved.value = saved.value.includes(id)
      ? saved.value.filter(k => k !== id)
      : [...saved.value, id]
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved.value))
    } catch {
      sessionOnly.value = true
    }
  }
  function start(mode: Activity = 'practice') {
    activity.value = mode
  }
  const study = { saved, toggleSaved, sessionOnly, activity, start }
  provide(key, study)
  return study
}

export function useStudy() {
  return inject(key)!
}
