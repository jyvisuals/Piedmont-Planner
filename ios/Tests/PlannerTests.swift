import SwiftUI
import UserNotifications
import WebKit
import XCTest
@testable import PiedmontPlanner

private func day(_ text: String) -> Date {
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd HH:mm"
    return f.date(from: text)!
}

private func forecast(from start: Date, lows: [Double], soil: Double? = nil) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    let days = lows.enumerated().map { n, lo in "{\"d\":\"\(f.string(from: Calendar.current.date(byAdding: .day, value: n, to: start)!))\",\"lo\":\(lo),\"hi\":\(lo + 20),\"rain\":0}" }
    return "{\"at\":\(start.timeIntervalSince1970 * 1000),\"from\":\"test\",\"days\":[\(days.joined(separator: ","))],\"past\":[],\"soil\":\(soil.map { "\($0)" } ?? "null")}"
}

final class EngineTests: XCTestCase {
    private var engine: Engine!
    override func setUpWithError() throws { engine = try XCTUnwrap(Engine(), "data.js and engine.js must be inside the app") }

    func testFactsForEveryDayOfTheYear() throws {
        for n in stride(from: 0, to: 366, by: 3) {
            let when = Calendar.current.date(byAdding: .day, value: n, to: day("2028-01-01 09:00"))!
            let facts = try XCTUnwrap(engine.facts(Saved(), now: when), "\(when)")
            XCTAssertGreaterThanOrEqual(facts.jobs.count, 2)
            XCTAssertTrue(facts.jobs.allSatisfy { $0.color.hasPrefix("#") })
            XCTAssertTrue(facts.tint.hasPrefix("#"))
        }
    }

    func testFactsFollowTheForecastAndTheDiary() throws {
        let now = day("2027-04-20 09:00")
        var saved = Saved(weather: forecast(from: now, lows: [50, 34, 50], soil: 58))
        var facts = try XCTUnwrap(engine.facts(saved, now: now))
        XCTAssertEqual(facts.frost, "Cover the tender plants tonight.")
        XCTAssertEqual(facts.soil, 58)
        let basil = try XCTUnwrap(basilStarted(now))
        saved.values["pp-picks"] = basil.pick
        facts = try XCTUnwrap(engine.facts(saved, now: now))
        XCTAssertEqual(facts.jobs.first?.text, "Sow basil indoors", "what you picked comes first")
        XCTAssertEqual(facts.jobs.first?.picked, true)
        saved.values["pp-log"] = basil.log
        facts = try XCTUnwrap(engine.facts(saved, now: now))
        XCTAssertFalse(facts.jobs.contains { $0.text == "Sow basil indoors" }, "ticked jobs leave the widget")
    }

    /// The diary points at plants by number, so look the number up rather than trust it here.
    private func basilStarted(_ now: Date) -> (log: String, pick: String)? {
        let url = Bundle.main.url(forResource: "data", withExtension: "js", subdirectory: "phone")!
        let lines = try! String(contentsOf: url, encoding: .utf8).components(separatedBy: "\n").filter { $0.hasPrefix("{\"n\":") }
        guard let i = lines.firstIndex(where: { $0.hasPrefix("{\"n\":\"Basil\"") }) else { return nil }
        let c = Calendar.current.dateComponents([.year, .month, .day], from: now)
        let at = now.timeIntervalSince1970 * 1000
        return ("[{\"k\":\"si|\(i)\",\"t\":\"Basil\",\"s\":\(c.year! * 24 + (c.month! - 1) * 2 + (c.day! > 15 ? 1 : 0)),\"at\":\(at)}]", "{\"si|\(i)\":{\"at\":\(at)}}")
    }

    @MainActor func testAlertsLandAtFourInTheAfternoonOfColdNights() throws {
        let now = day("2026-12-24 09:00")
        let alerts = engine.alerts(Saved(weather: forecast(from: now, lows: [40, 22, 40, 24])), now: now)
        XCTAssertEqual(alerts.map(\.title), ["Cover the beds tonight", "Cover the beds tonight"])
        XCTAssertEqual(alerts.map(\.body), ["Down to 22°.", "Down to 24°. That’s Thursday’s forecast."])
        let requests = Keeper.requests(for: alerts)
        let when = try requests.map { try XCTUnwrap(($0.trigger as? UNCalendarNotificationTrigger)?.dateComponents) }
        XCTAssertEqual(when.map(\.day), [24, 26])
        XCTAssertEqual(when.map(\.hour), [16, 16])
        XCTAssertTrue(engine.alerts(Saved(), now: now).isEmpty)
    }

