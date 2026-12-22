import SwiftUI

/// The adult form: how long, which shape, what comes next.
struct SetupView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize
    let onOpenSettings: () -> Void

    init(onOpenSettings: @escaping () -> Void) {
        self.onOpenSettings = onOpenSettings
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                HoldButton("Little Time, parent settings", action: onOpenSettings) {
                    Text("Little Time")
                        .font(.system(.title2, design: .rounded, weight: .semibold))
                        .foregroundStyle(Theme.sageDeep)
                }

                section("How long") {
                    minutes
                }

                section("Shape") {
                    shapes
                }

                section("Then") {
                    activities
                }

                if model.access == .free {
                    // Points at the unlock without selling on this screen.
                    Label(
                        "Comes with Full Access. Hold “Little Time” at the top to open Parent settings.",
                        systemImage: "lock.fill"
                    )
                    .font(.footnote)
                    .foregroundStyle(Theme.inkSoft)
                }

                Button {
                    model.makeReady()
                } label: {
                    Text("Ready")
                        .font(.system(.title3, design: .rounded, weight: .semibold))
                        .foregroundStyle(Theme.surface)
                        .frame(maxWidth: .infinity, minHeight: 56)
                }
                .buttonStyle(.borderedProminent)
                .tint(Theme.sage)
            }
            .padding(20)
        }
    }

    private var minutes: some View {
        let current = Int((model.setup.duration / 60).rounded())
        return VStack(alignment: .leading, spacing: 12) {
            grid(columns: 3) {
                ForEach(TimerConfig.presetMinutes, id: \.self) { m in
                    tile(
                        TimerEngine.formatDuration(TimeInterval(m * 60)),
                        selected: m == current,
                        action: { model.draft.duration = TimeInterval(m * 60) }
                    ) {
                        Text("\(m) min").font(.system(.body, design: .rounded, weight: .medium))
                    }
                }
            }
            if model.access.allowsCustomMinutes {
                Stepper(
                    TimerEngine.formatDuration(model.setup.duration),
                    value: Binding(
                        get: { current },
                        set: { model.draft.duration = TimeInterval($0 * 60) }
                    ),
                    in: TimerConfig.minMinutes...TimerConfig.maxMinutes
                )
            }
        }
    }

    private var shapes: some View {
        grid(columns: 3) {
            ForEach(VisualizerID.allCases, id: \.self) { shape in
                tile(
                    shape.label,
                    selected: model.setup.visualizer == shape,
                    locked: !model.access.allows(shape),
                    action: { model.draft.visualizer = shape }
                ) {
                    VisualizerView(kind: shape, progress: 0.7)
                        .frame(width: 52, height: 52)
                    Text(shape.label).font(.caption)
                }
            }
        }
    }

    private var activities: some View {
        grid(columns: 4) {
            ForEach(ActivityID.allCases, id: \.self) { activity in
                let selected = model.setup.activity == activity
                tile(
                    activity.label,
                    selected: selected,
                    locked: !model.access.allowsActivities,
                    action: { model.draft.activity = selected ? nil : activity }
                ) {
                    ActivityIcon(activity: activity, size: 30)
                    Text(activity.label).font(.caption)
                }
            }
        }
    }

    private func grid<Content: View>(columns: Int, @ViewBuilder content: () -> Content) -> some View {
        // Two wide columns when large text would truncate in three or four.
        let count = typeSize.isAccessibilitySize ? 2 : columns
        return LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: count), spacing: 10, content: content)
    }

    /// One choice. A locked one can be seen but not pressed.
    private func tile<Content: View>(
        _ name: String,
        selected: Bool,
        locked: Bool = false,
        action: @escaping () -> Void,
        @ViewBuilder content: () -> Content
    ) -> some View {
        Button(action: action) {
            VStack(spacing: 6, content: content)
                .opacity(locked ? 0.45 : 1)
                .padding(.vertical, 8)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(selected ? Theme.selected : Theme.surface, in: .rect(cornerRadius: 14))
                .overlay {
                    RoundedRectangle(cornerRadius: 14)
                        .strokeBorder(selected ? Theme.sageDeep : Theme.line, lineWidth: selected ? 2.5 : 1.5)
                }
                .overlay(alignment: .topTrailing) {
                    if locked {
                        Image(systemName: "lock.fill")
                            .font(.caption2)
                            .foregroundStyle(Theme.inkSoft)
                            .padding(7)
                    }
                }
        }
        .buttonStyle(.plain)
        .disabled(locked)
        .accessibilityLabel(locked ? "\(name), comes with Full Access" : name)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.headline)
                .foregroundStyle(Theme.inkSoft)
                .accessibilityAddTraits(.isHeader)
            content()
        }
    }
}
