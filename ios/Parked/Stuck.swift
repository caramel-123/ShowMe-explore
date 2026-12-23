import PhotosUI
import SwiftUI
import Vision

/// "I can't find it": the person picks a screenshot and ShowMe puts the ring on it. The picture stays on the phone.
struct StuckView: View {
    let step: Step
    @Environment(\.dismiss) private var dismiss
    @State private var pick: PhotosPickerItem?
    @State private var shot: UIImage?
    @State private var ring: CGRect?
    @State private var sure = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text(LocalizedStringKey(step.say)).font(.title2.bold())
                    if let shot {
                        if ring == nil { Text("I could not find it in this picture. Make sure it shows the screen for this step.").foregroundStyle(Look.sub) }
                        else { Text(sure ? "Here it is:" : "Look around here:").foregroundStyle(Look.sub) }
                        Image(uiImage: shot).resizable().scaledToFit().overlay { GeometryReader { g in if let r = ring { Ring(big: r.height > 0.15).frame(width: r.width * g.size.width, height: r.height * g.size.height).position(x: r.midX * g.size.width, y: r.midY * g.size.height) } } }
                            .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous)).accessibilityLabel("Your screenshot")
                    } else {
                        Text("1. On the screen where you are stuck, take a screenshot: press the **side button** and **volume up** together.\n2. Come back here and choose it.").foregroundStyle(Look.sub)
                    }
                    PhotosPicker(selection: $pick, matching: .images) { Label(shot == nil ? "Choose the screenshot" : "Choose another one", systemImage: "photo") }.buttonStyle(Pill(main: true))
                    Text("ShowMe looks at the picture on this iPhone. It is not saved or sent.").font(.footnote).foregroundStyle(Look.sub)
                }.padding(18)
            }
            .background(Look.bg).navigationTitle("Show me where").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .task(id: pick) { guard let pick, let d = try? await pick.loadTransferable(type: Data.self), let i = UIImage(data: d) else { return }; let r = await Finder.find(step, in: i); shot = i; ring = r?.rect; sure = r?.sure ?? false }
    }
}

enum Finder {
    /// Words first. When the button has no words, its usual place.
    static func find(_ s: Step, in image: UIImage) async -> (rect: CGRect, sure: Bool)? {
        if !s.look.isEmpty, let cg = image.cgImage {
            let found: CGRect? = await Task.detached {
                let q = VNRecognizeTextRequest(); q.recognitionLevel = .accurate; q.usesLanguageCorrection = false
                try? VNImageRequestHandler(cgImage: cg).perform([q])
                let lines = (q.results ?? []).compactMap { o in o.topCandidates(1).first.map { ($0.string.lowercased().trimmingCharacters(in: .whitespaces), o.boundingBox) } }
                for w in s.look {
                    let hits = lines.filter { $0.0 == w } + lines.filter { $0.0 != w && $0.0.count <= w.count + 22 && $0.0.range(of: "\\b\(w)\\b", options: .regularExpression) != nil }
                    // With several, take the one nearest to the usual place.
                    let home = s.spot.map { CGPoint(x: $0.rect.midX, y: $0.rect.midY) }
                    let b = home.map { h in hits.min { abs(1 - $0.1.midY - h.y) < abs(1 - $1.1.midY - h.y) } } ?? hits.first
                    if let r = b?.1 { return CGRect(x: r.minX, y: 1 - r.maxY, width: r.width, height: r.height) }
                }
                return nil
            }.value
            if let f = found { return (f.insetBy(dx: -0.04, dy: -0.014).intersection(CGRect(x: 0.005, y: 0.005, width: 0.99, height: 0.99)), true) }
        }
        return s.spot.map { ($0.rect, false) }
    }
}
