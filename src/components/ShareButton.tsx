import { useState } from 'react'

type ShareButtonProps = {
  url: string
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.left = '-9999px'
    document.body.appendChild(field)
    field.select()
    const ok = document.execCommand('copy')
    field.remove()
    return ok
  }
}

export function ShareButton({ url }: ShareButtonProps) {
  const [hint, setHint] = useState('')

  return (
    <div className="share-wrap">
      <button
        type="button"
        className="share-btn"
        onClick={async () => {
          try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
              await navigator.share({
                title: 'Incense',
                text: 'Watch this incense burn with me',
                url,
              })
              return
            }
          } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return
          }

          const ok = await copyText(url)
          const local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
          setHint(
            ok
              ? local
                ? 'Copied. localhost will not work on other devices — use the Network URL'
                : 'Link copied'
              : 'Copy failed. Copy the URL from the address bar',
          )
          window.setTimeout(() => setHint(''), local ? 4500 : 2200)
        }}
      >
        Share
      </button>
      {hint ? <p className="share-hint">{hint}</p> : null}
    </div>
  )
}
