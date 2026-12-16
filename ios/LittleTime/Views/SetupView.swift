import SwiftUI

/// The adult form: how long, which shape, what comes next.
struct SetupView: View {
    @Environment(AppModel.self) private var model
    let onOpenSettings: () -> Void

    init(onOpenSettings: @escaping () -> Void) {
        self.onOpenSettings = onOpenSettings
    }

    var body: some View {
        @Bindable var model = model
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                HoldButton(action: onOpenSettings) {
                    Text("Little Time")
                        .font(.system(.title2, design: .rounded, weight: .semibold))
                        .foregroundStyle(Theme.sageDeep)
                }
                .accessibilityHint("Hold for parent settings")

                section("How long") {
                    minutes
                }

                section("Shape") {
                    Picker("Shape", selection: $model.draft.visualizer) {
                        ForEach(VisualizerID.allCases, id: \.self) { Text($0.label).tag($0) }
                    }
                    .pickerStyle(.segmented)
                }

                section("Then") {
                    activities
                }

                Button {
                    model.makeReady()
                } label: {
                    Text("Ready")
                        .font(.system(.title3, design: .rounded, weight: .semibold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                }
                .buttonStyle(.borderedProminent)
                .tint(Theme.sage)
            }
            .padding(20)
        }
    }

    private var minutes: some View {
        @Bindable var model = model
        let current = Int((model.draft.duration / 60).rounded())
        return VStack(alignment: .leading, spacing: 12) {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3), spacing: 10) {
                ForEach(TimerConfig.presetMinutes, id: \.self) { m in
                    chip("\(m) min", selected: m == current) { model.draft.duration = TimeInterval(m * 60) }
                }
            }
            Stepper(
                TimerEngine.formatDuration(model.draft.duration),
                value: Binding(
                    get: { current },
                    set: { model.draft.duration = TimeInterval($0 * 60) }
                ),
                in: TimerConfig.minMinutes...TimerConfig.maxMinutes
            )
        }
    }

    private var activities: some View {
        @Bindable var model = model
        return LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 10) {
            ForEach(ActivityID.allCases, id: \.self) { a in
                let selected = model.draft.activity == a
                Button {
                    model.draft.activity = selected ? nil : a
                } label: {
                    VStack(spacing: 6) {
                        Image(systemName: a.symbol).font(.title3)
                        Text(a.label).font(.caption)
                    }
                    .frame(maxWidth: .infinity, minHeight: 64)
                    .background(selected ? Theme.sage : Theme.surface, in: .rect(cornerRadius: 14))
                    .foregroundStyle(selected ? Theme.surface : Theme.ink)
                    .overlay(RoundedRectangle(cornerRadius: 14).stroke(Theme.line, lineWidth: selected ? 0 : 1.5))
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
    }

    private func chip(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(.body, design: .rounded, weight: .medium))
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(selected ? Theme.sage : Theme.surface, in: .rect(cornerRadius: 14))
                .foregroundStyle(selected ? Theme.surface : Theme.ink)
                .overlay(RoundedRectangle(cornerRadius: 14).stroke(Theme.line, lineWidth: selected ? 0 : 1.5))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.headline).foregroundStyle(Theme.inkSoft)
            content()
        }
    }
}
