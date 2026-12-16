import SwiftUI

/// The phone has been handed over. One full shape; the child's tap starts it.
struct ReadyView: View {
    @Environment(AppModel.self) private var model
    let config: TimerConfig

    init(config: TimerConfig) {
        self.config = config
    }

    var body: some View {
        VStack(spacing: 24) {
            HStack {
                HoldButton(action: model.backToSetup) {
                    Label("Back", systemImage: "chevron.left")
                        .font(.subheadline)
                        .foregroundStyle(Theme.inkSoft)
                        .padding(8)
                }
                .accessibilityHint("Hold to go back to setup")
                Spacer()
            }

            Spacer()

            VisualizerView(kind: config.visualizer, progress: 1)
                .padding(.horizontal, 24)
                .contentShape(Rectangle())
                // Start on lift, however long or wobbly the touch was (the PWA's
                // PR #2: a toddler's press drifts and lingers; a plain tap
                // gesture would reject it).
                .gesture(DragGesture(minimumDistance: 0).onEnded { _ in model.start() })
                .accessibilityElement()
                .accessibilityLabel("Start the timer")
                .accessibilityAddTraits(.isButton)
                .accessibilityAction { model.start() }

            Text("Tap to start").font(.headline).foregroundStyle(Theme.inkSoft)

            Spacer()

            ThenLabel(activity: config.activity)
        }
        .padding(20)
    }
}

/// "Then: Bath" with its picture, or nothing.
struct ThenLabel: View {
    let activity: ActivityID?
    var body: some View {
        if let activity {
            HStack(spacing: 10) {
                Text("Then").foregroundStyle(Theme.inkSoft)
                Image(systemName: activity.symbol)
                Text(activity.label)
            }
            .font(.system(.title3, design: .rounded, weight: .medium))
        }
    }
}
