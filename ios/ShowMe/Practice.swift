import SwiftUI

/// A working copy of the iPhone to practise on. iPhone lets no app draw on the real Settings or see what is tapped there,
/// so the person learns here, on screens that look and react the same. The ring shows the spot; doing it moves the guide on.
enum Kind { case nav, toggle, slider, button, field, check, appearance, photos, keypad, text }
struct Row: Identifiable { let id: String; var icon: String? = nil; var tint: Color = .gray; let title: String; var value: String? = nil; var kind: Kind = .nav }
struct Page { let title: String; var top: (id: String, title: String)? = nil; let groups: [[Row]] }

/// One thing to do: which element, and on which page it is.
struct Stop { let id: String, page: String }

@MainActor final class Phone: ObservableObject {
    let guide: Guide, route: [Stop]
    @Published var path: [String]
    @Published var index = 0
    @Published var on: Set<String> = ["wifi.on", "bt.on", "allow", "light"]
    @Published var level: [String: Double] = ["brightness": 0.3, "size": 0.3, "ringtone": 0.25]
    @Published var typed: [String: String] = [:]
    @Published var sent: [(text: String, photo: Int?, quote: Bool)] = []
    @Published var menu = false
    @Published var quoting = false
    @Published var picked = 0
    @Published var video = 0
    var spoke: (String) -> Void = { _ in }

    init(_ g: Guide) { guide = g; route = (Routes.all[g.id] ?? []).map { let p = $0.split(separator: "@").map(String.init); return Stop(id: p[0], page: p[1]) }; path = Self.first(g) }
    private static func first(_ g: Guide) -> [String] { g.id == "answer-call" ? ["incoming"] : g.group == .youtube ? ["yt"] : g.app == nil ? [] : ["chats"] }

    var here: String { path.last ?? "home" }
    /// Messenger, YouTube and calls are dark here. Settings is light until Dark is chosen.
    var dark: Bool { on.contains("dark") || ["yt", "ytsearch", "ytplay", "call", "incoming", "chats", "search", "info", "newmsg", "newgroup", "addpeople", "mphotos", "mpreview", "media", "bigphoto", "home"].contains(here) || here.hasPrefix("chat.") }
    /// Who the chat or the call is with.
    var who: String { String((path.last { $0.hasPrefix("chat.") } ?? "chat.ana").dropFirst(5)) }
    var finished: Bool { index >= route.count }
    /// "Tap the person" is right for any person, "tap a photo" for any photo.
    static func same(_ a: String, _ b: String) -> Bool {
        if a == b { return true }
        if a.hasPrefix("chat."), b.hasPrefix("chat.") { return a != "chat.family" && b != "chat.family" }
        return ["photo.", "pick.", "vid.", "lang."].contains { a.hasPrefix($0) && b.hasPrefix($0) }
    }
    /// What the ring is on. Someone who wandered off is led back. Nothing: they are in another app.
    var target: (id: String, step: Int)? {
        guard !finished else { return nil }
        for k in stride(from: index, through: 0, by: -1) where Self.same(route[k].page, here) { return (route[k].id, k) }
        return here == "call" ? ("end", index) : path.count > 1 ? ("back", index) : nil
    }
    private var astray: String? { guard !finished else { return nil }; guard let t = target else { return "This is a different app." }; return t.id == "back" ? "That is a different page. Tap the **arrow** at the top left." : t.id == "end" && route[t.step].id != "end" ? "This is a call. Tap the **red button** to leave it." : nil }
    var words: String { astray ?? (target.map { guide.steps[$0.step].say } ?? "") }
    /// The list here scrolls to the right row by itself, so that hint is for the real phone only.
    var more: String? { guard astray == nil, let t = target else { return nil }; let m = guide.steps[t.step].more; return m.isEmpty || m.contains("scroll down") ? nil : m }
    var styled: AttributedString { var out = AttributedString(); for (i, w) in words.components(separatedBy: "**").enumerated() { var a = AttributedString(w); if i % 2 == 1 { a.foregroundColor = Look.sun }; out += a }; return out }

