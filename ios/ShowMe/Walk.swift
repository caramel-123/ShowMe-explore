#if DEBUG
import SwiftUI

/// Test builds only. `-walk all` (or `-walk bright,text`) goes through the guides by itself, checks every step and saves a picture of it.
@MainActor enum Walk {
    static weak var phone: Phone?
    static var ring: CGRect?, card = CGRect.zero, bar: CGRect?, size = CGSize.zero
    private static var arg: String? { UserDefaults.standard.string(forKey: "walk") }
    static func note(_ r: CGRect?, _ c: CGRect, _ b: CGRect?, _ s: CGSize) { ring = r; card = c; bar = b; size = s }

    static func run(_ m: Model) async {
        guard let a = arg else { return }
        let was = (m.voice, UserDefaults.standard.stringArray(forKey: "done")); m.voice = false
        defer { m.voice = was.0; UserDefaults.standard.set(was.1, forKey: "done") } // leave no trace
        let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appending(path: "walk"); try? FileManager.default.removeItem(at: dir); try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        var bad = 0
        for g in guides where a == "all" || a.split(separator: ",").contains(Substring(g.id)) {
            m.start(g); try? await Task.sleep(for: .seconds(0.9))
            guard let p = phone, p.guide.id == g.id else { print("WALK", g.id, "BAD did not open"); continue }
            if p.route.count != g.steps.count { print("WALK", g.id, "BAD \(p.route.count) stops for \(g.steps.count) steps"); bad += 1 }
            var n = 0
            while !p.finished, n < 12 {
                n += 1; try? await Task.sleep(for: .seconds(0.65))
                let id = p.target?.id ?? "none", was = p.index; var say: [String] = []
                if id != p.route[p.index].id { say.append("ring is on \(id)") }
                if let r = ring { if r.intersects(card.insetBy(dx: 2, dy: 2)) { say.append("card covers it") }; if let b = bar, r.intersects(b.insetBy(dx: 2, dy: 2)) { say.append("bar covers it") }; if let b = bar, card.intersects(b.insetBy(dx: 2, dy: 2)) { say.append("card and bar overlap") } } else { say.append("no ring") }
                if card.minY < 0 || card.maxY > size.height + 1 { say.append("card off screen") }
                shot(dir.appending(path: "\(g.id)-\(n).jpg")); act(p, id)
                if p.index != was + 1 { say.append("did not move on") }
                if !say.isEmpty { bad += 1 }; print("WALK", g.id, n, id, say.isEmpty ? "ok" : "BAD " + say.joined(separator: ", "))
                if p.index == was { break }
            }
            if a != "all" { try? await Task.sleep(for: .seconds(2.2)); shot(dir.appending(path: "\(g.id)-z.jpg")) }
            m.close(); try? await Task.sleep(for: .seconds(0.75))
        }
        print("WALK END bad:", bad); fflush(stdout)
    }
    private static func act(_ p: Phone, _ id: String) {
        switch id {
        case "msg": p.did(id)
        case "msg.typed": p.typed["msg"] = "Hello"; p.did(id)
        case "pass": p.typed[id] = "hello"; p.did(id)
        case "find": p.typed[id] = "Be"; p.did(id)
        case "ytfind": p.typed["yt"] = "song"; p.did(id)
        case "fbfind", "fbtext", "comment", "gmsubject", "gmbody", "gmfind": p.typed[id] = "An"; p.did(id)
        case "gmto": p.typed[id] = "ana@example.com"; p.did(id)
        case "mine": p.on.insert("minemenu"); p.did(id)
        case "holdchat": p.on.insert("chatmenu"); p.did(id)
        case "minus": for _ in 0..<5 { p.tap(id) }
        case "keypad": p.typed[id] = "123456"; p.did(id)
        case "bubble": p.menu = true; p.did(id)
        case "brightness", "size", "ringtone": p.level[id] = 0.9; p.did(id)
        default: p.tap(id)
        }
    }
    private static func shot(_ u: URL) {
        guard let w = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.keyWindow }).first else { return }
        let s = CGSize(width: w.bounds.width * 0.6, height: w.bounds.height * 0.6), f = UIGraphicsImageRendererFormat(); f.scale = 1
        try? UIGraphicsImageRenderer(size: s, format: f).image { _ in w.drawHierarchy(in: CGRect(origin: .zero, size: s), afterScreenUpdates: false) }.jpegData(compressionQuality: 0.85)?.write(to: u)
    }
}
#endif
