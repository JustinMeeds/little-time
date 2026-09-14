import { getActivity } from '../activities'
import type { TimerConfig } from '../types'
import { ThenLabel } from './ThenLabel'
import { Visualizer } from './visualizers/Visualizer'

interface Props {
  config: TimerConfig
  onAgain: () => void
  onNewTimer: () => void
}

/**
 * All done. Calm, and now the next activity is the point. "Again" re-arms
 * the same timer (back to Ready, full, waiting for the child's tap);
 * "New timer" returns the adult to Setup.
 */
export function CompleteScreen({ config, onAgain, onNewTimer }: Props) {
  const activity = getActivity(config.activity)
  return (
    <main className="screen stage complete">
      <div className="stage-visual">
        <div className="visual-static" role="img" aria-label="No time left">
          <Visualizer id={config.visualizer} progress={0} />
        </div>
      </div>
      <div className="stage-aside">
        <p className="stage-status" role="status">
          All done
        </p>
        {activity && <ThenLabel activity={activity} prefix="Next" size="headline" />}
        <div className="complete-actions">
          <button type="button" className="button-primary complete-again" onClick={onAgain}>
            Again
          </button>
          <button type="button" className="button-quiet" onClick={onNewTimer}>
            New timer
          </button>
        </div>
      </div>
    </main>
  )
}
