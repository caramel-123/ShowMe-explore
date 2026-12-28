import SwiftUI

/// About where the button is in Messenger, as a share of the screen. Estimates until checked on a real iPhone.
enum Spot {
    case newMessage, search, chats, title, calls, topRight, list, messages, box, picture, send, gallery, endCall, accept, video
    var rect: CGRect {
        switch self {
        case .newMessage: return CGRect(x: 0.82, y: 0.066, width: 0.15, height: 0.056)
        case .search: return CGRect(x: 0.03, y: 0.130, width: 0.94, height: 0.056)
        case .chats: return CGRect(x: 0.02, y: 0.32, width: 0.96, height: 0.54)
        case .title: return CGRect(x: 0.12, y: 0.064, width: 0.50, height: 0.058)
        case .calls: return CGRect(x: 0.66, y: 0.064, width: 0.32, height: 0.058)
        case .topRight: return CGRect(x: 0.70, y: 0.064, width: 0.28, height: 0.058)
        case .list: return CGRect(x: 0.02, y: 0.20, width: 0.96, height: 0.66)
        case .messages: return CGRect(x: 0.02, y: 0.14, width: 0.96, height: 0.74)
        case .box: return CGRect(x: 0.40, y: 0.900, width: 0.46, height: 0.060)
        case .picture: return CGRect(x: 0.23, y: 0.900, width: 0.13, height: 0.060)
        case .send: return CGRect(x: 0.85, y: 0.555, width: 0.14, height: 0.065)
        case .gallery: return CGRect(x: 0.02, y: 0.52, width: 0.96, height: 0.44)
        case .endCall: return CGRect(x: 0.66, y: 0.855, width: 0.24, height: 0.105)
        case .video: return CGRect(x: 0.01, y: 0.066, width: 0.98, height: 0.26)
        case .accept: return CGRect(x: 0.62, y: 0.800, width: 0.28, height: 0.130)
        }
    }
}

/// `look`: words to find in a screenshot, lower case. Without them the ring goes to the usual place.
struct Step { let say: String; var spot: Spot? = nil; var icon: String? = nil; var look: [String] = []; var more = "" }

enum Group: String, CaseIterable {
    case screen = "Screen and sound", connect = "Internet and battery", care = "Take care of your iPhone"
    case calls = "Messenger: calls", messages = "Messenger: messages and photos", people = "Messenger: people and groups", facebook = "Facebook", youtube = "YouTube", email = "Email (Gmail)"
    var color: Color { switch self { case .screen, .facebook: return Look.sun; case .connect, .calls, .messages, .people, .email: return Look.amber; case .care, .youtube: return Look.orange } }
    /// The app a group belongs to. Nothing: the iPhone itself.
    var app: (name: String, icon: String)? { switch self { case .screen, .connect, .care: return nil; case .calls, .messages, .people: return ("Messenger", "bubble.left.fill"); case .facebook: return ("Facebook", "person.2.fill"); case .youtube: return ("YouTube", "play.rectangle.fill"); case .email: return ("Email (Gmail)", "envelope.fill") } }
}

struct Guide: Identifiable { let id: String, name: String, about: String, icon: String, group: Group, words: String, steps: [Step]
    /// The app to open. Apple lets no app open a page of Settings, so those guides start from the Home Screen.
    var app: (name: String, url: URL)? { switch group { case .screen, .connect, .care: return nil; case .youtube: return ("YouTube", URL(string: "youtube://")!); case .facebook: return ("Facebook", URL(string: "fb://")!); case .email: return ("Gmail", URL(string: "googlegmail://")!); default: return ("Messenger", URL(string: "fb-messenger://")!) } }
}

private func person(_ t: String) -> Step { Step(say: t, spot: .chats) }
private let box = Step(say: "Tap the **message box** at the bottom.", spot: .box, icon: "text.bubble", look: ["message", "aa"])
private func type(_ t: String) -> Step { Step(say: t, icon: "keyboard") }
private let send = Step(say: "Tap the **arrow** beside the box to send it.", spot: .send, icon: "paperplane.fill")
private let end = Step(say: "When you are done talking, tap the **red button**.", spot: .endCall, icon: "phone.down.fill", more: "If you can't see it, tap the screen once.")
private let name = Step(say: "Tap the **name** at the very top.", spot: .title, icon: "person.crop.circle")

