import { useCallback, useMemo, useState } from 'react'
import { getActivity } from '../activities'
import { useLongPress } from '../hooks/useLongPress'
import { formatRemaining, type TimerState } from '../timer/engine'
import { useProgress } from '../timer/useProgress'
import type { TimerActions } from '../timer/useTimer'
import { ParentControls } from './ParentControls'
import { ThenLabel } from './ThenLabel'
import { describeProgress } from './visualizers/describe'
import { Visualizer } from './visualizers/Visualizer'

interface Props {
  state: Extract<TimerState, { phase: 'running' | 'paused' }>
  actions: TimerActions
  showCountdown: boolean
  showControlsHint: boolean
  onControlsRevealed: () => void
}

/** Running and Paused. The visual dominates; everything else whispers. */
export function TimerScreen({
  state,
  actions,
  showCountdown,
  showControlsHint,
  onControlsRevealed,
}: Props) {
  const paused = state.phase === 'paused'
  const { progress, remainingMs } = useProgress(state, actions.complete)
  // Pausing is an adult moment: the sheet stays up (and reopens after a reload) until they resume.
  const [controlsOpen, setControlsOpen] = useState(paused)
  const activity = getActivity(state.config.activity)

  const openControls = useCallback(() => {
    setControlsOpen(true)
    onControlsRevealed()
  }, [onControlsRevealed])
  const closeControls = useCallback(() => setControlsOpen(false), [])

  const grip = useLongPress(openControls, { durationMs: 800, disabled: controlsOpen })

  // Coarse description only changes a handful of times per timer.
  const description = useMemo(() => describeProgress(progress), [progress])
  const seconds = Math.ceil(remainingMs / 1000)
  const countdown = useMemo(() => formatRemaining(seconds * 1000), [seconds])

  return (
    <main className={`screen stage timer${paused ? ' is-paused' : ''}`}>
      <div className="stage-visual">
        <div
          className="visual-static"
          role="img"
          aria-label={`${paused ? 'Paused. ' : ''}${description}`}
        >
          <Visualizer id={state.config.visualizer} progress={progress} />
        </div>
      </div>

      <div className="stage-aside">
        {paused && <p className="stage-status">Paused</p>}
        {activity && <ThenLabel activity={activity} />}
      </div>

      {showCountdown && (
        <p className="countdown" aria-hidden="true">
          {countdown}
        </p>
      )}

      <div className="grip-area">
        {showControlsHint && !controlsOpen && <span className="hint">Hold for controls</span>}
        <button
          type="button"
          className={`grip${grip.holding ? ' is-holding' : ''}`}
          aria-label="Hold to show timer controls"
          {...grip.props}
        >
          <span className="grip-bar" aria-hidden="true" />
        </button>
      </div>

      {controlsOpen && (
        <ParentControls
          paused={paused}
          onPause={actions.pause}
          onResume={() => {
            actions.resume()
            closeControls()
          }}
          onRestart={actions.restart}
          onEnd={actions.end}
          onClose={closeControls}
        />
      )}
    </main>
  )
}
