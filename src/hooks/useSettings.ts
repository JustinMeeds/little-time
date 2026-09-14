import { useCallback, useEffect, useState } from 'react'
import type { Settings } from '../types'
import { loadSettings, saveSettings } from '../timer/persistence'

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings)

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...patch }))
  }, [])

  const markHintSeen = useCallback((hint: keyof Settings['hintsSeen']) => {
    setSettings((s) =>
      s.hintsSeen[hint] ? s : { ...s, hintsSeen: { ...s.hintsSeen, [hint]: true } },
    )
  }, [])

  return { settings, update, markHintSeen }
}
