import SwiftUI

/// A guide: the working phone screen, the dot on the spot, the step card and the help bar. There is no Next: doing the step moves it on.
/// After the last step the bar says so. Done leaves the working phone with only the floating logo on it: tap it to ask for something else.
struct GuideView: View {
    @EnvironmentObject private var m: Model
    @StateObject private var p: Phone
    @State private var card = CGSize(width: 340, height: 120)
    @State private var keys = false
    /// Like on the Mac: the bar can shrink to just the logo. Tapping that brings the bar back.
    @State private var small = false
    @State private var asking = false
    @State private var barHigh: CGFloat = 62
    init(_ g: Guide) { _p = StateObject(wrappedValue: Phone(g)) }

    var body: some View {
        PhoneScreen().frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlayPreferenceValue(SpotKey.self) { s in GeometryReader { g in help(spot(s, g), g.size) } }
            .environmentObject(p).preferredColorScheme(p.dark ? .dark : .light)
            .onAppear {
                p.spoke = { m.speak($0) }; m.speak(p.words.plain)
                #if DEBUG
                Walk.phone = p
                #endif
            }
            .onChange(of: p.finished) { if p.finished { m.learned(p.guide) } }
            .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in keys = true }
            .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in keys = false }
    }
    /// Where the thing to tap is now. "Tap the person" fits any person, so the ring goes on the top one if the usual one is not there.
    private func spot(_ s: [String: Anchor<CGRect>], _ g: GeometryProxy) -> CGRect? {
        guard let t = p.target else { return nil }
        return s[t.id].map { g[$0] } ?? s.filter { Phone.same($0.key, t.id) }.map { g[$0.value] }.min { $0.minY < $1.minY }
    }

    private func open() { withAnimation(.spring(duration: 0.3)) { small = false; asking = p.finished } }
    @ViewBuilder private func help(_ at: CGRect?, _ size: CGSize) -> some View {
        let page = Pages.all[p.here], t = p.target?.id, roof: CGFloat = page != nil && t != "back" && t != page?.top?.id ? 62 : 8 // a list scrolls away under its title
        let seen = at.map { $0.midY > roof && $0.midY < size.height - 6 } ?? false, ring = seen ? at!.insetBy(dx: -5, dy: -5) : nil
        // The bar sits at the bottom, as on the Mac, and steps up when the button is there. While typing the keyboard needs the room.
        let low = ring.map { !keys && $0.maxY > size.height - 70 && $0.height < 300 } ?? false
        let barY = low ? ring!.minY - 72 : size.height - barHigh - 2
        let hideBar = keys && !asking, floor = (hideBar || small ? size.height : barY) - 8 - card.height
        let hit = ring.map { $0.maxY > floor && $0.minY < floor + card.height } ?? false
        let cardY = !hit ? floor : ring!.minY > card.height + 76 ? max(64, ring!.minY - card.height - 14) : min(ring!.maxY + 14, size.height - card.height)
        #if DEBUG
        let _ = Walk.note(ring, CGRect(x: 12, y: cardY, width: size.width - 24, height: card.height), hideBar || small ? nil : CGRect(x: 10, y: barY, width: size.width - 20, height: 62), size)
        #endif
        ZStack(alignment: .topLeading) {
            Color.clear.allowsHitTesting(false)
            if let r = ring { Dot(wide: r.width > r.height * 2.6 && p.target?.id != "msg" && p.target?.id != "msg.typed").id("\(p.target?.id ?? "")").frame(width: r.width, height: r.height).offset(x: r.minX, y: r.minY).allowsHitTesting(false) }
            if !p.finished {
                StepCard(far: at != nil && !seen ? (at!.midY > roof ? "Scroll down to see it." : "Scroll up to see it.") : nil)
                    .onGeometryChange(for: CGSize.self) { $0.size } action: { card = $0 }
                    .modifier(Movable(home: CGPoint(x: 12, y: cardY), size: CGSize(width: size.width - 24, height: card.height), avoid: ring, area: size))
            }
            if small {
                EyeLogo().frame(width: 38, height: 38).frame(width: 56, height: 56).contentShape(Circle()).shadow(color: .black.opacity(0.3), radius: 6, y: 3)
                    .accessibilityElement().accessibilityLabel("ShowMe. Tap for help. Drag to move.").accessibilityAddTraits(.isButton).accessibilityAction { open() }
                    .modifier(Movable(home: CGPoint(x: size.width - 66, y: size.height * 0.5), size: CGSize(width: 56, height: 56), avoid: ring, area: size, tap: open))
            } else if !hideBar {
                HelpBar(text: p.finished ? "Well done!" : "Step \((p.target?.step ?? p.index) + 1) of \(p.route.count): \(p.guide.name)", done: p.finished, asking: asking) { withAnimation(.spring(duration: 0.3)) { small = true } }
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { barHigh = $0 }
                    .modifier(Movable(home: CGPoint(x: 10, y: barY), size: CGSize(width: size.width - 20, height: barHigh), avoid: ring, area: size))
            }
        }
    }
}

