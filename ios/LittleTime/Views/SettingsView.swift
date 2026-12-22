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
                if model.access == .full {
                    Picker("Default shape", selection: $model.settings.defaultVisualizer) {
                        ForEach(VisualizerID.allCases, id: \.self) { Text($0.label).tag($0) }
                    }
                    .onChange(of: model.settings.defaultVisualizer) { _, v in model.draft.visualizer = v }
                }
                Toggle("Show minutes and seconds", isOn: $model.settings.showCountdown)
                Toggle("Chime when done", isOn: $model.settings.completionSound)
                Button("Preview chime") { previewChime.play() }
                Toggle("Keep screen on while running", isOn: $model.settings.keepAwake)
                fullAccess
                Section("Keep your child in Little Time") {
                    Text("Turn on Guided Access in Settings › Accessibility, then triple-click the side button.")
                        .font(.footnote)
                        .foregroundStyle(Theme.inkSoft)
                }
                Section("Privacy") {
                    Text("Little Time collects nothing. There are no accounts, ads or analytics, and your settings stay on this iPhone. If you buy Full Access, Apple handles the purchase.")
                        .font(.footnote)
                        .foregroundStyle(Theme.inkSoft)
                    Link("Privacy policy", destination: URL(string: "https://justinmeeds.com/projects/little-time/privacy")!)
                    Link("Support", destination: URL(string: "https://justinmeeds.com/projects/little-time/support")!)
                }
            }
            .tint(Theme.sageDeep)
            .task { await model.purchases.loadProduct() }
            .navigationTitle("Parent settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Done") { dismiss() } }
        }
    }

    /// The only place in the app that shows a price.
    private var fullAccess: some View {
        let purchases = model.purchases
        return Section {
            if model.access == .full {
                Label("Full Access is unlocked", systemImage: "checkmark.seal.fill")
                    .foregroundStyle(Theme.sageDeep)
            } else {
                Text("One payment, no subscription. Adds the Drain and Moon shapes, a picture of what comes next, and any length from 1 to 60 minutes.")
                    .font(.footnote)
                    .foregroundStyle(Theme.inkSoft)
                Button {
                    Task { await purchases.purchase() }
                } label: {
                    HStack {
                        Text("Unlock Full Access")
                        Spacer()
                        if let price = purchases.price {
                            Text(price).foregroundStyle(Theme.inkSoft)
                        }
                    }
                }
                .disabled(purchases.price == nil || purchases.isWorking)
                Button("Restore purchase") {
                    Task { await purchases.restore() }
                }
                .disabled(purchases.isWorking)
            }
            if purchases.isWorking {
                ProgressView().accessibilityLabel("Working")
            }
            if let message = purchases.message {
                Text(message).font(.footnote)
            }
        } header: {
            Text("Full Access")
        } footer: {
            if model.access == .free, purchases.price == nil {
                Text("The App Store isn’t available right now. The free timer keeps working.")
            }
        }
    }
}
