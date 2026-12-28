import AVFoundation
import SwiftUI

struct SpotKey: PreferenceKey { static let defaultValue: [String: Anchor<CGRect>] = [:]; static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) { value.merge(nextValue()) { $1 } } }
extension View { func spot(_ id: String) -> some View { anchorPreference(key: SpotKey.self, value: .bounds) { [id: $0] } } }

/// The phone's screen. Everything on it works.
struct PhoneScreen: View {
    @EnvironmentObject private var p: Phone
    var body: some View {
        ZStack {
            switch p.here {
            case "home": HomeScreen()
            case "chats", "search": ChatList(searching: p.here == "search")
            case "call", "incoming": CallScreen(ringing: p.here == "incoming")
            case "mpreview", "wpreview", "bigphoto": OnePhoto()
            case "yt", "ytsearch", "ythistory": VideoList(searching: p.here == "ytsearch", history: p.here == "ythistory")
            case "ytplay", "ytgear", "ytspeed", "ytshare": VideoPlayer()
            case "camera": Camera()
            case let h where h.hasPrefix("fb") && Pages.drawn.contains(h): FacebookScreen()
            case let h where h.hasPrefix("gm") && Pages.drawn.contains(h): GmailScreen()
            case let h where h.hasPrefix("chat."): ChatScreen(who: String(h.dropFirst(5)))
            default: if let g = Pages.all[p.here] { SettingsPage(page: g).id(p.here) }
            }
            #if targetEnvironment(simulator)
            Color.black.opacity((1 - (p.level["brightness"] ?? 1)) * (p.guide.id == "bright" ? 0.45 : 0)).allowsHitTesting(false).ignoresSafeArea() // a simulator has no brightness of its own
            #endif
        }
        .environment(\.colorScheme, p.dark ? .dark : .light).animation(.easeInOut(duration: 0.22), value: p.path)
        .environment(\.dynamicTypeSize, p.guide.id == "text" ? [.medium, .large, .xLarge, .xxLarge, .xxxLarge, .accessibility1][min(5, Int((p.level["size"] ?? 0.3) * 6))] : .large)
    }
}

private struct HomeScreen: View {
    @EnvironmentObject private var p: Phone
    private let apps: [(String, String, String, Color)] = [("x1", "Clock", "clock.fill", .black), ("x2", "Camera", "camera.fill", .gray), ("x3", "Photos", "photo.on.rectangle.angled", .orange), ("x4", "Weather", "cloud.sun.fill", .cyan), ("x5", "Maps", "map.fill", .green), ("x6", "Notes", "note.text", .yellow), ("x7", "Calendar", "calendar", .red), ("chats", "Messenger", "bolt.horizontal.circle.fill", .indigo),
        ("fb", "Facebook", "person.2.fill", .blue), ("app.settings", "Settings", "gear", Color(white: 0.55)), ("yt", "YouTube", "play.rectangle.fill", .red), ("gm", "Gmail", "envelope.fill", .orange)]
    var body: some View {
        ZStack {
            if p.on.contains("wall") { PhotoTile(n: p.picked).ignoresSafeArea() } else { LinearGradient(colors: [Color(red: 0.16, green: 0.32, blue: 0.62), Color(red: 0.45, green: 0.30, blue: 0.62), Color(red: 0.93, green: 0.55, blue: 0.45)], startPoint: .top, endPoint: .bottom).ignoresSafeArea() }
            VStack { LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 22) { ForEach(apps, id: \.0) { a in icon(a.0, a.1, a.2, a.3) } }.padding(.horizontal, 18).padding(.top, 40); Spacer() }
        }
    }
    private func icon(_ id: String, _ name: String, _ symbol: String, _ c: Color) -> some View {
        Button { if !id.hasPrefix("x") { p.tap(id) } } label: {
            VStack(spacing: 6) { RoundedRectangle(cornerRadius: 15, style: .continuous).fill(c.gradient).frame(width: 62, height: 62).overlay { Image(systemName: symbol).font(.system(size: 30, weight: .medium)).foregroundStyle(.white) }.spot(id); Text(name).font(.caption).foregroundStyle(.white) }
        }.buttonStyle(.plain)
    }
}

