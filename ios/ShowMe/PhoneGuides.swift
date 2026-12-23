import Foundation

/// Help with the iPhone itself. This is the main part of ShowMe. `look` words let "I can't find it" ring the exact row in a screenshot.
private let open = Step(say: "Go to your Home Screen and tap **Settings**. It is the gray gear.", icon: "gear", look: ["settings"])
private func tap(_ t: String, _ look: String..., more: String = "You may need to scroll down.", icon: String? = nil) -> Step { Step(say: t, icon: icon, look: look, more: more) }
private func act(_ t: String, _ look: String..., icon: String? = nil, more: String = "") -> Step { Step(say: t, icon: icon, look: look, more: more) }
private let display = tap("Tap **Display & Brightness**.", "display & brightness", "display", icon: "sun.max.fill")
private let general = tap("Tap **General**.", "general", icon: "gear")

let phoneGuides: [Guide] = [
    Guide(id: "bright", name: "Make the screen brighter", about: "When the screen is too dark", icon: "sun.max", group: .screen, words: "brightness light dark dim see liwanag dilim malabo", steps: [
        open, display, act("Drag the **Brightness** slider to the **right**.", "brightness", icon: "sun.max.fill")]),
    Guide(id: "text", name: "Make the letters bigger", about: "When words are hard to read", icon: "textformat.size", group: .screen, words: "font text size large small read letra laki malaki basa", steps: [
        open, display, tap("Tap **Text Size**.", "text size", icon: "textformat.size"), act("Drag the slider to the **right** until the letters are easy to read.", icon: "textformat.size")]),
    Guide(id: "volume", name: "Make the sound louder", about: "When you can't hear it ring", icon: "speaker.wave.2", group: .screen, words: "volume sound ring ringtone hear quiet mute tunog lakas mahina", steps: [
        open, tap("Tap **Sounds & Haptics**.", "sounds & haptics", "sounds", icon: "speaker.wave.3.fill"), act("Drag the **Ringtone** slider to the **right**.", "ringtone and alerts", "ringtone", icon: "bell.fill", more: "For videos and music, press the top volume button on the side of the iPhone.")]),
    Guide(id: "dark", name: "Turn on dark mode", about: "Easier on the eyes at night", icon: "moon", group: .screen, words: "black night theme eyes gabi", steps: [open, display, act("Tap **Dark** at the top.", "dark", icon: "moon.fill")]),
    Guide(id: "wall", name: "Change the wallpaper", about: "Put a photo behind your apps", icon: "photo", group: .screen, words: "background picture photo home screen larawan", steps: [
        open, tap("Tap **Wallpaper**.", "wallpaper", icon: "photo.fill"), act("Tap **Add New Wallpaper**.", "add new wallpaper", icon: "plus"), act("Tap **Photos**.", "photos", icon: "photo.on.rectangle"), act("Tap the **picture** you want.", icon: "photo"), act("Tap **Add** at the top right.", "add", "done")]),

    Guide(id: "wifi", name: "Connect to Wi-Fi", about: "Get on the internet at home", icon: "wifi", group: .connect, words: "wifi internet network connection online signal", steps: [
        open, tap("Tap **Wi-Fi**.", "wi-fi", more: "It is near the top.", icon: "wifi"), act("Tap the name of **your Wi-Fi**.", icon: "wifi"), act("Type the Wi-Fi **password**. It is often on a sticker on the box.", icon: "keyboard"), act("Tap **Join** at the top right.", "join")]),
    Guide(id: "bt", name: "Connect earphones or a speaker", about: "Listen without a wire", icon: "headphones", group: .connect, words: "bluetooth headphones headset earbuds pair music airpods", steps: [
        open, tap("Tap **Bluetooth**.", "bluetooth", more: "It is near the top.", icon: "headphones"), act("Tap the **name** of your earphones or speaker.", "other devices", icon: "headphones", more: "Turn them on first, or they will not be in the list.")]),
    Guide(id: "battery", name: "Make the battery last longer", about: "Turn on Low Power Mode", icon: "battery.25", group: .connect, words: "power charge saver low empty baterya lowbat", steps: [
        open, tap("Tap **Battery**.", "battery", icon: "battery.25"), act("Turn on **Low Power Mode**.", "low power mode", "power mode", icon: "battery.25", more: "On newer iPhones, tap Power Mode first.")]),

    Guide(id: "notif", name: "Stop annoying alerts", about: "Turn off alerts from one app", icon: "bell.slash", group: .care, words: "notifications notification popup messages ads istorbo", steps: [
        open, tap("Tap **Notifications**.", "notifications", icon: "bell.badge.fill"), act("Tap the **app** that bothers you.", icon: "app.badge"), act("Turn off **Allow Notifications**.", "allow notifications", icon: "bell.slash.fill")]),
    Guide(id: "storage", name: "Free up space", about: "When the iPhone says it is full", icon: "internaldrive", group: .care, words: "storage full memory delete clean puno", steps: [
        open, general, tap("Tap **iPhone Storage**.", "iphone storage", icon: "internaldrive"), act("Tap the **app** that uses the most space.", icon: "trash", more: "Remove only what you don't need. Ask someone first if you are not sure.")]),
    Guide(id: "update", name: "Update your iPhone", about: "Get the newest fixes", icon: "arrow.down.circle", group: .care, words: "software system upgrade version new", steps: [
        open, general, tap("Tap **Software Update**.", "software update", icon: "arrow.down.circle"), act("Tap **Update Now** or **Download and Install**.", "update now", "download and install", "update tonight", icon: "arrow.down.circle.fill", more: "Plug in the charger first and stay on Wi-Fi.")]),
    Guide(id: "lock", name: "Turn on a screen lock", about: "Keep other people out", icon: "lock", group: .care, words: "password pin passcode code security face fingerprint safe", steps: [
        open, tap("Tap **Face ID & Passcode**.", "face id & passcode", "touch id & passcode", "passcode", more: "On some iPhones it says Touch ID & Passcode.", icon: "lock.fill"), tap("Tap **Turn Passcode On**.", "turn passcode on", icon: "lock.fill"), act("Type a passcode you will **remember**. Type it again when it asks.", icon: "circle.grid.3x3.fill")]),
    Guide(id: "lang", name: "Change the language", about: "Read the iPhone in your language", icon: "globe", group: .care, words: "english filipino tagalog chinese wika", steps: [
        open, general, tap("Tap **Language & Region**.", "language & region", icon: "globe"), act("Tap **Add Language**.", "add language", icon: "globe"), act("Tap **your language**.", icon: "globe")]),
    Guide(id: "time", name: "Fix the date and time", about: "When the clock is wrong", icon: "clock", group: .care, words: "clock hour day oras petsa", steps: [open, general, tap("Tap **Date & Time**.", "date & time", icon: "clock"), act("Turn on **Set Automatically**.", "set automatically", icon: "clock.fill")]),
]

