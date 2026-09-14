export const VISUALIZERS = ['clock', 'drain', 'moon'] as const
export type VisualizerId = (typeof VISUALIZERS)[number]

export const ACTIVITY_IDS = [
  'bath',
  'eat',
  'bed',
  'cleanup',
  'dressed',
  'car',
  'books',
  'outside',
] as const
export type ActivityId = (typeof ACTIVITY_IDS)[number]

/** What the parent configures for one timer. */
export interface TimerConfig {
  durationMs: number
  visualizer: VisualizerId
  activity: ActivityId | null
}

export interface Settings {
  defaultVisualizer: VisualizerId
  showCountdown: boolean
  completionSound: boolean
  keepAwake: boolean
  /** One-time discoverability hints the adult has already dismissed. */
  hintsSeen: { settings: boolean; controls: boolean }
}

export const DEFAULT_SETTINGS: Settings = {
  defaultVisualizer: 'clock',
  showCountdown: true,
  completionSound: true,
  keepAwake: true,
  hintsSeen: { settings: false, controls: false },
}

export const MIN_MINUTES = 1
export const MAX_MINUTES = 60
export const PRESET_MINUTES = [1, 2, 3, 5, 10, 15] as const
