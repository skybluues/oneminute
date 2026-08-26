import { useCallback, useEffect, useRef, useState } from 'react'
import { syncClock, syncedNow } from '../lib/clock.ts'
import {
  DEFAULT_ROOM_STATE,
  ensureRoom,
  roomShareUrl,
  type RoomState,
} from '../lib/room.ts'
import { connectStickRoom, type RoomStatus } from '../lib/sync.ts'

export function useStickRoom() {
  const [{ roomId, isHost, isNew, hostToken }] = useState(() => ensureRoom())
  const [state, setState] = useState<RoomState>(DEFAULT_ROOM_STATE)
  const [status, setStatus] = useState<RoomStatus>('connecting')
  const [joined, setJoined] = useState(isHost)

  const stateRef = useRef(state)
  const publishRef = useRef<(next: RoomState) => void>(() => undefined)
  const debounceRef = useRef<number>(0)

  stateRef.current = state

  useEffect(() => {
    const connection = connectStickRoom({
      roomId,
      hostToken,
      onState: (next) => {
        setJoined(true)
        setState(next)
      },
      onStatus: setStatus,
    })

    publishRef.current = connection.publish
    if (isNew && hostToken) connection.publish(stateRef.current)

    return () => {
      connection.dispose()
    }
  }, [roomId, isNew, hostToken])

  const publishNow = useCallback((next: RoomState) => {
    setState(next)
    stateRef.current = next
    publishRef.current(next)
  }, [])

  const setMinutes = useCallback(
    (minutes: number) => {
      if (!isHost) return
      const next = { ...stateRef.current, minutes }
      setState(next)
      stateRef.current = next
      window.clearTimeout(debounceRef.current)
      debounceRef.current = window.setTimeout(() => {
        publishRef.current(next)
      }, 160)
    },
    [isHost],
  )

  useEffect(() => {
    return () => window.clearTimeout(debounceRef.current)
  }, [])

  useEffect(() => {
    if (isHost || joined) return
    if (status === 'error') {
      setJoined(true)
      return
    }
    const timer = window.setTimeout(() => setJoined(true), 6000)
    return () => window.clearTimeout(timer)
  }, [isHost, joined, status])

  const start = useCallback(() => {
    if (!isHost || stateRef.current.startedAt) return
    void syncClock().then(() => {
      publishNow({
        minutes: stateRef.current.minutes,
        startedAt: syncedNow(),
      })
    })
  }, [isHost, publishNow])

  const reset = useCallback(() => {
    if (!isHost) return
    publishNow({
      minutes: stateRef.current.minutes,
      startedAt: null,
    })
  }, [isHost, publishNow])

  return {
    roomId,
    isHost,
    state,
    status,
    joined,
    shareUrl: roomShareUrl(roomId),
    setMinutes,
    start,
    reset,
  }
}
