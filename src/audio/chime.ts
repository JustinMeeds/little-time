/**
 * One soft chime, synthesized with Web Audio so nothing is fetched.
 * Two sine tones a fifth apart, quiet, with a short attack and a
 * ~1.7 second fade — closer to a small bell than an alarm.
 */

type AudioContextCtor = typeof AudioContext
let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (context) return context
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
  if (!Ctor) return null
  try {
    context = new Ctor()
  } catch {
    return null
  }
  return context
}

/**
 * Call from a user gesture (the child's tap) so mobile Safari lets the
 * completion chime play later without another touch.
 */
export function unlockAudio(): void {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  try {
    // A silent buffer "primes" iOS audio output.
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(0)
  } catch {
    // ignore
  }
}

interface Tone {
  hz: number
  gain: number
  /** Seconds after the strike this tone begins — a slight stagger lets it bloom. */
  delay: number
}

// A soft perfect fifth: C5 with G5 blooming in just after it.
const TONES: Tone[] = [
  { hz: 523.25, gain: 0.72, delay: 0 },
  { hz: 783.99, gain: 0.28, delay: 0.08 },
]

const PEAK_GAIN = 0.12
const ATTACK_S = 0.025
const DECAY_S = 1.7

export function playChime(): boolean {
  const ctx = getContext()
  if (!ctx) return false
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)

  try {
    const now = ctx.currentTime
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.exponentialRampToValueAtTime(PEAK_GAIN, now + ATTACK_S)
    env.gain.exponentialRampToValueAtTime(0.0001, now + DECAY_S)
    // Gentle low-pass keeps the top end soft.
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 3200
    filter.Q.value = 0.5
    env.connect(filter)
    filter.connect(ctx.destination)

    for (const tone of TONES) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = tone.hz
      const level = ctx.createGain()
      level.gain.value = tone.gain
      osc.connect(level)
      level.connect(env)
      osc.start(now + tone.delay)
      osc.stop(now + DECAY_S + 0.1)
    }
    return true
  } catch {
    return false
  }
}
