/**
 * 深空星空渲染引擎（Canvas 2D）
 * - 多层视差星点：缓慢漂移、独立闪烁、按景深响应指针视差
 * - "星结"星座：12 节点星形多边形缓慢旋转、呼吸，光脉冲沿星线流动
 * - 随机流星：带渐隐拖尾与头部辉光
 * - 自适应 DPR、页面隐藏时暂停、支持 prefers-reduced-motion（静态帧）
 */

export interface StarfieldOptions {
  /** 强制静态模式（不播放动画） */
  reducedMotion?: boolean
}

export interface StarfieldController {
  destroy(): void
}

type Rgb = readonly [number, number, number]

interface Star {
  x: number
  y: number
  radius: number
  alpha: number
  twinkleSpeed: number
  phase: number
  depth: number
  color: Rgb
  driftX: number
  driftY: number
  glow: boolean
}

interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  trail: number
}

interface LightPulse {
  edge: number
  progress: number
  speed: number
}

interface Point {
  x: number
  y: number
}

interface KnotGeometry {
  points: Point[]
  cx: number
  cy: number
  radius: number
}

const STAR_COLORS: readonly Rgb[] = [
  [232, 240, 255],
  [206, 226, 255],
  [168, 214, 255],
  [198, 184, 255],
  [255, 226, 176],
  [255, 188, 222],
]

/** 星结节点数；步长与节点数互质，形成一条闭合的星形折线 */
const KNOT_NODES = 12
const KNOT_STEP = 5
const KNOT_RADIUS_RATIO = 0.36
const PULSE_COUNT = 5

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]!
}

function wrap01(value: number): number {
  return ((value % 1) + 1) % 1
}

