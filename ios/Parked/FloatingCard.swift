import AVKit
import SwiftUI

/// The step card in a small window that stays on top of other apps.
/// iPhone does not let an app draw on another app. Picture in Picture is the one window that may float, so the card is shown as a picture in it.
/// The window's own buttons work as: skip forward = next step, skip back = step back, play/pause = say it again.
final class FloatingCard: NSObject, ObservableObject, AVPictureInPictureControllerDelegate, AVPictureInPictureSampleBufferPlaybackDelegate {
    let layer = AVSampleBufferDisplayLayer()
    var onNext: () -> Void = {}, onBack: () -> Void = {}, onSay: () -> Void = {}
    @Published private(set) var floating = false
    private var pip: AVPictureInPictureController?
    private var then: (() -> Void)?
    private var image: CGImage?
    private var clock: Timer?
    static var supported: Bool { AVPictureInPictureController.isPictureInPictureSupported() }

    override init() {
        super.init(); layer.videoGravity = .resizeAspect
        var tb: CMTimebase?; CMTimebaseCreateWithSourceClock(allocator: nil, sourceClock: CMClockGetHostTimeClock(), timebaseOut: &tb)
        if let tb { CMTimebaseSetTime(tb, time: CMTime(value: 600, timescale: 1)); CMTimebaseSetRate(tb, rate: 1); layer.controlTimebase = tb }
    }
    @MainActor func show(_ g: Guide, _ i: Int) { image = CardPicture.draw(g, i).cgImage; push(); if clock == nil { clock = .scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in self?.push() } } }

    private func setUp() {
        guard pip == nil, Self.supported else { return }
        let c = AVPictureInPictureController(contentSource: .init(sampleBufferDisplayLayer: layer, playbackDelegate: self))
        c.delegate = self; c.canStartPictureInPictureAutomaticallyFromInline = true; pip = c
    }
    /// Only ever called from a tap. `done` runs when the card floats, or straight away when this device cannot float it.
    func start(_ done: @escaping () -> Void) {
        do { let s = AVAudioSession.sharedInstance(); try s.setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers]); try s.setActive(true) } catch { print("[showme] audio:", error) }
        if floating { done(); return }
        setUp(); guard let pip else { done(); return }
        then = done
        func go(_ left: Int) { if pip.isPictureInPicturePossible { pip.startPictureInPicture() } else if left > 0 { DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { go(left - 1) } } else { finish() } }
        go(15)
    }
    private func finish() { let t = then; then = nil; t?() }
    func stop() { pip?.stopPictureInPicture(); clock?.invalidate(); clock = nil }

    private func push() {
        guard let image, let tb = layer.controlTimebase, let b = Self.buffer(image, CMTimebaseGetTime(tb)) else { return }
        if layer.sampleBufferRenderer.status == .failed { layer.sampleBufferRenderer.flush() }
        layer.sampleBufferRenderer.enqueue(b)
    }
    private static func buffer(_ i: CGImage, _ at: CMTime) -> CMSampleBuffer? {
        var p: CVPixelBuffer?; CVPixelBufferCreate(nil, i.width, i.height, kCVPixelFormatType_32BGRA, [kCVPixelBufferIOSurfacePropertiesKey: [:], kCVPixelBufferCGImageCompatibilityKey: true] as CFDictionary, &p)
        guard let p else { return nil }
        CVPixelBufferLockBaseAddress(p, [])
        CGContext(data: CVPixelBufferGetBaseAddress(p), width: i.width, height: i.height, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(p), space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)?.draw(i, in: CGRect(x: 0, y: 0, width: i.width, height: i.height))
        CVPixelBufferUnlockBaseAddress(p, [])
        var f: CMFormatDescription?; CMVideoFormatDescriptionCreateForImageBuffer(allocator: nil, imageBuffer: p, formatDescriptionOut: &f); guard let f else { return nil }
        var t = CMSampleTimingInfo(duration: .invalid, presentationTimeStamp: at, decodeTimeStamp: .invalid), s: CMSampleBuffer?
        CMSampleBufferCreateReadyWithImageBuffer(allocator: nil, imageBuffer: p, formatDescription: f, sampleTiming: &t, sampleBufferOut: &s)
        if let s, let a = CMSampleBufferGetSampleAttachmentsArray(s, createIfNecessary: true) { CFDictionarySetValue(unsafeBitCast(CFArrayGetValueAtIndex(a, 0), to: CFMutableDictionary.self), Unmanaged.passUnretained(kCMSampleAttachmentKey_DisplayImmediately).toOpaque(), Unmanaged.passUnretained(kCFBooleanTrue).toOpaque()) }
        return s
    }

    func pictureInPictureControllerDidStartPictureInPicture(_ c: AVPictureInPictureController) { floating = true; push(); finish() }
    func pictureInPictureControllerDidStopPictureInPicture(_ c: AVPictureInPictureController) { floating = false }
    func pictureInPictureController(_ c: AVPictureInPictureController, failedToStartPictureInPictureWithError e: Error) { print("[showme] floating card:", e); finish() }
    func pictureInPictureController(_ c: AVPictureInPictureController, restoreUserInterfaceForPictureInPictureStopWithCompletionHandler h: @escaping (Bool) -> Void) { h(true) }
    func pictureInPictureController(_ c: AVPictureInPictureController, setPlaying playing: Bool) { onSay(); c.invalidatePlaybackState() }
    func pictureInPictureControllerTimeRangeForPlayback(_ c: AVPictureInPictureController) -> CMTimeRange { CMTimeRange(start: .zero, duration: CMTime(value: 36000, timescale: 1)) } // a long range, so the skip buttons show
    func pictureInPictureControllerIsPlaybackPaused(_ c: AVPictureInPictureController) -> Bool { false }
    func pictureInPictureController(_ c: AVPictureInPictureController, didTransitionToRenderSize s: CMVideoDimensions) { push() }
    func pictureInPictureController(_ c: AVPictureInPictureController, skipByInterval i: CMTime, completion: @escaping () -> Void) { i.seconds > 0 ? onNext() : onBack(); completion() }
}

