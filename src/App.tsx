import { useEffect, useState } from 'react'
import { SetupScreen } from './screens/SetupScreen.tsx'
import { TimerScreen } from './screens/TimerScreen.tsx'
import { useStickRoom } from './hooks/useStickRoom.ts'
import { syncClock } from './lib/clock.ts'

function TitleOnly() {
  return (
    <div className="stage">
      <header className="title">
        <h1>Incense</h1>
      </header>
    </div>
  )
}

function App() {
  const room = useStickRoom()
  const [clockReady, setClockReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void syncClock().finally(() => {
      if (!cancelled) setClockReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!room.joined || (room.state.startedAt && !clockReady)) {
    return <TitleOnly />
  }

  if (room.state.startedAt) {
    return (
      <TimerScreen
        durationMs={room.state.minutes * 60 * 1000}
        startedAt={room.state.startedAt}
        shareUrl={room.shareUrl}
        canReset={room.isHost}
        onBack={room.reset}
      />
    )
  }

  return (
    <SetupScreen
      minutes={room.state.minutes}
      role={room.isHost ? 'host' : 'guest'}
      status={room.status}
      shareUrl={room.shareUrl}
      onMinutesChange={room.setMinutes}
      onStart={room.start}
    />
  )
}

export default App
