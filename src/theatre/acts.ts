/** 五个表达各演一段自己的意思。坐标以舞台左上角为原点，单位为 CSS 像素。 */
export interface Letter {
  el: HTMLElement
  char: string
  /** 排版后的中心点与尺寸 */
  hx: number, hy: number, w: number, h: number
  x: number, y: number, r: number, sx: number, sy: number, alpha: number
  vx: number, vy: number, vr: number, vs: number
  /** 留给各段表演自用 */
  a: number, b: number
  /** 基线到中心点的距离 */
  base: number
}

export interface Stage {
  letters: Letter[]
  back: CanvasRenderingContext2D
  front: CanvasRenderingContext2D
  width: number
  height: number
  /** 单词整体的包围盒 */
  box: { left: number, top: number, right: number, bottom: number }
  em: number
  pointer: { x: number, y: number, inside: boolean }
}

export interface Act {
  step(dt: number, t: number): void
  poke(x: number, y: number): void
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const TAU = Math.PI * 2

/** 弹簧回到原位 */
function home(l: Letter, dt: number, stiffness = 90, damping = 11) {
  l.vx += (-l.x * stiffness - l.vx * damping) * dt
  l.vy += (-l.y * stiffness - l.vy * damping) * dt
  l.vr += (-l.r * stiffness - l.vr * damping) * dt
  l.x += l.vx * dt
  l.y += l.vy * dt
  l.r += l.vr * dt
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = turn + i * TAU / 4
    const b = a + TAU / 8
    const px = x + Math.cos(a) * size, py = y + Math.sin(a) * size
    if (i) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
    ctx.quadraticCurveTo(x + Math.cos(b) * size * .16, y + Math.sin(b) * size * .16,
      x + Math.cos(a + TAU / 4) * size, y + Math.sin(a + TAU / 4) * size)
  }
  ctx.fill()
}

/** serendipity：字母四处游荡，碰巧凑成了一个词 */
function serendipity(stage: Stage): Act {
  const sparks: { x: number, y: number, vx: number, vy: number, life: number, size: number, color: string }[] = []
  const colors = ['#ffcb3d', '#ffffff', '#ff7e14', '#07281c']
  let clock = 0
  const { letters, width, height } = stage
  const order = letters.map((_, i) => i).sort(() => Math.random() - .5)
  function scatter() {
    clock = 0
    for (const l of letters) { l.a = 0; l.b = rand(0, TAU) }
  }
  letters.forEach((l) => {
    l.x = rand(width * .06, width * .94) - l.hx
    l.y = rand(height * .08, height * .92) - l.hy
    l.r = rand(-1.4, 1.4)
  })
  scatter()
  return {
    poke(x, y) {
      scatter()
      for (const l of letters) {
        const dx = l.hx + l.x - x, dy = l.hy + l.y - y
        const d = Math.hypot(dx, dy) || 1
        const force = rand(900, 1500) * (.5 + 220 / (d + 220))
        l.vx = dx / d * force + rand(-260, 260)
        l.vy = dy / d * force + rand(-420, 420)
        l.vr = rand(-9, 9)
      }
    },
    step(dt, t) {
      clock += dt
      letters.forEach((l, i) => {
        const due = 1.25 + order[i] * .13
        if (clock < due) {
          l.vx += Math.cos(t * 1.3 + l.b) * 260 * dt
          l.vy += Math.sin(t * 1.1 + l.b * 2) * 260 * dt
          l.vx *= 1 - 1.4 * dt
          l.vy *= 1 - 1.4 * dt
          l.vr *= 1 - .9 * dt
          l.x += l.vx * dt
          l.y += l.vy * dt
          l.r += l.vr * dt
          // 碰到舞台边缘就弹回来
          const px = l.hx + l.x, py = l.hy + l.y
          if ((px < l.w / 2 && l.vx < 0) || (px > width - l.w / 2 && l.vx > 0)) l.vx *= -.8
          if ((py < l.h * .4 && l.vy < 0) || (py > height - l.h * .4 && l.vy > 0)) l.vy *= -.8
          return
        }
        if (stage.pointer.inside && l.a) {
          const dx = l.hx + l.x - stage.pointer.x, dy = l.hy + l.y - stage.pointer.y
          const d = Math.hypot(dx, dy)
          const near = Math.max(0, 1 - d / (stage.em * .9))
          l.vx += dx / (d || 1) * near * 2600 * dt
          l.vy += dy / (d || 1) * near * 2600 * dt
        }
        l.r = Math.atan2(Math.sin(l.r), Math.cos(l.r))
        home(l, dt, 110, 12)
        if (!l.a && Math.hypot(l.x, l.y) < stage.em * .07) {
          l.a = 1
          for (let k = 0; k < 7; k++) {
            const a = rand(0, TAU), v = rand(160, 460)
            sparks.push({ x: l.hx, y: l.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: rand(.06, .17) * stage.em, color: colors[k % 4] })
          }
        }
      })
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.life -= dt * 1.25
        if (s.life <= 0) { sparks.splice(i, 1); continue }
        s.vx *= 1 - 2.4 * dt
        s.vy *= 1 - 2.4 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        star(stage.front, s.x, s.y, s.size * Math.min(1, s.life * 2), s.life * 3, s.color)
      }
    },
  }
}

