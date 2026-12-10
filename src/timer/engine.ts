import type { TimerConfig } from '../types'

/**
 * The timer is a small state machine driven by wall-clock timestamps.
 * Nothing here ticks; every transition takes `now` so the logic is pure and
 * testable, and rendering derives remaining time from `endsAt` on demand.
 */
export type TimerState =
  | { phase: 'setup' }
  | { phase: 'ready'; config: TimerConfig }
  | { phase: 'running'; config: TimerConfig; startedAt: number; endsAt: number }
  | { phase: 'paused'; config: TimerConfig; startedAt: number; remainingMs: number }
  | { phase: 'complete'; config: TimerConfig; chimePlayed: boolean }

export type ActiveTimerState = Exclude<TimerState, { phase: 'setup' }>

export const SETUP: TimerState = { phase: 'setup' }

export function ready(config: TimerConfig): TimerState {
  return { phase: 'ready', config }
}

export function start(state: TimerState, now: number): TimerState {
  if (state.phase !== 'ready') return state
  return {
    phase: 'running',
    config: state.config,
    startedAt: now,
    endsAt: now + state.config.durationMs,
  }
}

export function pause(state: TimerState, now: number): TimerState {
  if (state.phase !== 'running') return state
  return {
    phase: 'paused',
    config: state.config,
    startedAt: state.startedAt,
    remainingMs: remainingMs(state, now),
  }
}

/** Resume derives a fresh `endsAt` from the frozen remainder — no drift. */
export function resume(state: TimerState, now: number): TimerState {
  if (state.phase !== 'paused') return state
  return {
    phase: 'running',
    config: state.config,
    startedAt: state.startedAt,
    endsAt: now + state.remainingMs,
  }
}

export function complete(state: TimerState): TimerState {
  if (state.phase === 'setup' || state.phase === 'complete') return state
  return { phase: 'complete', config: state.config, chimePlayed: false }
}

export function markChimePlayed(state: TimerState): TimerState {
  if (state.phase !== 'complete' || state.chimePlayed) return state
  return { ...state, chimePlayed: true }
}

/** Back to Ready with the same configuration, full again. */
export function restart(state: TimerState): TimerState {
  if (state.phase === 'setup') return state
  return ready(state.config)
}

export function remainingMs(state: TimerState, now: number): number {
  switch (state.phase) {
    case 'setup':
      return 0
    case 'ready':
      return state.config.durationMs
    case 'running':
      // Clamp to the duration: if the device clock moves backwards (manual
      // change, NTP correction) `endsAt - now` can exceed it, which would show
      // a longer countdown and, if paused, bake the inflated time in.
      return Math.min(state.config.durationMs, Math.max(0, state.endsAt - now))
    case 'paused':
      return Math.min(state.config.durationMs, Math.max(0, state.remainingMs))
    case 'complete':
      return 0
  }
}

/** 1 = full, 0 = empty. */
export function progress(state: TimerState, now: number): number {
  if (state.phase === 'setup') return 0
  const duration = state.config.durationMs
  if (duration <= 0) return 0
  return Math.min(1, Math.max(0, remainingMs(state, now) / duration))
}

export function isElapsed(state: TimerState, now: number): boolean {
  return state.phase === 'running' && state.endsAt <= now
}

/**
 * Reconcile a persisted or backgrounded timer with the current wall clock.
 * A running timer whose `endsAt` has passed becomes Complete (chime not yet
 * played) so the caller can play it exactly once.
 */
export function reconcile(state: TimerState, now: number): TimerState {
  return isElapsed(state, now) ? complete(state) : state
}

export function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000)
  return minutes === 1 ? '1 minute' : `${minutes} minutes`
}
