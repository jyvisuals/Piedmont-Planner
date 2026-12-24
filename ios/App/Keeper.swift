import BackgroundTasks
import Foundation
import UserNotifications
import WidgetKit

/// Holds what the app remembers, fetches weather, and keeps the alerts and the widget up to date.
@MainActor
final class Keeper {
    static let shared = Keeper()
    nonisolated static let refreshID = (Bundle.main.bundleIdentifier ?? "planner") + ".refresh"

    let shelf: Shelf
    let engine: Engine?
    private(set) var saved: Saved
    private var looking: Task<Bool, Never>?
    private var widgetSoon: Task<Void, Never>?

    init(shelf: Shelf = .home, engine: Engine? = Engine()) {
        #if DEBUG
        if ProcessInfo.processInfo.environment["PLANNER_RESET"] == "1" { shelf.clear() }
        #endif
        self.shelf = shelf
        self.engine = engine
        saved = shelf.read()
    }

    /// Returns false if the phone couldn't save it, so the page can say so.
    @discardableResult
    func set(_ key: String, _ json: String) -> Bool {
        guard key.hasPrefix("pp-"), Saved.isJSON(json) else { return false }
        guard saved.values[key] != json else { return true }
        saved.values[key] = json
        return keep()
    }

    private func keep() -> Bool {
        do { try shelf.write(saved) } catch { return false }
        // Ticking off five jobs in a row shouldn't redraw the widget five times.
        widgetSoon?.cancel()
        widgetSoon = Task {
            try? await Task.sleep(for: .seconds(1))
            if !Task.isCancelled { WidgetCenter.shared.reloadAllTimelines() }
        }
        return true
    }

    /// True if the forecast changed.
    func freshWeather(olderThan hours: Double) async -> Bool {
        if let looking { return await looking.value }
        guard let engine, Sky.age(of: saved.weather, now: Clock.now) > hours else { return false }
        let look = Task { () -> Bool in
            guard let fresh = await Sky.fetch(with: engine, now: Clock.now) else { return false }
            saved.weather = fresh
            _ = keep()
            await scheduleAlerts()
            return true
        }
        looking = look
        defer { looking = nil }
        return await look.value
    }

    // MARK: Frost alerts

    /// Turns alerts on or off and says where they ended up. iOS asks the person the first time.
    func setAlerts(_ on: Bool) async -> Bool {
        var on = on
        if on { on = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false }
        saved.alerts = on
        _ = keep()
        await scheduleAlerts()
        return on
    }

    /// Alerts can also be turned off in the phone's Settings, so ask rather than assume.
    func alertsAreOn() async -> Bool {
        guard saved.alerts else { return false }
        return await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .authorized
    }

    static func requests(for alerts: [FrostAlert]) -> [UNNotificationRequest] {
        alerts.map { alert in
            let content = UNMutableNotificationContent()
            content.title = alert.title
            content.body = alert.body
            content.sound = .default
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: Date(timeIntervalSince1970: alert.at / 1000))
            return UNNotificationRequest(identifier: alert.id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false))
        }
    }

    /// One alert per cold spell. If this spell's alert has already gone off, stay quiet.
    static func due(_ saved: Saved, alerts: [FrostAlert], now: Date) -> (saved: Saved, alerts: [FrostAlert]) {
        var saved = saved
        let gone = (saved.planned ?? []).filter { $0 <= now.timeIntervalSince1970 * 1000 }
        saved.told = (gone + [saved.told].compactMap { $0 }).max()
        let fresh = alerts.filter { alert in saved.told.map { $0 < alert.from } ?? true }
        saved.planned = fresh.map(\.at)
        return (saved, fresh)
    }

    /// Replaces every waiting frost alert with what the newest forecast says.
    func scheduleAlerts() async {
        let center = UNUserNotificationCenter.current()
        let waiting = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix("frost-") }
        center.removePendingNotificationRequests(withIdentifiers: waiting)
        let due = Self.due(saved, alerts: saved.alerts ? engine?.alerts(saved, now: Clock.now) ?? [] : [], now: Clock.now)
        saved = due.saved
        _ = keep()
        for request in Self.requests(for: due.alerts) { try? await center.add(request) }
    }

    func planNextLook() {
        let request = BGAppRefreshTaskRequest(identifier: Self.refreshID)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 3 * 3600)
        try? BGTaskScheduler.shared.submit(request)
    }
}