/** break the ice：词冻在冰块里，敲碎才能拿出来 */
function ice(stage: Stage): Act {
  interface Shard {
    points: [number, number][], cx: number, cy: number, x: number, y: number, r: number
    vx: number, vy: number, vr: number, tone: number, loose: boolean, crack: number
  }
  const { box, em, front, letters } = stage
  const pad = em * .3
  const left = box.left - pad, right = box.right + pad, top = box.top - pad * .9, bottom = box.bottom + pad * .9
  let shards: Shard[] = []
  let hits = 0, idle = 0, broken = 0, freeze = 0, shake = 0
  const cracks: { path: [number, number][], grow: number }[] = []

  function build() {
    const size = Math.max(34, em * .34)
    const cols = Math.max(4, Math.round((right - left) / size)), rows = Math.max(3, Math.round((bottom - top) / size))
    const grid = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols + 1 }, (_, x): [number, number] => {
      const edgeX = x === 0 || x === cols, edgeY = y === 0 || y === rows
      const wobble = size * .34
      // 边缘略微参差，看起来像凿出来的冰
      return [left + (right - left) * x / cols + (edgeX ? rand(-.09, .09) * size : rand(-wobble, wobble)),
        top + (bottom - top) * y / rows + (edgeY ? rand(-.09, .09) * size : rand(-wobble, wobble))]
    }))
    shards = []
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const [a, b, c, d] = [grid[y][x], grid[y][x + 1], grid[y + 1][x + 1], grid[y + 1][x]]
      for (const points of Math.random() < .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        const cx = (points[0][0] + points[1][0] + points[2][0]) / 3, cy = (points[0][1] + points[1][1] + points[2][1]) / 3
        shards.push({ points: points.map(([px, py]) => [px - cx, py - cy]), cx, cy, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, tone: Math.random(), loose: false, crack: 0 })
      }
    }
    cracks.length = 0
    hits = idle = broken = freeze = 0
  }
  build()

  function hit(x: number, y: number) {
    if (broken) return
    hits++
    idle = 0
    shake = 1
    for (let k = 0; k < 7; k++) {
      let a = k / 7 * TAU + rand(-.3, .3), px = x, py = y
      const path: [number, number][] = [[x, y]]
      for (let s = 0; s < 7; s++) {
        a += rand(-.55, .55)
        const step = em * rand(.1, .3)
        px += Math.cos(a) * step
        py += Math.sin(a) * step
        if (px < left || px > right || py < top || py > bottom) break
        path.push([px, py])
      }
      cracks.push({ path, grow: 0 })
    }
    for (const s of shards) {
      const d = Math.hypot(s.cx - x, s.cy - y)
      if (d < em * .9) {
        s.crack = 1
        s.x += (s.cx - x) * .045
        s.y += (s.cy - y) * .045
        s.r += rand(-.05, .05)
      }
    }
    if (hits < 3) return
    broken = .001
    for (const s of shards) {
      const dx = s.cx - x, dy = s.cy - y, d = Math.hypot(dx, dy) || 1
      const force = 260 + 780 * Math.exp(-d / (em * 1.6))
      s.loose = true
      s.vx = dx / d * force + rand(-90, 90)
      s.vy = dy / d * force - rand(120, 520)
      s.vr = rand(-7, 7)
    }
    for (const l of letters) {
      l.vy = -rand(200, 520)
      l.vr = rand(-4, 4)
      l.vx = rand(-90, 90)
    }
  }

  return {
    poke: (x, y) => hit(Math.min(right - 4, Math.max(left + 4, x)), Math.min(bottom - 4, Math.max(top + 4, y))),
    step(dt) {
      freeze = Math.min(1, freeze + dt * 1.7)
      idle += dt
      shake = Math.max(0, shake - dt * 4)
      // 没人动手的话，自己裂给你看
      if (!broken && idle > (hits ? 1.1 : 3.2)) hit(rand(box.left, box.right), rand(box.top, box.bottom))
      if (broken) {
        broken += dt
        if (broken > 6) build()
      }
      const jolt = Math.sin(shake * 40) * shake * em * .03
      for (const l of letters) {
        home(l, dt, 160, 9)
        if (!broken) l.x += jolt * .3
      }
      front.save()
      front.translate(broken ? 0 : jolt, 0)
      front.lineJoin = 'round'
      for (const s of shards) {
        if (s.loose) {
          s.vy += 2300 * dt
          s.x += s.vx * dt
          s.y += s.vy * dt
          s.r += s.vr * dt
          if (s.cy + s.y > stage.height + em) continue
        }
        // 从中间往外结冰
        const wait = Math.abs(s.cx - (left + right) / 2) / (right - left)
        const grown = Math.min(1, Math.max(0, freeze * 1.7 - wait * 1.4))
        if (!grown) continue
        front.save()
        // 飞到舞台边缘时淡出，不留下整齐的切口
        if (s.loose) front.globalAlpha = Math.min(1, Math.max(0, Math.min(stage.height - s.cy - s.y, s.cy + s.y) / 60))
        front.translate(s.cx + s.x, s.cy + s.y)
        front.rotate(s.r)
        front.scale(grown, grown)
        front.beginPath()
        s.points.forEach(([px, py], i) => i ? front.lineTo(px, py) : front.moveTo(px, py))
        front.closePath()
        front.fillStyle = s.tone < .34 ? `rgba(255,255,255,${.5 + s.tone * .5})`
          : s.tone < .7 ? 'rgba(196,234,255,.62)' : 'rgba(118,196,246,.5)'
        front.fill()
        front.strokeStyle = s.loose || s.crack ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.34)'
        front.lineWidth = s.loose || s.crack ? 1.8 : 1
        front.stroke()
        front.restore()
      }
      if (!broken) {
        front.strokeStyle = '#fff'
        front.lineWidth = Math.max(2, em * .016)
        for (const c of cracks) {
          c.grow = Math.min(1, c.grow + dt * 7)
          const count = c.grow * (c.path.length - 1)
          front.beginPath()
          front.moveTo(...c.path[0])
          for (let i = 1; i <= Math.ceil(count); i++) {
            const k = Math.min(1, count - i + 1), p = c.path[i - 1], q = c.path[i]
            front.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)
          }
          front.stroke()
        }
      }
      front.restore()
    },
  }
}