/// Every Settings page, and the simple lists in other apps.
private struct SettingsPage: View {
    @EnvironmentObject private var p: Phone
    @Environment(\.colorScheme) private var scheme
    let page: Page
    private var cell: Color { scheme == .dark ? Color(white: 0.11) : .white }
    var body: some View {
        VStack(spacing: 0) {
            TitleBar(title: page.title, top: page.top)
            ScrollViewReader { s in
                ScrollView {
                    VStack(spacing: 22) { ForEach(page.groups.indices, id: \.self) { g in
                        VStack(spacing: 0) { ForEach(Array(page.groups[g].enumerated()), id: \.element.id) { i, r in row(r).id(r.id); if i < page.groups[g].count - 1 { Divider().padding(.leading, r.icon == nil ? 16 : 58) } } }
                            .background(page.groups[g].first?.kind == .keypad ? .clear : cell, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
                    } }.padding(16).padding(.bottom, 190)
                }
                .onAppear { jump(s) }.onChange(of: p.index) { jump(s) }
            }
        }.background((scheme == .dark ? Color.black : Color(red: 0.95, green: 0.95, blue: 0.97)).ignoresSafeArea())
    }
    private func jump(_ s: ScrollViewProxy) { if let t = p.target?.id { DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { withAnimation { s.scrollTo(t == "dark" ? "appearance" : t.hasPrefix("photo.") ? "photos" : t, anchor: .center) } } } }

    @ViewBuilder private func row(_ r: Row) -> some View {
        switch r.kind {
        case .nav, .text, .check:
            Button { if r.kind != .text { p.tap(r.id) } } label: {
                HStack(spacing: 14) {
                    label(r); Spacer(minLength: 6)
                    if r.kind == .check { Text(r.value == nil ? "" : p.on.contains(r.id) ? "Connected" : r.value!).foregroundStyle(.secondary); if r.value == nil { Image(systemName: p.on.contains(r.id) ? "checkmark.circle.fill" : "circle").font(.title3).foregroundStyle(p.on.contains(r.id) ? .blue : .secondary) } }
                    else if let v = p.value(r) { if v == "Locked" { Image(systemName: "lock.fill").foregroundStyle(.secondary) } else { Text(v).foregroundStyle(.secondary).lineLimit(1) } }
                    if r.kind == .nav { Image(systemName: "chevron.right").font(.footnote.bold()).foregroundStyle(.tertiary) }
                }.padding(.horizontal, 16).frame(minHeight: 54).contentShape(Rectangle())
            }.buttonStyle(.plain).spot(r.id)
        case .toggle:
            HStack(spacing: 14) { label(r); Spacer(); Toggle("", isOn: Binding(get: { p.on.contains(r.id) }, set: { _ in p.tap(r.id) })).labelsHidden().tint(.green) }.padding(.horizontal, 16).frame(minHeight: 54).contentShape(Rectangle()).onTapGesture { p.tap(r.id) }.spot(r.id)
        case .button: Button { p.tap(r.id) } label: { Text(r.title).foregroundStyle(.blue).frame(maxWidth: .infinity, minHeight: 54).contentShape(Rectangle()) }.buttonStyle(.plain).spot(r.id)
        case .slider:
            VStack(alignment: .leading, spacing: 6) {
                Text(r.title).font(.subheadline).foregroundStyle(.secondary)
                HStack { Image(systemName: r.id == "brightness" ? "sun.min.fill" : r.id == "size" ? "textformat.size.smaller" : "speaker.fill")
                    Slider(value: Binding(get: { p.level[r.id] ?? 0.3 }, set: { p.level[r.id] = $0; if r.id == "brightness" { UIScreen.main.brightness = $0 } })) { moving in if !moving, (p.level[r.id] ?? 0) > 0.6 { p.did(r.id) } }.tint(.blue)
                    Image(systemName: r.id == "brightness" ? "sun.max.fill" : r.id == "size" ? "textformat.size.larger" : "speaker.wave.3.fill") }.foregroundStyle(.secondary)
            }.padding(16).spot(r.id)
        case .appearance:
            HStack(spacing: 60) { ForEach(["light", "dark"], id: \.self) { m in Button { p.tap(m) } label: { VStack(spacing: 8) {
                RoundedRectangle(cornerRadius: 12).fill(m == "dark" ? Color.black : Color(white: 0.93)).frame(width: 62, height: 110).overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(.gray.opacity(0.4)) }.overlay(alignment: .top) { Text("9:41").font(.caption2.bold()).foregroundStyle(m == "dark" ? .white : .black).padding(.top, 12) }
                Text(m == "dark" ? "Dark" : "Light").font(.subheadline); Image(systemName: p.on.contains(m) ? "checkmark.circle.fill" : "circle").font(.title3).foregroundStyle(p.on.contains(m) ? .blue : .secondary) }.padding(6) }.buttonStyle(.plain).spot(m) } }.frame(maxWidth: .infinity).padding(.vertical, 12)
        case .field:
            TextField(r.title, text: text(r.id)).textInputAutocapitalization(.never).autocorrectionDisabled().padding(.horizontal, 16).frame(minHeight: 54).spot(r.id)
        case .photos: LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 3), spacing: 6) { ForEach(0..<6, id: \.self) { n in Button { p.tap("photo.\(n)") } label: { PhotoTile(n: n).aspectRatio(1, contentMode: .fit).clipShape(RoundedRectangle(cornerRadius: 12)) }.buttonStyle(.plain).spot("photo.\(n)") } }.padding(10)
        case .keypad: Keypad(title: r.title)
        }
    }
    private func text(_ id: String) -> Binding<String> { Binding(get: { p.typed[id] ?? "" }, set: { p.typed[id] = $0; if $0.count >= 3 { p.did(id) } }) }
    @ViewBuilder private func label(_ r: Row) -> some View {
        if let i = r.icon { Image(systemName: i).font(.system(size: 16, weight: .medium)).foregroundStyle(.white).frame(width: 30, height: 30).background(r.tint.gradient, in: RoundedRectangle(cornerRadius: 8, style: .continuous)) }
        Text(r.title).foregroundStyle(.primary).multilineTextAlignment(.leading)
    }
}