    /// Four cold nights, one alert. The next morning's forecast doesn't bring it back.
    @MainActor func testAColdSpellIsOneAlert() throws {
        let monday = day("2026-12-24 09:00"), tuesday = day("2026-12-25 09:00")
        var saved = Saved(alerts: true, weather: forecast(from: monday, lows: [40, 22, 20, 24, 23, 40]))
        let first = Keeper.due(saved, alerts: engine.alerts(saved, now: monday), now: monday)
        XCTAssertEqual(first.alerts.map(\.body), ["Down to 22°. Leave them on through Sunday night."])
        saved = first.saved
        saved.weather = forecast(from: tuesday, lows: [22, 20, 24, 23, 40])
        let again = engine.alerts(saved, now: tuesday)
        XCTAssertEqual(again.count, 1)
        XCTAssertTrue(Keeper.due(saved, alerts: again, now: tuesday).alerts.isEmpty, "it already told you")
        XCTAssertEqual(Keeper.due(Saved(alerts: true), alerts: again, now: tuesday).alerts.count, 1, "unless it never got the chance")
    }

    func testNonsenseIsRefused() {
        XCTAssertNil(engine.weather(from: "<html>busy</html>", now: .now))
        XCTAssertNil(engine.weather(from: "{\"error\":true}", now: .now))
        XCTAssertNotNil(engine.facts(Saved(values: ["pp-log": "not json"], weather: "also not"), now: .now))
        XCTAssertEqual(Sky.age(of: "junk", now: .now), .infinity)
    }

    /// The real service, asked once. Skipped if this Mac has no way out to the internet.
    func testLiveForecast() async throws {
        let url = try XCTUnwrap(engine.weatherURL)
        guard let (data, response) = try? await URLSession.shared.data(from: url) else { throw XCTSkip("no internet") }
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw XCTSkip("Open-Meteo said \((response as? HTTPURLResponse)?.statusCode ?? 0)") }
        let weather = try XCTUnwrap(engine.weather(from: String(decoding: data, as: UTF8.self), now: .now), String(decoding: data.prefix(300), as: UTF8.self))
        XCTAssertLessThan(Sky.age(of: weather, now: .now), 0.1)
        let facts = try XCTUnwrap(engine.facts(Saved(weather: weather), now: .now))
        XCTAssertEqual(facts.soilFrom, "soil now")
        print("LIVE FORECAST: \(facts.frost) \(facts.more) Soil \(facts.soil)°")
    }
}

