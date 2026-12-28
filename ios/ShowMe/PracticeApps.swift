import SwiftUI

/// Practice copies of Facebook and Gmail, and the menus that slide up in every app. Words and places follow the real apps.

/// A menu that slides up from the bottom, as in the real apps.
struct SheetMenu<Content: View>: View {
    @EnvironmentObject private var p: Phone
    var title = ""
    /// Where the arrow or the X takes the person back to the page behind it.
    var close: () -> Void = {}
    @ViewBuilder let content: Content
    var body: some View {
        VStack(spacing: 0) {
            Color.black.opacity(0.5).contentShape(Rectangle()).onTapGesture { close() }.ignoresSafeArea(edges: .top)
            VStack(alignment: .leading, spacing: 0) {
                HStack { Text(title).font(.headline); Spacer(); Button { close() } label: { Image(systemName: "xmark").font(.body.bold()).frame(width: 44, height: 44) }.buttonStyle(.plain).spot("back").accessibilityLabel("Close") }.padding(.leading, 20).padding(.trailing, 8).padding(.top, 6)
                content
            }.padding(.bottom, 74).background(Color(uiColor: .secondarySystemBackground).ignoresSafeArea(edges: .bottom))
        }.transition(.move(edge: .bottom))
    }
}
/// One line of a menu. Lines that are only there to look real do nothing.
struct MenuLine: View {
    @EnvironmentObject private var p: Phone
    let id: String, icon: String, title: String
    var body: some View {
        Button { if !id.isEmpty { p.tap(id) } } label: { HStack(spacing: 16) { Image(systemName: icon).font(.title3).frame(width: 30); Text(title); Spacer() }.padding(.horizontal, 20).frame(height: 50).contentShape(Rectangle()) }.buttonStyle(.plain).spot(id.isEmpty ? "x.\(title)" : id)
    }
}
/// A place to type. After a few letters the guide moves on.
private struct Field: View {
    @EnvironmentObject private var p: Phone
    let id: String, hint: String; var least = 2; var now = false
    @FocusState private var typing: Bool
    var body: some View {
        TextField(hint, text: Binding(get: { p.typed[id] ?? "" }, set: { p.typed[id] = $0; if $0.count >= least { p.did(id) } })).focused($typing).textInputAutocapitalization(.sentences).autocorrectionDisabled().frame(minHeight: 48).contentShape(Rectangle()).spot(id).onAppear { if now { typing = true } }
    }
}
private struct Glyph: View {
    @EnvironmentObject private var p: Phone
    let id: String, icon: String, name: String
    var body: some View { Button { if !id.isEmpty { p.tap(id) } } label: { Image(systemName: icon).font(.title3).frame(width: 44, height: 46).contentShape(Rectangle()) }.buttonStyle(.plain).spot(id.isEmpty ? "x.\(name)" : id).accessibilityLabel(name) }
}
private let blue = Color(red: 0.03, green: 0.40, blue: 1)