    /// Everything that can be tapped comes through here. It really happens, whether it is the right spot or not.
    func tap(_ id: String) {
        let before = path
        let right = target.map { Self.same($0.id, id) && $0.step == index } ?? false, picks = on.contains { $0.hasPrefix("pick.") }
        func text(_ k: String) -> String { (typed[k] ?? "").trimmingCharacters(in: .whitespaces) }
        switch id {
        case "back": if path.count > 1 { path.removeLast(); menu = false }
        case "home": path = []
        case "app.settings": path = ["settings"]
        case "light", "dark": on.remove("light"); on.remove("dark"); on.insert(id)
        case "end": if here == "call" { path.removeLast() } else { return } // a declined call rings again, or there is nothing to practise
        case "accept": path = ["chats", "chat.ana", "call"]
        case "reply": menu = false; quoting = true
        case "send": guard !text("msg").isEmpty else { return }; sent.append((text("msg"), nil, quoting)); typed["msg"] = ""; quoting = false
        case "sendphoto": sent.append(("", picked, false)); path.removeLast(2)
        case "create": guard picks else { return }; path = ["chats", "chat.family"]
        case "added": guard picks else { return }; path.removeLast()
        case "join": guard text("pass").count >= 3 else { return }; on.insert("joined"); path.removeLast()
        case "add": on.insert("wall"); path = ["settings", "wallpaper"]
        case "video", "voice": path.append("call")
        default:
            if id.hasPrefix("photo."), let n = Int(id.dropFirst(6)) { picked = n; path.append(here == "gallery" ? "wpreview" : here == "mphotos" ? "mpreview" : "bigphoto") }
            else if id.hasPrefix("vid."), let n = Int(id.dropFirst(4)) { video = n; on.remove("middle"); on.remove("full"); on.remove("cc"); path.append("ytplay") }
            else if id.hasPrefix("lang.") { on = on.filter { !$0.hasPrefix("lang.") }; on.insert(id) }
            else if Pages.all[id] != nil || Pages.drawn.contains(id) { path.append(id); if id.hasPrefix("chat.") { sent = []; menu = false; quoting = false } }
            else if on.contains(id) { on.remove(id) } else { on.insert(id) }
        }
        if right && !(id.hasPrefix("pick.") && !on.contains(id)) { done() } else if path != before && astray != nil { spoke(words.plain) } // a wrong turn
    }
    /// Typing, sliding and holding have no tap of their own.
    func did(_ id: String) { if target?.id == id, target?.step == index { done() } }
    private func done() { index += 1; spoke(finished ? "Well done! You did it: \(guide.name)." : words.plain) }
    /// What a row shows on the right, once something changed.
    func value(_ r: Row) -> String? { r.id == "wifi" && on.contains("joined") ? "HomeWiFi" : r.id == "wifipass" && on.contains("joined") ? "Connected" : r.id == "x.cur" && on.contains("wall") ? "Your photo" : r.value }
}

enum Routes {
    private static func settings(_ r: String...) -> [String] { ["app.settings@home"] + r }
    static let all: [String: [String]] = [
        "bright": settings("display@settings", "brightness@display"), "text": settings("display@settings", "textsize@display", "size@textsize"), "volume": settings("sounds@settings", "ringtone@sounds"),
        "dark": settings("display@settings", "dark@display"), "wall": settings("wallpaper@settings", "wpicker@wallpaper", "gallery@wpicker", "photo.0@gallery", "add@wpreview"),
        "wifi": settings("wifi@settings", "wifipass@wifi", "pass@wifipass", "join@wifipass"), "bt": settings("bluetooth@settings", "buds@bluetooth"), "battery": settings("battery@settings", "lowpower@battery"),
        "notif": settings("notifications@settings", "notifapp@notifications", "allow@notifapp"), "storage": settings("general@settings", "storage@general", "bigapp@storage"),
        "update": settings("general@settings", "update@general", "updatenow@update"), "lock": settings("faceid@settings", "passcode@faceid", "keypad@passcode"),
        "lang": settings("general@settings", "language@general", "addlang@language", "lang.1@addlang"), "time": settings("general@settings", "datetime@general", "autotime@datetime"),
        "video-call": ["chat.ana@chats", "video@chat.ana", "end@call"], "voice-call": ["chat.ana@chats", "voice@chat.ana", "end@call"], "answer-call": ["accept@incoming"],
        "send-message": ["chat.ana@chats", "msg@chat.ana", "msg.typed@chat.ana", "send@chat.ana"], "send-photo": ["chat.ana@chats", "mphotos@chat.ana", "photo.1@mphotos", "sendphoto@mpreview"],
        "reply": ["chat.ana@chats", "bubble@chat.ana", "reply@chat.ana", "msg.typed@chat.ana", "send@chat.ana"], "see-photos": ["chat.ana@chats", "info@chat.ana", "media@info", "photo.0@media"],
        "find-person": ["search@chats", "find@search", "chat.ben@search"], "group-chat": ["newmsg@chats", "newgroup@newmsg", "pick.ana@newgroup", "create@newgroup", "msg@chat.family", "msg.typed@chat.family", "send@chat.family"],
        "add-to-group": ["chat.family@chats", "info@chat.family", "addpeople@info", "pick.rosa@addpeople", "added@addpeople"],
        "yt-find": ["ytsearch@yt", "ytfind@ytsearch", "vid.0@ytsearch"], "yt-full": ["vid.0@yt", "middle@ytplay", "full@ytplay"], "yt-cc": ["vid.0@yt", "middle@ytplay", "cc@ytplay"],
    ]
}

