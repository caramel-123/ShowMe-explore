import Foundation

/// The things people do most in YouTube, Facebook and Gmail, and the newer Messenger ones.
/// The names of the buttons in Gmail come from Google's own help pages for iPhone.
private func act(_ t: String, _ look: String..., icon: String? = nil, more: String = "") -> Step { Step(say: t, icon: icon, look: look, more: more) }
private func make(_ id: String, _ name: String, _ about: String, _ icon: String, _ group: Group, _ words: String, _ s: Step...) -> Guide { Guide(id: id, name: name, about: about, icon: icon, group: group, words: words, steps: s) }

/* ---------- Messenger ---------- */
private let chat = Step(say: "Tap the **person** you want to send it to.", spot: .chats)
private let arrow = Step(say: "Tap the **arrow** beside the box to send it.", spot: .send, icon: "paperplane.fill")
let moreMessenger: [Guide] = [
    make("take-photo", "Take a photo and send it", "Show someone what you see now", "camera", .messages, "camera picture selfie kuha litrato",
        chat, act("Tap the **camera** beside the message box.", icon: "camera.fill", more: "If your iPhone asks, allow the camera."), act("Point your iPhone at it. Then tap the **big round button**.", icon: "circle.inset.filled"), act("Do you like it? Then tap **Send**.", "send", icon: "paperplane.fill")),
    make("voice-message", "Send a voice message", "Talk instead of typing", "mic", .messages, "record speak audio talk salita boses",
        Step(say: "Tap the **person** you want to talk to.", spot: .chats), act("Tap the **microphone** beside the message box.", icon: "mic.fill", more: "If your iPhone asks, allow the microphone."), act("Say your message. When you are done, tap the **arrow**.", icon: "paperplane.fill")),
    make("smiley", "Send a smiley", "A little face or a heart", "face.smiling", .messages, "emoji sticker face heart ngiti",
        chat, act("Tap the **smiley face** in the message box.", icon: "face.smiling"), act("Tap the **face** you like."), arrow),
    make("react", "Put a heart on a message", "Show that you like it", "heart", .messages, "react love like thumbs puso",
        Step(say: "Tap the **person** who wrote it.", spot: .chats), act("**Press and hold** the message you like.", more: "Keep your finger on it."), act("Tap the **heart** above the message.", icon: "heart.fill")),
    make("save-photo", "Save a photo someone sent", "Keep it on your iPhone", "square.and.arrow.down", .messages, "download picture keep gallery itago",
        Step(say: "Tap the **person** who sent the photo.", spot: .chats), act("Tap the **photo** to make it big."), act("Tap the **down arrow** or **Save**.", "save", icon: "square.and.arrow.down", more: "On some iPhones, tap the three dots first.")),
    make("unsend", "Take back a message", "When you sent something wrong", "arrow.uturn.backward", .messages, "delete unsend remove mistake bawi burahin",
        Step(say: "Tap the **person** you sent it to.", spot: .chats), act("**Press and hold** the message you want to take back.", more: "Keep your finger on it."), act("Tap **Delete** or **Unsend**.", "delete", "unsend", icon: "trash.fill"), act("Tap **Delete for everyone**.", "delete for everyone", "unsend for everyone", more: "They may have read it already.")),
    make("mute-chat", "Make a chat quiet", "Stop its sounds for a while", "bell.slash", .messages, "mute silent notification noise tahimik ingay",
        act("**Press and hold** the chat that is too noisy.", more: "Keep your finger on it."), act("Tap **Mute**.", "mute", icon: "bell.slash.fill"), act("Choose **how long**.", more: "You still get the messages, but without a sound.")),
]

