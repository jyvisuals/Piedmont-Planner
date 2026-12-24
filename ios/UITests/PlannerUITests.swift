import XCTest

final class PlannerUITests: XCTestCase {
    private var app: XCUIApplication!
    /// 9 in the morning on December 24, 2026, wherever this Mac is.
    private let now = Calendar.current.date(from: DateComponents(year: 2026, month: 12, day: 24, hour: 9))!

    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchEnvironment = ["PLANNER_FOLDER": "ui-\(UUID().uuidString)", "PLANNER_NOW": "\(now.timeIntervalSince1970 * 1000)", "PLANNER_WEATHER": weather(lows: [40, 22, 30, 41, 40, 42, 43, 44, 41]), "PLANNER_RESET": "1"]
    }

    private func weather(lows: [Int]) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        let days = lows.enumerated().map { n, lo in "{\"d\":\"\(f.string(from: Calendar.current.date(byAdding: .day, value: n, to: now)!))\",\"lo\":\(lo),\"hi\":\(lo + 20),\"rain\":0.1}" }
        return "{\"at\":\(now.timeIntervalSince1970 * 1000),\"from\":\"test\",\"days\":[\(days.joined(separator: ","))],\"past\":[],\"soil\":44.2}"
    }

    private func shot(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    private var web: XCUIElement { app.webViews.firstMatch }
    private func button(_ starts: String) -> XCUIElement { web.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", starts)).firstMatch }
    private func words(_ has: String) -> XCUIElement { web.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", has)).firstMatch }

    func testAWeekInTheGarden() {
        app.launch()
        XCTAssertTrue(words("Late December").waitForExistence(timeout: 20))
        XCTAssertTrue(button("Cover the beds tonight").waitForExistence(timeout: 10), "the forecast reached the page")
        shot("1-today")

        // Mark something done, then quit. It must still be done.
        let onions = button("Done: Bulb onions")
        XCTAssertTrue(onions.waitForExistence(timeout: 5))
        onions.tap()
        sleep(1)
        app.terminate()
        app.launchEnvironment["PLANNER_RESET"] = nil
        app.launch()
        XCTAssertTrue(button("Diary").waitForExistence(timeout: 20))
        button("Diary").tap()
        XCTAssertTrue(words("Started bulb onions indoors").waitForExistence(timeout: 5), "the diary survives quitting")
        shot("2-diary")

        // Write a note with the real keyboard.
        let note = web.textFields.firstMatch
        note.tap()
        note.typeText("Fixed the gate")
        shot("3-typing")
        button("Add").tap()
        XCTAssertTrue(words("Fixed the gate").waitForExistence(timeout: 5))

        // The share sheet opens with a copy.
        button("Save a copy").tap()
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 10) || app.navigationBars["UIActivityContentView"].waitForExistence(timeout: 5), "share sheet")
        sleep(1)
        shot("4-share")
    }

    func testGettingAround() {
        app.launch()
        XCTAssertTrue(words("Late December").waitForExistence(timeout: 20))
        web.swipeLeft()
        XCTAssertTrue(button("Back to now").waitForExistence(timeout: 5), "a swipe turns the page")
        shot("5-next-page")
        button("Back to now").tap()
        button("Whole year").tap()
        sleep(1)
        shot("6-year")
        button("Seeds").tap()
        sleep(1)
        shot("7-seeds")
        button("Two weeks").tap()
        button("Cover the beds tonight").tap()
        XCTAssertTrue(words("The next").waitForExistence(timeout: 5))
        shot("8-frost")
        button("Close").tap()
        button("Find").tap()
        let find = web.searchFields.firstMatch.exists ? web.searchFields.firstMatch : web.textFields.firstMatch
        XCTAssertTrue(find.waitForExistence(timeout: 5))
        find.typeText("kal")
        sleep(1)
        shot("9-find")
        button("Kale").tap()
        XCTAssertTrue(words("Harvest until").waitForExistence(timeout: 5))
        sleep(1)
        shot("10-kale")
    }

    func testFrostAlerts() {
        app.launch()
        XCTAssertTrue(button("Cover the beds tonight").waitForExistence(timeout: 20))
        button("Cover the beds tonight").tap()
        let ring = button("Turn on frost alerts")
        XCTAssertTrue(ring.waitForExistence(timeout: 5))
        ring.tap()
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Allow"]
        if allow.waitForExistence(timeout: 8) { shot("11-asking"); allow.tap() }
        XCTAssertTrue(button("Frost alerts are on").waitForExistence(timeout: 8))
        shot("12-alerts-on")
    }
}
