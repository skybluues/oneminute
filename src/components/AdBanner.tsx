import { useEffect, useRef } from 'react'
import { getAdConfig, loadAdSense } from '../lib/ads.ts'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

export function AdBanner() {
  const { client, slot, enabled } = getAdConfig()
  const pushedRef = useRef(false)

  useEffect(() => {
    if (!enabled || pushedRef.current) return
    pushedRef.current = true
    loadAdSense(client)
    try {
      window.adsbygoogle = window.adsbygoogle ?? []
      window.adsbygoogle.push({})
    } catch {
      // AdSense unavailable
    }
  }, [enabled, client])

  return (
    <aside className="ad-banner" aria-label="Advertisement">
      {enabled ? (
        <ins
          className="adsbygoogle ad-frame"
          style={{ display: 'block' }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="ad-frame ad-placeholder">Ad</div>
      )}
    </aside>
  )
}
