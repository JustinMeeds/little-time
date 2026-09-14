import type { VisualizerId } from '../../types'

export const VISUALIZER_LABELS: Record<VisualizerId, string> = {
  clock: 'Clock',
  drain: 'Drain',
  moon: 'Moon',
}

/** Coarse wording for assistive technology — never a per-second countdown. */
export function describeProgress(progress: number): string {
  if (progress >= 1) return 'All of the time is left'
  if (progress > 0.7) return 'Lots of time left'
  if (progress > 0.35) return 'Some time left'
  if (progress > 0) return 'A little time left'
  return 'No time left'
}