/* ---------- YouTube ---------- */
private let video = Step(say: "Tap a **video** to open it.", spot: .list)
private let middle = act("Tap the **middle of the video** once.", more: "The buttons come up for a few seconds.")
let youtubeGuides: [Guide] = [
    make("yt-find", "Find a video", "Search for a song or a show", "magnifyingglass", .youtube, "youtube search watch music song palabas hanap",
        act("Tap the **magnifying glass** at the top right.", icon: "magnifyingglass"), act("Type what you want to **watch**.", icon: "keyboard"), Step(say: "Tap **search** on the keyboard, then tap a **video**.", spot: .list, more: "Skip the ones that say Sponsored. Those are ads.")),
    make("yt-play", "Pause and play a video", "Stop it for a moment", "playpause", .youtube, "youtube stop pause play hinto tigil",
        video, middle, act("Tap the **two lines** in the middle to pause.", icon: "pause.fill"), act("Tap the **triangle** in the middle to play it again.", icon: "play.fill")),
    make("yt-full", "Make a video full screen", "See it bigger", "arrow.up.left.and.arrow.down.right", .youtube, "youtube bigger large whole laki",
        video, middle, act("Tap the **square** at the bottom right of the video.", icon: "viewfinder", more: "To make it small again, tap it once more.")),
    make("yt-cc", "Turn on captions", "Read what people say", "captions.bubble", .youtube, "youtube subtitles words read hear cc basa",
        video, middle, act("Tap **CC** at the top of the video.", "cc", icon: "captions.bubble.fill", more: "If CC is missing, this video has no captions.")),
    make("yt-loud", "Make a video louder", "When you can't hear it well", "speaker.wave.3", .youtube, "youtube volume sound hear lakas tunog",
        video, act("Press the **top volume button** on the left side of your iPhone.", icon: "speaker.wave.3.fill", more: "Press it a few times.")),
    make("yt-back", "Go back a little", "Hear something again", "gobackward.10", .youtube, "youtube rewind again repeat seconds ulit",
        video, act("Tap the **left side of the video** two times, quickly.", icon: "gobackward.10", more: "The right side goes forward.")),
    make("yt-slow", "Slow a video down", "When people talk too fast", "tortoise", .youtube, "youtube speed fast slower bagal",
        video, middle, act("Tap the **gear** at the top right of the video.", icon: "gearshape.fill"), act("Tap **Playback speed**.", "playback speed"), act("Tap the **minus sign** until it says about **0.75**.", icon: "minus")),
    make("yt-skip", "Skip an ad", "Go straight to your video", "forward.end", .youtube, "youtube advertisement commercial patalastas",
        video, act("Wait a few seconds. When you see **Skip**, tap it.", "skip", icon: "forward.end.fill", more: "Some ads can't be skipped.")),
    make("yt-sub", "Follow a channel you like", "See its new videos first", "bell.badge", .youtube, "youtube subscribe channel subscription",
        video, act("Tap **Subscribe** below the video.", "subscribe", more: "It is free.")),
    make("yt-again", "Watch a video again", "Find what you saw before", "clock.arrow.circlepath", .youtube, "youtube history before old rewatch ulit",
        act("Tap **You** at the bottom right.", "you", icon: "person.crop.circle"), act("Tap a video under **History**.", "history")),
    make("yt-share", "Send a video to someone", "Share it with your family", "arrowshape.turn.up.right", .youtube, "youtube share family friend messenger padala",
        video, act("Tap the **arrow** below the video.", icon: "arrowshape.turn.up.right.fill"), act("Tap **Messenger**, or another app you use.", "messenger", "messages", more: "Then choose the person and tap Send.")),
]

/* ---------- Facebook ---------- */
private let mind = act("Tap **What's on your mind?** near the top.", "what's on your mind", icon: "square.and.pencil", more: "On your iPhone, swipe down to go to the top of Facebook.")
private let post = act("Tap **Post** at the top right.", "post", more: "Check who can see it: Friends or Public.")
private let glass = act("Tap the **magnifying glass** at the top right.", icon: "magnifyingglass")
private let who = act("Type the person's **name**.", icon: "keyboard")
private let person = act("Tap the **right person**.", more: "Look at the picture to be sure it is them.")
private let me = act("Tap **your picture** next to What's on your mind.", icon: "person.crop.circle.fill")
let facebookGuides: [Guide] = [
    make("fb-photo", "Post a photo", "Show a picture to your friends", "photo", .facebook, "facebook fb picture image upload share larawan",
        mind, act("Tap **Photo/video**.", "photo/video", icon: "photo.fill"), act("Tap the **photo** you want.", more: "If you see Done or Next, tap it."), post),
    make("fb-post", "Write a post", "Tell your friends something", "square.and.pencil", .facebook, "facebook fb status write share sulat", mind, act("Type what you want to **say**.", icon: "keyboard"), post),
    make("fb-like", "Like a post", "Show that you like it", "hand.thumbsup", .facebook, "facebook fb thumbs up heart react gusto", act("Find a post you like. Tap **Like** below it.", "like", icon: "hand.thumbsup.fill")),
    make("fb-comment", "Comment on a post", "Answer what someone posted", "bubble.left", .facebook, "facebook fb answer reply write komento",
        act("Tap **Comment** below the post.", "comment", icon: "bubble.left.fill"), act("Type your **comment**.", icon: "keyboard", more: "Other people can read it too."), act("Tap the **arrow** to send it.", icon: "paperplane.fill")),
    make("fb-share", "Share a post", "Pass it on to your friends", "arrowshape.turn.up.right", .facebook, "facebook fb repost pass forward",
        act("Tap **Share** below the post.", "share", icon: "arrowshape.turn.up.right.fill"), act("Tap **Share now**.", "share now", more: "Check who can see it first: Friends or Public.")),
    make("fb-birthday", "Wish a happy birthday", "Write on a friend's page", "birthday.cake", .facebook, "facebook fb greeting birthday bati kaarawan",
        glass, who, person, act("Tap **Write something** on their page.", "write something", icon: "square.and.pencil"), act("Type your **greeting**.", icon: "keyboard"), post),
    make("fb-add", "Add a friend", "Ask someone to be your friend", "person.badge.plus", .facebook, "facebook fb friend request invite kaibigan", glass, who, person, act("Tap **Add friend**.", "add friend", icon: "person.badge.plus", more: "Only add people you know.")),
    make("fb-accept", "Accept a friend request", "Say yes to someone you know", "person.2", .facebook, "facebook fb confirm friend request approve tanggap",
        act("Tap **Friends** at the bottom.", "friends", icon: "person.2.fill"), act("Do you know them? Then tap **Confirm**.", "confirm", more: "If you don't know the person, tap Delete.")),
    make("fb-profile", "Change my profile picture", "Put a new photo of yourself", "person.crop.circle", .facebook, "facebook fb avatar photo picture me larawan",
        me, act("Tap your **round picture** at the top."), act("Tap **Select profile picture**.", "select profile picture", "choose profile picture", icon: "photo.on.rectangle"), act("Tap the **photo** you want."), act("Tap **Save**.", "save", "done")),
    make("fb-delete", "Delete my post", "Take back something you posted", "trash", .facebook, "facebook fb remove erase trash burahin",
        me, act("Find your post. Tap the **three dots** at its top right.", icon: "ellipsis"), act("Tap **Move to trash**.", "move to trash", "delete post", icon: "trash.fill"), act("Tap **Move** to be sure.", "move", "delete")),
]

