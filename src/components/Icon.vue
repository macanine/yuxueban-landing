<script setup lang="ts">
const paths = {
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  diagonal: 'M5 19 19 5M6 5h13v13',
  check: 'm4 12 5 5L20 6',
  close: 'm5 5 14 14M19 5 5 19',
  plus: 'M4 12h16M12 4v16',
  play: 'M7 4.9a1 1 0 0 1 1.5-.85l11.3 7.1a1 1 0 0 1 0 1.7l-11.3 7.1A1 1 0 0 1 7 19Z',
  pause: 'M8 5v14m8-14v14',
  volume: 'M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  bookmark: 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4z',
  spark: 'M10 3c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9zm9-2v6m-3-3h6m-3 13v4m-2-2h4',
  flip: 'M3 10A9 9 0 0 1 18 5l3 3m0-5v5h-5m5 6a9 9 0 0 1-15 5l-3-3m0 5v-5h5',
  inbox: 'M3 14 6 5h12l3 9v5H3zm0 0h5l1.5 2h5l1.5-2h5',
  layers: 'm2 8 10-5 10 5-10 5zm0 4.5 10 5 10-5M2 17l10 5 10-5',
  chat: 'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4.2-1L3 21l1.4-4.9a9 9 0 1 1 16.6-4.6ZM8 10h8m-8 4h5',
}
defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
