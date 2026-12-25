import Foundation
import JavaScriptCore

/// What the widget shows. Worked out by today.js, so the start screen, the widget and the alerts always agree.
struct Facts: Codable, Equatable {
    struct Job: Codable, Equatable, Hashable { var text: String; var note: String; var last: Bool; var color: String; var picked: Bool }
    var label: String
    var days: String
    var tint: String
    var frost: String
    var more: String
    var level: Int
    var soil: Int
    var soilFrom: String
    var jobs: [Job]
    var harvest: Int

    static let sample = Facts(label: "Saturday", days: "Apr 17", tint: "#FFD84D", frost: "No freeze through Thursday night.", more: "The lowest is 46°, Sunday night.", level: 0, soil: 62, soilFrom: "soil now",
                              jobs: [Job(text: "Plant out tomatoes", note: "Started 6 weeks ago", last: false, color: "#B49CFF", picked: false), Job(text: "Sow bush beans", note: "", last: false, color: "#74C947", picked: false), Job(text: "Sow basil indoors", note: "", last: false, color: "#6DB3FF", picked: false)], harvest: 3)
}

/// `from` is when this cold spell's first alert was due.
struct FrostAlert: Codable, Equatable { var id: String; var at: Double; var from: Double; var title: String; var body: String }

/// Runs the planner's own files, the same ones the page uses.
final class Engine {
    private let js: JSContext

    init?(bundle: Bundle = .main) {
        guard let js = JSContext() else { return nil }
        self.js = js
        for name in ["data", "engine", "best", "how", "today"] {
            guard let url = bundle.url(forResource: name, withExtension: "js", subdirectory: "phone"), let code = try? String(contentsOf: url, encoding: .utf8) else { return nil }
            js.evaluateScript(code)
        }
        js.evaluateScript("""
        function ask(what, ms, state) {
          const s = JSON.parse(state), given = { now: () => new Date(ms), get: () => s }, plan = Planner(DATA, given);
          return JSON.stringify(what === "widget" ? Today(DATA, plan, given).widget() : plan[what]());
        }
        function weather(raw, ms) { return JSON.stringify(Planner.fromOpenMeteo(raw, new Date(ms))); }
        function weatherURL() { return Planner.weatherURL(); }
        """)
        guard js.exception == nil else { return nil }
    }

    func facts(_ saved: Saved, now: Date) -> Facts? { ask("widget", saved, now) }
    func alerts(_ saved: Saved, now: Date) -> [FrostAlert] { ask("alerts", saved, now) ?? [] }

    var weatherURL: URL? { call("weatherURL", []).flatMap(URL.init(string:)) }

    /// Open-Meteo's answer in the planner's shape, or nil if it makes no sense.
    func weather(from raw: String, now: Date) -> String? { call("weather", [raw, now.timeIntervalSince1970 * 1000]) }

    private func ask<T: Decodable>(_ what: String, _ saved: Saved, _ now: Date) -> T? {
        guard let text = call("ask", [what, now.timeIntervalSince1970 * 1000, saved.state]) else { return nil }
        return try? JSONDecoder().decode(T.self, from: Data(text.utf8))
    }

    private func call(_ name: String, _ arguments: [Any]) -> String? {
        js.exception = nil
        let answer = js.objectForKeyedSubscript(name)?.call(withArguments: arguments)
        guard js.exception == nil, let answer, answer.isString else { return nil }
        return answer.toString()
    }
}

/// The forecast. Free, no account, no key, and it only ever asks about Carrboro.
enum Sky {
    static func fetch(with engine: Engine, now: Date, session: URLSession = .shared) async -> String? {
        #if DEBUG
        if let fake = ProcessInfo.processInfo.environment["PLANNER_WEATHER"] { return fake.isEmpty ? nil : fake }
        #endif
        guard let url = engine.weatherURL else { return nil }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        guard let (data, response) = try? await session.data(for: request), (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return engine.weather(from: String(decoding: data, as: UTF8.self), now: now)
    }

    /// Hours since a stored forecast was made.
    static func age(of weather: String?, now: Date) -> Double {
        guard let weather, let object = try? JSONSerialization.jsonObject(with: Data(weather.utf8)) as? [String: Any], let at = object["at"] as? Double else { return .infinity }
        return (now.timeIntervalSince1970 * 1000 - at) / 3_600_000
    }
}
