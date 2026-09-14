import { useCallback, useEffect, useState } from 'react'
import { playChime, unlockAudio } from './audio/chime'
import { CompleteScreen } from './components/CompleteScreen'
import { ReadyScreen } from './components/ReadyScreen'
import { SettingsSheet } from './components/SettingsSheet'
import { SetupScreen } from './components/SetupScreen'
import { TimerScreen } from './components/TimerScreen'
import { useSettings } from './hooks/useSettings'
import { useWakeLock } from './hooks/useWakeLock'
import { loadDraft, saveDraft } from './timer/persistence'
import { useTimer } from './timer/useTimer'
import type { Settings, TimerConfig } from './types'

export default function App() {
  const { settings, update: updateSettings, markHintSeen } = useSettings()
  const timer = useTimer()
  const [draft, setDraft] = useState<TimerConfig>(() =>
    loadDraft({ durationMs: 5 * 60000, visualizer: settings.defaultVisualizer, activity: null }),
  )
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    saveDraft(draft)
  }, [draft])

  useWakeLock(timer.state.phase === 'running' && settings.keepAwake)

  // Play the completion chime exactly once per completed timer.
  const { state, markChimePlayed, start: startTimer } = timer
  useEffect(() => {
    if (state.phase !== 'complete' || state.chimePlayed) return
    if (settings.completionSound) playChime()
    markChimePlayed()
  }, [state, settings.completionSound, markChimePlayed])

  const openSettings = useCallback(() => {
    setSettingsOpen(true)
    markHintSeen('settings')
  }, [markHintSeen])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  const changeSettings = useCallback(
    (patch: Partial<Settings>) => {
      updateSettings(patch)
      // Changing the default should be felt right away in Setup.
      if (patch.defaultVisualizer) {
        setDraft((d) => ({ ...d, visualizer: patch.defaultVisualizer! }))
      }
    },
    [updateSettings],
  )

  const onControlsRevealed = useCallback(() => markHintSeen('controls'), [markHintSeen])

  const start = useCallback(() => {
    unlockAudio()
    startTimer()
  }, [startTimer])

  let screen
  switch (state.phase) {
    case 'setup':
      screen = (
        <SetupScreen
          config={draft}
          onChange={setDraft}
          onReady={() => timer.ready(draft)}
          onOpenSettings={openSettings}
          showSettingsHint={!settings.hintsSeen.settings}
        />
      )
      break
    case 'ready':
      screen = <ReadyScreen config={state.config} onStart={start} onBack={timer.end} />
      break
    case 'running':
    case 'paused':
      screen = (
        <TimerScreen
          state={state}
          actions={timer}
          showCountdown={settings.showCountdown}
          showControlsHint={!settings.hintsSeen.controls}
          onControlsRevealed={onControlsRevealed}
        />
      )
      break
    case 'complete':
      screen = (
        <CompleteScreen config={state.config} onAgain={timer.restart} onNewTimer={timer.end} />
      )
      break
  }

  return (
    <>
      {screen}
      {settingsOpen && (
        <SettingsSheet settings={settings} onChange={changeSettings} onClose={closeSettings} />
      )}
    </>
  )
}