enum Pages {
    /// Pages that are drawn by hand in PracticeScreens.swift.
    static let drawn: Set = ["chats", "search", "chat.ana", "chat.ben", "chat.rosa", "chat.family", "call", "incoming", "mpreview", "bigphoto", "wpreview", "yt", "ytsearch", "ytplay"]
    private static func r(_ id: String, _ icon: String?, _ tint: Color, _ t: String, _ v: String? = nil, _ k: Kind = .nav) -> Row { Row(id: id, icon: icon, tint: tint, title: t, value: v, kind: k) }
    private static func c(_ id: String, _ t: String, _ v: String? = nil, _ k: Kind = .nav) -> Row { Row(id: id, title: t, value: v, kind: k) }
    static let all: [String: Page] = [
        "settings": Page(title: "Settings", groups: [
            [r("airplane", "airplane", .orange, "Airplane Mode", nil, .toggle), r("wifi", "wifi", .blue, "Wi-Fi", "Not Connected"), r("bluetooth", "headphones", .blue, "Bluetooth", "On"), r("battery", "battery.75", .green, "Battery")],
            [r("general", "gear", .gray, "General"), r("x.access", "accessibility", .blue, "Accessibility", nil, .text), r("display", "sun.max.fill", .blue, "Display & Brightness"), r("wallpaper", "photo.fill", .cyan, "Wallpaper")],
            [r("notifications", "bell.badge.fill", .red, "Notifications"), r("sounds", "speaker.wave.3.fill", .pink, "Sounds & Haptics")], [r("faceid", "faceid", .green, "Face ID & Passcode"), r("x.privacy", "hand.raised.fill", .blue, "Privacy & Security", nil, .text)]]),
        "display": Page(title: "Display & Brightness", groups: [[c("appearance", "Appearance", nil, .appearance)], [c("textsize", "Text Size"), c("bold", "Bold Text", nil, .toggle)], [c("brightness", "Brightness", nil, .slider), c("truetone", "True Tone", nil, .toggle)]]),
        "textsize": Page(title: "Text Size", groups: [[c("t1", "The words on your iPhone will be this big.", nil, .text)], [c("size", "Text Size", nil, .slider)]]),
        "sounds": Page(title: "Sounds & Haptics", groups: [[c("ringtone", "Ringtone and Alerts", nil, .slider), c("withbuttons", "Change with Buttons", nil, .toggle)], [c("x.ring", "Ringtone", "Reflection", .text), c("x.tone", "Text Tone", "Note", .text)]]),
        "wallpaper": Page(title: "Wallpaper", groups: [[c("x.cur", "Current", "Blue", .text)], [c("wpicker", "Add New Wallpaper", nil, .button)]]),
        "wpicker": Page(title: "Add New Wallpaper", groups: [[r("gallery", "photo.on.rectangle", .blue, "Photos"), r("x.people", "person.fill", .indigo, "People", nil, .text), r("x.weather", "cloud.sun.fill", .teal, "Weather", nil, .text)]]),
        "gallery": Page(title: "Photos", groups: [[c("photos", "", nil, .photos)]]), "mphotos": Page(title: "Your photos", groups: [[c("photos", "", nil, .photos)]]), "media": Page(title: "Media", groups: [[c("photos", "", nil, .photos)]]),
        "wifi": Page(title: "Wi-Fi", groups: [[c("wifi.on", "Wi-Fi", nil, .toggle)], [c("wifipass", "HomeWiFi", "Locked"), c("x.cafe", "Cafe Guest", nil, .text), c("x.neigh", "Neighbor_5G", "Locked", .text)]]),
        "wifipass": Page(title: "HomeWiFi", top: ("join", "Join"), groups: [[c("pass", "Any letters will do here", nil, .field)]]),
        "bluetooth": Page(title: "Bluetooth", groups: [[c("bt.on", "Bluetooth", nil, .toggle)], [c("buds", "My Earphones", "Not Connected", .check), c("x.spk", "Kitchen Speaker", "Not Connected", .text)]]),
        "battery": Page(title: "Battery", groups: [[c("x.lvl", "Battery Level", "24%", .text)], [c("lowpower", "Low Power Mode", nil, .toggle), c("pct", "Battery Percentage", nil, .toggle)]]),
        "general": Page(title: "General", groups: [[c("x.about", "About", nil, .text), c("update", "Software Update", "1")], [c("storage", "iPhone Storage")], [c("datetime", "Date & Time"), c("x.kbd", "Keyboard", nil, .text), c("language", "Language & Region")]]),
        "storage": Page(title: "iPhone Storage", groups: [[c("x.used", "Used", "120 GB of 128 GB", .text)], [r("bigapp", "play.rectangle.fill", .red, "Videos", "48 GB"), r("x.photos", "photo.fill", .orange, "Photos", "21 GB", .text), r("x.games", "gamecontroller.fill", .purple, "Old game", "9 GB", .text)]]),
        "bigapp": Page(title: "Videos", groups: [[c("x.size", "App Size", "48 GB", .text)], [c("offload", "Offload App", nil, .toggle)]]),
        "update": Page(title: "Software Update", groups: [[c("x.auto", "Automatic Updates", "On", .text)], [c("x.ver", "A new version is ready. It has important fixes.", nil, .text), c("updatenow", "Update Now", nil, .button)]]),
        "language": Page(title: "Language & Region", groups: [[c("x.eng", "English", "iPhone Language", .text), c("addlang", "Add Language…", nil, .button)], [c("x.reg", "Region", "Philippines", .text)]]),
        "addlang": Page(title: "Select Language", groups: [[c("lang.1", "Filipino", nil, .check), c("lang.2", "Chinese", nil, .check), c("lang.3", "Spanish", nil, .check)]]),
        "datetime": Page(title: "Date & Time", groups: [[c("h24", "24-Hour Time", nil, .toggle)], [c("autotime", "Set Automatically", nil, .toggle), c("x.tz", "Time Zone", "Manila", .text)]]),
        "faceid": Page(title: "Face ID & Passcode", groups: [[c("x.face", "Set Up Face ID", nil, .text)], [c("passcode", "Turn Passcode On", nil, .button)]]),
        "passcode": Page(title: "Set Passcode", groups: [[c("keypad", "Practise with any 6 numbers", nil, .keypad)]]),
        "notifications": Page(title: "Notifications", groups: [[r("notifapp", "gamecontroller.fill", .purple, "Candy Game", "On"), r("x.news", "newspaper.fill", .red, "News", "On", .text), r("x.mail", "envelope.fill", .blue, "Mail", "On", .text)]]),
        "notifapp": Page(title: "Candy Game", groups: [[c("allow", "Allow Notifications", nil, .toggle)], [c("x.snd", "Sounds", "On", .text), c("x.bdg", "Badges", "On", .text)]]),
        "info": Page(title: "Details", groups: [[r("addpeople", "person.badge.plus", .blue, "Add"), r("media", "photo.on.rectangle", .orange, "Media"), c("mute", "Mute", nil, .toggle)]]),
        "newmsg": Page(title: "New message", groups: [[r("newgroup", "person.3.fill", .blue, "Group chat")], [r("chat.ana", "person.fill", .orange, "Ana"), r("chat.ben", "person.fill", .teal, "Ben")]]),
        "newgroup": Page(title: "Choose people", top: ("create", "Create"), groups: [[c("pick.ana", "Ana", nil, .check), c("pick.ben", "Ben", nil, .check), c("pick.rosa", "Lola Rosa", nil, .check)]]),
        "addpeople": Page(title: "Add people", top: ("added", "Done"), groups: [[c("pick.rosa", "Lola Rosa", nil, .check), c("pick.joy", "Joy", nil, .check)]]),
    ]
}
