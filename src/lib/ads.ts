export type AdConfig = {
  client: string
  slot: string
  enabled: boolean
}

export function getAdConfig(): AdConfig {
  const client = import.meta.env.VITE_ADSENSE_CLIENT?.trim() ?? ''
  const slot = import.meta.env.VITE_ADSENSE_SLOT?.trim() ?? ''
  return {
    client,
    slot,
    enabled: client.startsWith('ca-pub-') && slot.length > 0,
  }
}

let scriptLoaded = false

export function loadAdSense(client: string) {
  if (scriptLoaded) return
  scriptLoaded = true
  const script = document.createElement('script')
  script.async = true
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  script.crossOrigin = 'anonymous'
  document.head.appendChild(script)
}
