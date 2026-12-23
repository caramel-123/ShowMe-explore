import SwiftUI

/// Colors and shapes of the ShowMe Mac app.
enum Look {
    static func hex(_ v: UInt32) -> UIColor { UIColor(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1) }
    static let uiSun = hex(0xFFD60A)
    static let sun = Color(uiColor: uiSun), ink = Color(uiColor: hex(0x111111)), bg = Color(uiColor: hex(0x1C1C1E)), card = Color(uiColor: hex(0x2C2C2E)), line = Color(uiColor: hex(0x3A3A3C)), sub = Color(uiColor: hex(0xAEAEB2))
    static let amber = Color(uiColor: hex(0xFFB305)), orange = Color(uiColor: hex(0xFF8A00))
    /// The logo's own colors, from yellow to orange.
    static let glow = LinearGradient(colors: [sun, orange], startPoint: .topLeading, endPoint: .bottomTrailing)
}

struct Pill: ButtonStyle {
    var main = false, fill = Look.line, ink = Color.white
    func makeBody(configuration c: Configuration) -> some View {
        c.label.font(.headline).multilineTextAlignment(.center).foregroundStyle(main ? Look.ink : ink).frame(maxWidth: .infinity, minHeight: 52).padding(.horizontal, 12)
            .background(main ? AnyShapeStyle(Look.glow) : AnyShapeStyle(fill), in: Capsule()).opacity(c.isPressed ? 0.7 : 1)
    }
}

/// Where to tap: the dot of the logo, fading in and out. On a long row it sits near the end, so the words stay readable.
struct Dot: View {
    let wide: Bool
    @State private var on = false
    @Environment(\.accessibilityReduceMotion) private var still
    var body: some View {
        GeometryReader { g in
            Circle().fill(Look.glow).frame(width: 30, height: 30).shadow(color: .black.opacity(0.3), radius: 4, y: 1).opacity(still ? 0.85 : on ? 1 : 0.12).scaleEffect(still || on ? 1 : 0.82)
                .position(x: g.size.width * (wide ? 0.82 : 0.5), y: g.size.height / 2)
        }
        .onAppear { if !still { withAnimation(.easeInOut(duration: 0.75).repeatForever(autoreverses: true)) { on = true } } }
        .accessibilityHidden(true)
    }
}

/// The ShowMe logo. The dot looks around inside the ring like an eye: it rests for a moment, then glances somewhere else.
/// It keeps still when Reduce Motion is on.
struct EyeLogo: View {
    private static let places: [CGSize] = [(14, -14), (-19, -8), (-16, 13), (8, 20), (23, 3), (0, -23), (0, 0)].map { CGSize(width: $0.0, height: $0.1) }
    @State private var at = places[0]
    @Environment(\.accessibilityReduceMotion) private var still
    var body: some View {
        GeometryReader { g in
            let k = min(g.size.width, g.size.height) / 196
            LinearGradient(colors: [Look.sun, Look.orange], startPoint: UnitPoint(x: 0.15, y: 0.1), endPoint: UnitPoint(x: 0.9, y: 0.95)).mask {
                ZStack { Circle().strokeBorder(.black, lineWidth: 40 * k); Circle().frame(width: 44 * k, height: 44 * k).offset(x: at.width * k, y: at.height * k) }
            }
        }
        .accessibilityHidden(true)
        .task(id: still) {
            at = Self.places[0]
            while !still && !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 1.2...2.8))); if Task.isCancelled { return }
                withAnimation(.easeInOut(duration: 0.42)) { at = Self.places.filter { $0 != at }.randomElement()! }
            }
        }
    }
}
