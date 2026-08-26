import { useCallback, useEffect, useState } from 'react'
import { syncedNow } from '../lib/clock.ts'

export function useTimer(durationMs: number, startedAt: number) {
  const getElapsedMs = useCallback(() => {
    return Math.min(durationMs, Math.max(0, syncedNow() - startedAt))
  }, [durationMs, startedAt])

  const getProgress = useCallback(
    () => Math.min(1, getElapsedMs() / durationMs),
    [durationMs, getElapsedMs],
  )

  const [complete, setComplete] = useState(() => getElapsedMs() >= durationMs)

  useEffect(() => {
    if (getElapsedMs() >= durationMs) {
      setComplete(true)
      return
    }

    setComplete(false)
    let raf = 0
    const tick = () => {
      if (getElapsedMs() >= durationMs) {
        setComplete(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [durationMs, startedAt, getElapsedMs])

  return { complete, getProgress }
}
