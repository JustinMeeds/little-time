import Accessibility
import SwiftUI
import UIKit

/// Nothing left. No rewards, no urgency: just "all done" and what's next.
struct CompleteView: View {
    @Environment(AppModel.self) private var model
    let config: TimerConfig

    init(config: TimerConfig) {
        self.config = config
    }

    var body: some View {
        VStack(spacing: 28) {
            Spacer()
            VisualizerView(kind: config.visualizer, progress: 0)
                .padding(.horizontal, 48)
            Text("All done")
                .font(.system(.largeTitle, design: .rounded, weight: .semibold))
            ThenLabel(activity: config.activity)
            Spacer()
            HStack(spacing: 12) {
                Button { model.restart() } label: { Text("Again").foregroundStyle(Theme.surface) }
                    .buttonStyle(.borderedProminent)
                Button("New timer") { model.end() }
                    .buttonStyle(.bordered)
            }
            .tint(Theme.sage)
            .controlSize(.large)
        }
        .padding(20)
        .onAppear {
            // Only for VoiceOver: posting without it can load the whole
            // accessibility system just as the screen should appear.
            if UIAccessibility.isVoiceOverRunning {
                AccessibilityNotification.Announcement("All done").post()
            }
        }
    }
}