private struct Keypad: View {
    @EnvironmentObject private var p: Phone
    let title: String
    var body: some View {
        let t = p.typed["keypad"] ?? ""
        VStack(spacing: 18) {
            Text(title).foregroundStyle(.secondary)
            HStack(spacing: 18) { ForEach(0..<6, id: \.self) { i in Circle().strokeBorder(.primary, lineWidth: 1.5).background(Circle().fill(i < t.count ? Color.primary : .clear)).frame(width: 14, height: 14) } }
            LazyVGrid(columns: Array(repeating: GridItem(.fixed(86)), count: 3), spacing: 12) { ForEach(["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"], id: \.self) { k in if k.isEmpty { Color.clear.frame(height: 58) } else { Button { if k == "⌫" { p.typed["keypad"] = String(t.dropLast()) } else if t.count < 6 { p.typed["keypad"] = t + k; if t.count == 5 { p.did("keypad") } } } label: { Text(k).font(.title).frame(width: 78, height: 58).background(.gray.opacity(0.18), in: Capsule()) }.buttonStyle(.plain) } } }.spot("keypad")
        }.frame(maxWidth: .infinity).padding(.vertical, 8)
    }
}

struct TitleBar: View {
    @EnvironmentObject private var p: Phone
    let title: String; var top: (id: String, title: String)? = nil
    var body: some View {
        ZStack {
            Text(title).font(.headline).lineLimit(1).padding(.horizontal, 84)
            HStack { if p.path.count > 1 { Button { p.tap("back") } label: { Image(systemName: "chevron.left").font(.title3.weight(.semibold)).frame(width: 44, height: 44).background(.gray.opacity(0.18), in: Circle()) }.buttonStyle(.plain).spot("back").accessibilityLabel("Back") }; Spacer()
                if let t = top { Button(t.title) { p.tap(t.id) }.fontWeight(.semibold).foregroundStyle(.blue).padding(.horizontal, 14).frame(height: 44).spot(t.id) } }
        }.padding(.horizontal, 12).frame(height: 56)
    }
}

struct PhotoTile: View { let n: Int
    private let a: [(String, Color, Color)] = [("beach.umbrella.fill", .cyan, .yellow), ("birthday.cake.fill", .pink, .purple), ("leaf.fill", .green, .mint), ("cat.fill", .orange, .brown), ("fork.knife", .red, .orange), ("mountain.2.fill", .indigo, .teal)]
    var body: some View { let t = a[n % 6]; LinearGradient(colors: [t.1, t.2], startPoint: .top, endPoint: .bottom).overlay { Image(systemName: t.0).resizable().scaledToFit().foregroundStyle(.white).padding(26) } }
}

