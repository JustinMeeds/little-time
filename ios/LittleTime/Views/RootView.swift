import SwiftUI

/// State → screen routing (the PWA's App.tsx switch).
struct RootView: View {
    @Environment(AppModel.self) private var model
    @State private var showSettings = false

    init() {}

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
            let wait = endsAt.timeIntervalSinceNow
            if wait > 0 { try? await Task.sleep(for: .seconds(wait)) }
            guard !Task.isCancelled else { return }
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
