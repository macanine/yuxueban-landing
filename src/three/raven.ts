import {
  AmbientLight, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, DirectionalLight, ExtrudeGeometry, Group,
  LatheGeometry, Mesh, MeshPhysicalMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  Scene, Shape, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface Pose {
  /** 困意，0 清醒，1 睡着 */
  drowsy: number
  /** 目光方向，-1 到 1，y 向上为正 */
  x: number
  y: number
  /** 嘴张开的幅度，0 到 1 */
  voice: number
}

const plastic = (color: string, roughness: number, extra = {}) =>
  new MeshPhysicalMaterial({ color, roughness, envMapIntensity: .75, ...extra })

/** 弹簧：耳机、羽冠和身体都靠它获得一点余振 */
class Spring {
  value = 0
  speed = 0
  constructor(private stiffness: number, private damping: number) {}
  step(target: number, dt: number) {
    this.speed += ((target - this.value) * this.stiffness - this.speed * this.damping) * dt
    this.value += this.speed * dt
    return this.value
  }
}

const RX = 2.55, RY = 2.62, RZ = 2.35

/** 把零件贴到蛋形身体表面，朝向法线 */
function attach(part: Group | Mesh, yaw: number, pitch: number, lift = 0) {
  const normal = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  part.position.set(normal.x * RX, normal.y * RY, normal.z * RZ).addScaledVector(normal, lift)
  const face = new Vector3(normal.x / RX, normal.y / RY, normal.z / RZ).normalize()
  part.lookAt(part.position.clone().add(face))
  return part
}

function blob(material: MeshPhysicalMaterial, x: number, y: number, z: number, detail = 28) {
  const mesh = new Mesh(new SphereGeometry(1, detail, Math.round(detail * .7)), material)
  mesh.scale.set(x, y, z)
  return mesh
}

function earcup(side: number, green: MeshPhysicalMaterial, dark: MeshPhysicalMaterial, white: MeshPhysicalMaterial) {
  const cup = new Group()
  const ring = (points: number[][], material: MeshPhysicalMaterial) => {
    const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), false, 'catmullrom', .35)
    const mesh = new Mesh(new LatheGeometry(curve.getPoints(26).map(p => new Vector2(Math.max(0, p.x), p.y)), 48), material)
    mesh.castShadow = mesh.receiveShadow = true
    cup.add(mesh)
  }
  // 由内到外：软垫、壳体、外盖
  ring([[.5, -.42], [1.02, -.4], [1.2, -.2], [1.2, .02], [1.04, .14], [.5, .16]], dark)
  ring([[.5, .02], [1.1, .04], [1.24, .16], [1.24, .34], [1.1, .47], [.5, .5]], green)
  ring([[.4, .4], [.9, .4], [.95, .46], [.93, .6], [.8, .7], [.55, .72], [0, .72]], green)
  for (const [z, h] of [[-.26, .2], [0, .46], [.26, .26]]) {
    const bar = new Mesh(new CapsuleGeometry(.085, h, 8, 16), white)
    bar.rotation.x = Math.PI / 2
    bar.rotation.z = Math.PI / 2
    bar.position.set(z, .74, 0)
    bar.scale.z = .6
    cup.add(bar)
  }
  cup.rotation.z = -side * Math.PI / 2
  cup.position.set(side * 2.5, -.12, .1)
  return cup
}

/** 头梁：圆角矩形截面沿半圆扫过去 */
function headband(): BufferGeometry {
  const section = new Shape()
  const w = .15, h = .4, r = .13
  section.moveTo(-h + r, -w).lineTo(h - r, -w).quadraticCurveTo(h, -w, h, -w + r).lineTo(h, w - r)
    .quadraticCurveTo(h, w, h - r, w).lineTo(-h + r, w).quadraticCurveTo(-h, w, -h, w - r)
    .lineTo(-h, -w + r).quadraticCurveTo(-h, -w, -h + r, -w)
  const arc = Array.from({ length: 41 }, (_, i) => {
    const a = Math.PI * (i / 40)
    return new Vector3(Math.cos(a) * 2.72, Math.sin(a) * 2.76 + .05, 0)
  })
  return new ExtrudeGeometry(section, { steps: 56, extrudePath: new CatmullRomCurve3(arc), curveSegments: 5 })
}

