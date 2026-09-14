import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface Options {
  /** Hold duration in ms before `onLongPress` fires. */
  durationMs?: number
  /** Cancel if the pointer wanders further than this (px). */
  moveTolerance?: number
  disabled?: boolean
  /** Fires when the pointer lifts before the hold completes — a plain tap. */
  onShortPress?: () => void
}

/**
 * Deliberate press-and-hold, the adult gesture used throughout Little Time.
 * Keyboard users (who are never toddlers) activate with Enter or Space.
 * Returns props to spread onto the target plus `holding` for feedback.
 */
export function useLongPress(onLongPress: () => void, options: Options = {}) {
  const { durationMs = 800, moveTolerance = 12, disabled = false, onShortPress } = options
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | null>(null)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const callback = useRef(onLongPress)
  const shortPress = useRef(onShortPress)
  useEffect(() => {
    callback.current = onLongPress
    shortPress.current = onShortPress
  })

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    origin.current = null
    setHolding(false)
  }, [])

  useEffect(() => clear, [clear])

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (disabled || !event.isPrimary || event.button !== 0) return
      origin.current = { x: event.clientX, y: event.clientY }
      setHolding(true)
      timer.current = window.setTimeout(() => {
        timer.current = null
        origin.current = null
        setHolding(false)
        callback.current()
      }, durationMs)
    },
    [disabled, durationMs],
  )

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!origin.current) return
      const dx = event.clientX - origin.current.x
      const dy = event.clientY - origin.current.y
      if (Math.hypot(dx, dy) > moveTolerance) clear()
    },
    [clear, moveTolerance],
  )

  const onPointerUp = useCallback(() => {
    const released = timer.current !== null
    clear()
    if (released) shortPress.current?.()
  }, [clear])

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled || event.repeat) return
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        callback.current()
      }
    },
    [disabled],
  )

  const onContextMenu = useCallback((event: { preventDefault: () => void }) => {
    event.preventDefault()
  }, [])

  return {
    holding,
    props: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: clear,
      onPointerLeave: clear,
      onKeyDown,
      onContextMenu,
    },
  }
}
