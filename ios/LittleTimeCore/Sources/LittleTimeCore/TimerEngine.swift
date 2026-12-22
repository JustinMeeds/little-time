import Foundation

/// The timer is a small state machine driven by wall-clock timestamps.
/// Nothing here ticks; every transition takes `now`, so the logic is pure and
/// testable, and the UI derives remaining time from `endsAt` on demand.
/// A line-for-line port of the PWA's `src/timer/engine.ts`.
public enum TimerState: Codable, Equatable, Sendable {
    case setup
    case ready(TimerConfig)
    case running(TimerConfig, startedAt: Date, endsAt: Date)
    case paused(TimerConfig, startedAt: Date, remaining: TimeInterval)
    case complete(TimerConfig, chimePlayed: Bool)

    public var config: TimerConfig? {
        switch self {
        case .setup: nil
        case let .ready(c), let .running(c, _, _), let .paused(c, _, _), let .complete(c, _): c
        }
    }

    public var isRunning: Bool {
        if case .running = self { return true }
        return false
    }
}

public enum TimerEngine {
    public static func ready(_ config: TimerConfig) -> TimerState { .ready(config) }

    public static func start(_ state: TimerState, now: Date) -> TimerState {
        guard case let .ready(config) = state else { return state }
        return .running(config, startedAt: now, endsAt: now.addingTimeInterval(config.duration))
    }

    public static func pause(_ state: TimerState, now: Date) -> TimerState {
        guard case let .running(config, startedAt, _) = state else { return state }
        return .paused(config, startedAt: startedAt, remaining: remaining(state, now: now))
    }

    /// Resume derives a fresh `endsAt` from the frozen remainder, so no drift accumulates.
    public static func resume(_ state: TimerState, now: Date) -> TimerState {
        guard case let .paused(config, startedAt, rem) = state else { return state }
        return .running(config, startedAt: startedAt, endsAt: now.addingTimeInterval(rem))
    }

    public static func complete(_ state: TimerState) -> TimerState {
        switch state {
        case .setup, .complete: return state
        case let .ready(c), let .running(c, _, _), let .paused(c, _, _):
            return .complete(c, chimePlayed: false)
        }
    }

    public static func markChimePlayed(_ state: TimerState) -> TimerState {
        guard case let .complete(config, played) = state, !played else { return state }
        return .complete(config, chimePlayed: true)
    }

    /// Back to Ready with the same configuration, full again.
    public static func restart(_ state: TimerState) -> TimerState {
        guard let config = state.config else { return state }
        return .ready(config)
    }

    public static func remaining(_ state: TimerState, now: Date) -> TimeInterval {
        switch state {
        case .setup, .complete:
            return 0
        case let .ready(c):
            return c.duration
        case let .running(c, _, endsAt):
            // Clamp to the duration: if the device clock moves backwards,
            // `endsAt - now` can exceed it (see the PWA's PR #1).
            return min(c.duration, max(0, endsAt.timeIntervalSince(now)))
        case let .paused(c, _, rem):
            return min(c.duration, max(0, rem))
        }
    }

    /// 1 = full, 0 = empty.
    public static func progress(_ state: TimerState, now: Date) -> Double {
        guard let config = state.config, config.duration > 0 else { return 0 }
        return min(1, max(0, remaining(state, now: now) / config.duration))
    }

    public static func isElapsed(_ state: TimerState, now: Date) -> Bool {
        guard case let .running(_, _, endsAt) = state else { return false }
        return endsAt <= now
    }

    /// Reconcile a restored or backgrounded timer with the wall clock. A running
    /// timer whose `endsAt` has passed becomes Complete with the chime unplayed,
    /// so the caller can play it exactly once.
    public static func reconcile(_ state: TimerState, now: Date) -> TimerState {
        isElapsed(state, now: now) ? complete(state) : state
    }

    public static func formatRemaining(_ seconds: TimeInterval) -> String {
        let total = Int(max(0, seconds).rounded(.up))
        return String(format: "%d:%02d", total / 60, total % 60)
    }

    public static func formatDuration(_ seconds: TimeInterval) -> String {
        let minutes = Int((seconds / 60).rounded())
        return minutes == 1 ? "1 minute" : "\(minutes) minutes"
    }

    /// Coarse wording for VoiceOver, never a per-second countdown.
    /// Same words as the PWA's `describeProgress`.
    public static func describeProgress(_ progress: Double) -> String {
        if progress >= 1 { return "All of the time is left" }
        if progress > 0.7 { return "Lots of time left" }
        if progress > 0.35 { return "Some time left" }
        if progress > 0 { return "A little time left" }
        return "No time left"
    }
}
