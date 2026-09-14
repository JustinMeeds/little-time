import { useCallback, useEffect, useRef, useState } from 'react'
import type { TimerConfig } from '../types'
import * as engine from './engine'
import { loadTimerState, saveTimerState } from './persistence'

/**
 * Owns the timer state machine. Persists every transition and reconciles
 * against the wall clock whenever the page becomes visible again, so a
 * backgrounded or reloaded timer lands in the right state immediately.
 */
export function useTimer(now: () => number = Date.now) {
  const [state, setState] = useState<engine.TimerState>(() =>
    engine.reconcile(loadTimerState(), now()),
  )
  const nowRef = useRef(now)
  useEffect(() => {
    nowRef.current = now
  })

  useEffect(() => {
    saveTimerState(state)
  }, [state])

  const reconcile = useCallback(() => {
    setState((s) => engine.reconcile(s, nowRef.current()))
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') reconcile()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', reconcile)
    window.addEventListener('pageshow', reconcile)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', reconcile)
      window.removeEventListener('pageshow', reconcile)
    }
  }, [reconcile])

  const actions = {
    ready: useCallback((config: TimerConfig) => setState(engine.ready(config)), []),
    start: useCallback(() => setState((s) => engine.start(s, nowRef.current())), []),
    pause: useCallback(() => setState((s) => engine.pause(s, nowRef.current())), []),
    resume: useCallback(() => setState((s) => engine.resume(s, nowRef.current())), []),
    restart: useCallback(() => setState((s) => engine.restart(s)), []),
    complete: useCallback(() => setState((s) => engine.complete(s)), []),
    markChimePlayed: useCallback(() => setState((s) => engine.markChimePlayed(s)), []),
    end: useCallback(() => setState(engine.SETUP), []),
    reconcile,
  }

  return { state, ...actions }
}

export type TimerActions = Omit<ReturnType<typeof useTimer>, 'state'>
