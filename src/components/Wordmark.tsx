import { useLongPress } from '../hooks/useLongPress'

interface Props {
  onLongPress: () => void
  showHint: boolean
}

/** The title doubles as the adult-only door into Parent Settings. */
export function Wordmark({ onLongPress, showHint }: Props) {
  const { holding, props } = useLongPress(onLongPress, { durationMs: 1000 })
  return (
    <div className="wordmark-wrap">
      <h1 className="wordmark">
        <button
          type="button"
          className={`wordmark-button${holding ? ' is-holding' : ''}`}
          aria-label="Little Time. Hold to open parent settings"
          {...props}
        >
          Little Time
        </button>
      </h1>
      {showHint && <p className="hint">Hold the name for parent settings</p>}
    </div>
  )
}