final class ShelfTests: XCTestCase {
    private var shelf: Shelf!
    override func setUp() { shelf = Shelf(folder: FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)) }
    override func tearDown() { shelf.clear() }

    func testRoundTrip() throws {
        let saved = Saved(values: ["pp-log": "[{\"k\":\"own1\",\"t\":\"Peach & <b>fig</b> 🍑\"}]", "pp-flowers": "false"], alerts: true, weather: "{\"at\":1}")
        try shelf.write(saved)
        XCTAssertEqual(shelf.read(), saved)
    }

    /// What the app before this one wrote still opens.
    func testAnOlderFileStillOpens() throws {
        try FileManager.default.createDirectory(at: shelf.folder, withIntermediateDirectories: true)
        try Data("{\"values\":{\"pp-log\":\"[{\\\"k\\\":\\\"own1\\\",\\\"t\\\":\\\"Peach\\\",\\\"s\\\":48647,\\\"at\\\":1}]\"},\"alerts\":true}".utf8).write(to: shelf.folder.appendingPathComponent("planner.json"))
        let saved = shelf.read()
        XCTAssertTrue(saved.values["pp-log"]?.contains("Peach") ?? false)
        XCTAssertTrue(saved.alerts)
        XCTAssertNil(saved.told)
    }

    func testADamagedFileIsSetAsideNotOverwritten() throws {
        try FileManager.default.createDirectory(at: shelf.folder, withIntermediateDirectories: true)
        try Data("{\"values\":".utf8).write(to: shelf.folder.appendingPathComponent("planner.json"))
        XCTAssertEqual(shelf.read(), Saved())
        XCTAssertTrue(FileManager.default.fileExists(atPath: shelf.folder.appendingPathComponent("planner-unreadable.json").path))
    }

    func testNothingCanBreakOutOfTheScript() throws {
        let saved = Saved(values: ["pp-log": "[{\"t\":\"</script><script>alert(1)</script>\u{2028}\"}]", "pp-seed": "oops"])
        XCTAssertFalse(saved.script.contains("<"))
        XCTAssertFalse(saved.script.contains("\u{2028}"))
        XCTAssertFalse(saved.script.contains("pp-seed"), "broken entries are left out")
        let back = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(saved.script.utf8)) as? [String: [[String: String]]])
        XCTAssertEqual(back["pp-log"]?.first?["t"], "</script><script>alert(1)</script>\u{2028}")
    }

    @MainActor func testKeeperOnlyTakesPlannerEntries() {
        let keeper = Keeper(shelf: shelf, engine: nil)
        XCTAssertTrue(keeper.set("pp-log", "[]"))
        XCTAssertFalse(keeper.set("other", "[]"))
        XCTAssertFalse(keeper.set("pp-log", "[broken"))
        XCTAssertEqual(shelf.read().values, ["pp-log": "[]"])
    }

    func testSharedSpaceIsThere() {
        let group = Bundle.main.object(forInfoDictionaryKey: "PlannerGroup") as? String
        XCTAssertEqual(group, "group.com.jyvisuals.piedmontplanner.dev")
        XCTAssertNotNil(FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group ?? ""), "the widget reads the diary from here")
    }
}

final class PageTests: XCTestCase {
    @MainActor func testPageFilesStayInTheirFolder() throws {
        let files = PageFiles { "window.__plannerSaved={}" }
        for name in ["index.html", "style.css", "posters.css", "data.js", "engine.js", "best.js", "pics.js", "how.js", "today.js", "posters.js", "app.js", "fonts/figtree-latin-700-normal.woff2", "fonts/big-shoulders-display-latin-900-normal.woff2"] {
            XCTAssertNotNil(files.file(for: URL(string: "planner://app/\(name)")!), name)
        }
        for bad in ["planner://app/../Info.plist", "planner://app/%2e%2e/PlannerInfo.html", "planner://app/missing.js", "https://example.com/index.html"] { XCTAssertNil(files.file(for: URL(string: bad)!), bad) }
        let page = String(decoding: try XCTUnwrap(files.file(for: PageFiles.start)).0, as: UTF8.self)
        XCTAssertTrue(page.contains("window.__plannerSaved={}"))
    }
}

/// Draws the widget at real sizes and keeps the pictures, so a person can look at them.
@MainActor
final class WidgetPictures: XCTestCase {
    func testDraw() throws {
        let engine = try XCTUnwrap(Engine())
        let cases: [(String, Date, String?)] = [
            ("winter", day("2026-12-24 09:00"), nil),
            ("freeze", day("2026-12-24 09:00"), forecast(from: day("2026-12-24 09:00"), lows: [40, 22, 30])),
            ("spring", day("2027-04-20 09:00"), forecast(from: day("2027-04-20 09:00"), lows: [50, 46, 50, 51, 52, 50, 49, 50], soil: 62)),
            ("october", day("2027-10-20 09:00"), nil)
        ]
        for (name, now, weather) in cases {
            let facts = try XCTUnwrap(engine.facts(Saved(weather: weather), now: now))
            for (size, view) in [(CGSize(width: 158, height: 158), AnyView(NextView(facts: facts))), (CGSize(width: 338, height: 158), AnyView(MediumView(facts: facts))), (CGSize(width: 141, height: 141), AnyView(NextView(facts: facts))), (CGSize(width: 292, height: 141), AnyView(MediumView(facts: facts)))] {
                let renderer = ImageRenderer(content: view.frame(width: size.width, height: size.height).clipShape(RoundedRectangle(cornerRadius: 22)))
                renderer.scale = 3
                let picture = XCTAttachment(image: try XCTUnwrap(renderer.uiImage))
                picture.name = "widget-\(name)-\(Int(size.width))x\(Int(size.height))"
                picture.lifetime = .keepAlways
                add(picture)
            }
        }
    }
}