function rgba(color: Rgb, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha))
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${a.toFixed(3)})`
}

function starTargetCount(width: number, height: number): number {
  return Math.round(Math.max(140, Math.min(340, (width * height) / 5200)))
}

function createStars(count: number): Star[] {
  const stars: Star[] = []
  for (let i = 0; i < count; i++) {
    const depth = Math.pow(Math.random(), 1.6) * 0.85 + 0.15
    const radius = 0.35 + depth * 1.05 + (Math.random() < 0.05 ? 0.75 : 0)
    const driftSpeed = 0.0016 + depth * 0.0052
    const driftAngle = rand(0, Math.PI * 2)
    stars.push({
      x: Math.random(),
      y: Math.random(),
      radius,
      alpha: 0.32 + depth * 0.55,
      twinkleSpeed: rand(0.5, 2.1),
      phase: rand(0, Math.PI * 2),
      depth,
      color: pick(STAR_COLORS),
      driftX: Math.cos(driftAngle) * driftSpeed,
      driftY: Math.sin(driftAngle) * driftSpeed,
      glow: radius > 1.25 || Math.random() < 0.07,
    })
  }
  return stars
}

export function createStarfield(
  canvas: HTMLCanvasElement,
  options: StarfieldOptions = {},
): StarfieldController {
  const rawCtx = canvas.getContext('2d')
  if (!rawCtx) {
    return { destroy() {} }
  }
  const ctx: CanvasRenderingContext2D = rawCtx

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const forceReduced = options.reducedMotion === true

  let width = 0
  let height = 0
  let dpr = 1
  let stars: Star[] = []
  let shootingStars: ShootingStar[] = []
  let pulses: LightPulse[] = []
  let rafId = 0
  let lastTime = 0
  let elapsed = 0
  let running = false
  let destroyed = false
  let isReduced = forceReduced || motionQuery.matches
  let nextShootIn = rand(1.8, 4.5)
  let pointerX = 0
  let pointerY = 0
  let targetX = 0
  let targetY = 0

  function initPulses(): void {
    pulses = Array.from({ length: PULSE_COUNT }, () => ({
      edge: Math.floor(Math.random() * KNOT_NODES),
      progress: Math.random(),
      speed: rand(0.1, 0.22),
    }))
  }

  function getKnotGeometry(): KnotGeometry {
    const radius = Math.min(width, height) * KNOT_RADIUS_RATIO
    const cx = width * 0.5 - pointerX * 22
    const cy = height * 0.47 - pointerY * 16
    const rotation = -Math.PI / 2 + elapsed * 0.022
    const points: Point[] = []
    for (let i = 0; i < KNOT_NODES; i++) {
      const angle = rotation + (i / KNOT_NODES) * Math.PI * 2
      const breathing = radius * (1 + 0.035 * Math.sin(elapsed * 0.45 + i * 1.3))
      points.push({
        x: cx + Math.cos(angle) * breathing,
        y: cy + Math.sin(angle) * breathing,
      })
    }
    return { points, cx, cy, radius }
  }

  function drawKnot({ points, cx, cy, radius }: KnotGeometry): void {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'

    // 外环：若隐若现的星轨
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    const ringAlpha = 0.05 + 0.02 * Math.sin(elapsed * 0.5)
    ctx.strokeStyle = `rgba(150, 170, 255, ${ringAlpha.toFixed(3)})`
    ctx.lineWidth = 1
    ctx.stroke()

    // 星结连线
    ctx.lineWidth = 1.1
    for (let i = 0; i < KNOT_NODES; i++) {
      const a = points[i]!
      const b = points[(i + KNOT_STEP) % KNOT_NODES]!
      const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 0.7 + i * 1.1)
      const base = 0.055 + shimmer * 0.075
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
      grad.addColorStop(0, `rgba(139, 123, 255, ${base.toFixed(3)})`)
      grad.addColorStop(0.5, `rgba(88, 199, 255, ${(base * 0.9).toFixed(3)})`)
      grad.addColorStop(1, `rgba(255, 122, 198, ${(base * 0.7).toFixed(3)})`)
      ctx.strokeStyle = grad
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }

    // 节点辉光
    const glowRadius = Math.max(10, radius * 0.045)
    for (let i = 0; i < KNOT_NODES; i++) {
      const p = points[i]!
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 1.1 + i * 0.9)
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius)
      glow.addColorStop(0, `rgba(214, 224, 255, ${(0.75 * pulse).toFixed(3)})`)
      glow.addColorStop(0.35, `rgba(139, 150, 255, ${(0.28 * pulse).toFixed(3)})`)
      glow.addColorStop(1, 'rgba(139, 150, 255, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = `rgba(240, 245, 255, ${(0.65 + 0.3 * pulse).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.7, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function drawPulses(points: Point[]): void {
    if (pulses.length === 0) return
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    for (const pulse of pulses) {
      const a = points[pulse.edge]!
      const b = points[(pulse.edge + KNOT_STEP) % KNOT_NODES]!
      const p = pulse.progress
      const tailT = Math.max(0, p - 0.08)
      const hx = a.x + (b.x - a.x) * p
      const hy = a.y + (b.y - a.y) * p
      const tx = a.x + (b.x - a.x) * tailT
      const ty = a.y + (b.y - a.y) * tailT
      const fade = Math.sin(Math.PI * p)

      const grad = ctx.createLinearGradient(tx, ty, hx, hy)
      grad.addColorStop(0, 'rgba(88, 199, 255, 0)')
      grad.addColorStop(1, `rgba(190, 225, 255, ${(0.85 * fade).toFixed(3)})`)
      ctx.strokeStyle = grad
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(tx, ty)
      ctx.lineTo(hx, hy)
      ctx.stroke()

      const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 9)
      glow.addColorStop(0, `rgba(190, 230, 255, ${(0.8 * fade).toFixed(3)})`)
      glow.addColorStop(1, 'rgba(120, 180, 255, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(hx, hy, 9, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function drawStars(dt: number, moving: boolean): void {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const safeW = Math.max(width, 1)
    const safeH = Math.max(height, 1)
    for (const star of stars) {
      if (moving) {
        star.x = wrap01(star.x + star.driftX * dt)
        star.y = wrap01(star.y + star.driftY * dt)
      }
      const twinkle = moving
        ? 0.62 + 0.38 * Math.sin(elapsed * star.twinkleSpeed + star.phase)
        : 0.78 + 0.22 * Math.sin(star.phase)
      const alpha = star.alpha * twinkle
      const px = wrap01(star.x - (pointerX * 26 * star.depth) / safeW) * width
      const py = wrap01(star.y - (pointerY * 26 * star.depth) / safeH) * height

      if (star.glow) {
        const glowRadius = star.radius * 5.5
        const grad = ctx.createRadialGradient(px, py, 0, px, py, glowRadius)
        grad.addColorStop(0, rgba(star.color, alpha * 0.9))
        grad.addColorStop(0.4, rgba(star.color, alpha * 0.3))
        grad.addColorStop(1, rgba(star.color, 0))
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(px, py, glowRadius, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = rgba(star.color, Math.min(1, alpha * 1.1))
      ctx.beginPath()
      ctx.arc(px, py, star.radius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function spawnShootingStar(): void {
    const dir = Math.random() < 0.5 ? 1 : -1
    const speed = rand(680, 1020)
    const angle = dir > 0 ? rand(0.42, 0.62) : Math.PI - rand(0.42, 0.62)
    const vx = Math.cos(angle) * speed
    const vy = Math.sin(angle) * speed
    const startX = dir > 0 ? rand(0.05, 0.55) * width : rand(0.45, 0.95) * width
    const startY = rand(-0.02, 0.22) * height
    shootingStars.push({
      x: startX,
      y: startY,
      vx,
      vy,
      age: 0,
      life: rand(0.9, 1.4),
      trail: rand(0.1, 0.16),
    })
  }

  function updateShootingStars(dt: number): void {
    nextShootIn -= dt
    if (nextShootIn <= 0 && shootingStars.length < 2) {
      spawnShootingStar()
      nextShootIn = rand(2.4, 6.0)
    }
    for (const s of shootingStars) {
      s.age += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
    }
    shootingStars = shootingStars.filter((s) => s.age < s.life)
  }

  function drawShootingStars(): void {
    if (shootingStars.length === 0) return
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    for (const s of shootingStars) {
      const fade = Math.min(1, s.age * 6) * Math.pow(1 - s.age / s.life, 1.4)
      if (fade <= 0) continue
      const tx = s.x - s.vx * s.trail
      const ty = s.y - s.vy * s.trail
      const grad = ctx.createLinearGradient(tx, ty, s.x, s.y)
      grad.addColorStop(0, 'rgba(160, 200, 255, 0)')
      grad.addColorStop(0.6, `rgba(190, 220, 255, ${(0.35 * fade).toFixed(3)})`)
      grad.addColorStop(1, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`)
      ctx.strokeStyle = grad
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(tx, ty)
      ctx.lineTo(s.x, s.y)
      ctx.stroke()

      const headGlow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 10)
      headGlow.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * fade).toFixed(3)})`)
      headGlow.addColorStop(0.3, `rgba(160, 210, 255, ${(0.45 * fade).toFixed(3)})`)
      headGlow.addColorStop(1, 'rgba(120, 170, 255, 0)')
      ctx.fillStyle = headGlow
      ctx.beginPath()
      ctx.arc(s.x, s.y, 10, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function updatePulses(dt: number): void {
    for (const pulse of pulses) {
      pulse.progress += pulse.speed * dt
      if (pulse.progress >= 1) {
        pulse.progress = 0
        pulse.edge = Math.floor(Math.random() * KNOT_NODES)
        pulse.speed = rand(0.1, 0.22)
      }
    }
  }

  function drawScene(dt: number, moving: boolean): void {
    ctx.clearRect(0, 0, width, height)
    const knot = getKnotGeometry()
    drawKnot(knot)
    drawStars(dt, moving)
    drawPulses(knot.points)
    if (moving) drawShootingStars()
  }

  function step(dt: number, moving: boolean): void {
    if (moving) {
      const ease = 1 - Math.exp(-dt * 2.8)
      pointerX += (targetX - pointerX) * ease
      pointerY += (targetY - pointerY) * ease
      elapsed += dt
      updatePulses(dt)
      updateShootingStars(dt)
    }
    drawScene(dt, moving)
  }

  function frame(now: number): void {
    if (!running || destroyed) return
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05)
    lastTime = now
    step(dt, true)
    rafId = requestAnimationFrame(frame)
  }

  function start(): void {
    if (running || destroyed || isReduced || document.hidden) return
    running = true
    lastTime = performance.now()
    rafId = requestAnimationFrame(frame)
  }

  function stop(): void {
    running = false
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  function resize(): void {
    width = window.innerWidth
    height = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const target = starTargetCount(width, height)
    if (stars.length === 0) {
      stars = createStars(target)
    } else if (target > stars.length) {
      stars.push(...createStars(target - stars.length))
    } else if (target < stars.length) {
      stars.length = target
    }
  }

  function handleResize(): void {
    resize()
    if (!running) step(0, false)
  }

  function handlePointerMove(event: PointerEvent): void {
    if (isReduced) return
    targetX = Math.max(-1, Math.min(1, (event.clientX / Math.max(width, 1)) * 2 - 1))
    targetY = Math.max(-1, Math.min(1, (event.clientY / Math.max(height, 1)) * 2 - 1))
  }

  function handleVisibilityChange(): void {
    if (document.hidden) stop()
    else start()
  }

  function handleMotionChange(event: MediaQueryListEvent): void {
    isReduced = forceReduced || event.matches
    if (isReduced) {
      stop()
      pointerX = 0
      pointerY = 0
      targetX = 0
      targetY = 0
      step(0, false)
    } else {
      if (pulses.length === 0) initPulses()
      start()
    }
  }

  resize()
  if (!isReduced) {
    initPulses()
    start()
  } else {
    step(0, false)
  }

  window.addEventListener('resize', handleResize)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange)
  motionQuery.addEventListener('change', handleMotionChange)

  return {
    destroy(): void {
      destroyed = true
      stop()
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      motionQuery.removeEventListener('change', handleMotionChange)
    },
  }
}