/* ---------- Gmail ---------- */
private let mail = act("Tap the **email** you want to open.", more: "Dark letters mean you have not read it yet.")
private let compose = act("Tap **Compose** at the bottom right.", "compose", icon: "pencil")
private let address = act("Next to **To**, type the person's **email address**.", "to", icon: "keyboard")
private let send = act("Tap the **arrow** at the top right to send it.", icon: "paperplane.fill")
let emailGuides: [Guide] = [
    make("gm-read", "Read an email", "See who wrote to you", "envelope.open", .email, "gmail email e-mail mail open letter basa sulat", mail, act("Read it. When you are done, tap the **arrow** at the top left.", more: "It takes you back to your other emails.")),
    make("gm-reply", "Answer an email", "Write back to someone", "arrowshape.turn.up.left", .email, "gmail email e-mail mail reply respond sagot",
        mail, act("Tap **Reply** at the bottom.", "reply", icon: "arrowshape.turn.up.left.fill"), act("Type your **answer**.", icon: "keyboard"), send),
    make("gm-write", "Write a new email", "Send a letter to someone", "square.and.pencil", .email, "gmail email e-mail mail compose send new letter sulat",
        compose, address, act("Tap **Subject**. Type what it is about, in a few words.", "subject"), act("Tap below it and type your **message**.", "compose email"), send),
    make("gm-photo", "Send a photo by email", "Add a picture to your email", "paperclip", .email, "gmail email e-mail mail attach attachment picture image larawan",
        compose, address, act("Tap the **paper clip** at the top right.", icon: "paperclip"), act("Tap **Photos**.", "photos", icon: "photo.fill"), act("Tap the **photo** you want."), send),
    make("gm-open", "Open a file in an email", "See a photo or paper someone sent", "doc", .email, "gmail email e-mail mail attachment pdf document picture buksan",
        mail, act("Tap the **photo or file** below the message.", more: "Only open files from people you know.")),
    make("gm-save", "Save a photo from an email", "Keep it on your iPhone", "square.and.arrow.down", .email, "gmail email e-mail mail download attachment picture save file",
        mail, act("Tap the **photo** below the message."), act("Tap **Download** at the bottom.", "download", icon: "square.and.arrow.down", more: "It is saved in your Photos.")),
    make("gm-find", "Find an old email", "Search by name or word", "magnifyingglass", .email, "gmail email e-mail mail search look lost hanap",
        act("Tap **Search in mail** at the top.", "search in mail", icon: "magnifyingglass"), act("Type the person's **name**, or a word from the email.", icon: "keyboard"), act("Tap **search** on the keyboard, then tap the **email**.")),
    make("gm-forward", "Forward an email", "Pass it on to someone else", "arrowshape.turn.up.right", .email, "gmail email e-mail mail pass share send ipasa",
        mail, act("Tap **Forward** at the bottom.", "forward", icon: "arrowshape.turn.up.right.fill"), address, send),
    make("gm-delete", "Delete an email", "Throw away what you don't need", "trash", .email, "gmail email e-mail mail remove erase trash bin burahin", mail, act("Tap the **trash can** at the top.", icon: "trash", more: "Did you make a mistake? Tap Undo at the bottom.")),
    make("gm-undo", "Get back a deleted email", "Take it out of the trash", "arrow.uturn.backward", .email, "gmail email e-mail mail undelete restore recover trash bin ibalik",
        act("Tap the **three lines** at the top left.", icon: "line.3.horizontal"), act("Tap **Trash**.", "trash", "bin", icon: "trash.fill"), act("Tap the **email** you want back.", more: "Emails stay here for 30 days."), act("Tap the **three dots** at the top right.", icon: "ellipsis"), act("Tap **Move to**.", "move to", more: "It may say Move to Inbox."), act("Tap **Primary** or **Inbox**.", "primary", "inbox")),
]
