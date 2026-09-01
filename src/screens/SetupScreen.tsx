import { AdBanner } from '../components/AdBanner.tsx'
import { IncenseCanvas } from '../components/IncenseCanvas.tsx'
import { ShareButton } from '../components/ShareButton.tsx'
import { SiteFooter } from '../components/SiteFooter.tsx'
import type { RoomStatus } from '../lib/sync.ts'

type SetupScreenProps = {
  minutes: number
  role: 'host' | 'guest'
  status: RoomStatus
  shareUrl: string
  onMinutesChange: (minutes: number) => void
  onStart: () => void
}

function guestHint(status: RoomStatus) {
  if (status === 'error') return "Can't connect"
  if (status === 'connecting') return 'Joining…'
  return 'Waiting to light'
}

export function SetupScreen({
  minutes,
  role,
  status,
  shareUrl,
  onMinutesChange,
  onStart,
}: SetupScreenProps) {
  const isHost = role === 'host'

  return (
    <div className="stage">
      <IncenseCanvas getProgress={() => 0} complete={false} lit={false} />

      <header className="title">
        <h1>Incense</h1>
      </header>

      {isHost ? <ShareButton url={shareUrl} /> : null}

      <form
        className="setup-panel"
        onSubmit={(event) => {
          event.preventDefault()
          if (isHost) onStart()
        }}
      >
        <p className="minutes-label">
          <span>{minutes}</span> min
        </p>
        {isHost ? (
          <>
            <input
              className="slider"
              type="range"
              min={1}
              max={60}
              value={minutes}
              aria-label="Duration in minutes"
              onChange={(event) => onMinutesChange(Number(event.target.value))}
            />
            <button type="submit" className="btn-ink">
              Start
            </button>
          </>
        ) : (
          <p className="wait-label">{guestHint(status)}</p>
        )}
        <AdBanner />
        <SiteFooter />
      </form>
    </div>
  )
}
