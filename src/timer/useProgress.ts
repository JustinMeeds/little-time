import { useEffect, useRef, useState } from 'react'
import * as engine from './engine'

interface Snapshot {
  progress: number
  remainingMs: number
}

/**
 * Renders the timer's current position every animation frame while running.
 * The wall clock is the source of truth; frames merely sample it. Only the
 * component that calls this re-renders per frame — the rest of the tree is
 * untouched.
 */
export function useProgress(
  state: engine.TimerState,
  onElapsed: () => void,
  now: () => number = Date.now,
): Snapshot {
  const sample = (): Snapshot => ({
    progress: engine.progress(state, now()),
    remainingMs: engine.remainingMs(state, now()),
  })
  const [snapshot, setSnapshot] = useState<Snapshot>(sample)
  const onElapsedRef = useRef(onElapsed)
  useEffect(() => {
    onElapsedRef.current = onElapsed
  })

  // Any state change (pause, resume, restart) re-samples immediately.
  const [sampledFor, setSampledFor] = useState(state)
  if (sampledFor !== state) {
    setSampledFor(state)
    setSnapshot(sample())
  }

  useEffect(() => {
    if (state.phase !== 'running') return
    let frame = 0
    let stopped = false

    const tick = () => {
      if (stopped) return
      const t = now()
      if (engine.isElapsed(state, t)) {
        setSnapshot({ progress: 0, remainingMs: 0 })
        onElapsedRef.current()
        return
      }
      setSnapshot({
        progress: engine.progress(state, t),
        remainingMs: engine.remainingMs(state, t),
      })
      frame = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(tick)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') startLoop()
    }

    startLoop()
    // Belt and braces: even if frames are throttled, fire completion on time.
    const timeout = window.setTimeout(tick, Math.max(0, state.endsAt - now()) + 16)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [state, now])

  return snapshot
}
