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
                HoldButton("Back to setup", action: model.backToSetup) {
                    Label("Back", systemImage: "chevron.left")
                        .font(.subheadline)
                        .foregroundStyle(Theme.inkSoft)
                        .padding(8)
                }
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

            Text("Tap to start")
                .font(.headline)
                .foregroundStyle(Theme.inkSoft)
                .accessibilityHidden(true)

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
                ActivityIcon(activity: activity, size: 40)
                Text(activity.label)
            }
            .font(.system(.title3, design: .rounded, weight: .medium))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Then: \(activity.label)")
        }
    }
}

/// The activity's picture, growing with the reader's text size.
struct ActivityIcon: View {
    let activity: ActivityID
    @ScaledMetric private var size: CGFloat

    init(activity: ActivityID, size: CGFloat) {
        self.activity = activity
        _size = ScaledMetric(wrappedValue: size, relativeTo: .title3)
    }

    var body: some View {
        Image(activity.imageName)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}
