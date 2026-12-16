import SwiftUI

/// Running and paused. A single large object with nothing to poke; adult
/// controls hide behind a held bar.
struct TimerView: View {
    @Environment(AppModel.self) private var model
    @State private var showControls = false

    init() {}

    var body: some View {
        let state = model.state
        VStack(spacing: 24) {
            Spacer()
            // Redraw every frame while running; frozen while paused.
            TimelineView(.animation(minimumInterval: 1.0 / 30, paused: !state.isRunning)) { context in
                let now = context.date
                VStack(spacing: 20) {
                    VisualizerView(
                        kind: state.config?.visualizer ?? .clock,
                        progress: TimerEngine.progress(state, now: now)
                    )
                    .padding(.horizontal, 24)
                    if model.settings.showCountdown {
                        Text(TimerEngine.formatRemaining(TimerEngine.remaining(state, now: now)))
                            .font(.system(.title3, design: .rounded).monospacedDigit())
                            .foregroundStyle(Theme.inkSoft)
                    }
                }
            }
            if case .paused = state {
                Text("Paused").font(.headline).foregroundStyle(Theme.inkSoft)
            }
            Spacer()
            ThenLabel(activity: state.config?.activity)
            controls
        }
        .padding(20)
    }

    @ViewBuilder private var controls: some View {
        if showControls {
            HStack(spacing: 12) {
                if case .paused = model.state {
                    Button("Resume") { model.resume() }
                } else {
                    Button("Pause") { model.pause() }
                }
                HoldButton(duration: 0.8, action: model.restart) { pill("Restart") }
                HoldButton(duration: 0.8, action: model.end) { pill("End") }
                Button("Hide") { showControls = false }
            }
            .buttonStyle(.bordered)
            .tint(Theme.sageDeep)
        } else {
            HoldButton(action: { showControls = true }) {
                Capsule()
                    .fill(Theme.line)
                    .frame(width: 72, height: 6)
                    .padding(16)
            }
            .accessibilityLabel("Parent controls")
            .accessibilityHint("Hold to show pause, restart and end")
        }
    }

    private func pill(_ title: String) -> some View {
        Text(title)
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .overlay(Capsule().stroke(Theme.sageDeep, lineWidth: 1))
            .foregroundStyle(Theme.sageDeep)
    }
}
