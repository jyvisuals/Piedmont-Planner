import XCTest

@MainActor
final class PlannerUITests: XCTestCase {
    private var app: XCUIApplication!
    /// 9 in the morning on December 24, 2026, wherever this Mac is.
    private let now = Calendar.current.date(from: DateComponents(year: 2026, month: 12, day: 24, hour: 9))!

    override func setUp() async throws {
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
    /// Any kind of control: iOS calls a plain button a button, but one that stays pressed is a switch.
    private func buttons(_ starts: String) -> XCUIElementQuery {
        let kinds = [XCUIElement.ElementType.button, .switch, .toggle, .checkBox].map { NSNumber(value: $0.rawValue) }
        return web.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType IN %@", starts, kinds))
    }
    private func button(_ starts: String) -> XCUIElement { buttons(starts).firstMatch }
    /// Presses the one you could actually touch, since the same plant can also be on the page underneath.
    private func press(_ starts: String, file: StaticString = #filePath, line: UInt = #line) {
        if !button(starts).waitForExistence(timeout: 15) {
            shot("failed-looking-for-\(starts.filter { $0.isLetter })")
            return XCTFail("\(starts) isn't there", file: file, line: line)
        }
        guard let one = buttons(starts).allElementsBoundByIndex.first(where: \.isHittable) else {
            shot("failed-touching-\(starts.filter { $0.isLetter })")
            return XCTFail("\(starts) can't be touched", file: file, line: line)
        }
        one.tap()
    }
    /// Reads down the page until something is well inside the screen. Prints how many swipes that took.
    private func reach(_ starts: String) {
        var swipes = 0
        while swipes < 5, !buttons(starts).allElementsBoundByIndex.contains(where: { $0.isHittable && $0.frame.maxY < web.frame.maxY - 60 }) {
            web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 0.05, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.4)))
            sleep(1)
            swipes += 1
        }
        print("SWIPES to \(starts): \(swipes)")
    }
    /// The menu hides above the page until you scroll up. Pull down gently from the middle, then press.
    private func menu(_ name: String, file: StaticString = #filePath, line: UInt = #line) {
        // Tucked away it can sit right under the clock, where iOS says it can be touched. It can't.
        let out = { self.button(name).isHittable && self.button(name).frame.midY > 62 }
        for _ in 0..<3 where !(button(name).waitForExistence(timeout: 5) && out()) {
            web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45)).press(forDuration: 0.05, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.8)))
            sleep(1)
        }
        XCTAssertTrue(out(), "\(name) in the menu", file: file, line: line)
        button(name).tap()
    }

    private func words(_ has: String) -> XCUIElement { web.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", has)).firstMatch }

    /// Runs first. A simulator that has only just started can drop the very first tap, so spend one here.
    /// Every later test starts the app from nothing and needs its own first tap to work.
    func testAAWarmUp() {
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 60))
        sleep(3)
        press("Cover the beds. Tonight")
        print("FIRST TAP \(button("Next, 1 picked").waitForExistence(timeout: 10) ? "worked" : "was dropped by the simulator")")
    }

    /// The first job on a freezing night is to cover the beds. Pick it, do it, and it must still be done after quitting.
    func testAWeekInTheGarden() {
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 20))
        XCTAssertTrue(button("Cover the beds tonight").waitForExistence(timeout: 10), "the forecast reached the page")
        sleep(3)
        shot("1-today")
        press("Cover the beds. Tonight")
        press("Next, 1 picked")
        shot("1-do-it")
        press("Did it")
        press("Finish")
        XCTAssertTrue(words("All done").waitForExistence(timeout: 5))
        press("Close")

        // Then something to sow: check the seeds, read the steps, tick it.
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 5))
        sleep(1)
        reach("Bulb onions")
        press("Bulb onions")
        shot("2-picked")
        press("Next, 1 picked")
        press("Got it")
        shot("2-seeds")
        press("Next, 1")
        XCTAssertTrue(words("Fill a tray").waitForExistence(timeout: 5), "the planting steps")
        shot("2-how-to-plant")
        press("They’re in the tray")
        XCTAssertTrue(words("Goes outside").waitForExistence(timeout: 5))
        shot("2-done")
        sleep(1)
        app.terminate()
        app.launchEnvironment["PLANNER_RESET"] = nil
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 20))
        menu("Diary")
        XCTAssertTrue(words("Started bulb onions indoors").waitForExistence(timeout: 5), "the diary survives quitting")
        XCTAssertTrue(words("Cover the beds").exists)
        shot("2-diary")

        // Write a note with the real keyboard.
        let note = web.textFields.firstMatch
        note.tap()
        note.typeText("Fixed the gate")
        shot("3-typing")
        press("Add")
        XCTAssertTrue(words("Fixed the gate").waitForExistence(timeout: 5))

        // The share sheet opens with a copy.
        press("Save a copy")
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 10) || app.navigationBars["UIActivityContentView"].waitForExistence(timeout: 5), "share sheet")
        sleep(1)
        shot("4-share")
    }

    func testGettingAround() {
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 20))
        sleep(3)
        shot("5-menu-tucked-away")
        web.swipeUp()
        XCTAssertFalse(button("Two weeks").isHittable, "reading down keeps the menu away")
        web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.4)).press(forDuration: 0.05, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75)))
        sleep(1)
        XCTAssertTrue(button("Two weeks").isHittable, "scrolling up brings it back")
        shot("5-menu-back")
        press("Two weeks")
        XCTAssertTrue(words("Late December").waitForExistence(timeout: 5))
        sleep(1)
        web.swipeLeft()
        XCTAssertTrue(button("Back to now").waitForExistence(timeout: 5), "a swipe turns the page")
        shot("5-next-page")
        press("Back to now")
        menu("Year")
        sleep(1)
        shot("6-year")
        menu("Seeds")
        sleep(1)
        shot("7-seeds")
        menu("Two weeks")
        press("Cover the beds tonight")
        XCTAssertTrue(words("The next").waitForExistence(timeout: 5))
        shot("8-frost")
        press("Close")
        menu("Find")
        let find = web.searchFields.firstMatch.exists ? web.searchFields.firstMatch : web.textFields.firstMatch
        XCTAssertTrue(find.waitForExistence(timeout: 5))
        find.typeText("kal")
        sleep(1)
        shot("9-find")
        press("Kale")
        XCTAssertTrue(words("Harvest until").waitForExistence(timeout: 5))
        sleep(1)
        shot("10-kale")
    }

    /// The biggest ordinary text size, set the way Settings does it.
    func testLargeText() {
        app.launchArguments = ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryXXXL"]
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 20))
        sleep(3)
        shot("13-large-text")
        press("Cover the beds. Tonight")
        press("Next, 1 picked")
        shot("13-large-text-do-it")
    }

    func testFrostAlerts() {
        app.launch()
        XCTAssertTrue(words("December 24").waitForExistence(timeout: 20))
        press("Cover the beds tonight")
        press("Turn on frost alerts")
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Allow"]
        if allow.waitForExistence(timeout: 8) { shot("11-asking"); allow.tap() }
        XCTAssertTrue(button("Frost alerts are on").waitForExistence(timeout: 8))
        shot("12-alerts-on")
    }
}
