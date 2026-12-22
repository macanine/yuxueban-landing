import { onBeforeUnmount, onMounted } from 'vue'

/**
 * 带 data-reveal 的元素进入视口时播放一次入场，时长固定，与滚动速度无关。
 * 只处理首屏以下的元素；没有脚本或要求减少动态效果时，内容本来就是完整的。
 */
export function useReveal() {
  let observer: IntersectionObserver | undefined
  onMounted(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        // 从下方经过的也算看过，回滚时不再重播
        if (!isIntersecting && boundingClientRect.top > 0) continue
        target.classList.add('seen')
        observer!.unobserve(target)
      }
    }, { rootMargin: '0px 0px -12% 0px' })
    for (const el of document.querySelectorAll('[data-reveal]')) {
      if (el.getBoundingClientRect().top < innerHeight) continue
      el.classList.add('waiting')
      observer.observe(el)
    }
  })
  onBeforeUnmount(() => observer?.disconnect())
}