/// Shows the card inside the app. Picture in Picture needs it on the screen before it can float.
struct CardView: UIViewRepresentable {
    let card: FloatingCard
    final class Host: UIView { var layer2: CALayer?; override func layoutSubviews() { super.layoutSubviews(); CATransaction.begin(); CATransaction.setDisableActions(true); layer2?.frame = bounds; CATransaction.commit() } }
    func makeUIView(context: Context) -> Host { let v = Host(); v.layer2 = card.layer; v.layer.addSublayer(card.layer); return v }
    func updateUIView(_ v: Host, context: Context) {}
}

/// Draws the dark step card with a little phone that shows where to look.
enum CardPicture {
    static let size = CGSize(width: 800, height: 500)
    @MainActor static func draw(_ g: Guide, _ i: Int) -> UIImage {
        let f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        return UIGraphicsImageRenderer(size: size, format: f).image { r in
            let c = r.cgContext, sun = Look.uiSun, ink = Look.hex(0x111111); Look.hex(0x2C2C2E).setFill(); r.fill(CGRect(origin: .zero, size: size))
            let s = g.steps.indices.contains(i) ? g.steps[i] : nil
            let dot = CGRect(x: 36, y: 36, width: 76, height: 76); sun.setFill(); UIBezierPath(ovalIn: dot).fill()
            text(s == nil ? "✓" : "\(i + 1)", .systemFont(ofSize: 46, weight: .heavy), ink, dot.offsetBy(dx: 0, dy: 10), .center)
            text(s == nil ? "Well done!" : "Step \(i + 1) of \(g.steps.count)", .systemFont(ofSize: 36, weight: .bold), sun, CGRect(x: 130, y: 52, width: 400, height: 50))
            let phone = s?.spot != nil || s?.icon != nil
            words(s?.say ?? "You did it: **\(g.name)**", CGRect(x: 40, y: 138, width: phone ? 490 : 720, height: 330))
            guard let s, phone else { return }
            let body = CGRect(x: 566, y: 34, width: 198, height: 432)
            if let spot = s.spot {
                Look.hex(0x1C1C1E).setFill(); UIBezierPath(roundedRect: body, cornerRadius: 30).fill(); 
                Look.hex(0x48484A).setFill(); for y in stride(from: 0.22, to: 0.84, by: 0.11) { UIBezierPath(roundedRect: CGRect(x: body.minX + 22, y: body.minY + body.height * y, width: body.width - 44, height: 16), cornerRadius: 8).fill() }
                var q = CGRect(x: body.minX + spot.rect.minX * body.width, y: body.minY + spot.rect.minY * body.height, width: spot.rect.width * body.width, height: spot.rect.height * body.height)
                if q.height < 44 { q = q.insetBy(dx: q.width < 44 ? (q.width - 44) / 2 : 0, dy: (q.height - 44) / 2) }
                let p = UIBezierPath(roundedRect: q, cornerRadius: min(22, q.height / 2)); sun.withAlphaComponent(0.25).setFill(); p.fill(); c.setShadow(offset: .zero, blur: 16, color: sun.cgColor); sun.setStroke(); p.lineWidth = 7; p.stroke(); c.setShadow(offset: .zero, blur: 0)
            }
            if let n = s.icon, let m = UIImage(systemName: n, withConfiguration: UIImage.SymbolConfiguration(pointSize: 62, weight: .semibold))?.withTintColor(sun, renderingMode: .alwaysOriginal) {
                let at = s.spot == nil ? CGPoint(x: body.midX, y: body.midY) : CGPoint(x: 470, y: 420), k = min(1, (s.spot == nil ? 150 : 84) / max(m.size.width, m.size.height)), z = CGSize(width: m.size.width * k, height: m.size.height * k)
                m.draw(in: CGRect(x: at.x - z.width / 2, y: at.y - z.height / 2, width: z.width, height: z.height))
            }
        }
    }
    private static func text(_ t: String, _ f: UIFont, _ c: UIColor, _ r: CGRect, _ a: NSTextAlignment = .left) { let p = NSMutableParagraphStyle(); p.alignment = a; (t as NSString).draw(in: r, withAttributes: [.font: f, .foregroundColor: c, .paragraphStyle: p]) }
    /// White words, with the important ones in yellow. Gets smaller until it fits.
    private static func words(_ t: String, _ r: CGRect) {
        for z in stride(from: CGFloat(62), through: 34, by: -4) {
            let a = NSMutableAttributedString()
            for (n, part) in t.components(separatedBy: "**").enumerated() { a.append(NSAttributedString(string: part, attributes: [.font: UIFont.systemFont(ofSize: z, weight: .bold), .foregroundColor: n % 2 == 1 ? Look.uiSun : UIColor.white])) }
            if a.boundingRect(with: CGSize(width: r.width, height: 9999), options: .usesLineFragmentOrigin, context: nil).height <= r.height - (r.width < 600 ? 60 : 0) || z <= 34 { a.draw(with: r, options: .usesLineFragmentOrigin, context: nil); return }
        }
    }
}
