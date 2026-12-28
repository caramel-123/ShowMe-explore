package com.showme.phone

/**
 * TAP:   circle one button.
 * TYPE:  circle a text box, go on once something is typed in it.
 * AREA:  the person chooses (a chat, a photo), so circle the whole list.
 */
enum class Kind { TAP, TYPE, AREA }

/**
 * names: button names to look for, lower case. A name must match exactly; end it with * to match the start.
 *        These are the names TalkBack reads aloud. They can change when Messenger is updated.
 * until: names that show the step is finished. Empty means "the next step's button is on the screen".
 * title: if no name matches, use the widest button in the top bar (the person's name).
 * hint:  what to say when the button cannot be found.
 */
class Step(
    val kind: Kind, val say: String, val names: List<String> = emptyList(), val hint: String = "",
    val until: List<String> = emptyList(), val title: Boolean = false, val fromChats: Boolean = false,
    val spot: Spot? = null, val pic: Int = 0, val many: Boolean = false, val wait: Boolean = false,
)

/**
 * About where the button is in Messenger. Only the easy version uses it.
 * l and r: dp from the left edge, or from the right edge when negative.
 * t and b: dp below the phone's top bar, or dp above its bottom bar when low is true. b = 0 at the top means "down to the card".
 * Measured from Messenger on a Redmi Note 13. CALLS, TOP_RIGHT, GALLERY, CALL and SEND are estimates.
 */
enum class Spot(val l: Int, val t: Int, val r: Int, val b: Int, val low: Boolean = false) {
    SEARCH(6, 52, -6, 110), NEW(-104, -2, -40, 60), CHATS(4, 232, -4, 0), TITLE(46, -2, -146, 60),
    CALLS(-148, -2, -40, 60), TOP_RIGHT(-130, -2, -2, 60), LIST(4, 60, -4, 0), MESSAGES(4, 56, -4, 0),
    BOX(160, 62, -36, -4, true), PICTURE(80, 62, 142, -4, true), VIDEO(2, 0, -2, 226), GALLERY(4, 380, -4, 0, true), CALL(24, 170, -24, 4, true), SEND(-56, 64, -2, -4, true),
    CAMERA(42, 62, 80, -4, true), MIC(122, 62, 160, -4, true), SMILE(-82, 62, -44, -4, true),
    // Android's own top bar has a button every 48 dp, counted from the right
    TOP_ICON(-48, 0, -2, 52), TOP_2(-96, 0, -48, 56), TOP_3(-144, 0, -96, 56), BACK(2, 0, 50, 56), SHUTTER(150, 130, -150, 40, true), VIDEO_LEFT(20, 60, 130, 170), COMPOSE(-168, 158, -12, 90, true)
}

enum class Group(val label: String, val color: Int) {
    SCREEN("Screen and sound", Ui.SUN), CONNECT("Internet and battery", Ui.AMBER), CARE("Take care of your phone", Ui.ORANGE),
    CALLS("Messenger: calls", Ui.AMBER), MESSAGES("Messenger: messages and photos", Ui.AMBER), PEOPLE("Messenger: people and groups", Ui.AMBER),
    FACEBOOK("Facebook", Ui.SUN), YOUTUBE("YouTube", Ui.ORANGE), EMAIL("Email (Gmail)", Ui.AMBER);
    /** The app a group belongs to. Empty: the phone itself. */
    val app get() = when (this) { SCREEN, CONNECT, CARE -> ""; CALLS, MESSAGES, PEOPLE -> "Messenger"; else -> label }
}

class Guide(val id: String, val name: String, val about: String, val icon: Int, val words: String, val steps: List<Step>, set: Group? = null, val place: Place = MESSENGER) {
    val group = set ?: when (id) { "video-call", "voice-call", "answer-call" -> Group.CALLS; "find-person", "group-chat", "add-to-group" -> Group.PEOPLE; else -> Group.MESSAGES }
}

val BOX = listOf("message", "type a message*", "aa", "write a message*", "message…", "message...")
val SEND = listOf("send", "send message")
val BACK = listOf("back", "navigate up", "close")

