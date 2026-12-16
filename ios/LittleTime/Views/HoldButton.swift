import SwiftUI

/// Adult-only gestures are press-and-hold, so a child's tap does nothing.
/// Fires once after `duration`, with a light haptic.
struct HoldButton<Label: View>: View {
    var duration: Double = 1.0
    let action: () -> Void
    let label: () -> Label
    @State private var fired = 0

    init(duration: Double = 1.0, action: @escaping () -> Void, @ViewBuilder label: @escaping () -> Label) {
        self.duration = duration
        self.action = action
        self.label = label
    }

    var body: some View {
        label()
            .contentShape(Rectangle())
            .onLongPressGesture(minimumDuration: duration) {
                fired += 1
                action()
            }
            .sensoryFeedback(.impact(weight: .light), trigger: fired)
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { action() }
    }
}
