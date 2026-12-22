import SwiftUI

@main
struct LittleTimeApp: App {
    @State private var model = AppModel()
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .preferredColorScheme(.light)
                .task { await model.purchases.start() }
        }
        .onChange(of: scenePhase) { _, phase in
            // The wall clock is the source of truth: coming back to the
            // foreground lands on the right state, and on All done if it
            // expired while away (the notification already chimed).
            switch phase {
            case .active: model.becameActive()
            case .background: model.enteredBackground()
            case .inactive: break
            @unknown default: break
            }
        }
    }
}
