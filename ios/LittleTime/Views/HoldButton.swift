import SwiftUI

/// Adult-only gestures are press-and-hold, so a child's tap does nothing.
/// Fires once after `duration`, with a light haptic.
struct HoldButton<Label: View>: View {
    let name: String
    var duration: Double = 1.0
    let action: () -> Void
    let label: () -> Label
    @State private var fired = 0

    /// `name` is what VoiceOver says; its double-tap acts at once, no hold.
    init(_ name: String, duration: Double = 1.0, action: @escaping () -> Void, @ViewBuilder label: @escaping () -> Label) {
        self.name = name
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
            .accessibilityElement()
            .accessibilityLabel(name)
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { action() }
    }
}
