import { onBeforeUnmount, onMounted, readonly, ref, watch, type Ref } from 'vue'

// 预渲染和首帧都按“静态”处理，挂载后再按系统设置开启动画
const calm = ref(true)
let query: MediaQueryList | undefined

function listen() {
  if (query) return
  query = window.matchMedia('(prefers-reduced-motion: reduce)')
  const sync = () => { calm.value = query!.matches }
  query.addEventListener('change', sync)
  sync()
}

/** 系统是否要求减少动态效果 */
export function useCalm() {
  onMounted(listen)
  return readonly(calm)
}

/**
 * 只在元素可见、页面在前台且允许动画时运行的帧循环。
 * step 返回 false 表示画面已经静止，循环随即休眠，直到调用 wake。
 * onRest 在动画被关闭时调用，用来画一帧静态画面。
 */
export function useLoop(target: Ref<HTMLElement | undefined>, step: (dt: number, t: number) => void | false, onRest?: () => void) {
  let frame = 0, last = 0, clock = 0, visible = false
  let observer: IntersectionObserver | undefined
  const active = ref(false)

  function tick(now: number) {
    const dt = Math.min(Math.max(0, now - last) / 1000, .05)
    last = now
    clock += dt
    frame = step(dt, clock) === false ? 0 : requestAnimationFrame(tick)
  }
  function wake() {
    if (!active.value || frame) return
    // 往前拨一帧，保证醒来的第一步有时间差
    last = performance.now() - 16
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    const run = visible && !document.hidden && !calm.value
    if (run === active.value) {
      if (!run && visible) onRest?.()
      return
    }
    active.value = run
    cancelAnimationFrame(frame)
    frame = 0
    if (run) wake()
    else if (visible) onRest?.()
  }
  onMounted(() => {
    listen()
    observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      sync()
    }, { rootMargin: '10% 0px' })
    if (target.value) observer.observe(target.value)
    document.addEventListener('visibilitychange', sync)
  })
  const unwatch = watch(calm, sync)
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    unwatch()
    document.removeEventListener('visibilitychange', sync)
  })
  return { active, wake }
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
/** 把 value 在 [from, to] 内的进度映射到 0..1 */
export const span = (value: number, from: number, to: number) => clamp((value - from) / (to - from))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const easeInOut = (k: number) => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
export const easeOut = (k: number) => 1 - (1 - k) ** 3
