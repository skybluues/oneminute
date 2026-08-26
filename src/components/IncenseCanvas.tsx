import { useEffect, useRef } from 'react'
import {
  createWorld,
  drawWorld,
  resizeWorld,
  updateWorld,
  type IncenseWorld,
} from '../lib/incense.ts'

type IncenseCanvasProps = {
  getProgress: () => number
  complete: boolean
  lit: boolean
}

export function IncenseCanvas({ getProgress, complete, lit }: IncenseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<IncenseWorld | null>(null)
  const getProgressRef = useRef(getProgress)
  const completeRef = useRef(complete)
  const litRef = useRef(lit)

  getProgressRef.current = getProgress
  completeRef.current = complete
  litRef.current = lit

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = performance.now()
    let disposed = false

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, rect.width)
      const height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (width < 40 || height < 80) return
      if (!worldRef.current) {
        worldRef.current = createWorld(width, height)
      } else {
        resizeWorld(worldRef.current, width, height)
      }
    }

    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(canvas)

    const tick = (now: number) => {
      if (disposed) return
      const world = worldRef.current
      if (world) {
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        updateWorld(world, dt, getProgressRef.current(), {
          lit: litRef.current,
          complete: completeRef.current,
          reducedMotion,
        })
        drawWorld(ctx, world, getProgressRef.current(), {
          lit: litRef.current,
          complete: completeRef.current,
        })
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" />
}