/* ---------- Facebook ---------- */
struct FacebookScreen: View {
    @EnvironmentObject private var p: Phone
    var body: some View {
        ZStack {
            switch p.here {
            case "fbcomments": comments
            case "fbpost": write
            case "fbsearch": search
            case "fbana": friend
            case "fbfriends": requests
            case "fbcrop": crop
            case "fbme", "fbface", "fbdots", "fbsure": mine
            default: feed
            }
            switch p.here {
            case "fbshare": SheetMenu(title: "Share", close: back) { HStack { Face(c: .teal, size: 40); VStack(alignment: .leading) { Text("Lola Rosa").bold(); Text("Feed · Friends").font(.footnote).foregroundStyle(.secondary) } }.padding(.horizontal, 20).padding(.bottom, 8)
                Button { p.tap("sharenow") } label: { Text("Share now").bold().foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 48).background(blue, in: RoundedRectangle(cornerRadius: 10)) }.buttonStyle(.plain).spot("sharenow").padding(.horizontal, 20); MenuLine(id: "", icon: "bubble.left", title: "Send in Messenger"); MenuLine(id: "", icon: "link", title: "Copy link") }
            case "fbface": SheetMenu(close: back) { MenuLine(id: "", icon: "person.crop.square", title: "See profile picture"); MenuLine(id: "fbphotos", icon: "photo.on.rectangle", title: "Select profile picture"); MenuLine(id: "", icon: "square.dashed", title: "Add frame") }
            case "fbdots": SheetMenu(title: "Your post", close: back) { MenuLine(id: "", icon: "pin", title: "Pin post"); MenuLine(id: "", icon: "pencil", title: "Edit post"); MenuLine(id: "", icon: "lock", title: "Edit privacy"); MenuLine(id: "fbsure", icon: "trash", title: "Move to trash") }
            case "fbsure": Color.black.opacity(0.5).ignoresSafeArea()
                VStack(alignment: .leading, spacing: 12) { Text("Move to your trash?").font(.title3.bold()); Text("You can get it back for 30 days."); HStack { Spacer(); Button("Cancel") { back() }.frame(height: 46).padding(.horizontal, 14).spot("back"); Button("Move") { p.tap("move") }.bold().frame(height: 46).padding(.horizontal, 14).spot("move") }.tint(blue) }.padding(20).background(Color(uiColor: .systemBackground), in: RoundedRectangle(cornerRadius: 18)).padding(28)
            default: EmptyView()
            }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
    }
    private func back() { p.tap("back") }
    private func top(_ t: String, @ViewBuilder _ right: () -> some View = { EmptyView() }) -> some View { HStack(spacing: 4) { TitleBack(); Text(t).font(.headline); Spacer(); right() }.padding(.horizontal, 10).frame(height: 54) }
    private func post(_ who: String, _ c: Color, _ t: String, _ n: Int?, mine: Bool = false, main: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack { Face(c: c, size: 42); VStack(alignment: .leading) { Text(who).bold(); Text("2h").font(.footnote).foregroundStyle(.secondary) }; Spacer(); Glyph(id: mine ? "fbdots" : "", icon: "ellipsis", name: "Post menu") }
            if !t.isEmpty { Text(t) }
            if let n { PhotoTile(n: n).frame(height: 130).frame(maxWidth: .infinity) }
            HStack { button(main ? "like" : "", p.on.contains("like") && main ? "hand.thumbsup.fill" : "hand.thumbsup", "Like", main && p.on.contains("like")); button(main ? "fbcomments" : "", "bubble.left", "Comment"); button(main ? "fbshare" : "", "arrowshape.turn.up.right", "Share") }
        }.padding(.horizontal, 14).padding(.vertical, 10)
    }
    private func button(_ id: String, _ i: String, _ t: String, _ on: Bool = false) -> some View { Button { if !id.isEmpty { p.tap(id) } } label: { Label(t, systemImage: i).font(.subheadline.weight(.semibold)).foregroundStyle(on ? blue : .secondary).frame(maxWidth: .infinity, minHeight: 44).contentShape(Rectangle()) }.buttonStyle(.plain).spot(id.isEmpty ? "x.\(t)" : id) }
    private var mind: some View { HStack { Button { p.tap("fbme") } label: { face(42) }.buttonStyle(.plain).spot("fbme").accessibilityLabel("Your profile"); Button { p.tap("fbpost") } label: { Text("What's on your mind?").frame(maxWidth: .infinity, minHeight: 46, alignment: .leading).padding(.horizontal, 10).contentShape(Rectangle()) }.buttonStyle(.plain).spot("fbpost"); Image(systemName: "photo.fill").foregroundStyle(.green).font(.title3) }.padding(.horizontal, 14).padding(.vertical, 6) }
    @ViewBuilder private func face(_ s: CGFloat) -> some View { if p.on.contains("face") { PhotoTile(n: p.picked).frame(width: s, height: s).clipShape(Circle()) } else { Face(c: .teal, size: s) } }
    private var tabs: some View { HStack { ForEach([("house.fill", "Home", ""), ("play.rectangle", "Reels", ""), ("person.2", "Friends", "fbfriends"), ("bell", "Alerts", ""), ("person.crop.circle", "Profile", "")], id: \.1) { t in Button { if !t.2.isEmpty { p.tap(t.2) } } label: { VStack(spacing: 3) { Image(systemName: t.0).font(.title3); Text(t.1).font(.caption2) }.frame(maxWidth: .infinity, minHeight: 50).contentShape(Rectangle()) }.buttonStyle(.plain).spot(t.2.isEmpty ? "x.\(t.1)" : t.2) } }.padding(.horizontal, 6) }
    private var feed: some View {
        VStack(spacing: 0) {
            HStack(spacing: 2) { Text("facebook").font(.title.bold()).foregroundStyle(blue); Spacer(); Glyph(id: "", icon: "plus.circle", name: "Create"); Glyph(id: "fbsearch", icon: "magnifyingglass", name: "Search"); Glyph(id: "", icon: "bubble.left.and.bubble.right", name: "Messages") }.padding(.leading, 14).padding(.trailing, 6).frame(height: 54)
            ScrollView { VStack(spacing: 6) { mind; Divider(); if let m = p.posts.last { post("Lola Rosa", .teal, m.text, m.photo); Divider() }; post("Ana Cruz", .orange, "Our garden this morning.", 2, main: true); Divider(); post("Ben Reyes", .indigo, "Dinner with the family.", 4) }.padding(.bottom, 190) }
            tabs
        }
    }
    private var mine: some View {
        VStack(spacing: 0) { top("Lola Rosa") { Glyph(id: "", icon: "magnifyingglass", name: "Search") }
            ScrollView { VStack(alignment: .leading, spacing: 10) { LinearGradient(colors: [.cyan, .mint], startPoint: .leading, endPoint: .trailing).frame(height: 100)
                Button { p.tap("fbface") } label: { face(110).overlay(alignment: .bottomTrailing) { Image(systemName: "camera.fill").padding(8).background(Color(uiColor: .systemGray5), in: Circle()) } }.buttonStyle(.plain).spot("fbface").padding(.leading, 14).padding(.top, -56).accessibilityLabel("Your picture")
                Text("Lola Rosa").font(.title.bold()).padding(.leading, 14); if !p.on.contains("gone") { post("Lola Rosa", .teal, "I baked bread today.", 4, mine: true) } }.padding(.bottom, 190) } }
    }
    private var friend: some View {
        VStack(spacing: 0) { top("Ana Cruz")
            ScrollView { VStack(alignment: .leading, spacing: 10) { LinearGradient(colors: [.orange, .pink], startPoint: .leading, endPoint: .trailing).frame(height: 90); Face(c: .orange, size: 100).padding(.leading, 14).padding(.top, -50); Text("Ana Cruz").font(.title.bold()).padding(.leading, 14)
                Button { p.tap("addfriend") } label: { Label(p.on.contains("addfriend") ? "Request sent" : "Add friend", systemImage: "person.badge.plus").bold().foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 46).background(blue, in: RoundedRectangle(cornerRadius: 10)) }.buttonStyle(.plain).spot("addfriend").padding(.horizontal, 14)
                Button { p.tap("fbpost") } label: { HStack { face(38); Text("Write something to Ana…"); Spacer() }.frame(minHeight: 50).contentShape(Rectangle()) }.buttonStyle(.plain).spot("fbpost").padding(.horizontal, 14)
                if let m = p.posts.last { post("Lola Rosa", .teal, m.text, m.photo) } }.padding(.bottom, 190) } }
    }
    private var write: some View {
        let ok = !(p.typed["fbtext"] ?? "").isEmpty || p.on.contains("fbphoto")
        return VStack(alignment: .leading, spacing: 8) { top("Create post") { Button("Post") { p.tap("post") }.bold().foregroundStyle(ok ? blue : .secondary).padding(.horizontal, 14).frame(height: 46).spot("post") }
            VStack(alignment: .leading, spacing: 8) { HStack { face(42); VStack(alignment: .leading) { Text("Lola Rosa").bold(); Text("Friends").font(.footnote).foregroundStyle(.secondary) } }; Field(id: "fbtext", hint: p.path.contains("fbana") ? "Write something to Ana…" : "What's on your mind?").font(.title3)
                if p.on.contains("fbphoto") { PhotoTile(n: p.picked).frame(height: 170).clipShape(RoundedRectangle(cornerRadius: 12)) } }.padding(.horizontal, 16)
            MenuLine(id: "fbphotos", icon: "photo.fill", title: "Photo/video"); MenuLine(id: "", icon: "person.crop.circle.badge.plus", title: "Tag people"); MenuLine(id: "", icon: "face.smiling", title: "Feeling/activity"); Spacer() }
    }
    private var comments: some View {
        VStack(alignment: .leading, spacing: 14) { top("Comments"); ForEach([("Ben Reyes", "So pretty!", Color.indigo)] + p.comments.map { ("Lola Rosa", $0, Color.teal) }, id: \.1) { c in HStack(alignment: .top) { Face(c: c.2, size: 38); VStack(alignment: .leading) { Text(c.0).font(.subheadline.bold()); Text(c.1) }.padding(12).background(.gray.opacity(0.16), in: RoundedRectangle(cornerRadius: 16)) }.padding(.horizontal, 14) }; Spacer()
            HStack { Field(id: "comment", hint: "Write a comment…").padding(.horizontal, 16).background(.gray.opacity(0.16), in: Capsule()); Glyph(id: "sendcomment", icon: "paperplane.fill", name: "Send").foregroundStyle(blue) }.padding(.horizontal, 12).padding(.bottom, 8) }
    }
    private var search: some View {
        let q = (p.typed["fbfind"] ?? "").lowercased()
        return VStack(alignment: .leading, spacing: 0) { HStack { TitleBack(); Field(id: "fbfind", hint: "Search", now: true).padding(.horizontal, 16).background(.gray.opacity(0.16), in: Capsule()) }.padding(10)
            if q.isEmpty { Text("Recent").font(.headline).padding(16) } else { ForEach([("fbana", "Ana Cruz", "Lives in Manila", Color.orange), ("", "Ana Santos", "Lives in Cebu", .purple)], id: \.1) { r in Button { if !r.0.isEmpty { p.tap(r.0) } } label: { HStack(spacing: 14) { Face(c: r.3); VStack(alignment: .leading) { Text(r.1).bold(); Text(r.2).font(.subheadline).foregroundStyle(.secondary) }; Spacer() }.padding(.horizontal, 16).frame(height: 76).contentShape(Rectangle()) }.buttonStyle(.plain).spot(r.0.isEmpty ? "x.\(r.1)" : r.0) } }; Spacer() }
    }
    private var requests: some View {
        VStack(alignment: .leading, spacing: 14) { top("Friends"); Text("Friend requests").font(.title3.bold()).padding(.horizontal, 16)
            ForEach([("confirm", "Joy Lim", Color.purple), ("confirm2", "Tito Boy", .brown)], id: \.1) { r in HStack(spacing: 14) { Face(c: r.2, size: 64); VStack(alignment: .leading, spacing: 8) { Text(r.1).bold()
                if p.on.contains(r.0) { Text("You are now friends").foregroundStyle(.secondary) } else { HStack { Button { p.tap(r.0) } label: { Text("Confirm").bold().foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 44).background(blue, in: RoundedRectangle(cornerRadius: 10)) }.spot(r.0); Text("Delete").bold().frame(maxWidth: .infinity, minHeight: 44).background(.gray.opacity(0.2), in: RoundedRectangle(cornerRadius: 10)) }.buttonStyle(.plain) } } }.padding(.horizontal, 16) }; Spacer() }
    }
    private var crop: some View { VStack(spacing: 24) { top("Preview") { Button("Save") { p.tap("saveface") }.bold().foregroundStyle(blue).padding(.horizontal, 14).frame(height: 46).spot("saveface") }; PhotoTile(n: p.picked).frame(width: 260, height: 260).clipShape(Circle()); Spacer() } }
}

