import {
  ACTIVITY_IDS,
  DEFAULT_SETTINGS,
  MAX_MINUTES,
  MIN_MINUTES,
  VISUALIZERS,
  type ActivityId,
  type Settings,
  type TimerConfig,
  type VisualizerId,
} from '../types'
import type { TimerState } from './engine'

export const SETTINGS_KEY = 'little-time:settings'
export const TIMER_KEY = 'little-time:timer'
export const DRAFT_KEY = 'little-time:draft'

type Json = Record<string, unknown>

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isVisualizer(value: unknown): value is VisualizerId {
  return typeof value === 'string' && (VISUALIZERS as readonly string[]).includes(value)
}

function isActivity(value: unknown): value is ActivityId {
  return typeof value === 'string' && (ACTIVITY_IDS as readonly string[]).includes(value)
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be full or unavailable (private mode); the timer still works.
  }
}

export function parseConfig(value: unknown): TimerConfig | null {
  if (!isObject(value)) return null
  const { durationMs, visualizer, activity } = value
  if (!isFiniteNumber(durationMs)) return null
  if (durationMs < MIN_MINUTES * 60000 || durationMs > MAX_MINUTES * 60000) return null
  if (!isVisualizer(visualizer)) return null
  const safeActivity = isActivity(activity) ? activity : null
  return { durationMs, visualizer, activity: safeActivity }
}

/** Returns Setup for anything malformed — corrupted storage must never crash the app. */
export function parseTimerState(value: unknown): TimerState {
  if (!isObject(value)) return { phase: 'setup' }
  const config = parseConfig(value.config)
  switch (value.phase) {
    case 'ready':
      return config ? { phase: 'ready', config } : { phase: 'setup' }
    case 'running':
      if (config && isFiniteNumber(value.startedAt) && isFiniteNumber(value.endsAt)) {
        return { phase: 'running', config, startedAt: value.startedAt, endsAt: value.endsAt }
      }
      return { phase: 'setup' }
    case 'paused':
      if (config && isFiniteNumber(value.startedAt) && isFiniteNumber(value.remainingMs)) {
        return {
          phase: 'paused',
          config,
          startedAt: value.startedAt,
          remainingMs: Math.max(0, value.remainingMs),
        }
      }
      return { phase: 'setup' }
    case 'complete':
      return config
        ? { phase: 'complete', config, chimePlayed: value.chimePlayed === true }
        : { phase: 'setup' }
    default:
      return { phase: 'setup' }
  }
}

export function parseSettings(value: unknown): Settings {
  if (!isObject(value)) return DEFAULT_SETTINGS
  const hints = isObject(value.hintsSeen) ? value.hintsSeen : {}
  return {
    defaultVisualizer: isVisualizer(value.defaultVisualizer)
      ? value.defaultVisualizer
      : DEFAULT_SETTINGS.defaultVisualizer,
    showCountdown:
      typeof value.showCountdown === 'boolean' ? value.showCountdown : DEFAULT_SETTINGS.showCountdown,
    completionSound:
      typeof value.completionSound === 'boolean'
        ? value.completionSound
        : DEFAULT_SETTINGS.completionSound,
    keepAwake: typeof value.keepAwake === 'boolean' ? value.keepAwake : DEFAULT_SETTINGS.keepAwake,
    hintsSeen: {
      settings: hints.settings === true,
      controls: hints.controls === true,
    },
  }
}

export function loadSettings(): Settings {
  return parseSettings(readJson(SETTINGS_KEY))
}

export function saveSettings(settings: Settings): void {
  writeJson(SETTINGS_KEY, settings)
}

export function loadTimerState(): TimerState {
  return parseTimerState(readJson(TIMER_KEY))
}

export function saveTimerState(state: TimerState): void {
  if (state.phase === 'setup') {
    try {
      localStorage.removeItem(TIMER_KEY)
    } catch {
      // ignore
    }
    return
  }
  writeJson(TIMER_KEY, state)
}

/** The Setup form's last choices, so a reload doesn't reset the parent's selection. */
export function loadDraft(fallback: TimerConfig): TimerConfig {
  return parseConfig(readJson(DRAFT_KEY)) ?? fallback
}

export function saveDraft(config: TimerConfig): void {
  writeJson(DRAFT_KEY, config)
}
