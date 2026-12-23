import SwiftUI
import AVFoundation

/// Which guide is open, which ones were done before, and the voice.
@MainActor final class Model: ObservableObject {
    @Published private(set) var guide: Guide?
    @Published var voice = UserDefaults.standard.object(forKey: "voice") as? Bool ?? true { didSet { UserDefaults.standard.set(voice, forKey: "voice"); if !voice { voiceBox.stop() } } }
    @Published private(set) var done = Set(UserDefaults.standard.stringArray(forKey: "done") ?? [])
    private let voiceBox = VoiceBox()

    func start(_ g: Guide) { guide = g }
    func close() { voiceBox.stop(); guide = nil }
    func learned(_ g: Guide) { done.insert(g.id); UserDefaults.standard.set(Array(done), forKey: "done") }
    func speak(_ t: String) { if voice { voiceBox.say(t) } }
    /// The speaker button always talks, even when the voice is off.
    func say(_ t: String) { voiceBox.say(t) }
}

/// Loading a voice takes a moment the first time, so talking happens away from the screen's own work.
final class VoiceBox {
    private let queue = DispatchQueue(label: "showme.voice")
    private lazy var talker = AVSpeechSynthesizer()
    func say(_ t: String) { queue.async { self.talker.stopSpeaking(at: .immediate); let u = AVSpeechUtterance(string: t); u.rate = 0.46; u.voice = AVSpeechSynthesisVoice(language: "en-US"); self.talker.speak(u) } }
    func stop() { queue.async { self.talker.stopSpeaking(at: .immediate) } }
}
