import { useEffect } from 'react'

type WakeLockSentinelLike = { release: () => Promise<void>; released?: boolean }

/**
 * Hold a Screen Wake Lock while `active` is true. Entirely best-effort:
 * unsupported browsers, denied requests, and hidden documents are all fine.
 * The lock is reacquired when the page becomes visible again.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return

    let sentinel: WakeLockSentinelLike | null = null
    let disposed = false

    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return
      try {
        const lock = (await navigator.wakeLock.request('screen')) as WakeLockSentinelLike
        if (disposed) {
          await lock.release()
        } else {
          sentinel = lock
        }
      } catch {
        // Denied (low battery, not visible, policy). The timer is unaffected.
      }
    }

    const release = async () => {
      const current = sentinel
      sentinel = null
      if (!current) return
      try {
        await current.release()
      } catch {
        // ignore
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibility)
      void release()
    }
  }, [active])
}
