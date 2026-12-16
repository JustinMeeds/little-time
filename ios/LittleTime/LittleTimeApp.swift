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
        }
        .onChange(of: scenePhase) { _, phase in
            // The wall clock is the source of truth: coming back to the
            // foreground lands on the right state, and on All done if it
            // expired while away (the notification already chimed).
            model.sceneChanged(active: phase == .active)
        }
    }
}