/** a fresh start：旧的被风吹走，新的从地里长出来 */
function fresh(stage: Stage): Act {
  const { letters, box, em, back, front, width } = stage
  let clock = 0, seed = width / 2, blowing = 0, sun = 0
  const ground = box.bottom
  letters.forEach((l) => { l.sy = 0; l.vs = 0 })
  function leaf(x: number, y: number, size: number, turn: number, color: string) {
    front.save()
    front.translate(x, y)
    front.rotate(turn)
    front.fillStyle = color
    front.beginPath()
    front.moveTo(0, 0)
    front.quadraticCurveTo(size * .5, -size * .62, size * 1.15, -size * .1)
    front.quadraticCurveTo(size * .6, size * .4, 0, 0)
    front.fill()
    front.restore()
  }
  return {
    poke(x) {
      seed = x
      blowing = .001
      for (const l of letters) {
        l.vx = rand(500, 1100)
        l.vy = rand(-520, -120)
        l.vr = rand(2, 8)
      }
    },
    step(dt, t) {
      clock += dt
      if (blowing) {
        blowing += dt
        sun += (0 - sun) * Math.min(1, dt * 5)
        for (const l of letters) {
          l.vx += 1900 * dt
          l.x += l.vx * dt
          l.y += l.vy * dt
          l.r += l.vr * dt
          l.alpha = Math.max(0, 1 - blowing * 1.3)
        }
        if (blowing > .95) {
          blowing = 0
          clock = 0
          for (const l of letters) Object.assign(l, { x: 0, y: 0, r: 0, sy: 0, vs: 0, vx: 0, vy: 0, vr: 0, alpha: 1 })
        }
      } else sun += (1 - sun) * Math.min(1, dt * 1.5)

      // 朝阳
      const radius = Math.min(em * 1.25, stage.height * .4)
      const y = ground + radius * 1.1 - sun * radius * 1.15
      back.save()
      back.beginPath()
      back.rect(0, 0, width, ground + em * .02)
      back.clip()
      back.fillStyle = '#ffcb3d'
      back.beginPath()
      back.arc(width / 2, y, radius, 0, TAU)
      back.fill()
      back.lineCap = 'round'
      back.strokeStyle = '#ffcb3d'
      back.lineWidth = em * .05
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU + t * .12
        const from = radius * 1.14, to = radius * (1.2 + (i % 2 ? .1 : .24) + Math.sin(t * 2 + i) * .02) * Math.max(.96, sun)
        back.beginPath()
        back.moveTo(width / 2 + Math.cos(a) * from, y + Math.sin(a) * from)
        back.lineTo(width / 2 + Math.cos(a) * to, y + Math.sin(a) * to)
        back.stroke()
      }
      back.restore()
      back.fillStyle = '#07281c'
      back.fillRect(box.left - em * .25, ground - em * .012, box.right - box.left + em * .5, em * .024)

      if (blowing) return
      letters.forEach((l, i) => {
        const wait = .25 + Math.abs(l.hx - seed) / width * 1.1
        if (clock < wait) return
        l.vs += ((1 - l.sy) * 120 - l.vs * 9) * dt
        l.sy = Math.max(0, l.sy + l.vs * dt)
        l.sx = 1 + (1 - l.sy) * .25
        const sway = Math.sin(t * 1.6 + i * .7) * .025
        l.r = sway
        // 字顶上冒出的两片叶子，长好之后慢慢收起
        const age = clock - wait
        const size = em * .2 * Math.min(1, age * 2.4) * Math.max(0, 1 - Math.max(0, age - 3.2 - i * .12) * .9)
        if (size <= .5) return
        const top = l.hy + l.base - l.h * l.a * l.sy
        const tip = l.hx + Math.sin(sway) * l.h
        front.strokeStyle = '#07794a'
        front.lineWidth = em * .022
        front.beginPath()
        front.moveTo(tip, top + size * .5)
        front.lineTo(tip, top - size * .3)
        front.stroke()
        leaf(tip, top - size * .25, size, -.35 + sway * 3, '#07794a')
        front.save()
        front.translate(tip, 0)
        front.scale(-1, 1)
        leaf(0, top - size * .25, size * .82, -.3 - sway * 3, '#3ddd97')
        front.restore()
      })
    },
  }
}

