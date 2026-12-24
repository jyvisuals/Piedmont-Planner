import SwiftUI
import UIKit
import UniformTypeIdentifiers
import WebKit

struct PlannerScreen: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> PlannerController { PlannerController(keeper: .shared) }
    func updateUIViewController(_ controller: PlannerController, context: Context) {}
}

/// Hands the page its files from inside the app. Nothing loads from the internet.
final class PageFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "planner"
    static let start = URL(string: "planner://app/index.html")!
    private let kinds = ["html": "text/html", "js": "text/javascript", "css": "text/css", "woff2": "font/woff2"]
    private let folder: URL?
    /// Script that runs before the page's own, so it starts with what this phone has saved.
    var setup: () -> String

    init(folder: URL? = Bundle.main.url(forResource: "phone", withExtension: nil), setup: @escaping () -> String) {
        self.folder = folder
        self.setup = setup
    }

    func file(for url: URL) -> (Data, String)? {
        guard let folder, url.scheme == Self.scheme, let kind = kinds[url.pathExtension] else { return nil }
        let wanted = folder.appendingPathComponent(url.path).standardizedFileURL
        guard wanted.path.hasPrefix(folder.standardizedFileURL.path + "/"), var data = try? Data(contentsOf: wanted) else { return nil }
        if wanted.lastPathComponent == "index.html" {
            data = Data(String(decoding: data, as: UTF8.self).replacingOccurrences(of: "<script src=\"data.js\">", with: "<script>\(setup())</script>\n<script src=\"data.js\">").utf8)
        }
        return (data, kind)
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, let (data, kind) = file(for: url),
              let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": kind.hasPrefix("text/") ? kind + "; charset=utf-8" : kind, "Content-Length": "\(data.count)", "Cache-Control": "no-store"])
        else { return task.didFailWithError(URLError(.fileDoesNotExist)) }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class PlannerController: UIViewController {
    private let keeper: Keeper
    private(set) var web: WKWebView!
    private lazy var files = PageFiles { [weak self] in self?.setup ?? "" }
    private var alertsOn = false
    private let tap = UIImpactFeedbackGenerator(style: .light)

    init(keeper: Keeper) {
        self.keeper = keeper
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable) required init?(coder: NSCoder) { fatalError("not used") }

    /// What the page needs to know before it draws.
    private var setup: String {
        var lines = ["window.__plannerSaved=\(keeper.saved.script)", "window.__plannerAlerts=\(alertsOn)", "window.__plannerText=\(textSize)"]
        if let weather = keeper.saved.weather, Saved.isJSON(weather) { lines.append("window.__plannerWeather=\(Saved.safe(weather))") }
        #if DEBUG
        if ProcessInfo.processInfo.environment["PLANNER_NOW"] != nil { lines.append("window.__plannerNow=\(Clock.now.timeIntervalSince1970 * 1000)") }
        #endif
        return lines.joined(separator: ";")
    }

    /// The text size picked in Settings, as a multiple of the usual one.
    private var textSize: Double { Double(UIFontMetrics(forTextStyle: .body).scaledValue(for: 100, compatibleWith: traitCollection)) / 100 }

    override func loadView() {
        let settings = WKWebViewConfiguration()
        settings.setURLSchemeHandler(files, forURLScheme: PageFiles.scheme)
        settings.userContentController.add(Ear(self), name: "planner")
        web = WKWebView(frame: .zero, configuration: settings)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 1, green: 216 / 255, blue: 77 / 255, alpha: 1)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (screen: PlannerController, _: UITraitCollection) in
            screen.call("window.plannerApp?.text(size)", ["size": screen.textSize])
        }
        Task {
            alertsOn = await keeper.alertsAreOn()
            web.load(URLRequest(url: PageFiles.start))
        }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

    private func call(_ code: String, _ arguments: [String: Any] = [:]) {
        Task { _ = try? await web.callAsyncJavaScript(code, arguments: arguments, in: nil, contentWorld: .page) }
    }

    fileprivate func hear(_ message: [String: Any]) {
        switch message["do"] as? String {
        case "save":
            guard let key = message["key"] as? String, let value = message["value"] as? String else { return }
            if !keeper.set(key, value) { warn("Couldn’t save that", "Your iPhone may be out of space. What you just marked could be lost when the app closes.") }
        case "tap":
            tap.impactOccurred()
        case "weather":
            Task {
                _ = await keeper.freshWeather(olderThan: 1)
                if let weather = keeper.saved.weather { call("window.plannerApp?.weather(JSON.parse(text))", ["text": weather]) }
            }
        case "alerts":
            let on = message["on"] as? Bool ?? false
            Task {
                alertsOn = await keeper.setAlerts(on)
                call("window.plannerApp?.alerts(on)", ["on": alertsOn])
                if on && !alertsOn { askForSettings() }
            }
        case "share":
            guard let name = message["name"] as? String, let text = message["text"] as? String else { return }
            share(text, as: name)
        case "pick":
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.json, .plainText])
            picker.delegate = self
            present(picker, animated: true)
        default: break
        }
    }

    private func share(_ text: String, as name: String) {
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(URL(fileURLWithPath: name).lastPathComponent)
        guard (try? Data(text.utf8).write(to: file, options: .atomic)) != nil else { return warn("Couldn’t make the copy", "Your iPhone may be out of space.") }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file) }
        present(sheet, animated: true)
    }

    private func warn(_ title: String, _ words: String) {
        guard presentedViewController == nil else { return }
        let box = UIAlertController(title: title, message: words, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "OK", style: .default))
        present(box, animated: true)
    }

    private func askForSettings() {
        guard presentedViewController == nil else { return }
        let box = UIAlertController(title: "Notifications are off", message: "Turn them on in Settings to get frost alerts.", preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "Not now", style: .cancel))
        box.addAction(UIAlertAction(title: "Open Settings", style: .default) { _ in
            if let url = URL(string: UIApplication.openNotificationSettingsURLString) { UIApplication.shared.open(url) }
        })
        present(box, animated: true)
    }
}

/// Listens for the page without holding on to the screen.
private final class Ear: NSObject, WKScriptMessageHandler {
    weak var screen: PlannerController?
    init(_ screen: PlannerController) { self.screen = screen }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.scheme == PageFiles.scheme, let body = message.body as? [String: Any] else { return }
        screen?.hear(body)
    }
}

extension PlannerController: WKNavigationDelegate, WKUIDelegate, UIDocumentPickerDelegate {
    /// The planner stays put. Links to sources open in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, url.scheme != PageFiles.scheme else { return decisionHandler(.allow) }
        if action.navigationType == .linkActivated, url.scheme == "https" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, url.scheme == "https" { UIApplication.shared.open(url) }
        return nil
    }

    /// iOS can throw the page away to free memory. Everything is already saved, so just open it again.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: PageFiles.start)) }

    func documentPicker(_ picker: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        let opened = url.startAccessingSecurityScopedResource()
        defer { if opened { url.stopAccessingSecurityScopedResource() } }
        guard let data = try? Data(contentsOf: url), data.count < 5_000_000, let text = String(data: data, encoding: .utf8) else { return warn("Couldn’t open that file", "Pick a copy you saved from this app.") }
        call("window.plannerApp?.restore(text)", ["text": text])
    }
}
