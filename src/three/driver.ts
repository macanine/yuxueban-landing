import { createRaven, type Raven } from './raven'

/** 页面发给渡鸦的指令。渲染循环整个跑在这一侧，页面主线程不参与 */
export type Command =
  | { type: 'size', width: number, height: number, ratio: number }
  | { type: 'run', on: boolean }
  | { type: 'look', x: number, y: number }
  | { type: 'voice', level: number }
  | { type: 'poke' }

const DOZE = 16

export function drive(canvas: HTMLCanvasElement | OffscreenCanvas, onReady: () => void) {
  let raven: Raven | undefined
  let frame = 0, last = 0, clock = 0, running = false, shown = false
  let width = 0, height = 0, ratio = 1, sharp = 1
  let x = -.35, y = 0, voice = 0, touched = 0
  let slow = 0, counted = 0

  function resize() {
    if (raven && width) raven.resize(width, height, ratio * sharp)
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const gap = now - last
    const idle = clock - touched
    // 高刷屏上限 60 帧。没人理它的时候动作很慢，30 帧就够
    if (gap < (idle > 5 && !voice ? 30 : 14)) return
    last = now
    const dt = Math.min(gap / 1000, .05)
    clock += dt
    const alone = idle > 4
    raven!.render(dt, clock, {
      x: alone ? Math.sin(clock * .45) * .55 : x,
      y: alone ? Math.sin(clock * .31) * .25 : y,
      voice, drowsy: idle > DOZE && !voice ? 1 : 0,
    }, !shown)
    if (!shown) {
      shown = true
      onReady()
    }
    // 设备吃力时降低清晰度，只降不升，避免来回跳
    if (idle < 4) {
      counted++
      if (gap > 24 && gap < 90) slow++
      if (counted === 90) {
        if (slow > 40 && sharp > .55) {
          sharp *= .8
          resize()
        }
        counted = slow = 0
      }
    }
  }
  function update() {
    cancelAnimationFrame(frame)
    if (!running || !raven || !width) return
    last = performance.now() - 16
    frame = requestAnimationFrame(tick)
  }

  void createRaven(canvas).then(async (made) => {
    raven = made
    resize()
    await made.prepare()
    update()
  }).catch(() => { /* 没有 WebGL 时保留静态图 */ })

  return (command: Command) => {
    if (command.type === 'size') {
      ({ width, height, ratio } = command)
      resize()
      update()
    } else if (command.type === 'run') {
      running = command.on
      update()
    } else if (command.type === 'look') {
      ({ x, y } = command)
      if (clock - touched > DOZE) raven?.poke()
      touched = clock
    } else if (command.type === 'voice') {
      voice = command.level
      touched = clock
    } else {
      raven?.poke()
      touched = clock
    }
  }
}
