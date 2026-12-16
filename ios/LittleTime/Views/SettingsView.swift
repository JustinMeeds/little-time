import SwiftUI

/// Parent Settings, reached by holding the wordmark on Setup.
struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var previewChime = Chime()

    init() {}

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            Form {
                Picker("Default shape", selection: $model.settings.defaultVisualizer) {
                    ForEach(VisualizerID.allCases, id: \.self) { Text($0.label).tag($0) }
                }
                .onChange(of: model.settings.defaultVisualizer) { _, v in model.draft.visualizer = v }
                Toggle("Show minutes and seconds", isOn: $model.settings.showCountdown)
                Toggle("Chime when done", isOn: $model.settings.completionSound)
                Button("Preview chime") { previewChime.play() }
                Toggle("Keep screen on while running", isOn: $model.settings.keepAwake)
                Section {
                    Text("To keep your child in Little Time, turn on Guided Access in Settings › Accessibility, then triple-click the side button.")
                        .font(.footnote)
                        .foregroundStyle(Theme.inkSoft)
                }
            }
            .navigationTitle("Parent settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Done") { dismiss() } }
        }
    }
}
