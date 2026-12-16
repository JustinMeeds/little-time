import Foundation

/// The three ways time can be seen getting smaller. Same ids as the PWA.
public enum VisualizerID: String, Codable, CaseIterable, Sendable {
    case clock, drain, moon

    public var label: String {
        switch self {
        case .clock: "Clock"
        case .drain: "Drain"
        case .moon: "Moon"
        }
    }
}

/// What comes next, shown as a small picture on Ready and All done.
public enum ActivityID: String, Codable, CaseIterable, Sendable {
    case bath, eat, bed, cleanup, dressed, car, books, outside

    public var label: String {
        switch self {
        case .bath: "Bath"
        case .eat: "Eat"
        case .bed: "Bed"
        case .cleanup: "Clean up"
        case .dressed: "Shoes"
        case .car: "Car"
        case .books: "Books"
        case .outside: "Outside"
        }
    }

    /// SF Symbol stand-ins for the PWA's Lucide icons.
    public var symbol: String {
        switch self {
        case .bath: "bathtub"
        case .eat: "fork.knife"
        case .bed: "bed.double"
        case .cleanup: "trash"
        case .dressed: "shoe"
        case .car: "car"
        case .books: "book"
        case .outside: "tree"
        }
    }
}

/// What the parent configures for one timer.
public struct TimerConfig: Codable, Equatable, Sendable {
    public var duration: TimeInterval
    public var visualizer: VisualizerID
    public var activity: ActivityID?

    public init(duration: TimeInterval, visualizer: VisualizerID, activity: ActivityID?) {
        self.duration = duration
        self.visualizer = visualizer
        self.activity = activity
    }

    public static let minMinutes = 1
    public static let maxMinutes = 60
    public static let presetMinutes = [1, 2, 3, 5, 10, 15]

    public var isValid: Bool {
        duration.isFinite
            && duration >= TimeInterval(Self.minMinutes * 60)
            && duration <= TimeInterval(Self.maxMinutes * 60)
    }
}

public struct Settings: Codable, Equatable, Sendable {
    public var defaultVisualizer: VisualizerID = .clock
    public var showCountdown = true
    public var completionSound = true
    public var keepAwake = true

    public init() {}
}