/** resilience：怎么压都会弹回来 */
function resilience(stage: Stage): Act {
  interface Ball { x: number, y: number, vx: number, vy: number, r: number, color: string, hops: number, turn: number }
  const { letters, em, front, height } = stage
  const colors = ['#07281c', '#ffffff', '#ffcb3d']
  const balls: Ball[] = []
  const gravity = 2500
  const roof = (l: Letter) => l.hy + l.base - l.h * l.a * l.sy
  function aim(ball: Ball, l: Letter, hop: number) {
    const top = l.hy + l.base - l.h * l.a - ball.r
    const peak = Math.min(ball.y, top) - hop
    ball.vy = -Math.sqrt(2 * gravity * Math.max(1, ball.y - peak))
    const time = -ball.vy / gravity + Math.sqrt(2 * Math.max(1, top - peak) / gravity)
    ball.vx = (l.hx - ball.x) / time
  }
  function drop(x: number, y: number, r: number, hops: number) {
    if (balls.length > 6) balls.splice(1, 1)
    balls.push({ x, y: Math.min(y, letters[0].hy - em), vx: 0, vy: 0, r, color: colors[balls.length % 3], hops, turn: 0 })
  }
  drop(letters[0].hx, -em * .4, em * .15, Infinity)
  return {
    poke(x, y) {
      drop(x, y - em * .6, em * rand(.18, .27), 4)
      // 手指按下去的位置也一起压扁
      for (const l of letters) l.vs -= 15 * Math.exp(-(((l.hx - x) / (em * .5)) ** 2))
    },
    step(dt, t) {
      for (const l of letters) {
        l.vs += ((1 - l.sy) * 230 - l.vs * 7) * dt
        l.sy = Math.max(.22, l.sy + l.vs * dt)
        l.sx = 1 + (1 - l.sy) * .55
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const ball = balls[i]
        ball.vy += gravity * dt
        ball.x += ball.vx * dt
        ball.y += ball.vy * dt
        ball.turn += ball.vx * dt / ball.r
        const under = letters.find(l => Math.abs(l.hx - ball.x) < l.w * .56)
        if (under && ball.hops > 0 && ball.vy > 0 && ball.y + ball.r > roof(under) && ball.y < under.hy + under.base) {
          const weight = ball.r / (em * .15)
          under.vs = -Math.min(17, ball.vy / 85 * weight)
          const at = letters.indexOf(under)
          for (const side of [at - 1, at + 1]) if (letters[side]) letters[side].vs -= 2.6 * weight
          ball.hops--
          const reach = letters.length > 6 ? 3 : 2
          let next = at + (Math.random() < .5 ? -1 : 1) * (1 + Math.floor(Math.random() * reach))
          if (next < 0 || next >= letters.length) next = at < letters.length / 2 ? at + 2 : at - 2
          aim(ball, letters[next], em * rand(.35, .8))
        }
        if (ball.y > height + em * 2) { balls.splice(i, 1); continue }
        const squash = 1 + Math.min(.16, Math.abs(ball.vy) / 9000)
        front.save()
        front.globalAlpha = Math.min(1, Math.max(0, (height - ball.y) / 60))
        front.translate(ball.x, ball.y)
        front.scale(1 / squash, squash)
        front.fillStyle = ball.color
        front.beginPath()
        front.arc(0, 0, ball.r, 0, TAU)
        front.fill()
        front.rotate(ball.turn)
        front.strokeStyle = '#ff7e14'
        front.lineWidth = ball.r * .16
        front.beginPath()
        front.arc(0, 0, ball.r * .56, .3, 2.3)
        front.stroke()
        front.restore()
      }
      if (!balls.length) drop(letters[Math.floor(t) % letters.length].hx, -em * .4, em * .15, Infinity)
    },
  }
}

