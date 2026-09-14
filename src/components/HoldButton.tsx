import type { CSSProperties, ReactNode } from 'react'
import { useLongPress } from '../hooks/useLongPress'

interface Props {
  onConfirm: () => void
  children: ReactNode
  durationMs?: number
  className?: string
  /** A plain tap, released before the hold completes. */
  onShortPress?: () => void
}

/**
 * A button that only fires after being held. Used for the destructive
 * parent actions and for leaving Ready, so a stray toddler tap can't trigger them.
 */
export function HoldButton({ onConfirm, children, durationMs = 900, className = '', onShortPress }: Props) {
  const { holding, props } = useLongPress(onConfirm, { durationMs, onShortPress })
  return (
    <button
      type="button"
      className={`hold-button ${className}${holding ? ' is-holding' : ''}`}
      style={{ '--hold-ms': `${durationMs}ms` } as CSSProperties}
      aria-description="Press and hold"
      {...props}
    >
      <span className="hold-button-fill" aria-hidden="true" />
      <span className="hold-button-label">{children}</span>
    </button>
  )
}