private struct OnePhoto: View {
    @EnvironmentObject private var p: Phone
    var body: some View {
        VStack(spacing: 0) {
            TitleBar(title: p.here == "wpreview" ? "Wallpaper" : "Photo", top: p.here == "wpreview" ? ("add", "Add") : nil)
            PhotoTile(n: p.picked).clipShape(RoundedRectangle(cornerRadius: 24)).padding(16)
            if p.here == "bigphoto" { HStack { Button { p.tap("savephoto") } label: { Label(p.on.contains("savephoto") ? "Saved" : "Save", systemImage: p.on.contains("savephoto") ? "checkmark" : "square.and.arrow.down").font(.headline).padding(.horizontal, 24).frame(height: 50).background(.gray.opacity(0.25), in: Capsule()) }.buttonStyle(.plain).spot("savephoto"); Spacer() }.padding(16) }
            if p.here == "mpreview" { HStack { Spacer(); Button { p.tap("sendphoto") } label: { Label("Send", systemImage: "paperplane.fill").font(.headline).foregroundStyle(.white).padding(.horizontal, 24).frame(height: 50).background(.blue, in: Capsule()) }.buttonStyle(.plain).spot("sendphoto") }.padding(16) }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
    }
}

private let people: [(id: String, name: String, last: String, color: Color)] = [("ana", "Ana", "Lunch on Sunday at 12?", .orange), ("family", "Family", "Who is coming on Sunday?", .green), ("ben", "Ben", "Thank you for the food!", .teal), ("rosa", "Lola Rosa", "Good morning.", .pink)]
struct Face: View { let c: Color; var size: CGFloat = 52; var group = false; var body: some View { Circle().fill(c.gradient).frame(width: size, height: size).overlay { Image(systemName: group ? "person.2.fill" : "person.fill").font(.system(size: size * 0.45)).foregroundStyle(.white) } } }

private struct ChatList: View {
    @EnvironmentObject private var p: Phone
    let searching: Bool
    @FocusState private var typing: Bool
    var body: some View {
        let q = (p.typed["find"] ?? "").lowercased()
        VStack(spacing: 0) {
            if searching { HStack { TitleBack(); TextField("Search", text: Binding(get: { p.typed["find"] ?? "" }, set: { p.typed["find"] = $0; if $0.count >= 2 { p.did("find") } })).focused($typing).autocorrectionDisabled().padding(.horizontal, 16).frame(height: 46).background(.gray.opacity(0.2), in: Capsule()).spot("find") }.padding(12).onAppear { typing = true } }
            else {
                HStack { Text("Chats").font(.largeTitle.bold()); Spacer(); Button { p.tap("newmsg") } label: { Image(systemName: "square.and.pencil").font(.title2).frame(width: 48, height: 48) }.buttonStyle(.plain).spot("newmsg").accessibilityLabel("New message") }.padding(.horizontal, 16)
                Button { p.tap("search") } label: { HStack { Image(systemName: "magnifyingglass"); Text("Search"); Spacer() }.foregroundStyle(.secondary).padding(.horizontal, 16).frame(height: 46).background(.gray.opacity(0.2), in: Capsule()) }.buttonStyle(.plain).spot("search").padding(.horizontal, 16).padding(.bottom, 8)
            }
            ScrollView { VStack(spacing: 0) { ForEach(people.filter { !searching || q.isEmpty || $0.name.lowercased().contains(q) }, id: \.id) { w in
                HStack(spacing: 14) { Face(c: w.color, group: w.id == "family"); VStack(alignment: .leading, spacing: 2) { Text(w.name).font(.headline); Text(w.last).font(.subheadline).foregroundStyle(.secondary) }; Spacer(); if w.id == "family", p.on.contains("muted") { Image(systemName: "bell.slash.fill").foregroundStyle(.secondary) } }.padding(.horizontal, 16).frame(height: 76).contentShape(Rectangle())
                    .onTapGesture { p.tap("chat.\(w.id)") }.onLongPressGesture(minimumDuration: 0.45) { p.on.insert("chatmenu"); p.did("holdchat") }.accessibilityElement(children: .combine).accessibilityAddTraits(.isButton)
                    .spot(p.target?.id == "holdchat" && w.id == "family" ? "holdchat" : "chat.\(w.id)")
            } } }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
        .overlay { if p.on.contains("chatmenu") { SheetMenu(title: "Family", close: { p.tap("nomenu") }) { MenuLine(id: "", icon: "archivebox", title: "Archive"); MenuLine(id: "mutechat", icon: "bell.slash", title: "Mute"); MenuLine(id: "", icon: "envelope.badge", title: "Mark as unread") } }
            else if p.on.contains("mutetimes") { SheetMenu(title: "Mute this chat", close: { p.tap("nomenu") }) { ForEach(Array(["For 15 minutes", "For 1 hour", "For 24 hours", "Until I turn it back on"].enumerated()), id: \.offset) { n, t in MenuLine(id: "mutefor.\(n)", icon: "clock", title: t) } } } }
    }
}
struct TitleBack: View { @EnvironmentObject private var p: Phone; var body: some View { Button { p.tap("back") } label: { Image(systemName: "chevron.left").font(.title3.weight(.semibold)).frame(width: 44, height: 44) }.buttonStyle(.plain).spot("back").accessibilityLabel("Back") } }

private struct ChatScreen: View {
    @EnvironmentObject private var p: Phone
    let who: String
    @FocusState private var typing: Bool
    var body: some View {
        let w = people.first { $0.id == who } ?? people[0]
        VStack(spacing: 0) {
            HStack(spacing: 4) {
                TitleBack()
                Button { p.tap("info") } label: { HStack { Face(c: w.color, size: 36, group: who == "family"); Text(w.name).font(.headline) }.padding(.horizontal, 6).frame(height: 46) }.buttonStyle(.plain).spot("info"); Spacer()
                Button { p.tap("voice") } label: { Image(systemName: "phone.fill").font(.title3).frame(width: 46, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("voice").accessibilityLabel("Voice call")
                Button { p.tap("video") } label: { Image(systemName: "video.fill").font(.title3).frame(width: 46, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("video").accessibilityLabel("Video call")
            }.padding(.horizontal, 8).frame(height: 56)
            Divider()
            ScrollView { VStack(alignment: .leading, spacing: 10) {
                Button { p.tap("photo.0") } label: { PhotoTile(n: 0).frame(width: 150, height: 110).clipShape(RoundedRectangle(cornerRadius: 18)) }.buttonStyle(.plain).spot("photo.0").accessibilityLabel("Photo")
                if p.menu { HStack(spacing: 4) { ForEach(["❤️", "😆", "😮", "😢", "😡", "👍"], id: \.self) { e in Button { p.tap(e == "❤️" ? "heart" : "nothing") } label: { Text(e).font(.title).frame(width: 44, height: 46) }.buttonStyle(.plain).spot(e == "❤️" ? "heart" : "x.\(e)") } }.background(.gray.opacity(0.35), in: Capsule()) }
                Text(w.last).padding(.horizontal, 16).padding(.vertical, 11).background(.gray.opacity(0.28), in: RoundedRectangle(cornerRadius: 20)).spot("bubble").onLongPressGesture(minimumDuration: 0.45) { p.menu = true; p.did("bubble") }.overlay(alignment: .bottomTrailing) { if p.on.contains("heart") { Text("❤️").font(.callout).offset(x: 8, y: 10) } }
                if p.menu { Button { p.tap("reply"); typing = true } label: { Label("Reply", systemImage: "arrowshape.turn.up.left.fill").font(.headline).padding(.horizontal, 18).frame(height: 50).background(.gray.opacity(0.35), in: RoundedRectangle(cornerRadius: 16)) }.buttonStyle(.plain).spot("reply") }
                ForEach(p.sent.indices, id: \.self) { i in let m = p.sent[i]; HStack { Spacer(); if let n = m.photo { PhotoTile(n: n).frame(width: 150, height: 110).clipShape(RoundedRectangle(cornerRadius: 18)) } else { VStack(alignment: .leading, spacing: 4) { if m.quote { Text(w.last).font(.caption).opacity(0.75) }; Text(m.text) }.padding(.horizontal, 16).padding(.vertical, 11).background(.blue, in: RoundedRectangle(cornerRadius: 20)).foregroundStyle(.white).contentShape(Rectangle()).onLongPressGesture(minimumDuration: 0.45) { p.on.insert("minemenu"); p.did("mine") }.spot(i == 0 ? "mine" : "mine.\(i)") } } }
            }.frame(maxWidth: .infinity, alignment: .leading).padding(16) } // at the top, clear of the step card
            if p.on.contains("smile") { LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 6), spacing: 4) { ForEach(Pages.faces.indices, id: \.self) { n in Button { p.tap("face.\(n)") } label: { Text(Pages.faces[n]).font(.largeTitle).frame(minWidth: 46, minHeight: 50) }.buttonStyle(.plain).spot("face.\(n)") } }.padding(10).background(.gray.opacity(0.18), in: RoundedRectangle(cornerRadius: 20)).padding(.horizontal, 10) }
            if p.quoting { Text("Replying to: \(w.last)").font(.footnote).foregroundStyle(.secondary).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 20).padding(.vertical, 6) }
            if p.on.contains("mic") { HStack(spacing: 10) { Image(systemName: "waveform").font(.title2); Text("Recording…").frame(maxWidth: .infinity, alignment: .leading); Button { p.tap("sendvoice") } label: { Image(systemName: "paperplane.fill").font(.title2).frame(width: 46, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("sendvoice").accessibilityLabel("Send") }.padding(.horizontal, 16).frame(height: 46).background(.blue.opacity(0.25), in: Capsule()).padding(.horizontal, 10).padding(.vertical, 8) } else {
            HStack(spacing: 2) {
                Button { typing = false; p.tap("camera") } label: { Image(systemName: "camera.fill").font(.title3).frame(width: 40, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("camera").accessibilityLabel("Camera")
                Button { typing = false; p.tap("mphotos") } label: { Image(systemName: "photo").font(.title3).frame(width: 40, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("mphotos").accessibilityLabel("Photos")
                Button { typing = false; p.tap("mic") } label: { Image(systemName: "mic.fill").font(.title3).frame(width: 40, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("mic").accessibilityLabel("Voice message")
                TextField("Message", text: Binding(get: { p.typed["msg"] ?? "" }, set: { p.typed["msg"] = $0; if $0.count >= 2 { p.did("msg.typed") } })).focused($typing).padding(.horizontal, 16).frame(height: 46).background(.gray.opacity(0.22), in: Capsule()).spot(p.target?.id == "msg.typed" ? "msg.typed" : "msg").onChange(of: typing) { if typing { p.did("msg") } }
                    .overlay(alignment: .trailing) { Button { typing = false; p.tap("smile") } label: { Image(systemName: "face.smiling").font(.title3).frame(width: 42, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("smile").accessibilityLabel("Smiley") }
                Button { p.tap("send"); typing = false } label: { Image(systemName: "paperplane.fill").font(.title2).frame(width: 46, height: 46) }.buttonStyle(.plain).foregroundStyle(.blue).spot("send").accessibilityLabel("Send")
            }.padding(.horizontal, 10).padding(.vertical, 8) }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
        .overlay { if p.on.contains("unsend") { SheetMenu(title: "Take back this message?", close: { p.on.remove("unsend") }) { MenuLine(id: "unsendall", icon: "person.2", title: "Delete for everyone"); MenuLine(id: "", icon: "person", title: "Delete for you") } }
            else if p.on.contains("minemenu") { SheetMenu(close: { p.on.remove("minemenu") }) { MenuLine(id: "", icon: "arrowshape.turn.up.left", title: "Reply"); MenuLine(id: "", icon: "doc.on.doc", title: "Copy"); MenuLine(id: "unsend", icon: "trash", title: "Delete") } } }
    }
}

private struct CallScreen: View {
    @EnvironmentObject private var p: Phone
    let ringing: Bool
    var body: some View {
        VStack(spacing: 14) {
            let w = people.first { $0.id == p.who } ?? people[0]
            Spacer().frame(height: 110); Face(c: w.color, size: 130, group: w.id == "family"); Text(w.name).font(.largeTitle.bold()); Text(ringing ? "is calling you" : "Connected").foregroundStyle(.secondary); Spacer()
            HStack(spacing: 90) {
                button("end", "phone.down.fill", .red, ringing ? "Decline" : "End")
                if ringing { button("accept", "phone.fill", .green, "Accept") }
            }.padding(.bottom, 26)
        }.frame(maxWidth: .infinity).background(LinearGradient(colors: [Color(red: 0.1, green: 0.2, blue: 0.28), .black], startPoint: .top, endPoint: .bottom).ignoresSafeArea())
    }
    private func button(_ id: String, _ i: String, _ c: Color, _ t: String) -> some View { Button { p.tap(id) } label: { VStack { Image(systemName: i).font(.title).foregroundStyle(.white).frame(width: 74, height: 74).background(c, in: Circle()).spot(id); Text(t).font(.subheadline).foregroundStyle(.white) } }.buttonStyle(.plain) }
}

private let videos = [("Adobo the easy way", "Home Cooking"), ("Songs from the 70s", "Golden Hits"), ("Garden tips", "Green Hands"), ("Morning exercise for seniors", "Move Well")]
private let shown = [4, 5, 2, 0]
private struct VideoList: View {
    @EnvironmentObject private var p: Phone
    let searching: Bool; var history = false
    @FocusState private var typing: Bool
    var body: some View {
        VStack(spacing: 0) {
            if history { HStack { TitleBack(); Text("History").font(.title2.bold()); Spacer() }.padding(.horizontal, 10).frame(height: 60) }
            else if searching { HStack { TitleBack(); TextField("Search YouTube", text: Binding(get: { p.typed["yt"] ?? "" }, set: { p.typed["yt"] = $0; if $0.count >= 3 { p.did("ytfind") } })).focused($typing).padding(.horizontal, 16).frame(height: 46).background(.gray.opacity(0.2), in: Capsule()).spot("ytfind") }.padding(12).onAppear { typing = true } }
            else { HStack { Image(systemName: "play.rectangle.fill").font(.title).foregroundStyle(.red); Text("YouTube").font(.title2.bold()); Spacer(); Button { p.tap("ytsearch") } label: { Image(systemName: "magnifyingglass").font(.title2).frame(width: 48, height: 48) }.buttonStyle(.plain).spot("ytsearch").accessibilityLabel("Search") }.padding(.horizontal, 16).frame(height: 60) }
            ScrollView { VStack(spacing: 18) { ForEach(videos.indices, id: \.self) { n in Button { typing = false; p.tap("vid.\(n)") } label: { VStack(alignment: .leading, spacing: 8) { PhotoTile(n: shown[n]).frame(height: 150).clipShape(RoundedRectangle(cornerRadius: 14)); Text(videos[n].0).font(.headline); Text(videos[n].1).font(.subheadline).foregroundStyle(.secondary) }.contentShape(Rectangle()) }.buttonStyle(.plain).spot("vid.\(n)") } }.padding(16).padding(.bottom, 120) }
            if !searching && !history { HStack { ForEach([("house.fill", "Home", ""), ("bolt.fill", "Shorts", ""), ("rectangle.stack", "Subscriptions", ""), ("person.crop.circle", "You", "ythistory")], id: \.1) { t in Button { if !t.2.isEmpty { p.tap(t.2) } } label: { VStack(spacing: 3) { Image(systemName: t.0).font(.title3); Text(t.1).font(.caption2) }.frame(maxWidth: .infinity, minHeight: 50).contentShape(Rectangle()) }.buttonStyle(.plain).spot(t.2.isEmpty ? "x.\(t.1)" : t.2) } }.padding(.horizontal, 6) }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
    }
}
private struct VideoPlayer: View {
    @EnvironmentObject private var p: Phone
    @State private var back = false
    @State private var sound: NSKeyValueObservation?
    var body: some View {
        let full = p.on.contains("full"), tools = p.on.contains("middle"), paused = p.on.contains("paused"), ad = p.guide.id == "yt-skip" && !p.on.contains("skip")
        VStack(alignment: .leading, spacing: 12) {
            ZStack {
                PhotoTile(n: ad ? 1 : shown[p.video % 4]).contentShape(Rectangle()).onTapGesture { if !ad { p.tap("middle") } }
                Color.clear.frame(width: 110, height: 90).allowsHitTesting(false).spot("middle")
                if tools { Button { p.tap(paused ? "play" : "pause") } label: { Image(systemName: paused ? "play.fill" : "pause.fill").font(.system(size: 40)).foregroundStyle(.white).frame(width: 90, height: 90).contentShape(Rectangle()) }.buttonStyle(.plain).spot(paused ? "play" : "pause").accessibilityLabel(paused ? "Play" : "Pause") }
                else if !ad { HStack { Color.clear.frame(width: 120, height: 130).contentShape(Rectangle()).onTapGesture(count: 2) { p.tap("back10"); back = true; DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { back = false } }.onTapGesture { p.tap("middle") }.spot("back10"); Spacer() } }
                if back { HStack { Label("10 seconds", systemImage: "gobackward").font(.headline).foregroundStyle(.white).padding(10).background(.black.opacity(0.55), in: Capsule()); Spacer() }.padding(10).allowsHitTesting(false) }
                if p.on.contains("cc") { Text("Hello, and welcome to my video.").font(.headline).padding(8).background(.black.opacity(0.75)).foregroundStyle(.white).frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, 14).allowsHitTesting(false) }
                if tools { VStack { HStack { Spacer(); tool("cc", "captions.bubble.fill", "Captions"); tool("ytgear", "gearshape.fill", "Settings") }; Spacer(); HStack { Spacer(); tool("full", full ? "arrow.down.right.and.arrow.up.left" : "viewfinder", "Full screen") } }.padding(8) }
                if ad { VStack { Spacer(); HStack { Text("Sponsored").font(.footnote.bold()).foregroundStyle(.white); Spacer(); Button { p.tap("skip") } label: { Label("Skip", systemImage: "forward.end.fill").font(.headline).foregroundStyle(.white).padding(.horizontal, 18).frame(height: 46).background(.black.opacity(0.65), in: Capsule()) }.buttonStyle(.plain).spot("skip") } }.padding(10) }
            }.frame(height: full ? 520 : 230).frame(maxWidth: .infinity).clipped()
            if !full {
                HStack { TitleBack(); Text(videos[p.video % 4].0).font(.title3.bold()) }.padding(.horizontal, 10)
                HStack(spacing: 10) { Button { p.tap("sub") } label: { Text(p.on.contains("sub") ? "Subscribed" : "Subscribe").bold().foregroundStyle(p.on.contains("sub") ? .white : .black).padding(.horizontal, 18).frame(height: 44).background(p.on.contains("sub") ? Color.gray.opacity(0.4) : .white, in: Capsule()) }.buttonStyle(.plain).spot("sub"); Spacer()
                    Image(systemName: "hand.thumbsup").font(.title3).frame(width: 44, height: 44); Image(systemName: "hand.thumbsdown").font(.title3).frame(width: 44, height: 44); Button { p.tap("ytshare") } label: { Image(systemName: "arrowshape.turn.up.right").font(.title3).frame(width: 46, height: 46) }.buttonStyle(.plain).spot("ytshare").accessibilityLabel("Share") }.padding(.horizontal, 16)
            }
            Spacer()
        }.padding(.top, full ? 0 : 4).background(Color(uiColor: .systemBackground).ignoresSafeArea())
        // The real button on the side of the iPhone counts. The one drawn here can be tapped as well.
        .overlay(alignment: .topLeading) { if p.guide.id == "yt-loud" { Button { p.tap("volume") } label: { VStack(spacing: 6) { Image(systemName: "speaker.wave.3.fill").foregroundStyle(.white); Capsule().fill(.white.opacity(0.3)).frame(width: 8, height: 90).overlay(alignment: .bottom) { Capsule().fill(.white).frame(height: p.on.contains("volume") ? 74 : 26) } }.padding(12).background(.gray.opacity(0.45), in: Capsule()) }.buttonStyle(.plain).spot("volume").accessibilityLabel("Volume up").padding(.leading, 6).padding(.top, 345) } }
        .onAppear { guard p.guide.id == "yt-loud" else { return }; let s = AVAudioSession.sharedInstance(); try? s.setActive(true); sound = s.observe(\.outputVolume) { _, _ in Task { @MainActor in if !p.on.contains("volume") { p.tap("volume") } } } }
        .overlay { switch p.here {
            case "ytgear": SheetMenu(close: { p.tap("back") }) { MenuLine(id: "", icon: "slider.horizontal.3", title: "Quality"); MenuLine(id: "ytspeed", icon: "gauge.with.needle", title: "Playback speed"); MenuLine(id: "", icon: "captions.bubble", title: "Captions") }
            case "ytspeed": SheetMenu(title: "Playback speed", close: { p.tap("back") }) { HStack { step("minus", "minus", "Slower"); Spacer(); Text(String(format: "%.2fx", p.level["speed"] ?? 1)).font(.title.bold()); Spacer(); step("plus", "plus", "Faster") }.padding(.horizontal, 24).padding(.bottom, 16) }
            case "ytshare": SheetMenu(title: "Share", close: { p.tap("back") }) { HStack(spacing: 22) { ForEach([("share.mess", "bubble.left.fill", "Messenger", Color.indigo), ("", "message.fill", "Messages", .green), ("", "envelope.fill", "Gmail", .orange), ("", "link", "Copy link", .gray)], id: \.2) { a in Button { if !a.0.isEmpty { p.tap(a.0) } } label: { VStack(spacing: 6) { Image(systemName: a.1).font(.title2).foregroundStyle(.white).frame(width: 58, height: 58).background(a.3.gradient, in: Circle()).spot(a.0.isEmpty ? "x.\(a.2)" : a.0); Text(a.2).font(.caption) } }.buttonStyle(.plain) } }.frame(maxWidth: .infinity).padding(.vertical, 12) }
            default: EmptyView() } }
    }
    private func step(_ id: String, _ i: String, _ t: String) -> some View { Button { p.tap(id) } label: { Image(systemName: i).font(.title2.bold()).frame(width: 60, height: 56).background(.gray.opacity(0.3), in: Capsule()) }.buttonStyle(.plain).spot(id).accessibilityLabel(t) }
    private func tool(_ id: String, _ i: String, _ t: String) -> some View { Button { p.tap(id) } label: { Image(systemName: i).font(.title3).foregroundStyle(.white).frame(width: 46, height: 46).background(.black.opacity(0.45), in: Circle()) }.buttonStyle(.plain).spot(id).accessibilityLabel(t) }
}
private struct Camera: View {
    @EnvironmentObject private var p: Phone
    var body: some View { VStack { HStack { TitleBack(); Spacer() }.padding(8); Spacer(); Image(systemName: "mountain.2.fill").font(.system(size: 120)).foregroundStyle(.white.opacity(0.5)); Spacer(); Button { p.tap("shutter") } label: { Circle().fill(.white).frame(width: 74, height: 74).padding(7).background(.white.opacity(0.35), in: Circle()) }.buttonStyle(.plain).spot("shutter").accessibilityLabel("Take photo").padding(.bottom, 84) }.frame(maxWidth: .infinity).background(LinearGradient(colors: [.indigo, .teal], startPoint: .top, endPoint: .bottom).ignoresSafeArea()) }
}
