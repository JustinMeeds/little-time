import Foundation

/// Defensive load/save. Anything malformed comes back as Setup or defaults:
/// corrupted storage must never crash the app.
public struct Persistence {
    public static let timerKey = "littletime.timer"
    public static let settingsKey = "littletime.settings"
    public static let draftKey = "littletime.draft"

    private let defaults: UserDefaults

    public init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    public func loadTimer() -> TimerState {
        guard let state: TimerState = decode(Self.timerKey), state.config?.isValid ?? true else {
            return .setup
        }
        return state
    }

    public func saveTimer(_ state: TimerState) {
        if state == .setup {
            defaults.removeObject(forKey: Self.timerKey)
        } else {
            encode(state, Self.timerKey)
        }
    }

    public func loadSettings() -> Settings { decode(Self.settingsKey) ?? Settings() }
    public func saveSettings(_ settings: Settings) { encode(settings, Self.settingsKey) }

    /// The Setup form's last choices.
    public func loadDraft(fallback: TimerConfig) -> TimerConfig {
        guard let draft: TimerConfig = decode(Self.draftKey), draft.isValid else { return fallback }
        return draft
    }

    public func saveDraft(_ config: TimerConfig) { encode(config, Self.draftKey) }

    private func decode<T: Decodable>(_ key: String) -> T? {
        guard let data = defaults.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }

    private func encode<T: Encodable>(_ value: T, _ key: String) {
        guard let data = try? JSONEncoder().encode(value) else { return }
        defaults.set(data, forKey: key)
    }
}
