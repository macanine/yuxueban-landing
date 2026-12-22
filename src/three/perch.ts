import { shallowRef } from 'vue'
import type { Command } from './driver'

/**
 * 全站只有一只渡鸦、一个 WebGL 画布，哪个舞台可见就搬到哪个舞台。
 * 支持 OffscreenCanvas 时在 Worker 里渲染，否则退回主线程。
 */
export const ready = shallowRef(false)
let canvas: HTMLCanvasElement | undefined
let send: ((command: Command) => void) | undefined
const queue: Command[] = []

function supported() {
  try {
    return 'transferControlToOffscreen' in HTMLCanvasElement.prototype && typeof Worker !== 'undefined'
      && !!new OffscreenCanvas(1, 1).getContext('webgl2')
  } catch {
    return false
  }
}

function hatch() {
  canvas = document.createElement('canvas')
  const onReady = () => { ready.value = true }
  if (supported()) {
    const worker = new Worker(new URL('./raven.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = onReady
    const offscreen = canvas.transferControlToOffscreen()
    worker.postMessage({ type: 'init', canvas: offscreen }, [offscreen])
    send = command => worker.postMessage(command)
  } else {
    void import('./driver').then(({ drive }) => {
      send = drive(canvas!, onReady)
      queue.splice(0).forEach(command => send!(command))
    })
  }
}

export function command(message: Command) {
  if (send) send(message)
  else if (canvas) queue.push(message)
}

/** 把渡鸦请到这个舞台上 */
export function settle(host: HTMLElement) {
  if (!canvas) hatch()
  if (canvas!.parentElement !== host) host.append(canvas!)
  command({ type: 'size', width: host.clientWidth, height: host.clientHeight, ratio: Math.min(devicePixelRatio || 1, 2) })
}
export const perchedOn = (host?: HTMLElement) => !!host && canvas?.parentElement === host