let guides: [Guide] = phoneGuides + (messengerGuides + moreMessenger).filter { $0.group == .calls } + (messengerGuides + moreMessenger).filter { $0.group == .messages } + messengerGuides.filter { $0.group == .people } + facebookGuides + youtubeGuides + emailGuides

private let messengerGuides: [Guide] = [
    Guide(id: "video-call", name: "Video call my family", about: "See and talk to each other", icon: "video", group: .calls, words: "camera see face facetime", steps: [
        person("Tap the **person** you want to call."), Step(say: "Tap the **video camera** at the top right.", spot: .calls, icon: "video.fill"), end]),
    Guide(id: "voice-call", name: "Make a voice call", about: "Talk without the camera", icon: "phone", group: .calls, words: "ring talk", steps: [
        person("Tap the **person** you want to call."), Step(say: "Tap the **phone** at the top right.", spot: .calls, icon: "phone.fill"), end]),
    Guide(id: "answer-call", name: "Answer a call", about: "Pick up when someone calls you", icon: "bell", group: .calls, words: "pick up accept ringing", steps: [
        Step(say: "When the phone rings, tap the **green button**.", spot: .accept, icon: "phone.fill", look: ["accept"], more: "If the phone is locked, you may need to slide to answer.")]),
    Guide(id: "send-message", name: "Send a message", about: "Write to someone", icon: "text.bubble", group: .messages, words: "text write type chat", steps: [
        person("Tap the **person** you want to write to."), box, type("Type your **message**."), send]),
    Guide(id: "send-photo", name: "Send a photo", about: "Share a picture from your phone", icon: "photo", group: .messages, words: "picture image gallery", steps: [
        person("Tap the **person** you want to send it to."), Step(say: "Tap the **picture** button beside the message box.", spot: .picture, icon: "photo", more: "If your iPhone asks, allow Messenger to see your photos."),
        Step(say: "Tap the **photo** you want.", spot: .gallery), Step(say: "Tap **Send**.", icon: "paperplane.fill", look: ["send"])]),
    Guide(id: "reply", name: "Reply to one message", about: "Answer a certain message", icon: "arrowshape.turn.up.left", group: .messages, words: "respond", steps: [
        person("Tap the **person** you want to answer."), Step(say: "**Press and hold** the message you want to answer.", spot: .messages), Step(say: "Tap **Reply**.", icon: "arrowshape.turn.up.left.fill", look: ["reply"]), type("Type your **reply**."), send]),
    Guide(id: "see-photos", name: "See photos someone sent", about: "Find old pictures in a chat", icon: "photo.on.rectangle", group: .messages, words: "pictures images gallery media old", steps: [
        person("Tap the **person** who sent the photos."), name, Step(say: "Tap **Media**.", icon: "photo.on.rectangle", look: ["media", "photos"], more: "You may need to scroll down."), Step(say: "Tap a **photo** to make it bigger.", spot: .list)]),
    Guide(id: "find-person", name: "Find a person", about: "Look for someone by name", icon: "magnifyingglass", group: .people, words: "search look contact", steps: [
        Step(say: "Tap **Search** at the top.", spot: .search, icon: "magnifyingglass", look: ["search"]), type("Type the person's **name**."), Step(say: "Tap the **right person**.", spot: .list)]),
    Guide(id: "group-chat", name: "Create a group chat", about: "Talk to the whole family at once", icon: "person.3", group: .people, words: "family together many", steps: [
        Step(say: "Tap the **new message** button at the top right.", spot: .newMessage, icon: "square.and.pencil"), Step(say: "Tap **Group chat**.", icon: "person.3.fill", look: ["group chat", "create group"]),
        Step(say: "Tap **each person** you want in the group.", spot: .list), Step(say: "Tap **Create** at the top right.", spot: .topRight, look: ["create", "next", "done"]), box, type("Type a message to your **group**."), send]),
    Guide(id: "add-to-group", name: "Add someone to a group chat", about: "Bring one more person in", icon: "person.badge.plus", group: .people, words: "join invite member", steps: [
        person("Tap your **group**."), name, Step(say: "Tap **Add**.", icon: "person.badge.plus", look: ["add"]), Step(say: "Tap the **person** you want to add.", spot: .list), Step(say: "Tap **Done** at the top right.", spot: .topRight, look: ["done", "add", "next"])]),
]

extension String { var plain: String { replacingOccurrences(of: "**", with: "") } }
