import SwiftUI

@main struct ShowMeApp: App {
    @StateObject private var model = Model()
    var body: some Scene {
        WindowGroup {
            Home().environmentObject(model).preferredColorScheme(.dark).tint(Look.sun)
            #if DEBUG
                .task { await Walk.run(model) }
            #endif
        }
    }
}

struct Home: View {
    @EnvironmentObject private var m: Model
    @State private var ask = ""
    /// The apps whose guides are showing now.
    @State private var open: Set<String> = []
    @FocusState private var typing: Bool

    private var found: [Guide] { Search.find(ask) }
    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 12) {
                    EyeLogo().frame(width: 40, height: 40)
                    Text("ShowMe").font(.title3.bold()); Spacer()
                    Button { m.voice.toggle() } label: { Image(systemName: m.voice ? "speaker.wave.2.fill" : "speaker.slash.fill").font(.title3).foregroundStyle(m.voice ? .white : .red).frame(width: 48, height: 48).background(Look.card, in: Circle()) }.accessibilityLabel(m.voice ? "Voice is on. Turn off" : "Voice is off. Turn on")
                }
                Text("Hi! What do you need help with?").font(.largeTitle.bold()).padding(.top, 10).accessibilityAddTraits(.isHeader)
                Text("Choose one, then follow the orange dot.").foregroundStyle(Look.sub)
                if Search.ranked(ask) == nil { list }
                else if found.isEmpty { Text("Nothing found. Try “brightness”, “wifi” or “call”.").padding(.top, 14) }
                else { ForEach(found) { row($0) }.padding(.top, 8) }
                Text("ShowMe is not made by Apple, Messenger, Facebook, YouTube or Google. Buttons can look a little different on your iPhone.").font(.footnote).foregroundStyle(Look.sub).padding(.top, 14)
            }.padding(18)
        }
        .background(Look.bg).scrollDismissesKeyboard(.immediately)
        .safeAreaInset(edge: .bottom) { bar }
        .fullScreenCover(isPresented: Binding(get: { m.guide != nil }, set: { if !$0 { m.close() } })) { if let g = m.guide { GuideView(g).id(g.id).environmentObject(m).tint(Look.sun) } }
    }
    /// Help with the iPhone itself is always in sight. Every app is one row that opens.
    @ViewBuilder private var list: some View {
        ForEach(Group.allCases.filter { $0.app == nil }, id: \.self) { g in head(g.rawValue); ForEach(guides.filter { $0.group == g }) { row($0) } }
        head("Apps")
        ForEach(Group.allCases.filter { g in g.app != nil && Group.allCases.first { $0.app?.name == g.app?.name } == g }, id: \.self) { g in
            app(g.app!)
            if open.contains(g.app!.name) { ForEach(Group.allCases.filter { $0.app?.name == g.app!.name }, id: \.self) { k in if k.rawValue != g.app!.name { head(k.rawValue.replacingOccurrences(of: g.app!.name + ": ", with: "").capitalizedFirst) }; ForEach(guides.filter { $0.group == k }) { row($0) } } }
        }
    }
    private func head(_ t: String) -> some View { Text(t).font(.subheadline.bold()).foregroundStyle(Look.sub).padding(.top, 14) }
    private func app(_ a: (name: String, icon: String)) -> some View {
        let on = open.contains(a.name), n = guides.filter { $0.group.app?.name == a.name }.count
        return Button { withAnimation(.easeInOut(duration: 0.2)) { if on { open.remove(a.name) } else { open.insert(a.name) } } } label: {
            HStack(spacing: 14) {
                Image(systemName: a.icon).font(.title3.weight(.semibold)).foregroundStyle(Look.ink).frame(width: 48, height: 48).background(Look.sun, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                VStack(alignment: .leading, spacing: 2) { Text(a.name).font(.headline).foregroundStyle(.white); Text("\(n) things to learn").font(.subheadline).foregroundStyle(Look.sub) }; Spacer(minLength: 4)
                Image(systemName: "chevron.right").font(.body.bold()).foregroundStyle(Look.sub).rotationEffect(.degrees(on ? 90 : 0))
            }.padding(14).background(on ? Look.line : Look.card, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        }.buttonStyle(.plain).accessibilityElement(children: .ignore).accessibilityLabel("\(a.name). \(n) things to learn. \(on ? "Close" : "Open")").accessibilityAddTraits(.isButton)
    }
    private func row(_ g: Guide) -> some View {
        Button { typing = false; m.start(g) } label: {
            HStack(spacing: 14) {
                Image(systemName: g.icon).font(.title3.weight(.semibold)).foregroundStyle(g.group.color).frame(width: 48, height: 48).background(g.group.color.opacity(0.2), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                VStack(alignment: .leading, spacing: 2) { Text(g.name).font(.headline).foregroundStyle(.white); Text(g.about).font(.subheadline).foregroundStyle(Look.sub) }.multilineTextAlignment(.leading)
                Spacer(minLength: 4)
                Image(systemName: m.done.contains(g.id) ? "checkmark" : "chevron.right").font(.body.bold()).foregroundStyle(m.done.contains(g.id) ? Look.amber : Look.sub)
            }.padding(14).background(Look.card, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        }.buttonStyle(.plain).accessibilityElement(children: .ignore).accessibilityLabel("\(g.name). \(g.about)\(m.done.contains(g.id) ? ". Done before" : "")").accessibilityAddTraits(.isButton)
    }
    private var bar: some View {
        HStack(spacing: 8) {
            EyeLogo().frame(width: 38, height: 38)
            TextField("What do you need?", text: $ask).focused($typing).submitLabel(.go).onSubmit(help).autocorrectionDisabled().padding(.horizontal, 16).frame(height: 46).background(Look.line.opacity(0.7), in: Capsule())
            Button("Help", action: help).font(.headline).foregroundStyle(Look.ink).padding(.horizontal, 20).frame(height: 46).background(Look.glow, in: Capsule())
        }.padding(8).background(Color(uiColor: Look.hex(0x202023)), in: Capsule()).shadow(color: .black.opacity(0.35), radius: 12, y: 4).padding(.horizontal, 10).padding(.bottom, 4).padding(.top, 14)
            .background(LinearGradient(colors: [Look.bg.opacity(0), Look.bg, Look.bg], startPoint: .top, endPoint: .bottom).ignoresSafeArea())
    }
    /// One clear answer starts straight away. Otherwise the list shows what fits.
    private func help() { typing = false; if let g = Search.best(ask) { m.start(g); ask = "" } }
}
private extension String { var capitalizedFirst: String { prefix(1).uppercased() + dropFirst() } }
