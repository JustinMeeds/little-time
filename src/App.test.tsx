import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { TIMER_KEY } from './timer/persistence'

const T0 = new Date('2026-09-12T10:00:00Z').getTime()

beforeEach(() => {
  localStorage.clear()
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
    expect(screen.getByText('Next ·')).toBeInTheDocument()
    expect(screen.getByText('Bath')).toBeInTheDocument()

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
})
