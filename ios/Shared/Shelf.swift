import Foundation

/// Everything the app remembers. `values` holds the planner's own entries as JSON text, exactly as the page wrote them.
struct Saved: Codable, Equatable {
    var values: [String: String] = [:]
    var alerts = false
    var weather: String?
    /// When the frost alerts now waiting are due, and when the last one went off.
    var planned: [Double]?
    var told: Double?

    /// The entries as one JavaScript object, safe to drop inside a script tag.
    var script: String { Saved.object(values.sorted { $0.key < $1.key }.map { ($0.key, $0.value) }) }

    /// What engine.js expects to be handed.
    var state: String {
        func entry(_ text: String?, or empty: String) -> String { text.flatMap { Saved.isJSON($0) ? $0 : nil } ?? empty }
        return Saved.object([
            ("log", entry(values["pp-log"], or: "[]")), ("seed", entry(values["pp-seed"], or: "{}")), ("grown", entry(values["pp-grown"], or: "{}")),
            ("flowers", entry(values["pp-flowers"], or: "true")), ("dirt", entry(values["pp-soil"], or: "null")), ("picks", entry(values["pp-picks"], or: "{}")), ("wx", entry(weather, or: "null"))
        ])
    }

    static func isJSON(_ text: String) -> Bool {
        (try? JSONSerialization.jsonObject(with: Data(text.utf8), options: .fragmentsAllowed)) != nil
    }

    static func safe(_ json: String) -> String {
        json.replacingOccurrences(of: "<", with: "\\u003c").replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }

    private static func object(_ pairs: [(String, String)]) -> String {
        let quote = { (k: String) in String(decoding: (try? JSONEncoder().encode(k)) ?? Data("\"\"".utf8), as: UTF8.self) }
        return "{" + pairs.filter { isJSON($0.1) }.map { "\(safe(quote($0.0))):\(safe($0.1))" }.joined(separator: ",") + "}"
    }
}

/// One small file, kept where the widget can read it too. Only the app writes to it.
struct Shelf {
    let folder: URL
    private var file: URL { folder.appendingPathComponent("planner.json") }

    static var home: Shelf {
        let files = FileManager.default
        let own = files.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Planner")
        let group = (Bundle.main.object(forInfoDictionaryKey: "PlannerGroup") as? String).flatMap { files.containerURL(forSecurityApplicationGroupIdentifier: $0) }
        #if DEBUG
        if let name = ProcessInfo.processInfo.environment["PLANNER_FOLDER"] { return Shelf(folder: (group ?? own).appendingPathComponent(name)) }
        #endif
        guard let group else { return Shelf(folder: own) }
        let shared = Shelf(folder: group.appendingPathComponent("Planner"))
        // A diary started before the shared space existed moves over once.
        if !files.fileExists(atPath: shared.file.path), files.fileExists(atPath: Shelf(folder: own).file.path) { try? shared.write(Shelf(folder: own).read()) }
        return shared
    }

    func read() -> Saved {
        guard let data = try? Data(contentsOf: file) else { return Saved() }
        if let saved = try? JSONDecoder().decode(Saved.self, from: data) { return saved }
        // Never write over a file we can't read. Set it aside so it can be rescued.
        let aside = folder.appendingPathComponent("planner-unreadable.json")
        try? FileManager.default.removeItem(at: aside)
        try? FileManager.default.moveItem(at: file, to: aside)
        return Saved()
    }

    func write(_ saved: Saved) throws {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try JSONEncoder().encode(saved).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    func clear() { try? FileManager.default.removeItem(at: folder) }
}

/// Now, unless a test says otherwise.
enum Clock {
    static var now: Date {
        #if DEBUG
        if let text = ProcessInfo.processInfo.environment["PLANNER_NOW"], let ms = Double(text) { return Date(timeIntervalSince1970: ms / 1000) }
        #endif
        return Date()
    }
}
