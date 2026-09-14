import { useState } from 'react'
import { getActivity } from '../activities'
import { formatDuration } from '../timer/engine'
import type { TimerConfig } from '../types'
import { ThenLabel } from './ThenLabel'
import { Visualizer } from './visualizers/Visualizer'

interface Props {
  config: TimerConfig
  onStart: () => void
  onBack: () => void
}

/** The handoff: parent has configured, child taps the big shape to begin. */
export function ReadyScreen({ config, onStart, onBack }: Props) {
  const [pressed, setPressed] = useState(false)
  const activity = getActivity(config.activity)

  return (
    <main className="screen stage ready">
      <button type="button" className="button-quiet stage-back" onClick={onBack}>
        Back
      </button>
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
