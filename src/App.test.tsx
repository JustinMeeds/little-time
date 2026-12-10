import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { playChime, unlockAudio } from './audio/chime'
import { TIMER_KEY } from './timer/persistence'

vi.mock('./audio/chime', () => ({
  playChime: vi.fn(() => true),
  unlockAudio: vi.fn(),
}))

const T0 = new Date('2026-09-12T10:00:00Z').getTime()

beforeEach(() => {
  localStorage.clear()
  vi.mocked(playChime).mockClear()
  vi.mocked(unlockAudio).mockClear()
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'Date',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
  vi.setSystemTime(T0)
})

afterEach(() => {
  vi.useRealTimers()
})

/** Advance the clock, plus one extra frame so the last rAF sample lands past `ms`. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
    vi.advanceTimersByTime(20)
  })
}

/** Simulate the device being asleep: the clock jumps, no frames run. */
function jumpClock(ms: number) {
  act(() => {
    vi.setSystemTime(Date.now() + ms)
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(20)
  })
}

function holdGrip() {
  const grip = screen.getByRole('button', { name: /hold to show timer controls/i })
  fireEvent.pointerDown(grip, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
  advance(800)
}

/** Drive a fresh app to Complete with the given setup choices. */
function completeTimer(opts: { minutes?: number; visualizer?: string; activity?: string } = {}) {
  render(<App />)
  if (opts.minutes) fireEvent.click(screen.getByRole('button', { name: `${opts.minutes} min` }))
  if (opts.visualizer) fireEvent.click(screen.getByRole('button', { name: opts.visualizer }))
  if (opts.activity) fireEvent.click(screen.getByRole('button', { name: opts.activity }))
  fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
  fireEvent.click(screen.getByRole('button', { name: /start the/i }))
  jumpClock((opts.minutes ?? 5) * 60_000 + 1000)
  expect(screen.getByText('All done')).toBeInTheDocument()
}

/** The persisted timer; Setup persists nothing. */
function persistedTimer() {
  const raw = localStorage.getItem(TIMER_KEY)
  return raw ? JSON.parse(raw) : null
}

describe('Little Time flows', () => {
  it('configure → ready → tap → running → pause/resume → complete → new timer', () => {
    render(<App />)

    // Setup: 5 minutes and Clock are the defaults; choose a next activity.
    expect(screen.getByRole('button', { name: '5 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Clock' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Bath' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))

    // Ready: the big visual is the only real control.
    expect(screen.getByText('Tap to begin')).toBeInTheDocument()
    expect(screen.getByText('5 minutes')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ready' })).not.toBeInTheDocument()

    // Two seconds pass before the child taps; the timer must not have started.
    advance(2000)
    fireEvent.click(screen.getByRole('button', { name: /start the 5 minutes timer/i }))
    expect(screen.getByRole('img', { name: 'All of the time is left' })).toBeInTheDocument()
    expect(screen.getByText('5:00')).toBeInTheDocument()
    expect(screen.getByText('Bath')).toBeInTheDocument()

    // Ordinary taps on the running visual do nothing.
    fireEvent.click(screen.getByRole('img', { name: /time is left/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    advance(60_000)
    expect(screen.getByText('4:00')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Lots of time left' })).toBeInTheDocument()

    // Adult reveals controls with a press-and-hold and pauses.
    holdGrip()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByText('Paused')).toBeInTheDocument()
    jumpClock(90_000)
    expect(screen.getByText('4:00')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(screen.queryByText('Paused')).not.toBeInTheDocument()
    advance(30_000)
    expect(screen.getByText('3:30')).toBeInTheDocument()

    // Sleep through the end of the timer, then come back.
    jumpClock(4 * 60_000)
    expect(screen.getByText('All done')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'No time left' })).toBeInTheDocument()
    expect(screen.getByText('Next')).toBeInTheDocument()
    expect(screen.getByText('Bath')).toBeInTheDocument()
    expect(playChime).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'New timer' }))
    expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
    // The parent's last choices survive.
    expect(screen.getByRole('button', { name: 'Bath' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('reaches Complete on its own when frames keep running', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '1 min' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the 1 minute timer/i }))
    advance(59_000)
    expect(screen.getByText('0:01')).toBeInTheDocument()
    advance(1_100)
    expect(screen.getByText('All done')).toBeInTheDocument()
  })

  it('lets the adult end a timer only by holding', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the/i }))
    holdGrip()
    const end = screen.getByRole('button', { name: 'End timer' })
    fireEvent.click(end)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.pointerDown(end, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
    advance(300)
    fireEvent.pointerUp(end)
    advance(1000)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.pointerDown(end, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
    advance(900)
    expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
  })

  it('restores a running timer after a reload at the right remaining amount', () => {
    localStorage.setItem(
      TIMER_KEY,
      JSON.stringify({
        phase: 'running',
        config: { durationMs: 10 * 60000, visualizer: 'drain', activity: null },
        startedAt: T0 - 6 * 60000,
        endsAt: T0 + 4 * 60000,
      }),
    )
    render(<App />)
    expect(screen.getByText('4:00')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Some time left' })).toBeInTheDocument()
    expect(screen.queryByText(/Then/)).not.toBeInTheDocument()
  })

  it('shows Complete for a persisted timer that expired while closed, chiming once', () => {
    localStorage.setItem(
      TIMER_KEY,
      JSON.stringify({
        phase: 'running',
        config: { durationMs: 60000, visualizer: 'moon', activity: 'bed' },
        startedAt: T0 - 2 * 60000,
        endsAt: T0 - 60000,
      }),
    )
    render(<App />)
    expect(screen.getByText('All done')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(TIMER_KEY)!)).toMatchObject({
      phase: 'complete',
      chimePlayed: true,
    })
  })

  it('chimes exactly once when the tab was hidden past the end, and not again on reload', () => {
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the/i }))
    // Hidden for an hour on a five-minute timer: no frames, then visible again.
    jumpClock(60 * 60_000)
    expect(screen.getByText('All done')).toBeInTheDocument()
    expect(playChime).toHaveBeenCalledTimes(1)
    // More focus/visibility events while on Complete do not replay it.
    jumpClock(1000)
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(playChime).toHaveBeenCalledTimes(1)
    unmount()
    render(<App />)
    expect(screen.getByText('All done')).toBeInTheDocument()
    expect(playChime).toHaveBeenCalledTimes(1)
  })

  it('keeps going after a reload mid-timer and still completes on time', () => {
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the/i }))
    advance(2 * 60_000)
    unmount()
    render(<App />)
    expect(screen.getByText('3:00')).toBeInTheDocument()
    advance(3 * 60_000)
    expect(screen.getByText('All done')).toBeInTheDocument()
    expect(playChime).toHaveBeenCalledTimes(1)
  })

  it('never shows more than the full time when the clock moves backwards', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the/i }))
    jumpClock(-60 * 60_000)
    expect(screen.getByText('5:00')).toBeInTheDocument()
    expect(screen.queryByText('All done')).not.toBeInTheDocument()
  })

  it('opens parent settings from a long press on the wordmark and persists them', () => {
    render(<App />)
    const wordmark = screen.getByRole('button', { name: /hold to open parent settings/i })
    fireEvent.pointerDown(wordmark, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
    advance(1000)
    const dialog = screen.getByRole('dialog', { name: 'Parent settings' })
    expect(dialog).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('switch', { name: 'Show numerical countdown' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Moon' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Moon' })).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse(localStorage.getItem('little-time:settings')!)).toMatchObject({
      showCountdown: false,
      defaultVisualizer: 'moon',
    })

    // The countdown is now hidden while running.
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    fireEvent.click(screen.getByRole('button', { name: /start the/i }))
    expect(screen.queryByText('5:00')).not.toBeInTheDocument()
  })

  it('accepts a custom duration', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Other' }))
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '25' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
    expect(screen.getByText('25 minutes')).toBeInTheDocument()
  })

  describe('Complete', () => {
    it('shows the next activity as the headline, with Again ahead of New timer', () => {
      completeTimer({ minutes: 3, visualizer: 'Drain', activity: 'Bath' })
      expect(screen.getByRole('status')).toHaveTextContent('All done')
      const next = screen.getByText('Next').closest('.then-label')!
      expect(next).toHaveClass('then-headline')
      expect(next).toHaveTextContent('Bath')
      // The icon is decorative; the visible words carry the meaning.
      expect(next.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      const again = screen.getByRole('button', { name: 'Again' })
      const fresh = screen.getByRole('button', { name: 'New timer' })
      expect(again).toHaveClass('button-primary')
      expect(fresh).toHaveClass('button-quiet')
      expect(again.compareDocumentPosition(fresh) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('stays simple when there is no next activity', () => {
      completeTimer({ minutes: 1 })
      expect(screen.getByText('All done')).toBeInTheDocument()
      expect(screen.queryByText('Next')).not.toBeInTheDocument()
      expect(document.querySelector('.then-label')).toBeNull()
      expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'New timer' })).toBeInTheDocument()
    })

    it('Again returns to Ready, full, with the same duration, visualizer and activity — and waits', () => {
      completeTimer({ minutes: 3, visualizer: 'Drain', activity: 'Bath' })
      fireEvent.click(screen.getByRole('button', { name: 'Again' }))

      // Ready, not Setup, not Running.
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()
      expect(screen.getByText('3 minutes')).toBeInTheDocument()
      expect(screen.getByText('Then')).toBeInTheDocument()
      expect(screen.getByText('Bath')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Ready' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /start the 3 minutes timer/i })).toBeInTheDocument()
      // Drain is the only visualizer with a water surface.
      expect(document.querySelector('.viz-surface')).not.toBeNull()
      expect(persistedTimer()).toEqual({
        phase: 'ready',
        config: { durationMs: 3 * 60000, visualizer: 'drain', activity: 'bath' },
      })

      // Nothing starts on its own.
      advance(5_000)
      expect(persistedTimer().phase).toBe('ready')
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()
      expect(screen.queryByText(/^\d:\d\d$/)).not.toBeInTheDocument()

      // The child's tap starts it from full.
      fireEvent.click(screen.getByRole('button', { name: /start the 3 minutes timer/i }))
      expect(screen.getByText('3:00')).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'All of the time is left' })).toBeInTheDocument()
    })

    it('New timer returns to Setup', () => {
      completeTimer({ minutes: 2 })
      fireEvent.click(screen.getByRole('button', { name: 'New timer' }))
      expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
      expect(persistedTimer()).toBeNull()
    })
  })

  describe('Ready', () => {
    it('shows the next activity as a large cue beside a secondary label', () => {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Bath' }))
      fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
      const then = screen.getByText('Then').closest('.then-label')!
      expect(then).toHaveClass('then-cue')
      expect(then).toHaveTextContent('Bath')
      expect(then.querySelector('svg.then-icon')).toHaveAttribute('aria-hidden', 'true')
    })

    describe('one tap of any length starts the timer', () => {
      const startButton = () => screen.getByRole('button', { name: /start the/i })
      const press = (el: Element) =>
        fireEvent.pointerDown(el, { isPrimary: true, button: 0, pointerId: 1, clientX: 100, clientY: 100 })
      const lift = (el: Element, x = 100, y = 100) =>
        fireEvent.pointerUp(el, { isPrimary: true, button: 0, pointerId: 1, clientX: x, clientY: y })

      beforeEach(() => {
        render(<App />)
        fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
      })

      it('starts on a quick tap even when the browser sends no click', () => {
        const button = startButton()
        press(button)
        lift(button)
        expect(screen.getByText('5:00')).toBeInTheDocument()
        expect(persistedTimer().phase).toBe('running')
        expect(unlockAudio).toHaveBeenCalledTimes(1)
      })

      it('starts on a long press, when lifted', () => {
        const button = startButton()
        press(button)
        advance(3_000)
        // Still waiting while the finger is down.
        expect(persistedTimer().phase).toBe('ready')
        lift(button)
        expect(persistedTimer().phase).toBe('running')
      })

      it('starts when the finger slides around before lifting', () => {
        const button = startButton()
        press(button)
        fireEvent.pointerMove(button, { isPrimary: true, pointerId: 1, clientX: 180, clientY: 60 })
        lift(button, 180, 60)
        expect(persistedTimer().phase).toBe('running')
      })

      it('starts once when the lift is followed by a click', () => {
        const button = startButton()
        press(button)
        lift(button)
        fireEvent.click(button)
        expect(unlockAudio).toHaveBeenCalledTimes(1)
        expect(persistedTimer().phase).toBe('running')
      })

      it('ignores a second finger', () => {
        const button = startButton()
        fireEvent.pointerUp(button, { isPrimary: false, pointerId: 2 })
        expect(persistedTimer().phase).toBe('ready')
      })
    })

    it('only leaves for Setup when Back is held, never on a tap', () => {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
      const back = screen.getByRole('button', { name: 'Back' })
      expect(back).toHaveAttribute('aria-description', 'Press and hold')

      // A plain click does nothing.
      fireEvent.click(back)
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()

      // A short press shows the adult how, then fades.
      fireEvent.pointerDown(back, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
      advance(300)
      fireEvent.pointerUp(back)
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()
      expect(screen.getByText('Hold to go back')).toBeInTheDocument()
      advance(1000)
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()
      advance(2000)
      expect(screen.queryByText('Hold to go back')).not.toBeInTheDocument()

      // A press that wanders (a swipe) is cancelled.
      fireEvent.pointerDown(back, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
      fireEvent.pointerMove(back, { clientX: 40, clientY: 0 })
      advance(1000)
      expect(screen.getByText('Tap to begin')).toBeInTheDocument()

      // Holding for the full duration goes back.
      fireEvent.pointerDown(back, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
      advance(900)
      expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
    })

    it('Back stays keyboard-accessible', () => {
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Ready' }))
      fireEvent.keyDown(screen.getByRole('button', { name: 'Back' }), { key: 'Enter' })
      expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
    })
  })

  describe('Parent settings', () => {
    function openSettings() {
      const wordmark = screen.getByRole('button', { name: /hold to open parent settings/i })
      fireEvent.pointerDown(wordmark, { isPrimary: true, button: 0, clientX: 0, clientY: 0 })
      advance(1000)
      return screen.getByRole('dialog', { name: 'Parent settings' })
    }

    it('Preview chime plays the shared chime without touching timer state or settings', () => {
      render(<App />)
      const dialog = openSettings()
      const before = localStorage.getItem('little-time:settings')
      const preview = within(dialog).getByRole('button', { name: 'Preview chime' })
      fireEvent.click(preview)
      expect(unlockAudio).toHaveBeenCalledTimes(1)
      expect(playChime).toHaveBeenCalledTimes(1)
      fireEvent.click(preview)
      expect(playChime).toHaveBeenCalledTimes(2)
      expect(persistedTimer()).toBeNull()
      fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
      expect(screen.getByRole('button', { name: 'Ready' })).toBeInTheDocument()
      expect(localStorage.getItem('little-time:settings')).toBe(before)
    })

    it('Preview chime still plays when the completion sound is off', () => {
      render(<App />)
      const dialog = openSettings()
      fireEvent.click(within(dialog).getByRole('switch', { name: 'Completion sound' }))
      fireEvent.click(within(dialog).getByRole('button', { name: 'Preview chime' }))
      expect(playChime).toHaveBeenCalledTimes(1)
    })

    it('Preview chime fails gracefully when audio is unavailable', () => {
      vi.mocked(playChime).mockReturnValueOnce(false)
      render(<App />)
      const dialog = openSettings()
      fireEvent.click(within(dialog).getByRole('button', { name: 'Preview chime' }))
      expect(within(dialog).getByText(/sound isn't available/i)).toBeInTheDocument()
      expect(dialog).toBeInTheDocument()
    })
  })
})
