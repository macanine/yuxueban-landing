<script setup lang="ts">
const paths = {
  chat: 'M8 19H6l-3 2v-5a9 9 0 1 1 5 3ZM8 10h8m-8 4h5',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  pencil: 'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1ZM14 6l4 4M13 20h8',
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  check: 'm4 12 5 5L20 6',
  close: 'm5 5 14 14M19 5 5 19',
  plus: 'M4 12h16M12 4v16',
  volume: 'M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  bookmark: 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4z',
  flip: 'M3 10A9 9 0 0 1 18 5l3 3m0-5v5h-5m5 6a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
}
defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
