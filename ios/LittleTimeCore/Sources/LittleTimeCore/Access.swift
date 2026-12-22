import Foundation

/// What the one-time "Full Access" purchase changes, in one place.
/// The app is a complete timer without it: the Clock, and the preset lengths.
public enum Access: Equatable, Sendable {
    case free, full

    public static let productID = "littletime.fullaccess"

    public func allows(_ visualizer: VisualizerID) -> Bool {
        self == .full || visualizer == .clock
    }

    public var allowsActivities: Bool { self == .full }
    public var allowsCustomMinutes: Bool { self == .full }
}

extension TimerConfig {
    /// The closest timer this access level can start. A no-op for Full Access,
    /// and for anything the free app could have set up itself.
    ///
    /// The parent's saved draft is never rewritten with this, so their choices
    /// are still there if a refunded or unverified purchase comes back.
    public func limited(to access: Access) -> TimerConfig {
        var config = self
        if !access.allows(visualizer) { config.visualizer = .clock }
        if !access.allowsActivities { config.activity = nil }
        if !access.allowsCustomMinutes {
            // On a tie the shorter preset wins: presets are in ascending order.
            let nearest = Self.presetMinutes
                .map { TimeInterval($0 * 60) }
                .min { abs($0 - duration) < abs($1 - duration) }
            config.duration = nearest ?? duration
        }
        return config
    }
}
