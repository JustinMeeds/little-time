import Foundation
import Observation
import UIKit

/// Owns the timer state, settings and Setup draft, persists them, and
/// performs the side effects the pure engine leaves out: chime, completion
/// notification and keeping the screen awake. Port of the PWA's App.tsx +
/// useTimer + useSettings.
@MainActor
@Observable
final class AppModel {
    private(set) var state: TimerState
    var settings: Settings { didSet { persistence.saveSettings(settings) } }
    var draft: TimerConfig { didSet { persistence.saveDraft(draft) } }

    @ObservationIgnored private let persistence: Persistence
    @ObservationIgnored private let notifications = CompletionNotifier()
    @ObservationIgnored private let chime = Chime()
    @ObservationIgnored private var isActive = true

    init(persistence: Persistence = Persistence()) {
        self.persistence = persistence
        let settings = persistence.loadSettings()
        self.settings = settings
        self.draft = persistence.loadDraft(
            fallback: TimerConfig(duration: 5 * 60, visualizer: settings.defaultVisualizer, activity: nil)
        )
        self.state = TimerEngine.reconcile(persistence.loadTimer(), now: .now)
        // Restored straight onto All done (expired while the app was closed):
        // the notification was the chime, so don't play it again on launch.
        if case .complete = state { apply(TimerEngine.markChimePlayed(state)) }
        notifications.install()
    }

    // MARK: Parent actions

    func makeReady() {
        notifications.requestPermissionIfNeeded()
        apply(TimerEngine.ready(draft))
    }

    func backToSetup() { apply(.setup) }
    func pause() { apply(TimerEngine.pause(state, now: .now)) }
    func resume() { apply(TimerEngine.resume(state, now: .now)) }
    func restart() { apply(TimerEngine.restart(state)) }
    func end() { apply(.setup) }

    // MARK: Child action

    /// The child's tap on the full shape.
    func start() {
        chime.prepare()
        apply(TimerEngine.start(state, now: .now))
    }

    // MARK: Clock

    /// Called when the scheduled end time arrives, or on returning to the foreground.
    func reconcile(now: Date = .now) {
        let next = TimerEngine.reconcile(state, now: now)
        guard next != state else { return }
        apply(next)
        if case .complete(_, false) = next {
            // In the foreground we play the chime ourselves; the notification is
            // silenced by CompletionNotifier's willPresent. Backgrounded, the
            // notification already played it.
            if isActive && settings.completionSound { chime.play() }
            apply(TimerEngine.markChimePlayed(next))
        }
    }

    func sceneChanged(active: Bool) {
        isActive = active
        if active {
            if case .running = state, TimerEngine.isElapsed(state, now: .now) {
                // Expired in the background: the notification was the chime.
                apply(TimerEngine.markChimePlayed(TimerEngine.complete(state)))
            } else {
                reconcile()
            }
        }
    }

    /// When the running timer will end, for the view's sleep-until task.
    var endsAt: Date? {
        if case let .running(_, _, endsAt) = state { return endsAt }
        return nil
    }

    // MARK: Side effects

    private func apply(_ next: TimerState) {
        state = next
        persistence.saveTimer(next)

        switch next {
        case let .running(_, _, endsAt):
            notifications.schedule(at: endsAt, withSound: settings.completionSound)
        default:
            notifications.cancel()
        }

        UIApplication.shared.isIdleTimerDisabled = next.isRunning && settings.keepAwake
    }
}
