import SwiftUI

/// State → screen routing (the PWA's App.tsx switch).
struct RootView: View {
    @Environment(AppModel.self) private var model
    @State private var showSettings: Bool

    init() {
        #if DEBUG
        // For ios/scripts/screenshots.py, which can't press and hold.
        _showSettings = State(initialValue: UserDefaults.standard.bool(forKey: "littletime.debugSettings"))
        #else
        _showSettings = State(initialValue: false)
        #endif
    }

    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            switch model.state {
            case .setup:
                SetupView(onOpenSettings: { showSettings = true })
            case let .ready(config):
                ReadyView(config: config)
            case .running, .paused:
                TimerView()
            case let .complete(config, _):
                CompleteView(config: config)
            }
        }
        .foregroundStyle(Theme.ink)
        .animation(.easeInOut(duration: 0.25), value: phaseKey)
        // Sleep until the end time, then let the engine decide. Re-armed on any
        // change to endsAt (pause, resume, restart), cancelled when it goes away.
        .task(id: model.endsAt) {
            guard let endsAt = model.endsAt else { return }
            // A loop, because a sleep can end a hair before the wall clock gets
            // there (or the clock can be changed), and waking early once would
            // leave the timer stuck at 0:00.
            while case let wait = endsAt.timeIntervalSinceNow, wait > 0 {
                do { try await Task.sleep(for: .seconds(wait)) } catch { return }
            }
            model.reconcile()
        }
        .sheet(isPresented: $showSettings) { SettingsView() }
    }

    private var phaseKey: String {
        switch model.state {
        case .setup: "setup"
        case .ready: "ready"
        case .running, .paused: "timer"
        case .complete: "complete"
        }
    }
}
