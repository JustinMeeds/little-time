import { getActivity } from '../activities'
import type { TimerConfig } from '../types'
import { ThenLabel } from './ThenLabel'
import { Visualizer } from './visualizers/Visualizer'

interface Props {
  config: TimerConfig
  onNewTimer: () => void
}

/** All done. Calm, empty, and a quiet way for the adult to set up the next one. */
export function CompleteScreen({ config, onNewTimer }: Props) {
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
        {activity && <ThenLabel activity={activity} prefix="Next" />}
        <button type="button" className="button-quiet complete-action" onClick={onNewTimer}>
          New timer
        </button>
      </div>
    </main>
  )
}
