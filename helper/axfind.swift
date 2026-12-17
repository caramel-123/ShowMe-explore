// axfind: finds on-screen UI elements by their label, using the macOS Accessibility API.
// Usage: axfind <bundleId> "<Name 1>|<Name 2>|..."
// Prints one JSON object: { ok, window:{x,y,w,h}, matches:[{i,role,x,y,w,h,exact}] } or { error }.
import Cocoa
import ApplicationServices

func out(_ obj: [String: Any]) -> Never {
    if let d = try? JSONSerialization.data(withJSONObject: obj), let s = String(data: d, encoding: .utf8) { print(s) }
    exit(0)
}

func norm(_ s: String) -> String {
    return s.lowercased()
        .replacingOccurrences(of: "\u{2011}", with: "-")
        .replacingOccurrences(of: "\u{2010}", with: "-")
        .replacingOccurrences(of: "\u{2026}", with: "...")
        .replacingOccurrences(of: "\u{00a0}", with: " ")
        .trimmingCharacters(in: .whitespacesAndNewlines)
}

func attr(_ e: AXUIElement, _ a: String) -> AnyObject? {
    var v: AnyObject?
    return AXUIElementCopyAttributeValue(e, a as CFString, &v) == .success ? v : nil
}

func frame(_ e: AXUIElement) -> CGRect? {
    guard let p = attr(e, kAXPositionAttribute as String), let s = attr(e, kAXSizeAttribute as String) else { return nil }
    guard CFGetTypeID(p) == AXValueGetTypeID(), CFGetTypeID(s) == AXValueGetTypeID() else { return nil }
    var pt = CGPoint.zero
    var sz = CGSize.zero
    AXValueGetValue(p as! AXValue, .cgPoint, &pt)
    AXValueGetValue(s as! AXValue, .cgSize, &sz)
    return CGRect(origin: pt, size: sz)
}

let args = CommandLine.arguments
if args.count < 3 { out(["error": "usage"]) }
if !AXIsProcessTrusted() { out(["error": "not_trusted"]) }

let bundle = args[1]
let names = args[2].split(separator: "|").map { norm(String($0)) }

guard let app = NSRunningApplication.runningApplications(withBundleIdentifier: bundle).first else {
    out(["error": "not_running"])
    exit(0)
}

let root = AXUIElementCreateApplication(app.processIdentifier)
var win: [String: Any] = [:]
if let wins = attr(root, kAXWindowsAttribute as String) as? [AXUIElement], let w = wins.first, let f = frame(w) {
    win = ["x": f.origin.x, "y": f.origin.y, "w": f.size.width, "h": f.size.height]
}

var matches: [[String: Any]] = []
var queue: [(AXUIElement, Int)] = [(root, 0)]
var head = 0
let deadline = Date().addingTimeInterval(1.2)

while head < queue.count && head < 6000 && Date() < deadline {
    let (e, depth) = queue[head]
    head += 1
    var labels: [String] = []
    for a in [kAXTitleAttribute as String, kAXDescriptionAttribute as String, kAXValueAttribute as String, kAXIdentifierAttribute as String] {
        if let s = attr(e, a) as? String, !s.isEmpty { labels.append(norm(s)) }
    }
    if !labels.isEmpty {
        for (i, n) in names.enumerated() {
            let exact = labels.contains(n)
            let near = labels.contains { $0.hasPrefix(n) && n.count >= 4 && $0.count <= n.count + 24 }
            if exact || near, let f = frame(e), f.size.width > 2, f.size.height > 2 {
                let role = (attr(e, kAXRoleAttribute as String) as? String) ?? ""
                matches.append(["i": i, "role": role, "x": f.origin.x, "y": f.origin.y, "w": f.size.width, "h": f.size.height, "exact": exact])
            }
        }
    }
    if depth < 40, let kids = attr(e, kAXChildrenAttribute as String) as? [AXUIElement] {
        for k in kids { queue.append((k, depth + 1)) }
    }
}

out(["ok": true, "window": win, "matches": matches])
