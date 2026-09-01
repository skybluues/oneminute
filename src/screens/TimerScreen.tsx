import { AdBanner } from '../components/AdBanner.tsx'
import { IncenseCanvas } from '../components/IncenseCanvas.tsx'
import { ShareButton } from '../components/ShareButton.tsx'
import { SiteFooter } from '../components/SiteFooter.tsx'
import { useTimer } from '../hooks/useTimer.ts'

type TimerScreenProps = {
  durationMs: number
  startedAt: number
  shareUrl: string
  canReset: boolean
  onBack: () => void
}

export function TimerScreen({
  durationMs,
  startedAt,
  shareUrl,
  canReset,
  onBack,
}: TimerScreenProps) {
  const { complete, getProgress } = useTimer(durationMs, startedAt)

  return (
    <div className="stage">
      <IncenseCanvas
        getProgress={getProgress}
        complete={complete}
        lit={!complete}
      />

      <header className="title">
        <h1>Incense</h1>
      </header>

      <ShareButton url={shareUrl} />

      {complete ? (
        <div className="done-footer">
          {canReset ? (
            <button type="button" className="btn-ink done-reset" onClick={onBack}>
              Light another
            </button>
          ) : null}
          <AdBanner />
          <SiteFooter />
        </div>
      ) : null}
    </div>
  )
}
