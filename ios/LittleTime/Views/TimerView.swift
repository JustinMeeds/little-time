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
                .accessibilityElement()
                .accessibilityLabel("Timer")
                .accessibilityValue(TimerEngine.describeProgress(TimerEngine.progress(state, now: now)))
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
            // One row, or two when large text doesn't fit.
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 12) { pauseOrResume; restart; end; hide }
                VStack(spacing: 12) {
                    HStack(spacing: 12) { pauseOrResume; hide }
                    HStack(spacing: 12) { restart; end }
                }
            }
            .buttonStyle(.bordered)
            .tint(Theme.sageDeep)
        } else {
            HoldButton("Show parent controls", action: { showControls = true }) {
                Capsule()
                    .fill(Theme.line)
                    .frame(width: 72, height: 6)
                    .padding(16)
            }
        }
    }

    @ViewBuilder private var pauseOrResume: some View {
        if case .paused = model.state {
            Button("Resume") { model.resume() }
        } else {
            Button("Pause") { model.pause() }
        }
    }

    private var restart: some View {
        HoldButton("Restart", duration: 0.8, action: model.restart) { pill("Restart") }
    }

    private var end: some View {
        HoldButton("End", duration: 0.8, action: model.end) { pill("End") }
    }

    private var hide: some View {
        Button("Hide") { showControls = false }
            .accessibilityLabel("Hide parent controls")
    }

    private func pill(_ title: String) -> some View {
        Text(title)
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .overlay(Capsule().stroke(Theme.sageDeep, lineWidth: 1))
            .foregroundStyle(Theme.sageDeep)
    }
}
