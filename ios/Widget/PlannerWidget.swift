import SwiftUI
import WidgetKit

struct PlannerEntry: TimelineEntry { var date: Date; var facts: Facts }

struct PlannerProvider: TimelineProvider {
    func placeholder(in context: Context) -> PlannerEntry { PlannerEntry(date: .now, facts: .sample) }

    func getSnapshot(in context: Context, completion: @escaping (PlannerEntry) -> Void) {
        let facts = Engine()?.facts(Shelf.home.read(), now: Clock.now)
        completion(PlannerEntry(date: .now, facts: facts ?? .sample))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PlannerEntry>) -> Void) {
        Task {
            let now = Clock.now
            guard let engine = Engine() else { return completion(Timeline(entries: [], policy: .after(now.addingTimeInterval(3600)))) }
            var saved = Shelf.home.read()
            // The app may not have been opened for days, so look for newer weather here. Only the app saves it.
            if Sky.age(of: saved.weather, now: now) > 4, let fresh = await Sky.fetch(with: engine, now: now) { saved.weather = fresh }
            let midnight = Calendar.current.startOfDay(for: now)
            let moments = [now] + (1...2).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: midnight) }
            let entries = moments.compactMap { when in engine.facts(saved, now: when).map { PlannerEntry(date: when, facts: $0) } }
            completion(Timeline(entries: entries, policy: .after(now.addingTimeInterval(4 * 3600))))
        }
    }
}

struct PlannerWidgetView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var mode
    var facts: Facts

    var body: some View {
        let plain = mode != .fullColor
        Group {
            switch family {
            case .systemMedium: MediumView(facts: facts, plain: plain)
            case .accessoryInline: Text(facts.frost)
            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 1) {
                    Text(facts.frost).font(.headline).lineLimit(2).minimumScaleFactor(0.8)
                    Text(facts.level < 3 ? facts.jobs.first?.text ?? facts.more : facts.more).font(.caption).lineLimit(1).minimumScaleFactor(0.8)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            default: NextView(facts: facts, plain: plain)
            }
        }
        .containerBackground(Color(hex: "#FFD84D"), for: .widget)
    }
}

@main
struct PlannerWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PlannerWidget", provider: PlannerProvider()) { PlannerWidgetView(facts: $0.facts) }
            .configurationDisplayName("In the garden")
            .description("Your next few jobs, and whether to cover the beds.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
            .contentMarginsDisabled()
    }
}
