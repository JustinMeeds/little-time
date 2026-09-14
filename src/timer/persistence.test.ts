import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type TimerConfig } from '../types'
import {
  loadSettings,
  loadTimerState,
  parseSettings,
  parseTimerState,
  saveTimerState,
  SETTINGS_KEY,
  TIMER_KEY,
} from './persistence'

const config: TimerConfig = { durationMs: 120000, visualizer: 'moon', activity: 'bed' }

describe('persistence', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a running timer', () => {
    const state = { phase: 'running', config, startedAt: 1, endsAt: 120001 } as const
    saveTimerState(state)
    expect(loadTimerState()).toEqual(state)
  })

  it('clears storage when returning to setup', () => {
    saveTimerState({ phase: 'ready', config })
    saveTimerState({ phase: 'setup' })
    expect(localStorage.getItem(TIMER_KEY)).toBeNull()
  })

  it.each([
    ['garbage', 'not json'],
    ['null', 'null'],
    ['array', '[1,2]'],
    ['unknown phase', JSON.stringify({ phase: 'flying', config })],
    ['missing config', JSON.stringify({ phase: 'running', startedAt: 1, endsAt: 2 })],
    ['bad duration', JSON.stringify({ phase: 'ready', config: { ...config, durationMs: 'x' } })],
    ['out-of-range duration', JSON.stringify({ phase: 'ready', config: { ...config, durationMs: 99 * 60000 } })],
    ['bad visualizer', JSON.stringify({ phase: 'ready', config: { ...config, visualizer: 'hourglass' } })],
    ['nan endsAt', JSON.stringify({ phase: 'running', config, startedAt: 1, endsAt: null })],
  ])('falls back to setup for %s', (_label, raw) => {
    localStorage.setItem(TIMER_KEY, raw)
    expect(loadTimerState()).toEqual({ phase: 'setup' })
  })

  it('drops an unknown activity but keeps the timer', () => {
    const parsed = parseTimerState({ phase: 'paused', config: { ...config, activity: 'zoo' }, startedAt: 5, remainingMs: -3 })
    expect(parsed).toEqual({
      phase: 'paused',
      config: { ...config, activity: null },
      startedAt: 5,
      remainingMs: 0,
    })
  })

  it('preserves the chime flag on a completed timer', () => {
    expect(parseTimerState({ phase: 'complete', config, chimePlayed: true })).toEqual({
      phase: 'complete',
      config,
      chimePlayed: true,
    })
    expect(parseTimerState({ phase: 'complete', config, chimePlayed: 'yes' })).toMatchObject({
      chimePlayed: false,
    })
  })

  it('fills settings defaults for missing or malformed fields', () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings({ showCountdown: false, keepAwake: 'no', defaultVisualizer: 'drain' })).toEqual({
      ...DEFAULT_SETTINGS,
      showCountdown: false,
      defaultVisualizer: 'drain',
    })
    localStorage.setItem(SETTINGS_KEY, '{{{')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
})
