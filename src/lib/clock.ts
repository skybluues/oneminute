let offsetMs = 0
let syncing: Promise<number> | null = null

export function syncedNow() {
  return Math.round(Date.now() + offsetMs)
}

export function syncClock(): Promise<number> {
  if (!syncing) {
    syncing = measureOffset().then((offset) => {
      offsetMs = offset
      return offset
    })
  }
  return syncing
}

async function measureOffset(): Promise<number> {
  const attempts = [offsetFromOrigin, offsetFromTimeApi]
  for (const attempt of attempts) {
    try {
      const offset = await withTimeout(attempt(), 1800)
      if (offset != null && Number.isFinite(offset) && Math.abs(offset) < 86_400_000) {
        return offset
      }
    } catch {
      // try the next source
    }
  }
  return 0
}

async function offsetFromOrigin(): Promise<number | null> {
  const url = `${window.location.pathname}?_clock=${Date.now()}`
  try {
    const fromHead = await offsetFromDateHeader(url, 'HEAD')
    if (fromHead != null) return fromHead
  } catch {
    // some hosts reject HEAD; try GET
  }
  return offsetFromDateHeader(url, 'GET')
}

async function offsetFromDateHeader(url: string, method: 'HEAD' | 'GET'): Promise<number | null> {
  const t0 = Date.now()
  const p0 = performance.now()
  const res = await fetch(url, { method, cache: 'no-store' })
  const p1 = performance.now()
  const server = Date.parse(res.headers.get('Date') ?? '')
  if (!Number.isFinite(server)) return null
  return server - (t0 + (p1 - p0) / 2)
}

async function offsetFromTimeApi(): Promise<number | null> {
  const t0 = Date.now()
  const p0 = performance.now()
  const res = await fetch('https://timeapi.io/api/Time/current/zone?timeZone=UTC', {
    cache: 'no-store',
  })
  const p1 = performance.now()
  const data = (await res.json()) as { dateTime?: string; utcDateTime?: string }
  const server = Date.parse(data.dateTime ?? data.utcDateTime ?? '')
  if (!Number.isFinite(server)) return null
  return server - (t0 + (p1 - p0) / 2)
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (value) => {
        window.clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        window.clearTimeout(timer)
        reject(error)
      },
    )
  })
}
