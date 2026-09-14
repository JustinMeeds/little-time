import { Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { playChime, unlockAudio } from '../audio/chime'
import { VISUALIZERS, type Settings } from '../types'
import { VISUALIZER_LABELS } from './visualizers/describe'

interface Props {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
}

export function SettingsSheet({ settings, onChange, onClose }: Props) {
  const sheet = useRef<HTMLDivElement>(null)
  const [chimeUnavailable, setChimeUnavailable] = useState(false)

  // The same sound the timer plays, on demand. Deliberately ignores the
  // Completion sound toggle: the adult asked to hear it.
  const previewChime = () => {
    unlockAudio()
    setChimeUnavailable(!playChime())
  }

  useEffect(() => {
    sheet.current?.querySelector<HTMLElement>('button, input')?.focus()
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
        className="sheet settings"
        role="dialog"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="settings-title" className="sheet-title">
          Parent settings
        </h2>

        <fieldset className="settings-group">
          <legend className="field-label">Default visualizer</legend>
          <div className="chips">
            {VISUALIZERS.map((id) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={settings.defaultVisualizer === id}
                onClick={() => onChange({ defaultVisualizer: id })}
              >
                {VISUALIZER_LABELS[id]}
              </button>
            ))}
          </div>
        </fieldset>

        <Toggle
          label="Show numerical countdown"
          checked={settings.showCountdown}
          onChange={(v) => onChange({ showCountdown: v })}
        />
        <Toggle
          label="Completion sound"
          checked={settings.completionSound}
          onChange={(v) => onChange({ completionSound: v })}
        />
        <div className="settings-action">
          <button type="button" className="chip chip-icon" onClick={previewChime}>
            <Volume2 aria-hidden="true" size={20} strokeWidth={1.75} />
            Preview chime
          </button>
          {chimeUnavailable && <span className="hint">Sound isn't available here</span>}
        </div>
        <Toggle
          label="Keep screen awake while timing"
          checked={settings.keepAwake}
          onChange={(v) => onChange({ keepAwake: v })}
        />

        <button type="button" className="button-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
    </label>
  )
}