/* ---------- Gmail ---------- */
private let letters: [(who: String, about: String, text: String, color: Color)] = [("Ana Cruz", "Sunday lunch at our house", "Hello! Please come on Sunday at 12. I will cook adobo. Here is a photo of our table.", .orange), ("Clinic", "Your check-up is on Monday", "Please come at 9 in the morning.", .green), ("Ben Reyes", "Photos from the beach", "Look at these! We had a good time.", .indigo), ("Library", "Your book is ready", "You can pick it up this week.", .brown), ("Joy Lim", "Recipe for bread", "Here is the recipe you asked for.", .purple)]
struct GmailScreen: View {
    @EnvironmentObject private var p: Phone
    var body: some View {
        ZStack {
            switch p.here {
            case "gmopen", "gmdots", "gmmove": letter
            case "gmwrite", "gmreply", "gmforward", "gmclip": write
            case "gmsearch": search
            case "gmtrash": trash
            case "gmfile": file
            default: inbox
            }
            switch p.here {
            case "gmmenu": HStack(spacing: 0) { VStack(alignment: .leading, spacing: 0) { HStack { Text("Gmail").font(.title2.bold()).foregroundStyle(.red); Spacer(); Glyph(id: "back", icon: "xmark", name: "Close") }.padding(.horizontal, 16).padding(.vertical, 4); ForEach([("", "tray.fill", "Primary"), ("", "star", "Starred"), ("", "paperplane", "Sent"), ("", "doc", "Drafts"), ("", "exclamationmark.octagon", "Spam"), ("gmtrash", "trash", "Trash")], id: \.2) { MenuLine(id: $0.0, icon: $0.1, title: $0.2) }; Spacer() }.frame(width: 290).background(Color(uiColor: .secondarySystemBackground).ignoresSafeArea()); Color.black.opacity(0.5).ignoresSafeArea().onTapGesture { back() } }
            case "gmclip": SheetMenu(title: "Attach", close: back) { MenuLine(id: "gmphotos", icon: "photo", title: "Photos"); MenuLine(id: "", icon: "camera", title: "Camera"); MenuLine(id: "", icon: "folder", title: "Files"); MenuLine(id: "", icon: "triangle", title: "Google Drive") }
            case "gmdots": SheetMenu(close: back) { MenuLine(id: "gmmove", icon: "folder", title: "Move to"); MenuLine(id: "", icon: "clock", title: "Snooze"); MenuLine(id: "", icon: "tag", title: "Label as"); MenuLine(id: "", icon: "printer", title: "Print") }
            case "gmmove": SheetMenu(title: "Move to", close: back) { MenuLine(id: "primary", icon: "tray", title: "Primary"); MenuLine(id: "", icon: "person.2", title: "Social"); MenuLine(id: "", icon: "tag", title: "Promotions") }
            default: EmptyView()
            }
        }.background(Color(uiColor: .systemBackground).ignoresSafeArea())
    }
    private func back() { p.tap("back") }
    private func row(_ n: Int, bold: Bool) -> some View { let m = letters[n]; return Button { p.tap("mail.\(n)") } label: { HStack(spacing: 14) { Face(c: m.color, size: 44); VStack(alignment: .leading, spacing: 2) { Text(m.who).fontWeight(bold ? .bold : .regular); Text(m.about).font(.subheadline).fontWeight(bold ? .semibold : .regular).foregroundStyle(bold ? .primary : .secondary) }; Spacer() }.padding(.horizontal, 16).frame(height: 74).contentShape(Rectangle()) }.buttonStyle(.plain).spot("mail.\(n)") }
    private var inbox: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 2) { Glyph(id: "gmmenu", icon: "line.3.horizontal", name: "Menu"); Button { p.tap("gmsearch") } label: { Text("Search in mail").foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 46, alignment: .leading).contentShape(Rectangle()) }.buttonStyle(.plain).spot("gmsearch"); Face(c: .teal, size: 32) }.padding(.horizontal, 8).background(.gray.opacity(0.16), in: Capsule()).padding(.horizontal, 12).padding(.vertical, 6)
            Text("Primary").font(.footnote).foregroundStyle(.secondary).padding(.horizontal, 16).padding(.top, 4)
            ForEach([0, 1, 2, 3].filter { !($0 == 0 && p.on.contains("gmgone")) }, id: \.self) { row($0, bold: $0 < 2) }; Spacer()
        }.overlay(alignment: .bottomTrailing) { Button { p.tap("gmwrite") } label: { Label("Compose", systemImage: "pencil").font(.headline).foregroundStyle(.red).padding(.horizontal, 22).frame(height: 56).background(Color(uiColor: .systemBackground), in: Capsule()).shadow(color: .black.opacity(0.3), radius: 5, y: 2) }.buttonStyle(.plain).spot("gmwrite").padding(.trailing, 16).padding(.bottom, 84) }
    }
    private var letter: some View {
        let m = letters[p.mail]
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 0) { TitleBack(); Spacer(); Glyph(id: "", icon: "archivebox", name: "Archive"); Glyph(id: "gmdelete", icon: "trash", name: "Delete"); Glyph(id: "", icon: "envelope", name: "Mark as unread"); Glyph(id: "gmdots", icon: "ellipsis", name: "More") }.padding(.horizontal, 8).frame(height: 54)
            VStack(alignment: .leading, spacing: 14) { Text(m.about).font(.title2); HStack { Face(c: m.color, size: 42); VStack(alignment: .leading) { Text(m.who).bold(); Text("to me").font(.footnote).foregroundStyle(.secondary) } }; Text(m.text)
                Button { p.tap("gmfile") } label: { PhotoTile(n: 4).frame(width: 170, height: 110).clipShape(RoundedRectangle(cornerRadius: 12)) }.buttonStyle(.plain).spot("gmfile").accessibilityLabel("Photo")
                HStack { pill("gmreply", "arrowshape.turn.up.left", "Reply"); pill("gmforward", "arrowshape.turn.up.right", "Forward") } }.padding(.horizontal, 16); Spacer() }
    }
    private func pill(_ id: String, _ i: String, _ t: String) -> some View { Button { p.tap(id) } label: { Label(t, systemImage: i).frame(maxWidth: .infinity, minHeight: 46).background(.gray.opacity(0.18), in: Capsule()) }.buttonStyle(.plain).spot(id) }
    private var write: some View {
        let kind = p.path.last { ["gmwrite", "gmreply", "gmforward"].contains($0) } ?? "gmwrite"
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 0) { TitleBack(); Text(kind == "gmreply" ? "Reply" : kind == "gmforward" ? "Forward" : "Compose").font(.headline); Spacer(); Glyph(id: "gmclip", icon: "paperclip", name: "Attach"); Glyph(id: "gmsend", icon: "paperplane.fill", name: "Send").foregroundStyle(blue); Glyph(id: "", icon: "ellipsis", name: "More") }.padding(.horizontal, 8).frame(height: 54)
            VStack(alignment: .leading, spacing: 0) { HStack { Text("From").foregroundStyle(.secondary).frame(width: 54, alignment: .leading); Text(verbatim: "lola@example.com") }.frame(minHeight: 46); Divider()
                HStack { Text("To").foregroundStyle(.secondary).frame(width: 54, alignment: .leading); if kind == "gmreply" { Text(verbatim: "ana@example.com").frame(minHeight: 48) } else { Field(id: "gmto", hint: "", least: 3).textInputAutocapitalization(.never).keyboardType(.emailAddress) } }; Divider()
                if kind == "gmwrite" { Field(id: "gmsubject", hint: "Subject") } else { Text((kind == "gmreply" ? "Re: " : "Fwd: ") + letters[p.mail].about).frame(minHeight: 48) }; Divider()
                Field(id: "gmbody", hint: "Compose email"); if p.on.contains("gmphoto") { PhotoTile(n: p.picked).frame(width: 220, height: 150).clipShape(RoundedRectangle(cornerRadius: 10)) } }.padding(.horizontal, 16); Spacer() }
    }
    private var search: some View { VStack(alignment: .leading, spacing: 0) { HStack { TitleBack(); Field(id: "gmfind", hint: "Search in mail", now: true) }.padding(.horizontal, 10).background(.gray.opacity(0.16), in: Capsule()).padding(12); if !(p.typed["gmfind"] ?? "").isEmpty { row(0, bold: false); row(2, bold: false) }; Spacer() } }
    private var trash: some View { VStack(alignment: .leading, spacing: 0) { HStack { Glyph(id: "gmmenu", icon: "line.3.horizontal", name: "Menu"); Text("Trash").font(.title3.bold()) }.padding(.horizontal, 8).frame(height: 54); Text("Emails here are deleted after 30 days.").font(.footnote).foregroundStyle(.secondary).padding(.horizontal, 16); if p.on.contains("gmback") { Text("Nothing in Trash").padding(16) } else { row(4, bold: false) }; Spacer() } }
    private var file: some View { VStack(spacing: 0) { HStack { TitleBack(); Spacer() }.padding(.horizontal, 8).frame(height: 54); Spacer(); PhotoTile(n: 4).frame(height: 280); Spacer(); HStack { ForEach([("gmsave", "square.and.arrow.down", "Download"), ("", "triangle", "Drive"), ("", "square.and.arrow.up", "Share")], id: \.2) { b in Button { if !b.0.isEmpty { p.tap(b.0) } } label: { VStack(spacing: 4) { Image(systemName: b.0 == "gmsave" && p.on.contains("gmsave") ? "checkmark.circle.fill" : b.1).font(.title2); Text(b.2).font(.footnote) }.frame(maxWidth: .infinity, minHeight: 60).contentShape(Rectangle()) }.buttonStyle(.plain).spot(b.0.isEmpty ? "x.\(b.2)" : b.0) } }.padding(.bottom, 6) } }
}
