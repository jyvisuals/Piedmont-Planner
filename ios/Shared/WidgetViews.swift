import SwiftUI
import WidgetKit

extension Color {
    init(hex: String) {
        let n = UInt32(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: Double(n >> 16 & 255) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255)
    }
    static let ink = Color(hex: "#14121A")
    /// Frost colors, mild to "cover the beds", matching the page.
    static func frost(_ level: Int) -> Color { Color(hex: ["#FFFFFF", "#DCE9FF", "#9CC4FF", "#1B3FA8"][min(max(level, 0), 3)]) }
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
                VStack(alignment: .leading, spacing: 1) {
                    Text(facts.frost).font(.system(size: 14, weight: .bold)).lineLimit(3).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true).layoutPriority(1)
                    Text(facts.more).font(.system(size: 12, weight: .medium)).lineLimit(2).minimumScaleFactor(0.9)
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
}

struct JobsView: View {
    var facts: Facts
    var plain = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(facts.jobs.prefix(3).enumerated()), id: \.offset) { n, job in
                if n > 0 { Color.gray.opacity(0.4).frame(height: 1) }
                HStack(alignment: .center, spacing: 9) {
                    Rectangle().strokeBorder(plain ? Color.primary : .ink, lineWidth: 2).frame(width: 15, height: 15)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(job.text).font(.system(size: 14, weight: .bold)).lineLimit(job.note.isEmpty ? 2 : 1).minimumScaleFactor(0.75)
                        if !job.note.isEmpty { Text(job.note).font(.system(size: 12, weight: job.last ? .bold : .medium)).lineLimit(1).minimumScaleFactor(0.8).foregroundStyle(plain ? Color.primary : !job.last ? Color.ink : Color(hex: "#C01408")) }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            }
            if facts.harvest > 0 {
                Text("\(facts.harvest) to pick").font(.system(size: 14, weight: .bold))
                    .padding(.horizontal, 12).frame(maxWidth: .infinity, minHeight: 28, alignment: .leading)
                    .background(plain ? Color.clear : Color(hex: "#FFC02E")).padding(.horizontal, -12)
            }
        }
        .padding(.horizontal, 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(plain ? Color.primary : .ink)
        .background(plain ? Color.clear : Color.white)
    }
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
