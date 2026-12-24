import BackgroundTasks
import SwiftUI

@main
struct PlannerApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            PlannerScreen().ignoresSafeArea()
        }
        .onChange(of: phase) { _, now in
            if now == .background { Keeper.shared.planNextLook() }
        }
        // iOS wakes the app now and then to look for newer weather, so frost alerts stay right even if it's never opened.
        .backgroundTask(.appRefresh(Keeper.refreshID)) {
            await Keeper.shared.planNextLook()
            _ = await Keeper.shared.freshWeather(olderThan: 2)
        }
    }
}
