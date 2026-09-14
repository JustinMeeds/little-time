import { useEffect, useRef } from 'react'
import { HoldButton } from './HoldButton'

interface Props {
  paused: boolean
  onPause: () => void
  onResume: () => void
  onRestart: () => void
  onEnd: () => void
  onClose: () => void
}

const AUTO_HIDE_MS = 6000

/** Small sheet of adult controls. Hides itself after a few idle seconds while running. */
export function ParentControls({ paused, onPause, onResume, onRestart, onEnd, onClose }: Props) {
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (paused) return
    const id = window.setTimeout(onClose, AUTO_HIDE_MS)
    return () => window.clearTimeout(id)
  }, [paused, onClose])

  useEffect(() => {
    const first = sheet.current?.querySelector<HTMLElement>('button')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={sheet}
        className="sheet controls"
        role="dialog"
        aria-label="Timer controls"
        onClick={(e) => e.stopPropagation()}
      >
        {paused ? (
          <button type="button" className="button-primary" onClick={onResume}>
            Resume
          </button>
        ) : (
          <button type="button" className="button-primary" onClick={onPause}>
            Pause
          </button>
        )}
        <div className="controls-row">
          <HoldButton onConfirm={onRestart}>Restart</HoldButton>
          <HoldButton onConfirm={onEnd}>End timer</HoldButton>
        </div>
        <p className="sheet-note">Hold to restart or end</p>
      </div>
    </div>
  )
}
