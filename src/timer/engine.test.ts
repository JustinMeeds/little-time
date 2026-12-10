import { describe, expect, it } from 'vitest'
import type { TimerConfig } from '../types'
import * as engine from './engine'

const config: TimerConfig = { durationMs: 5 * 60000, visualizer: 'clock', activity: 'bath' }
const T0 = 1_700_000_000_000

describe('timer engine', () => {
  it('is full when ready and before the first tick', () => {
    const state = engine.ready(config)
    expect(engine.progress(state, T0)).toBe(1)
    expect(engine.remainingMs(state, T0)).toBe(config.durationMs)
  })

  it('starts from the tap, not from entering Ready', () => {
    const readyState = engine.ready(config)
    const running = engine.start(readyState, T0 + 30_000)
    expect(running.phase).toBe('running')
    if (running.phase !== 'running') return
    expect(running.startedAt).toBe(T0 + 30_000)
    expect(running.endsAt).toBe(T0 + 30_000 + config.durationMs)
    expect(engine.progress(running, T0 + 30_000)).toBe(1)
  })

  it('reports half progress at the midpoint', () => {
    const running = engine.start(engine.ready(config), T0)
    expect(engine.progress(running, T0 + 2.5 * 60000)).toBeCloseTo(0.5, 6)
    expect(engine.remainingMs(running, T0 + 2.5 * 60000)).toBe(2.5 * 60000)
  })

  it('never goes negative after the end', () => {
    const running = engine.start(engine.ready(config), T0)
    const late = T0 + config.durationMs + 99_999
    expect(engine.remainingMs(running, late)).toBe(0)
    expect(engine.progress(running, late)).toBe(0)
  })

  it('completes when the wall clock passes endsAt', () => {
    const running = engine.start(engine.ready(config), T0)
    expect(engine.isElapsed(running, T0 + config.durationMs - 1)).toBe(false)
    expect(engine.isElapsed(running, T0 + config.durationMs)).toBe(true)
    const done = engine.reconcile(running, T0 + config.durationMs)
    expect(done).toEqual({ phase: 'complete', config, chimePlayed: false })
    expect(engine.progress(done, T0 + config.durationMs)).toBe(0)
  })

  it('recovers remaining time from endsAt regardless of how long it was away', () => {
    const running = engine.start(engine.ready(config), T0)
    // Pretend the tab was frozen for 4 minutes: no ticks, just a later clock.
    const back = engine.reconcile(running, T0 + 4 * 60000)
    expect(back).toBe(running)
    expect(engine.remainingMs(back, T0 + 4 * 60000)).toBe(60000)
    expect(engine.progress(back, T0 + 4 * 60000)).toBeCloseTo(0.2, 6)
  })

  it('freezes the remainder while paused', () => {
    const running = engine.start(engine.ready(config), T0)
    const paused = engine.pause(running, T0 + 60000)
    expect(paused.phase).toBe('paused')
    if (paused.phase !== 'paused') return
    expect(paused.remainingMs).toBe(4 * 60000)
    // Time passes; the paused timer does not care.
    expect(engine.remainingMs(paused, T0 + 10 * 60000)).toBe(4 * 60000)
    expect(engine.progress(paused, T0 + 10 * 60000)).toBeCloseTo(0.8, 6)
    expect(engine.isElapsed(paused, T0 + 10 * 60000)).toBe(false)
  })

  it('resumes with a fresh endsAt derived from the remainder', () => {
    const running = engine.start(engine.ready(config), T0)
    const paused = engine.pause(running, T0 + 60000)
    const resumed = engine.resume(paused, T0 + 10 * 60000)
    expect(resumed.phase).toBe('running')
    if (resumed.phase !== 'running') return
    expect(resumed.endsAt).toBe(T0 + 10 * 60000 + 4 * 60000)
    expect(resumed.startedAt).toBe(T0)
    expect(engine.remainingMs(resumed, T0 + 10 * 60000)).toBe(4 * 60000)
  })

  it('treats a persisted timer whose endsAt has passed as complete', () => {
    const stale = engine.start(engine.ready(config), T0 - 60 * 60000)
    const restored = engine.reconcile(stale, T0)
    expect(restored.phase).toBe('complete')
    if (restored.phase !== 'complete') return
    expect(restored.chimePlayed).toBe(false)
    const chimed = engine.markChimePlayed(restored)
    expect(chimed).toEqual({ ...restored, chimePlayed: true })
    expect(engine.markChimePlayed(chimed)).toBe(chimed)
  })

  it('restarts back to Ready with the same config, full again', () => {
    const running = engine.start(engine.ready(config), T0)
    const again = engine.restart(engine.pause(running, T0 + 90_000))
    expect(again).toEqual({ phase: 'ready', config })
    expect(engine.progress(again, T0 + 999_999)).toBe(1)
  })

  it('ignores transitions that do not apply', () => {
    const s = engine.ready(config)
    expect(engine.pause(s, T0)).toBe(s)
    expect(engine.resume(s, T0)).toBe(s)
    expect(engine.start(engine.SETUP, T0)).toBe(engine.SETUP)
    expect(engine.complete(engine.SETUP)).toBe(engine.SETUP)
  })

  describe('wall-clock recovery', () => {
    it('picks up mid-timer after a reload from the persisted endsAt alone', () => {
      const running = engine.start(engine.ready(config), T0)
      // A reload rebuilds state from storage: same object shape, new clock reading.
      const restored = engine.reconcile(JSON.parse(JSON.stringify(running)), T0 + 3 * 60000)
      expect(restored.phase).toBe('running')
      expect(engine.remainingMs(restored, T0 + 3 * 60000)).toBe(2 * 60000)
      expect(engine.isElapsed(restored, T0 + config.durationMs)).toBe(true)
    })

    it('lands on Complete, chime unplayed, when hidden far longer than the duration', () => {
      const running = engine.start(engine.ready(config), T0)
      const back = engine.reconcile(running, T0 + 3 * 60 * 60000)
      expect(back).toEqual({ phase: 'complete', config, chimePlayed: false })
      // A second visibility event must not re-arm the chime.
      const chimed = engine.markChimePlayed(back)
      expect(engine.reconcile(chimed, T0 + 4 * 60 * 60000)).toBe(chimed)
    })

    it('never reports more than the full duration when the clock moves backwards', () => {
      const running = engine.start(engine.ready(config), T0)
      const earlier = T0 - 60 * 60000 // e.g. a manual clock change or NTP correction
      expect(engine.remainingMs(running, earlier)).toBe(config.durationMs)
      expect(engine.progress(running, earlier)).toBe(1)
      expect(engine.isElapsed(running, earlier)).toBe(false)
      expect(engine.reconcile(running, earlier)).toBe(running)
    })

    it('pauses at most a full timer when the clock moved backwards', () => {
      const running = engine.start(engine.ready(config), T0)
      const paused = engine.pause(running, T0 - 10 * 60000)
      expect(paused.phase === 'paused' && paused.remainingMs).toBe(config.durationMs)
    })
  })

  it('formats remaining time rounding up to the next whole second', () => {
    expect(engine.formatRemaining(222_000)).toBe('3:42')
    expect(engine.formatRemaining(221_001)).toBe('3:42')
    expect(engine.formatRemaining(0)).toBe('0:00')
    expect(engine.formatRemaining(-500)).toBe('0:00')
    expect(engine.formatDuration(60000)).toBe('1 minute')
    expect(engine.formatDuration(300000)).toBe('5 minutes')
  })
})