/** 分几步搭好场景，步与步之间让出线程，着色器用异步编译 */
export async function createRaven(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const pause = () => new Promise<void>(done => setTimeout(done))
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), .05)
  await pause()
  scene.environment = env.texture
  scene.environmentIntensity = .42
  scene.add(new AmbientLight('#e6f4ff', .95))
  const key = new DirectionalLight('#fff8ee', 1.5)
  key.position.set(-4.5, 7.5, 8)
  key.castShadow = true
  key.shadow.mapSize.set(512, 512)
  key.shadow.radius = 4
  key.shadow.bias = -.0006
  key.shadow.normalBias = .04
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 })
  const rim = new DirectionalLight('#c9ffe4', 1.3)
  rim.position.set(6, 3, -4)
  scene.add(key, rim)

  const camera = new PerspectiveCamera(22, 1, 1, 60)
  camera.position.set(0, .55, 19.5)
  camera.lookAt(0, .3, 0)

  const white = plastic('#ffffff', .52, { sheen: .4, sheenRoughness: .5, sheenColor: new Color('#dcebff') })
  const green = plastic('#00c96c', .26, { clearcoat: .7, clearcoatRoughness: .22 })
  const dark = plastic('#008a48', .5)
  const black = plastic('#050b14', .12, { clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: .6 })
  const glint = plastic('#ffffff', .3, { emissive: new Color('#ffffff'), emissiveIntensity: .8 })
  const blush = plastic('#ff9f8c', .7)
  const yolk = plastic('#ffae1c', .34, { clearcoat: .35 })
  const orange = plastic('#ff7e14', .36, { clearcoat: .35 })
  const throat = plastic('#8f2416', .7)

  const bird = new Group()
  const head = new Group()
  bird.add(head)
  scene.add(bird)

  const body = blob(white, RX, RY, RZ, 60)
  // 下半身往下垂一点，趴在边沿上时不会露出圆球的底
  const skin = body.geometry.attributes.position
  for (let i = 0; i < skin.count; i++) {
    const y = skin.getY(i)
    if (y >= 0) continue
    const fuller = 1 + .16 * y * y
    skin.setXYZ(i, skin.getX(i) * fuller, y * 1.12, skin.getZ(i) * fuller)
  }
  body.geometry.computeVertexNormals()
  body.receiveShadow = true
  head.add(body)

  // 五官
  const eyes = [-.36, .36].map((yaw) => {
    const eye = new Group()
    eye.add(blob(black, .225, .335, .1))
    const big = blob(glint, .068, .078, .04)
    big.position.set(-.07, .13, .085)
    const small = blob(glint, .032, .036, .03)
    small.position.set(.08, -.13, .08)
    eye.add(big, small)
    head.add(attach(eye, yaw, .03, -.02))
    return eye
  })
  for (const yaw of [-.62, .62]) {
    const cheek = blob(blush, .27, .135, .05)
    head.add(attach(cheek, yaw, -.15, -.015))
  }
  const beak = new Group()
  attach(beak, 0, -.12, -.05)
  const upper = blob(yolk, .62, .22, .5)
  upper.position.set(0, .06, .12)
  const jaw = new Group()
  const lower = blob(orange, .47, .17, .4)
  lower.position.set(0, -.1, .1)
  jaw.add(lower)
  const mouth = blob(throat, .42, .02, .34)
  mouth.position.set(0, -.04, .1)
  beak.add(upper, jaw, mouth)
  head.add(beak)
  for (const part of [upper, lower]) part.castShadow = true

  // 羽冠
  const tufts = [[-.24, .3, .82], [.22, -.16, .74]].map(([x, tilt, size]) => {
    const tuft = new Group()
    const feather = blob(white, .27 * size, .58 * size, .22 * size)
    feather.position.y = .4 * size
    feather.castShadow = true
    tuft.add(feather)
    tuft.position.set(x, RY - .14, .42)
    tuft.rotation.set(.12, 0, tilt)
    tuft.userData.tilt = tilt
    head.add(tuft)
    return tuft
  })

  await pause()
  // 耳机
  const phones = new Group()
  const band = new Mesh(headband(), green)
  band.castShadow = band.receiveShadow = true
  const cups = [-1, 1].map(side => earcup(side, green, dark, white))
  phones.add(band, ...cups)
  head.add(phones)

  // 爪子搭在画面底边，不随头部转动
  const paws = [-1, 1].map((side) => {
    const paw = blob(white, .66, .62, .6, 40)
    paw.position.set(side * 1.72, -2.02, 2.15)
    paw.castShadow = paw.receiveShadow = true
    scene.add(paw)
    return paw
  })

  const yaw = new Spring(70, 11), pitch = new Spring(70, 11), roll = new Spring(60, 7)
  const hop = new Spring(190, 11), squash = new Spring(260, 13), lag = new Spring(120, 6), jawOpen = new Spring(900, 48)
  let blinkAt = 1.6, happy = 0, entrance = 0, disposed = false
  let sleep = 0
  const eyeHome = eyes.map(eye => eye.position.clone())

  function resize(width: number, height: number, ratio: number) {
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  function render(dt: number, t: number, pose: Pose, still = false) {
    if (disposed) return
    const step = Math.min(dt, .033)
    entrance = still ? 1 : Math.min(1, entrance + step / .9)
    const rise = 1 - Math.pow(1 - entrance, 3)
    const idle = still ? 0 : 1
    sleep += ((still ? 0 : pose.drowsy) - sleep) * Math.min(1, step * 1.6)
    const awake = 1 - sleep
    const targetYaw = pose.x * .62 * awake + Math.sin(t * .7) * .06 * idle * awake
    // 打瞌睡时头一点一点往下沉
    const nod = sleep * (.2 + Math.max(0, Math.sin(t * 1.1)) * .07)
    const targetPitch = -pose.y * .3 * awake + Math.sin(t * .9 + 1) * .025 * idle - pose.voice * .09 + nod
    const settle = (spring: Spring, target: number) => {
      if (still) { spring.value = target; spring.speed = 0; return target }
      // 两个小步比一个大步稳
      spring.step(target, step / 2)
      return spring.step(target, step / 2)
    }
    head.rotation.set(settle(pitch, targetPitch), settle(yaw, targetYaw), settle(roll, -pose.x * .09 * awake + Math.sin(t * 1.25) * .022 * idle + sleep * .1))
    const lift = settle(hop, 0)
    const press = settle(squash, pose.voice * .035)
    const chest = Math.sin(t * (1.9 - sleep * .7)) * (.008 + sleep * .012) * idle
    head.position.y = lift - (1 - rise) * 6
    head.scale.set(1 + press * .8 - chest, 1 - press + chest, 1 + press * .8)
    phones.position.y = Math.max(0, lift) * .1 + pose.voice * .05
    band.scale.y = 1 + pose.voice * .012
    cups.forEach((cup, i) => cup.scale.setScalar(1 + pose.voice * .05 * (i ? 1 : .8)))
    const drag = settle(lag, yaw.speed * .16 + hop.speed * .05)
    tufts.forEach((tuft, i) => {
      tuft.rotation.z = tuft.userData.tilt + drag * (i ? .8 : 1) + pose.voice * (i ? -.16 : .16)
      tuft.rotation.x = .12 - pitch.speed * .1
    })

    // 眨眼与眯眼笑
    if (!still) {
      if (t > blinkAt + .2) blinkAt = t + 1.8 + Math.random() * 3
      happy = Math.max(0, happy - step)
    }
    const closing = still ? 0 : Math.max(0, 1 - Math.abs(t - blinkAt - .09) / .09)
    const lid = 1 - Math.max(closing, sleep * .98, happy > 0 ? Math.min(1, happy * 6) * .8 : 0) * .92
    eyes.forEach((eye, i) => {
      eye.scale.set(1 + (1 - lid) * .14, lid, 1)
      // 眼睛比头先到，目光才有神
      eye.position.x = eyeHome[i].x + pose.x * .05 * awake
      eye.position.y = eyeHome[i].y + pose.y * .05 * awake
    })

    const open = Math.max(0, settle(jawOpen, pose.voice))
    jaw.position.y = -open * .34
    jaw.rotation.x = open * .42
    mouth.scale.y = .02 + open * .2
    mouth.position.y = -.04 - open * .15
    upper.position.y = .06 + open * .05

    paws.forEach((paw, i) => {
      const enter = Math.min(1, Math.max(0, entrance * 1.6 - .3 - i * .15))
      const pop = still ? 1 : 1 - Math.pow(1 - enter, 3)
      paw.position.y = -2.02 - (1 - pop) * 1.8 + Math.max(0, lift) * (i ? .3 : .22)
      paw.scale.set(.66 * (1 + press), .62 * (1 - press), .6)
    })
    renderer.render(scene, camera)
  }

  return {
    resize,
    render,
    /** 逗它一下 */
    poke() {
      hop.speed = 5
      squash.speed = .7
      happy = .8
    },
    /** 提前编译着色器，避免第一帧卡住 */
    prepare: () => renderer.compileAsync(scene, camera),
    dispose() {
      disposed = true
      scene.traverse((node) => {
        if (node instanceof Mesh) {
          node.geometry.dispose()
          node.material.dispose()
        }
      })
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}

export type Raven = Awaited<ReturnType<typeof createRaven>>