let youtubeGuides: [Guide] = [
    Guide(id: "yt-find", name: "Find a video", about: "Search for a song or a show", icon: "magnifyingglass", group: .youtube, words: "youtube search watch music song palabas", steps: [
        Step(say: "Tap the **magnifying glass** at the top right.", spot: .topRight, icon: "magnifyingglass"), act("Type what you want to **watch**.", icon: "keyboard"), Step(say: "Tap **search** on the keyboard, then tap a **video**.", spot: .list)]),
    Guide(id: "yt-full", name: "Make a video full screen", about: "See it bigger", icon: "arrow.up.left.and.arrow.down.right", group: .youtube, words: "youtube bigger large whole", steps: [
        Step(say: "Tap a **video** to open it.", spot: .list), Step(say: "Tap the **middle of the video** once.", spot: .video), Step(say: "Tap the **square** at the bottom right of the video.", spot: .video, icon: "viewfinder")]),
    Guide(id: "yt-cc", name: "Turn on captions", about: "Read what people say", icon: "captions.bubble", group: .youtube, words: "youtube subtitles words read hear cc", steps: [
        Step(say: "Tap a **video** to open it.", spot: .list), Step(say: "Tap the **middle of the video** once.", spot: .video), Step(say: "Tap **CC** at the top of the video.", spot: .video, icon: "captions.bubble.fill", look: ["cc"])]),
]

/// Finds guides for what someone typed. Small spelling mistakes are fine: "brighness" finds brightness.
enum Search {
    private static let skip: Set = ["how", "the", "and", "can", "want", "with", "you", "what", "for", "are", "adjust", "change", "make", "turn", "set", "fix", "phone", "iphone", "help", "please", "need", "paano", "ang", "mga", "yung", "cant", "dont", "not", "working", "too", "put", "get", "use"]
    private static func tokens(_ t: String) -> [String] { t.lowercased().replacingOccurrences(of: "wi-fi", with: "wifi").filter { $0 != "'" && $0 != "’" }.split { !$0.isLetter && !$0.isNumber }.map(String.init).filter { $0.count > 2 } }
    private static func apart(_ a: String, _ b: String) -> Int {
        let a = Array(a), b = Array(b); var p = Array(0...b.count)
        for i in 1...a.count { var n = [i]; for j in 1...b.count { n.append(min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1))) }; p = n }
        return p[b.count]
    }
    private static func score(_ w: String, _ g: Guide) -> Int {
        func near(_ x: String) -> Int { if x == w { return 3 }; guard w.count >= 4 else { return 0 }; if x.hasPrefix(w) || x.count >= 4 && w.hasPrefix(x) { return 2 }; return x.count >= 4 && apart(w, x) <= (w.count >= 7 ? 2 : 1) ? 2 : 0 }
        return max((tokens(g.name).map(near).max() ?? 0) * 2, tokens(g.about + " " + g.words).map(near).max() ?? 0)
    }
    static func ranked(_ t: String) -> [(Guide, Int)]? {
        let all = tokens(t), some = all.filter { !skip.contains($0) }, w = some.isEmpty ? all : some; if w.isEmpty { return nil }
        var hits: [(at: Int, guide: Guide, points: Int)] = []
        for (n, g) in guides.enumerated() { let p = w.map { score($0, g) }.reduce(0, +); if p > 0 { hits.append((n, g, p)) } }
        hits.sort { a, b in a.points == b.points ? a.at < b.at : a.points > b.points }
        return hits.map { ($0.guide, $0.points) }
    }
    static func find(_ t: String) -> [Guide] { ranked(t)?.map(\.0) ?? guides }
    /// The one clear answer, or nothing when several fit equally well.
    static func best(_ t: String) -> Guide? { guard let r = ranked(t), let f = r.first else { return nil }; return r.count == 1 || f.1 > r[1].1 ? f.0 : nil }
}