/// Lets the person drag something. It stays where they leave it, unless that would hide the spot to tap.
private struct Movable: ViewModifier {
    let home: CGPoint, size: CGSize, avoid: CGRect?, area: CGSize
    /// For a piece without buttons. Letting go after a drag is not a tap.
    var tap: (() -> Void)?
    @State private var moved: CGPoint?
    @State private var start: CGPoint?
    func body(content: Content) -> some View {
        let ok = moved.map { m in start != nil || !(avoid?.intersects(CGRect(origin: m, size: size)) ?? false) } ?? false, at = ok ? moved! : home
        content.frame(width: size.width).offset(x: at.x, y: at.y).animation(start == nil ? .spring(duration: 0.35) : nil, value: at)
            .simultaneousGesture(DragGesture(minimumDistance: tap == nil ? 8 : 0, coordinateSpace: .global).onChanged { d in
                if start == nil, hypot(d.translation.width, d.translation.height) < 8 { return }
                let s = start ?? at; start = s
                moved = CGPoint(x: min(max(s.x + d.translation.width, 60 - size.width), area.width - 60), y: min(max(s.y + d.translation.height, 0), area.height - size.height))
            }.onEnded { _ in if start == nil { tap?() }; start = nil })
    }
}

private struct StepCard: View {
    @EnvironmentObject private var p: Phone
    @EnvironmentObject private var m: Model
    let far: String?
    var body: some View {
        let n = (p.target?.step ?? p.index) + 1, lost = p.target == nil
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                Text("\(n)").font(.headline).foregroundStyle(Look.ink).frame(width: 36, height: 36).background(Look.sun, in: Circle()).accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 4) {
                    Text("Step \(n) of \(p.route.count)").font(.subheadline.bold()).foregroundStyle(Look.sun)
                    Text(p.styled).font(.title3.bold()).foregroundStyle(.white).fixedSize(horizontal: false, vertical: true)
                    if let t = far ?? p.more { Text(t).font(.subheadline).foregroundStyle(Look.sub).fixedSize(horizontal: false, vertical: true) }
                }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine)
                Button { m.say(p.words.plain) } label: { Image(systemName: "speaker.wave.2.fill").foregroundStyle(.white).frame(width: 46, height: 46).background(Look.line, in: Circle()) }.buttonStyle(.plain).accessibilityLabel("Say it again")
            }
            if lost { Button("Go to the Home Screen") { p.tap("home") }.buttonStyle(Pill()) }
        }.padding(14).background(Look.card, in: RoundedRectangle(cornerRadius: 22, style: .continuous)).shadow(color: .black.opacity(0.35), radius: 12, y: 4).environment(\.colorScheme, .dark)
    }
}

/// The help bar, as on the Mac: during a guide the step and Stop, afterwards the text field. Tapping the logo makes it small.
private struct HelpBar: View {
    @EnvironmentObject private var m: Model
    let text: String, done: Bool, asking: Bool, small: () -> Void
    @State private var ask = ""
    @State private var none = false
    @FocusState private var typing: Bool
    private var found: [Guide] { Search.ranked(ask) == nil ? [] : Array(Search.find(ask).prefix(3)) }
    var body: some View {
        VStack(spacing: 8) {
            if asking, !ask.isEmpty {
                VStack(spacing: 0) {
                    ForEach(found) { g in Button { m.start(g) } label: { HStack(spacing: 12) { Image(systemName: g.icon).foregroundStyle(Look.sun).frame(width: 30); Text(g.name).foregroundStyle(.white); Spacer() }.padding(.horizontal, 14).frame(minHeight: 50).contentShape(Rectangle()) }.buttonStyle(.plain) }
                    if found.isEmpty { Text("Nothing found. Try “brightness”, “wifi” or “call”.").foregroundStyle(Look.sub).padding(14) }
                }.frame(maxWidth: .infinity).background(Look.card, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
            }
            HStack(spacing: 8) {
                Button(action: small) { EyeLogo().frame(width: 38, height: 38).contentShape(Circle()) }.buttonStyle(.plain).accessibilityLabel("Make ShowMe small")
                if asking {
                    TextField("What do you need?", text: $ask, prompt: Text("What do you need?").foregroundStyle(Look.sub)).focused($typing).submitLabel(.go).onSubmit(help).autocorrectionDisabled().foregroundStyle(.white).padding(.horizontal, 16).frame(height: 46).background(Look.line.opacity(0.7), in: Capsule())
                    Button { m.close() } label: { Image(systemName: "house").foregroundStyle(.white).frame(width: 46, height: 46).background(Look.line, in: Circle()) }.buttonStyle(.plain).accessibilityLabel("All guides")
                    Button("Help", action: help).buttonStyle(End(main: true))
                } else {
                    Text(text).lineLimit(1).fontWeight(done ? .bold : .regular).foregroundStyle(done ? .white : Look.sub).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).frame(height: 46).background(Look.line.opacity(0.7), in: Capsule())
                    Button(done ? "Done" : "Stop") { done ? small() : m.close() }.buttonStyle(End(main: done))
                }
            }.padding(8).background(Color(uiColor: Look.hex(0x202023)), in: Capsule())
        }.shadow(color: .black.opacity(0.35), radius: 12, y: 4).environment(\.colorScheme, .dark)
    }
    private func help() { if let g = Search.best(ask) ?? (found.count == 1 ? found[0] : nil) { m.start(g) } else { typing = true } }
    private struct End: ButtonStyle { let main: Bool
        func makeBody(configuration c: Configuration) -> some View { c.label.font(.headline).foregroundStyle(main ? Look.ink : .white).padding(.horizontal, 20).frame(height: 46).background(main ? AnyShapeStyle(Look.glow) : AnyShapeStyle(Look.line), in: Capsule()).opacity(c.isPressed ? 0.7 : 1) }
    }
}
