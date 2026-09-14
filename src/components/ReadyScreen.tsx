import { useCallback, useEffect, useRef, useState } from 'react'
import { getActivity } from '../activities'
import { formatDuration } from '../timer/engine'
import type { TimerConfig } from '../types'
import { HoldButton } from './HoldButton'
import { ThenLabel } from './ThenLabel'
import { Visualizer } from './visualizers/Visualizer'

interface Props {
  config: TimerConfig
  onStart: () => void
  onBack: () => void
}

const BACK_HINT_MS = 1800

/** The handoff: parent has configured, child taps the big shape to begin. */
export function ReadyScreen({ config, onStart, onBack }: Props) {
  const [pressed, setPressed] = useState(false)
  const [backHint, setBackHint] = useState(false)
  const hintTimer = useRef<number | null>(null)
  const activity = getActivity(config.activity)

  // A plain tap on Back does nothing; briefly tell the adult how it works.
  const showBackHint = useCallback(() => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    setBackHint(true)
    hintTimer.current = window.setTimeout(() => setBackHint(false), BACK_HINT_MS)
  }, [])
  useEffect(
    () => () => {
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
    },
    [],
  )

  return (
    <main className="screen stage ready">
      <div className="stage-back-area">
        <HoldButton className="stage-back" onConfirm={onBack} onShortPress={showBackHint}>
          Back
        </HoldButton>
        {backHint && <span className="hint stage-back-hint">Hold to go back</span>}
      </div>
      <div className="stage-visual">
        <button
          type="button"
          className={`visual-tap${pressed ? ' is-pressed' : ''}`}
          aria-label={`Start the ${formatDuration(config.durationMs)} timer`}
          onPointerDown={() => setPressed(true)}
          onPointerUp={() => setPressed(false)}
          onPointerCancel={() => setPressed(false)}
          onPointerLeave={() => setPressed(false)}
          onClick={onStart}
        >
          <Visualizer id={config.visualizer} progress={1} />
        </button>
      </div>
      <div className="stage-aside">
        <p className="stage-duration">{formatDuration(config.durationMs)}</p>
        <p className="stage-instruction">Tap to begin</p>
        {activity && <ThenLabel activity={activity} />}
      </div>
    </main>
  )
}
