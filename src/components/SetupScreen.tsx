import { useState } from 'react'
import { ACTIVITIES } from '../activities'
import { MAX_MINUTES, MIN_MINUTES, PRESET_MINUTES, VISUALIZERS, type TimerConfig } from '../types'
import { VISUALIZER_LABELS } from './visualizers/describe'
import { Visualizer } from './visualizers/Visualizer'
import { Wordmark } from './Wordmark'

interface Props {
  config: TimerConfig
  onChange: (config: TimerConfig) => void
  onReady: () => void
  onOpenSettings: () => void
  showSettingsHint: boolean
}

const PRESET_SET = new Set<number>(PRESET_MINUTES)

export function SetupScreen({ config, onChange, onReady, onOpenSettings, showSettingsHint }: Props) {
  const minutes = Math.round(config.durationMs / 60000)
  const [customOpen, setCustomOpen] = useState(!PRESET_SET.has(minutes))
  const [customText, setCustomText] = useState(String(minutes))

  const setMinutes = (m: number) => onChange({ ...config, durationMs: m * 60000 })

  const commitCustom = (text: string) => {
    setCustomText(text)
    const n = Number.parseInt(text, 10)
    if (Number.isFinite(n) && n >= MIN_MINUTES && n <= MAX_MINUTES) setMinutes(n)
  }

  return (
    <main className="screen setup">
      <Wordmark onLongPress={onOpenSettings} showHint={showSettingsHint} />

      <section className="field" aria-labelledby="duration-label">
        <h2 id="duration-label" className="field-label">
          How long
        </h2>
        <div className="chips chips-duration" role="group" aria-labelledby="duration-label">
          {PRESET_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={!customOpen && minutes === m}
              onClick={() => {
                setCustomOpen(false)
                setMinutes(m)
              }}
            >
              {m} <span className="chip-unit">min</span>
            </button>
          ))}
          <button
            type="button"
            className="chip"
            aria-pressed={customOpen}
            onClick={() => {
              setCustomOpen(true)
              setCustomText(String(minutes))
            }}
          >
            Other
          </button>
        </div>
        {customOpen && (
          <div className="custom-duration">
            <label htmlFor="custom-minutes">Minutes</label>
            <input
              id="custom-minutes"
              type="number"
              inputMode="numeric"
              min={MIN_MINUTES}
              max={MAX_MINUTES}
              step={1}
              value={customText}
              onChange={(e) => commitCustom(e.target.value)}
              onBlur={() => setCustomText(String(minutes))}
              autoFocus
            />
            <span className="custom-range">
              {MIN_MINUTES}–{MAX_MINUTES}
            </span>
          </div>
        )}
      </section>

      <section className="field" aria-labelledby="viz-label">
        <h2 id="viz-label" className="field-label">
          Show it as
        </h2>
        <div className="viz-options" role="group" aria-labelledby="viz-label">
          {VISUALIZERS.map((id) => (
            <button
              key={id}
              type="button"
              className="viz-option"
              aria-pressed={config.visualizer === id}
              aria-label={VISUALIZER_LABELS[id]}
              onClick={() => onChange({ ...config, visualizer: id })}
            >
              <span className="viz-option-preview">
                <Visualizer id={id} progress={0.72} />
              </span>
              <span className="viz-option-label">{VISUALIZER_LABELS[id]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="field" aria-labelledby="then-label">
        <h2 id="then-label" className="field-label">
          Then
        </h2>
        <div className="chips" role="group" aria-labelledby="then-label">
          <button
            type="button"
            className="chip"
            aria-pressed={config.activity === null}
            onClick={() => onChange({ ...config, activity: null })}
          >
            None
          </button>
          {ACTIVITIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="chip chip-icon"
              aria-pressed={config.activity === id}
              onClick={() => onChange({ ...config, activity: id })}
            >
              <Icon aria-hidden="true" size={24} strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <div className="setup-actions">
        <button type="button" className="button-primary" onClick={onReady}>
          Ready
        </button>
      </div>
    </main>
  )
}
