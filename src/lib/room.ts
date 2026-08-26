export type RoomState = {
  minutes: number
  startedAt: number | null
}

const ROOM_PARAM = 'r'
const HOST_TOKEN_PREFIX = 'oneminute-token:'
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

export function parseRoomId(search = window.location.search): string | null {
  const raw = new URLSearchParams(search).get(ROOM_PARAM)
  if (!raw || !/^[a-z0-9]{8,16}$/.test(raw)) return null
  return raw
}

function randomChars(length: number) {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]!).join('')
}

function hostTokenKey(roomId: string) {
  return `${HOST_TOKEN_PREFIX}${roomId}`
}

export function roomShareUrl(roomId: string, origin = window.location.href): string {
  const url = new URL(origin)
  url.search = ''
  url.searchParams.set(ROOM_PARAM, roomId)
  url.hash = ''
  return url.toString()
}

function writeRoomUrl(roomId: string) {
  const url = new URL(roomShareUrl(roomId))
  window.history.replaceState({ roomId }, '', `${url.pathname}${url.search}`)
}

function getHostToken(roomId: string): string | null {
  return localStorage.getItem(hostTokenKey(roomId))
}

function saveHostToken(roomId: string, token: string) {
  localStorage.setItem(hostTokenKey(roomId), token)
}

export type StickRoom = {
  roomId: string
  isHost: boolean
  isNew: boolean
  hostToken: string | null
}

export function ensureRoom(): StickRoom {
  const existing = parseRoomId()
  if (existing) {
    const hostToken = getHostToken(existing)
    return {
      roomId: existing,
      isHost: Boolean(hostToken),
      isNew: false,
      hostToken,
    }
  }

  const roomId = randomChars(10)
  const hostToken = randomChars(24)
  saveHostToken(roomId, hostToken)
  writeRoomUrl(roomId)
  return { roomId, isHost: true, isNew: true, hostToken }
}

export function parseRoomState(raw: unknown): RoomState | null {
  if (raw == null || typeof raw !== 'object') return null
  const data = raw as { minutes?: unknown; startedAt?: unknown }
  const minutes = Number(data.minutes)
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60) return null

  if (data.startedAt == null) return { minutes, startedAt: null }

  const startedAt = Number(data.startedAt)
  if (!Number.isFinite(startedAt) || startedAt <= 0) return null
  return { minutes, startedAt }
}

export const DEFAULT_ROOM_STATE: RoomState = {
  minutes: 25,
  startedAt: null,
}
