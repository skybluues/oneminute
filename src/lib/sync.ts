import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { parseRoomState, type RoomState } from './room.ts'

export type RoomStatus = 'connecting' | 'live' | 'error'

type ConnectOptions = {
  roomId: string
  hostToken: string | null
  onState: (state: RoomState) => void
  onStatus: (status: RoomStatus) => void
}

type RoomConnection = {
  publish: (state: RoomState) => void
  dispose: () => void
}

type RoomRow = {
  minutes?: unknown
  started_at?: unknown
}

let client: SupabaseClient | null = null

function getClient(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !key) return null
  client ??= createClient(url, key)
  return client
}

function rowToState(row: RoomRow): RoomState | null {
  return parseRoomState({
    minutes: row.minutes,
    startedAt: row.started_at ?? null,
  })
}

export function connectStickRoom({
  roomId,
  hostToken,
  onState,
  onStatus,
}: ConnectOptions): RoomConnection {
  const supabase = getClient()
  if (!supabase) {
    queueMicrotask(() => onStatus('error'))
    return {
      publish() {},
      dispose() {},
    }
  }

  let disposed = false
  let latest: RoomState | null = null
  let sending = false
  let queued: RoomState | null = null
  let channel: RealtimeChannel | null = null

  const applyRow = (row: RoomRow | null | undefined) => {
    if (!row) return
    const parsed = rowToState(row)
    if (parsed) onState(parsed)
  }

  const pull = async () => {
    const { data, error } = await supabase
      .from('rooms')
      .select('minutes, started_at')
      .eq('id', roomId)
      .maybeSingle()
    if (disposed) return
    if (error) {
      onStatus('error')
      return
    }
    onStatus('live')
    if (data && (!hostToken || !latest)) applyRow(data as RoomRow)
  }

  const send = async (state: RoomState) => {
    if (!hostToken || disposed) return
    latest = state
    if (sending) {
      queued = state
      return
    }
    sending = true
    try {
      let retries = 0
      while (!disposed) {
        const next = queued ?? latest
        queued = null
        if (!next) break
        const { error } = await supabase.rpc('publish_room', {
          p_id: roomId,
          p_token: hostToken,
          p_minutes: next.minutes,
          p_started_at: next.startedAt == null ? null : Math.round(next.startedAt),
        })
        if (disposed) return
        if (error) {
          const duplicate = /duplicate key/i.test(error.message)
          if (duplicate && retries < 2) {
            retries += 1
            queued = latest
            continue
          }
          if (!duplicate) {
            console.error('publish_room failed', error.message)
            onStatus('error')
          } else {
            onStatus('live')
          }
        } else {
          onStatus('live')
          retries = 0
        }
        if (!queued) break
      }
    } finally {
      sending = false
    }
  }

  onStatus('connecting')
  void pull()

  const poll = window.setInterval(() => {
    if (!disposed) void pull()
  }, 1000)

  channel = supabase
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
      (payload) => {
        if (disposed) return
        applyRow(payload.new as RoomRow)
      },
    )
    .subscribe((status) => {
      if (disposed) return
      if (status === 'SUBSCRIBED') onStatus('live')
    })

  return {
    publish(state) {
      void send(state)
    },
    dispose() {
      disposed = true
      window.clearInterval(poll)
      if (channel) {
        void supabase.removeChannel(channel)
      }
    },
  }
}