private fun person(say: String = "Tap the <b>person</b> you want.") = Step(Kind.AREA, say, fromChats = true, hint = "Find their name in your chats and tap it.", spot = Spot.CHATS)
private val box = Step(Kind.TAP, "Tap the <b>message box</b> at the bottom.", BOX, "Look for a long box at the bottom that says Message.", spot = Spot.BOX, pic = R.drawable.ic_chat)
private fun type(say: String) = Step(Kind.TYPE, say, BOX)
private val send = Step(Kind.TAP, "Finish typing, then tap the <b>arrow</b> to send it.", SEND, "Look for an arrow beside the message box.", spot = Spot.SEND, pic = R.drawable.ic_send)
private val endCall = Step(Kind.TAP, "When you are done talking, tap the <b>red button</b>.", listOf("end call", "end", "hang up", "leave call", "leave", "end call*"), "Tap the middle of the screen once to see the red button.", spot = Spot.CALL, pic = R.drawable.ic_end, wait = true)
private val title = Step(Kind.TAP, "Tap the <b>name</b> at the very top.", listOf("thread details", "chat details", "conversation details*", "chat info*"), "Look for the name at the top of the screen.", title = true, spot = Spot.TITLE)

val GUIDES = (PHONE_GUIDES + FACEBOOK_GUIDES + YOUTUBE_GUIDES + EMAIL_GUIDES + listOf(
    Guide("video-call", "Video call my family", "See and talk to each other", R.drawable.ic_video, "camera see face", listOf(
        person("Tap the <b>person</b> you want to call."),
        Step(Kind.TAP, "Tap the <b>video camera</b> at the top right.", listOf("video call", "start video call", "video chat", "start a video call", "video call*"), "Look for a small video camera at the top right.", spot = Spot.CALLS, pic = R.drawable.ic_video),
        endCall)),
    Guide("voice-call", "Make a voice call", "Talk without the camera", R.drawable.ic_phone, "phone ring talk", listOf(
        person("Tap the <b>person</b> you want to call."),
        Step(Kind.TAP, "Tap the <b>phone</b> at the top right.", listOf("voice call", "audio call", "start voice call", "start audio call", "start an audio call", "call", "audio call*", "voice call*"), "Look for a small phone at the top right.", spot = Spot.CALLS, pic = R.drawable.ic_phone),
        endCall)),
    Guide("answer-call", "Answer a call", "Pick up when someone calls you", R.drawable.ic_bell, "pick up accept ringing", listOf(
        Step(Kind.TAP, "When the phone rings, tap the <b>green button</b>.", listOf("accept", "answer", "accept call", "answer call", "join", "join call"), "Wait for someone to call. A green button will appear.", pic = R.drawable.ic_phone, wait = true))),
    Guide("send-message", "Send a message", "Write to someone", R.drawable.ic_chat, "text write type", listOf(
        person("Tap the <b>person</b> you want to write to."), box, type("Type your <b>message</b>."), send)),
    Guide("send-photo", "Send a photo", "Share a picture from your phone", R.drawable.ic_pic, "picture image gallery", listOf(
        person("Tap the <b>person</b> you want to send it to."),
        Step(Kind.TAP, "Tap the <b>picture</b> button beside the message box.", listOf("photos", "gallery", "choose photo", "choose photos", "open gallery", "open photo gallery", "photo gallery", "photo library", "choose photo*", "media gallery*"), "Look for a small picture beside the message box. You may need to tap the plus sign first.", spot = Spot.PICTURE, pic = R.drawable.ic_pic),
        Step(Kind.AREA, "Tap the <b>photo</b> you want.", hint = "Tap the photo you want to send.", spot = Spot.GALLERY),
        Step(Kind.TAP, "Tap <b>Send</b>.", SEND, "Look for an arrow or the word Send.", spot = Spot.SEND, pic = R.drawable.ic_send))),
    Guide("find-person", "Find a person", "Look for someone by name", R.drawable.ic_find, "search look contact", listOf(
        Step(Kind.TAP, "Tap <b>Search</b> at the top.", listOf("search", "ask meta ai or search", "search*", "ask meta ai*"), "Look for the word Search at the top.", fromChats = true, spot = Spot.SEARCH, pic = R.drawable.ic_find),
        Step(Kind.TYPE, "Type the person's <b>name</b>.", listOf("search", "ask meta ai or search", "search*", "ask meta ai*")),
        Step(Kind.AREA, "Finish typing, then tap the <b>right person</b>.", until = BOX, hint = "Tap their name in the list.", spot = Spot.LIST))),
    Guide("group-chat", "Create a group chat", "Talk to the whole family at once", R.drawable.ic_group, "family together many", listOf(
        Step(Kind.TAP, "Tap the <b>new message</b> button at the top right.", listOf("new message", "compose", "create new message", "new chat", "start a new message", "new message*"), "Look for a pencil at the top right.", fromChats = true, spot = Spot.NEW, pic = R.drawable.ic_pen),
        Step(Kind.TAP, "Tap <b>Group chat</b>.", listOf("group chat", "create group chat", "create a group chat", "new group", "create a new group", "group chat*"), "Look for the words Group chat.", pic = R.drawable.ic_group),
        Step(Kind.AREA, "Tap <b>each person</b> you want in the group.", until = listOf("create", "next", "done"), hint = "Tap the name of each person.", spot = Spot.LIST, many = true),
        Step(Kind.TAP, "Have you chosen everyone? Then tap <b>Create</b>.", listOf("create", "next", "done"), "Look for Create or Next at the top right.", spot = Spot.TOP_RIGHT),
        box, type("Type a message to your <b>group</b>."), send)),
    Guide("reply", "Reply to one message", "Answer a certain message", R.drawable.ic_reply, "answer respond", listOf(
        person("Tap the <b>person</b> you want to answer."),
        Step(Kind.AREA, "<b>Press and hold</b> the message you want to answer.", until = listOf("reply"), hint = "Put your finger on the message and keep it there.", spot = Spot.MESSAGES),
        Step(Kind.TAP, "Tap <b>Reply</b>.", listOf("reply"), "Look for the word Reply.", pic = R.drawable.ic_reply),
        type("Type your <b>reply</b>."), send)),
    Guide("add-to-group", "Add someone to a group chat", "Bring one more person in", R.drawable.ic_add, "join invite member", listOf(
        person("Tap your <b>group</b>."), title,
        Step(Kind.TAP, "Tap <b>Add</b>.", listOf("add", "add people", "add members", "add participants", "add people*", "add members*"), "Look for Add or Add people.", pic = R.drawable.ic_add),
        Step(Kind.AREA, "Tap the <b>person</b> you want to add.", until = listOf("done", "add", "next"), hint = "Tap the person's name.", spot = Spot.LIST),
        Step(Kind.TAP, "Tap <b>Done</b> at the top right.", listOf("done", "add", "next"), "Look for Done, Add or Next.", spot = Spot.TOP_RIGHT))),
    Guide("see-photos", "See photos someone sent", "Find old pictures in a chat", R.drawable.ic_pic, "pictures images gallery media old", listOf(
        person("Tap the <b>person</b> who sent the photos."), title,
        Step(Kind.TAP, "Tap <b>Media</b>.", listOf("media", "view media", "photos", "shared media", "media*", "view media*", "view photos*"), "Look for the word Media or Photos. You may need to scroll down.", pic = R.drawable.ic_pic),
        Step(Kind.AREA, "Tap a <b>photo</b> to make it bigger.", hint = "Tap any photo.", spot = Spot.LIST))),
    Guide("take-photo", "Take a photo and send it", "Show someone what you see now", R.drawable.ic_camera, "camera picture selfie kuha litrato", listOf(
        person("Tap the <b>person</b> you want to send it to."),
        Step(Kind.TAP, "Tap the <b>camera</b> beside the message box.", listOf("open camera", "camera", "take photo", "take a photo", "camera*"), "It is next to the small picture. If your phone asks, allow the camera.", spot = Spot.CAMERA, pic = R.drawable.ic_camera),
        Step(Kind.TAP, "Point your phone at it. Then tap the <b>big round button</b>.", listOf("take photo", "take a photo", "shutter", "capture*", "take photo*"), "Hold the phone still.", until = SEND, spot = Spot.SHUTTER),
        Step(Kind.TAP, "Do you like it? Then tap <b>Send</b>.", SEND, "Look for an arrow or the word Send.", spot = Spot.SEND, pic = R.drawable.ic_send))),
    Guide("voice-message", "Send a voice message", "Talk instead of typing", R.drawable.ic_mic, "record speak audio talk salita boses", listOf(
        person("Tap the <b>person</b> you want to talk to."),
        Step(Kind.TAP, "Tap the <b>microphone</b> beside the message box.", listOf("record audio", "record voice clip", "voice clip", "voice message", "microphone", "record*", "voice clip*"), "It is next to the small picture. If your phone asks, allow the microphone.", until = SEND, spot = Spot.MIC, pic = R.drawable.ic_mic),
        Step(Kind.TAP, "Say your message. When you are done, tap the <b>arrow</b>.", SEND + listOf("send voice clip", "send*"), "Look for the arrow at the bottom right.", spot = Spot.SEND, pic = R.drawable.ic_send, wait = true))),
    Guide("smiley", "Send a smiley", "A little face or a heart", R.drawable.ic_smile, "emoji sticker face heart ngiti", listOf(
        person("Tap the <b>person</b> you want to send it to."),
        Step(Kind.TAP, "Tap the <b>smiley face</b> in the message box.", listOf("emoji", "choose an emoji", "open emoji picker", "emoji, stickers and gifs", "stickers*", "emoji*", "smiley*"), "It is at the right end of the box.", spot = Spot.SMILE, pic = R.drawable.ic_smile),
        Step(Kind.AREA, "Tap the <b>face</b> you like.", hint = "Swipe up to see more of them.", until = SEND, spot = Spot.GALLERY),
        send)),
    Guide("react", "Put a heart on a message", "Show that you like it", R.drawable.ic_like, "react love like thumbs puso", listOf(
        person("Tap the <b>person</b> who wrote it."),
        Step(Kind.AREA, "<b>Press and hold</b> the message you like.", until = listOf("reply", "love", "react*"), hint = "Put your finger on the message and keep it there.", spot = Spot.MESSAGES),
        Step(Kind.TAP, "Tap the <b>heart</b> above the message.", listOf("love", "heart", "react with love", "love*", "heart*"), "You can also tap one of the other little faces.", pic = R.drawable.ic_like))),
    Guide("save-photo", "Save a photo someone sent", "Keep it on your phone", R.drawable.ic_down, "download picture keep gallery itago", listOf(
        person("Tap the <b>person</b> who sent the photo."),
        Step(Kind.AREA, "Tap the <b>photo</b> to make it big.", hint = "Swipe down to see older photos.", until = listOf("save", "download", "save photo"), spot = Spot.MESSAGES),
        Step(Kind.TAP, "Tap the <b>down arrow</b> or <b>Save</b>.", listOf("save", "save photo", "download", "save to phone", "save*", "download*"), "Can't see it? Tap the three dots at the top right, then Save.", pic = R.drawable.ic_down))),
    Guide("unsend", "Take back a message", "When you sent something wrong", R.drawable.ic_trash, "delete unsend remove mistake bawi burahin", listOf(
        person("Tap the <b>person</b> you sent it to."),
        Step(Kind.AREA, "<b>Press and hold</b> the message you want to take back.", until = listOf("delete", "unsend", "remove", "more"), hint = "Put your finger on your own message and keep it there.", spot = Spot.MESSAGES),
        Step(Kind.TAP, "Tap <b>Delete</b> or <b>Unsend</b>.", listOf("delete", "unsend", "remove", "more"), "Can't see it? Tap More first.", pic = R.drawable.ic_trash),
        Step(Kind.TAP, "Tap <b>Delete for everyone</b>.", listOf("delete for everyone", "unsend for everyone", "unsend", "delete"), "It may say Unsend for everyone. The other person may have read it already."))),
    Guide("mute-chat", "Make a chat quiet", "Stop its sounds for a while", R.drawable.ic_mute, "mute silent notification noise tahimik ingay", listOf(
        Step(Kind.AREA, "<b>Press and hold</b> the chat that is too noisy.", until = listOf("mute"), hint = "Put your finger on the name and keep it there.", fromChats = true, spot = Spot.CHATS),
        Step(Kind.TAP, "Tap <b>Mute</b>.", listOf("mute", "mute notifications", "mute*"), "Look for the word Mute.", pic = R.drawable.ic_mute),
        Step(Kind.AREA, "Choose <b>how long</b>. Then tap <b>OK</b> or <b>Mute</b>, if you see it.", hint = "You still get the messages, but without a sound."))),
)).sortedBy { it.group }
