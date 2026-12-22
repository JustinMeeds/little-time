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

    let purchases = PurchaseManager()

    @ObservationIgnored private let persistence: Persistence
    @ObservationIgnored private let notifications = CompletionNotifier()
    @ObservationIgnored private let chime = Chime()
    @ObservationIgnored private var isBackgrounded = false
    @ObservationIgnored private var isPreparing = false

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

    // MARK: Full Access

    var access: Access { purchases.access }

    /// What Setup shows and Ready starts: the draft, within what's unlocked.
    /// The draft itself is kept as the parent left it.
    var setup: TimerConfig { draft.limited(to: access) }

    // MARK: Parent actions

    /// Waits for the parent to answer the notification prompt (first time only)
    /// before showing the shape, so the prompt never lands on the child's screen
    /// and can't swallow the tap that starts the timer.
    func makeReady() {
        guard !isPreparing else { return }
        isPreparing = true
        let config = setup
        Task {
            await notifications.requestPermissionIfNeeded()
            isPreparing = false
            apply(TimerEngine.ready(config))
        }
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
        // iOS keeps the app running for a few seconds after the phone locks. A
        // timer ending in that gap belongs to the notification: completing it
        // here would cancel the notification and nobody would hear a chime.
        guard !isBackgrounded else { return }
        let next = TimerEngine.reconcile(state, now: now)
        guard next != state else { return }
        apply(next)
        if case .complete(_, false) = next {
            // In the foreground we play the chime ourselves; the notification is
            // silenced by CompletionNotifier's willPresent.
            if settings.completionSound { chime.play() }
            apply(TimerEngine.markChimePlayed(next))
        }
    }

    func enteredBackground() { isBackgrounded = true }

    /// Only a real trip to the background hands the chime to the notification.
    /// Control Center or a call banner leaves the app in the foreground, merely
    /// inactive, and it still chimes for itself.
    func becameActive() {
        let wasBackgrounded = isBackgrounded
        isBackgrounded = false
        if wasBackgrounded, TimerEngine.isElapsed(state, now: .now) {
            apply(TimerEngine.markChimePlayed(TimerEngine.complete(state)))
        } else {
            reconcile()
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