/** lose track of：一不留神，字母就走神飘远了 */
function track(stage: Stage): Act {
  const { letters, em, back, width, height } = stage
  let away = 0, hour = -.9, spin = 0
  letters.forEach((l) => { l.a = rand(0, TAU); l.b = rand(.6, 1.3) })
  return {
    poke() {
      // 回过神来
      away = -1.3
      spin = -26
    },
    step(dt, t) {
      away = Math.min(1, away + dt * .22)
      const drift = Math.max(0, away) ** 1.6
      spin += ((.6 + drift * 9) - spin) * Math.min(1, dt * (spin < 0 ? 2.6 : 1.5))
      hour += spin * dt
      for (const l of letters) {
        const px = l.hx + l.x - stage.pointer.x, py = l.hy + l.y - stage.pointer.y
        const watched = stage.pointer.inside ? Math.exp(-((px * px + py * py) / (em * em * 1.4))) : 0
        const roam = drift * (1 - watched)
        const tx = Math.cos(t * .42 * l.b + l.a) * width * .085 * roam + Math.sin(t * .9 + l.a * 3) * em * .22 * roam
        const ty = Math.sin(t * .5 * l.b + l.a * 2) * height * .27 * roam
        const tr = Math.sin(t * .37 + l.a) * 1.1 * roam
        const pull = 34
        l.vx += ((tx - l.x) * pull - l.vx * 9) * dt
        l.vy += ((ty - l.y) * pull - l.vy * 9) * dt
        l.vr += ((tr - l.r) * pull - l.vr * 9) * dt
        l.x += l.vx * dt
        l.y += l.vy * dt
        l.r += l.vr * dt
      }
      const x = width / 2, y = height / 2, radius = Math.min(height * .47, width * .44)
      back.fillStyle = '#ffffff5c'
      back.beginPath()
      back.arc(x, y, radius, 0, TAU)
      back.fill()
      back.strokeStyle = '#4a2fb8'
      back.lineCap = 'round'
      for (let i = 0; i < 60; i++) {
        const a = i / 60 * TAU, main = i % 5 === 0
        back.lineWidth = main ? 5 : 2
        back.beginPath()
        back.moveTo(x + Math.cos(a) * radius * .95, y + Math.sin(a) * radius * .95)
        back.lineTo(x + Math.cos(a) * radius * (main ? .87 : .92), y + Math.sin(a) * radius * (main ? .87 : .92))
        back.stroke()
      }
      for (const [angle, length, thick] of [[hour / 12, .5, .035], [hour, .78, .022]]) {
        back.lineWidth = Math.max(3, radius * thick)
        back.beginPath()
        back.moveTo(x - Math.sin(angle) * radius * .1, y + Math.cos(angle) * radius * .1)
        back.lineTo(x + Math.sin(angle) * radius * length, y - Math.cos(angle) * radius * length)
        back.stroke()
      }
      back.fillStyle = '#ff7e14'
      back.beginPath()
      back.arc(x, y, radius * .035, 0, TAU)
      back.fill()
    },
  }
}

export const acts: Record<string, (stage: Stage) => Act> = { serendipity, ice, fresh, resilience, track }
