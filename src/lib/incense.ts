type Smoke = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  wobble: number
  wobbleSpeed: number
}

type AshFlake = {
  x: number
  y: number
  vy: number
  vx: number
  size: number
  rot: number
  rotSpeed: number
  life: number
  maxLife: number
  glow: number
  flutter: number
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

export type IncenseWorld = {
  smoke: Smoke[]
  ash: AshFlake[]
  sparks: Spark[]
  spawnAcc: number
  ashAcc: number
  sparkAcc: number
  width: number
  height: number
  time: number
}

type Layout = {
  cx: number
  stickTop: number
  stickBottom: number
  fullLen: number
  stickW: number
}

export function createWorld(width: number, height: number): IncenseWorld {
  return {
    smoke: [],
    ash: [],
    sparks: [],
    spawnAcc: 0,
    ashAcc: 0,
    sparkAcc: 0,
    width,
    height,
    time: 0,
  }
}

export function resizeWorld(world: IncenseWorld, width: number, height: number) {
  if (world.width > 0 && world.height > 0) {
    const sx = width / world.width
    const sy = height / world.height
    for (const p of world.smoke) {
      p.x *= sx
      p.y *= sy
    }
    for (const p of world.ash) {
      p.x *= sx
      p.y *= sy
    }
    for (const p of world.sparks) {
      p.x *= sx
      p.y *= sy
    }
  }
  world.width = width
  world.height = height
}

function layoutOf(width: number, height: number): Layout {
  return {
    cx: width / 2,
    stickTop: height * 0.15,
    stickBottom: height * 0.82,
    fullLen: height * 0.67,
    stickW: Math.max(9, height * 0.016),
  }
}

function bambooHeight(layout: Layout): number {
  return Math.max(28, Math.min(layout.fullLen * 0.11, layout.stickW * 3.6))
}

function bodyBottom(layout: Layout): number {
  return layout.stickBottom - bambooHeight(layout)
}

function tipY(progress: number, layout: Layout): number {
  const start = layout.stickTop
  const end = bodyBottom(layout)
  const t = Math.min(1, Math.max(0, progress))
  return start + (end - start) * t
}

export function updateWorld(
  world: IncenseWorld,
  dt: number,
  progress: number,
  opts: {
    lit: boolean
    complete: boolean
    reducedMotion: boolean
  },
) {
  if (world.width < 40 || world.height < 80) return
  const step = Math.min(dt, 0.033)
  world.time += step

  const layout = layoutOf(world.width, world.height)
  const tip = tipY(progress, layout)
  const burning = opts.lit && !opts.complete && progress < 1

  const smokeRate = opts.reducedMotion ? 5 : burning ? 14 : opts.complete ? 1.2 : 0
  world.spawnAcc += step * smokeRate
  while (world.spawnAcc >= 1 && world.smoke.length < 90) {
    world.spawnAcc -= 1
    world.smoke.push({
      x: layout.cx + (Math.random() - 0.5) * 8,
      y: tip - 6,
      vx: (Math.random() - 0.5) * 8,
      vy: 16 + Math.random() * 20,
      life: 0,
      maxLife: 2.4 + Math.random() * 2.2,
      size: 7 + Math.random() * 10,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.7 + Math.random() * 1.1,
    })
  }

  const ashRate = opts.reducedMotion ? 4 : burning ? 11 : 0
  world.ashAcc += step * ashRate
  while (world.ashAcc >= 1 && world.ash.length < 70) {
    world.ashAcc -= 1
    const glowing = Math.random() < 0.28
    world.ash.push({
      x: layout.cx + (Math.random() - 0.5) * (layout.stickW + 4),
      y: tip + 2 + Math.random() * 6,
      vy: 10 + Math.random() * 16,
      vx: (Math.random() - 0.5) * 16,
      size: glowing ? 1.6 + Math.random() * 1.4 : 2.2 + Math.random() * 3.2,
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 5,
      life: 0,
      maxLife: 2.2 + Math.random() * 1.8,
      glow: glowing ? 0.7 + Math.random() * 0.3 : 0,
      flutter: Math.random() * Math.PI * 2,
    })
  }

  world.sparkAcc += step * (burning && !opts.reducedMotion ? 7 : 0)
  while (world.sparkAcc >= 1 && world.sparks.length < 24) {
    world.sparkAcc -= 1
    const up = Math.random() < 0.35
    world.sparks.push({
      x: layout.cx + (Math.random() - 0.5) * 6,
      y: tip - 2,
      vx: (Math.random() - 0.5) * 28,
      vy: up ? -(30 + Math.random() * 40) : 8 + Math.random() * 18,
      life: 0,
      maxLife: 0.28 + Math.random() * 0.4,
      size: 1.1 + Math.random() * 1.6,
    })
  }

  const stillSmoke: Smoke[] = []
  for (const p of world.smoke) {
    p.life += step
    p.wobble += p.wobbleSpeed * step
    p.x += (p.vx + Math.sin(p.wobble) * 14) * step
    p.y -= p.vy * step
    p.size += 7 * step
    p.vx *= 0.995
    if (p.life < p.maxLife && p.y > -40) stillSmoke.push(p)
  }
  world.smoke = stillSmoke

  const stillAsh: AshFlake[] = []
  for (const p of world.ash) {
    p.life += step
    p.flutter += 7 * step
    p.vy += 55 * step
    p.x += (p.vx + Math.sin(p.flutter) * 18) * step
    p.y += p.vy * step
    p.vx *= 0.98
    p.rot += p.rotSpeed * step
    p.glow *= 0.985
    if (p.y < world.height + 20 && p.life < p.maxLife) stillAsh.push(p)
  }
  world.ash = stillAsh

  const stillSparks: Spark[] = []
  for (const p of world.sparks) {
    p.life += step
    p.vy += 80 * step
    p.x += p.vx * step
    p.y += p.vy * step
    p.vx *= 0.96
    if (p.life < p.maxLife) stillSparks.push(p)
  }
  world.sparks = stillSparks
}

function hash(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function drawBackground(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const g = ctx.createLinearGradient(0, 0, 0, height)
  g.addColorStop(0, '#fffaf1')
  g.addColorStop(0.55, '#f7ecd8')
  g.addColorStop(1, '#f0dcc0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgba(90, 60, 40, 0.045)'
  for (let i = 0; i < 180; i++) {
    const x = hash(i + 2.1) * width
    const y = hash(i + 7.7) * height
    ctx.fillRect(x, y, 1.4, 1.4)
  }
}

function inkStroke(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = '#3b2a1c'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

function wobblyCapsule(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  bottom: number,
  radius: number,
  seed: number,
) {
  const steps = Math.max(10, Math.floor((bottom - top) / 14))
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const y = top + radius + (bottom - top - radius * 2) * t
    const w = radius + (hash(seed + i) - 0.5) * 1.4
    const x = cx - w
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.arc(cx, bottom - radius, radius, Math.PI, 0, true)
  for (let i = steps; i >= 0; i--) {
    const t = i / steps
    const y = top + radius + (bottom - top - radius * 2) * t
    const w = radius + (hash(seed + i + 40) - 0.5) * 1.4
    ctx.lineTo(cx + w, y)
  }
  ctx.arc(cx, top + radius, radius, 0, Math.PI, true)
  ctx.closePath()
}

function drawStick(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  progress: number,
  lit: boolean,
  complete: boolean,
) {
  const { cx, stickBottom, stickW } = layout
  const stub = complete || progress >= 0.995
  const bambooH = bambooHeight(layout)
  const greenTop = bodyBottom(layout)
  const tip = stub ? greenTop : tipY(progress, layout)
  const r = stickW / 2

  ctx.save()
  wobblyCapsule(ctx, cx, tip, stickBottom, r, 3.2)
  ctx.fillStyle = 'rgba(80, 50, 30, 0.08)'
  ctx.fill()

  if (!stub && greenTop - tip > 10) {
    wobblyCapsule(ctx, cx, tip, greenTop + r * 0.6, r, 3.2)
    ctx.fillStyle = '#e2b57a'
    ctx.fill()
    inkStroke(ctx)
    ctx.lineWidth = 2.2
    ctx.stroke()

    ctx.save()
    wobblyCapsule(ctx, cx, tip, greenTop + r * 0.6, r, 3.2)
    ctx.clip()
    ctx.strokeStyle = 'rgba(90, 55, 30, 0.28)'
    ctx.lineWidth = 1
    for (let i = 0; i < 18; i++) {
      const x = cx - r * 0.55 + i * 1.15
      ctx.beginPath()
      ctx.moveTo(x + 0.6, tip + 8)
      ctx.lineTo(x - 0.4, greenTop)
      ctx.stroke()
    }
    ctx.restore()
  }

  wobblyCapsule(ctx, cx, greenTop, stickBottom, r, 8.1)
  ctx.fillStyle = '#c5d07a'
  ctx.fill()
  inkStroke(ctx)
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(cx, greenTop + bambooH * 0.42, r * 0.95, r * 0.28, 0, 0, Math.PI * 2)
  ctx.lineWidth = 1.4
  ctx.stroke()

  if (lit && !stub) {
    const charH = Math.min(20, (greenTop - tip) * 0.14)
    wobblyCapsule(ctx, cx, tip, tip + charH + 10, r + 0.3, 11)
    ctx.fillStyle = '#4a4540'
    ctx.fill()
    ctx.strokeStyle = '#2b241c'
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
  ctx.restore()
}

function flamePath(ctx: CanvasRenderingContext2D, h: number, w: number) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-w * 0.7, -h * 0.28, -w * 0.55, -h * 0.62, 0, -h)
  ctx.bezierCurveTo(w * 0.5, -h * 0.58, w * 0.72, -h * 0.24, 0, 0)
  ctx.closePath()
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  progress: number,
  time: number,
  lit: boolean,
  complete: boolean,
) {
  if (!lit || complete || progress >= 0.995) return
  const { cx, stickW } = layout
  const tip = tipY(progress, layout)
  const flicker = Math.sin(time * 17) * 0.14 + Math.sin(time * 29) * 0.08
  const lean = Math.sin(time * 11.5) * 0.18 + Math.sin(time * 7.2) * 0.08
  const pulse = 0.86 + flicker

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const wash = ctx.createRadialGradient(cx, tip, 2, cx, tip, 70 * pulse)
  wash.addColorStop(0, `rgba(255, 210, 120, ${0.42 * pulse})`)
  wash.addColorStop(0.35, `rgba(255, 120, 40, ${0.2 * pulse})`)
  wash.addColorStop(1, 'rgba(255, 90, 20, 0)')
  ctx.fillStyle = wash
  ctx.beginPath()
  ctx.arc(cx, tip, 70 * pulse, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(cx + lean * 3, tip + 1)
  ctx.rotate(lean * 0.25)

  const h = stickW * 3.8 * (1 + flicker)
  const w = stickW * 1.35 * (1 + Math.sin(time * 21) * 0.12)

  ctx.fillStyle = `rgba(255, 92, 28, ${0.55 + flicker})`
  flamePath(ctx, h, w)
  ctx.fill()
  ctx.fillStyle = `rgba(255, 176, 48, ${0.7 + flicker * 0.2})`
  flamePath(ctx, h * 0.72, w * 0.62)
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 248, 210, 0.85)'
  flamePath(ctx, h * 0.4, w * 0.32)
  ctx.fill()
  ctx.restore()
}

function drawEmber(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  progress: number,
  time: number,
  lit: boolean,
  complete: boolean,
) {
  if (!lit || complete || progress >= 0.995) return
  const { cx, stickW } = layout
  const tip = tipY(progress, layout)
  const pulse = 0.82 + Math.sin(time * 8.4) * 0.18

  ctx.save()
  ctx.beginPath()
  ctx.ellipse(cx, tip + 1.5, stickW * 0.62, stickW * 0.34, 0, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(255, 90, 20, ${0.85 * pulse})`
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, tip, stickW * 0.42 * pulse, 0, Math.PI * 2)
  ctx.fillStyle = '#fff4c8'
  ctx.fill()
  ctx.restore()
}

function drawSmoke(ctx: CanvasRenderingContext2D, world: IncenseWorld) {
  ctx.save()
  for (const p of world.smoke) {
    const t = p.life / p.maxLife
    const alpha = (1 - t) * (1 - t) * 0.28
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size)
    g.addColorStop(0, `rgba(255, 248, 242, ${alpha})`)
    g.addColorStop(1, 'rgba(255, 220, 200, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, p.size * 0.72, p.size, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawAsh(ctx: CanvasRenderingContext2D, world: IncenseWorld) {
  for (const p of world.ash) {
    const fade = Math.max(0, 1 - p.life / p.maxLife)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.globalAlpha = 0.45 + fade * 0.5
    if (p.glow > 0.15) {
      ctx.fillStyle = `rgba(255, ${Math.round(90 + p.glow * 80)}, 40, ${0.65 + p.glow * 0.3})`
    } else {
      const g = Math.round(72 + (1 - fade) * 40)
      ctx.fillStyle = `rgb(${g} ${g - 8} ${g - 14})`
    }
    ctx.beginPath()
    ctx.moveTo(0, -p.size)
    ctx.lineTo(p.size * 0.7, p.size * 0.4)
    ctx.lineTo(-p.size * 0.55, p.size * 0.5)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

function drawSparks(ctx: CanvasRenderingContext2D, world: IncenseWorld) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const p of world.sparks) {
    const t = 1 - p.life / p.maxLife
    ctx.globalAlpha = t
    ctx.fillStyle = '#ffe7a0'
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  world: IncenseWorld,
  progress: number,
  opts: { lit: boolean; complete: boolean },
) {
  const { width, height } = world
  const layout = layoutOf(width, height)
  drawBackground(ctx, width, height)

  if (opts.lit && !opts.complete) {
    const tip = tipY(progress, layout)
    const wash = ctx.createRadialGradient(layout.cx, tip, 0, layout.cx, tip, height * 0.28)
    wash.addColorStop(0, 'rgba(255, 140, 50, 0.2)')
    wash.addColorStop(1, 'rgba(255, 140, 50, 0)')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, width, height)
  }

  drawSmoke(ctx, world)
  drawStick(ctx, layout, progress, opts.lit, opts.complete)
  drawAsh(ctx, world)
  drawFlame(ctx, layout, progress, world.time, opts.lit, opts.complete)
  drawEmber(ctx, layout, progress, world.time, opts.lit, opts.complete)
  drawSparks(ctx, world)
}
