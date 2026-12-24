import SwiftUI
import WidgetKit

extension Color {
    init(hex: String) {
        let n = UInt32(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: Double(n >> 16 & 255) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255)
    }
    static let ink = Color(hex: "#14121A")
    /// Frost colors, mild to "cover the beds", matching the page.
    static func frost(_ level: Int) -> Color { Color(hex: ["#FFD84D", "#C5DCFF", "#9CC4FF", "#1B3FA8"][min(max(level, 0), 3)]) }
}

/// The date block and the frost line, stacked like the top of the page.
struct TodayView: View {
    var facts: Facts
    var plain = false

    var body: some View {
        GeometryReader { box in
            // Small phones get a shorter date, so the frost line always has room.
            let tight = box.size.height < 152
            VStack(spacing: 0) {
                VStack(alignment: .leading, spacing: -3) {
                    Text(facts.label).font(.system(size: tight ? 13 : 14, weight: .bold))
                    Text(facts.days).font(.system(size: tight ? 34 : 40, weight: .black)).fontWidth(.compressed)
                }
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 14).padding(.top, tight ? 9 : 11)
                .background(plain ? Color.clear : Color(hex: facts.tint))
                if !plain { Color.ink.frame(height: 2.5) }
                // The second line only shows if all of it fits.
                ViewThatFits(in: .vertical) {
                    VStack(alignment: .leading, spacing: 1) {
                        frost
                        Text(facts.more).font(.system(size: 12, weight: .medium)).fixedSize(horizontal: false, vertical: true)
                    }
                    frost
                    Text(facts.frost).font(.system(size: 14, weight: .bold)).lineLimit(3).minimumScaleFactor(0.7)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .padding(.leading, 14).padding(.trailing, 8).padding(.top, 7).padding(.bottom, 6)
                .foregroundStyle(plain ? Color.primary : facts.level == 3 ? .white : .ink)
                .background(plain ? Color.clear : Color.frost(facts.level))
            }
        }
        .foregroundStyle(plain ? Color.primary : .ink)
        .accessibilityElement(children: .combine)
    }

    private var frost: some View { Text(facts.frost).font(.system(size: 14, weight: .bold)).fixedSize(horizontal: false, vertical: true) }
}

/// The small widget: the date, the one next job as big as it fits, and the frost line.
struct NextView: View {
    var facts: Facts
    var plain = false
    private var cover: Bool { facts.jobs.first?.text == "Cover the beds" }

    var body: some View {
        VStack(spacing: 0) {
            Text("\(facts.label), \(facts.days)").font(.system(size: 13, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
                .padding(.horizontal, 14).padding(.top, 9).padding(.bottom, 4).frame(maxWidth: .infinity, alignment: .leading)
                .background(plain ? Color.clear : Color(hex: facts.tint))
            line
            if let job = facts.jobs.first {
                VStack(alignment: .leading, spacing: 1) {
                    Text(job.text).font(.system(size: 28, weight: .black)).fontWidth(.compressed).lineSpacing(-4).lineLimit(3).minimumScaleFactor(0.6)
                    if !job.note.isEmpty, !cover { Text(job.note).font(.system(size: 12, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8) }
                }
                .padding(.leading, 14).padding(.trailing, 8)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                .background(plain ? Color.clear : Color(hex: job.color))
                line
            }
            Text(cover ? "\(facts.jobs[0].note). \(facts.more)" : facts.frost).font(.system(size: 13, weight: .bold)).lineLimit(2).minimumScaleFactor(0.75)
                .padding(.leading, 14).padding(.trailing, 8).padding(.top, 5).padding(.bottom, 9).frame(maxWidth: .infinity, alignment: .leading)
                .foregroundStyle(plain ? Color.primary : facts.level == 3 ? .white : .ink)
                .background(plain ? Color.clear : Color.frost(facts.level))
                .fixedSize(horizontal: false, vertical: true)
        }
        .foregroundStyle(plain ? Color.primary : .ink)
        .accessibilityElement(children: .combine)
    }

    private var line: some View { (plain ? Color.gray.opacity(0.4) : Color.ink).frame(height: plain ? 1 : 2.5) }
}

/// Your next few jobs, each in the color of its kind. The first one is the big one.
struct JobsView: View {
    var facts: Facts
    var plain = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(facts.jobs.prefix(facts.harvest > 0 ? 2 : 3).enumerated()), id: \.offset) { n, job in
                if n > 0 { line }
                VStack(alignment: .leading, spacing: 0) {
                    Text(job.text).font(.system(size: n == 0 ? 23 : 18, weight: .black)).fontWidth(.compressed).lineLimit(n == 0 ? 2 : 1).minimumScaleFactor(0.65)
                    if n == 0, !job.note.isEmpty { Text(job.note).font(.system(size: 12, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8) }
                }
                .padding(.horizontal, 12)
                .frame(maxWidth: .infinity, minHeight: n == 0 ? nil : 34, maxHeight: n == 0 ? .infinity : 34, alignment: .leading)
                .background(plain ? Color.clear : Color(hex: job.color))
            }
            if facts.harvest > 0 {
                line
                Text("\(facts.harvest) to pick").font(.system(size: 18, weight: .black)).fontWidth(.compressed)
                    .padding(.horizontal, 12).frame(maxWidth: .infinity, minHeight: 34, maxHeight: 34, alignment: .leading)
                    .background(plain ? Color.clear : Color(hex: "#FFC02E"))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(plain ? Color.primary : .ink)
        .background(plain ? Color.clear : Color(hex: "#FFD84D"))
    }

    private var line: some View { (plain ? Color.gray.opacity(0.4) : Color.ink).frame(height: plain ? 1 : 2.5) }
}

struct MediumView: View {
    var facts: Facts
    var plain = false
    var body: some View {
        GeometryReader { box in
            HStack(spacing: 0) {
                TodayView(facts: facts, plain: plain).frame(width: box.size.width * 0.46)
                if !plain { Color.ink.frame(width: 2.5) }
                JobsView(facts: facts, plain: plain)
            }
        }
    }
}
