package com.showme.phone

/*
 * YouTube, Facebook and Gmail. The names are what the buttons are called for TalkBack, or the words on them.
 * YouTube was read from the real app (21.51). Gmail comes from Google's own help pages. Facebook comes from its help pages and may differ a little per phone.
 */
private val YOUTUBE = Place("com.google.android.youtube")
private val FACEBOOK = Place("com.facebook.katana")
private val GMAIL = Place("com.google.android.gm")

private fun tap(say: String, vararg names: String, hint: String = "", pic: Int = 0, spot: Spot? = null, wait: Boolean = false, until: List<String> = emptyList()) = Step(Kind.TAP, say, names.toList(), hint, until, spot = spot, pic = pic, wait = wait)
private fun pick(say: String, hint: String = "", until: List<String> = emptyList(), pic: Int = 0) = Step(Kind.AREA, say, hint = hint, until = until, spot = Spot.LIST, pic = pic)
private fun type(say: String, vararg names: String, hint: String = "") = Step(Kind.TYPE, say, names.toList(), hint)

/* ---------- YouTube ---------- */
private val video = pick("Tap a <b>video</b> to open it.", "Skip the ones that say Sponsored. Those are ads.", listOf("video player"))
private val middle = Step(Kind.AREA, "Tap the <b>middle of the video</b> once.", hint = "The buttons come up for a few seconds.", until = listOf("more options", "captions", "enter fullscreen"), spot = Spot.VIDEO)
private fun yt(id: String, name: String, about: String, icon: Int, words: String, vararg s: Step) = Guide(id, name, about, icon, "youtube video $words", s.toList(), when (id) { "yt-share" -> Group.SHARE; "yt-sub" -> Group.CHANNELS; "yt-again" -> Group.YT_ME; else -> Group.WATCH }, YOUTUBE)

val YOUTUBE_GUIDES = listOf(
    yt("yt-find", "Find a video", "Search for a song or a show", R.drawable.ic_find, "search watch music song palabas hanap",
        tap("Tap the <b>magnifying glass</b> at the top right.", "search", "search youtube", hint = "Look at the top right.", pic = R.drawable.ic_find, spot = Spot.TOP_ICON),
        type("Type what you want to <b>watch</b>.", "search youtube", "search"),
        pick("Tap the <b>magnifying glass</b> on the keyboard. Then tap a <b>video</b>.", "Skip the ones that say Sponsored. Those are ads.", listOf("video player"))),
    yt("yt-play", "Pause and play a video", "Stop it for a moment", R.drawable.ic_play, "stop pause play hinto tigil",
        video, middle,
        tap("Tap the <b>two lines</b> in the middle to pause.", "pause video", hint = "Tap the middle of the video once to see the two lines.", spot = Spot.VIDEO),
        tap("Tap the <b>triangle</b> in the middle to play it again.", "play video", hint = "Tap the middle of the video once to see the triangle.", spot = Spot.VIDEO)),
    yt("yt-full", "Make a video full screen", "See it bigger", R.drawable.ic_video, "bigger large whole laki",
        video, middle,
        tap("Tap the <b>small square</b> at the bottom right of the video.", "enter fullscreen", "enter full screen", "full screen", hint = "To make it small again, tap the square once more.", spot = Spot.VIDEO)),
    yt("yt-cc", "Turn on captions", "Read what people say", R.drawable.ic_text, "subtitles words read hear cc basa",
        video, middle,
        tap("Tap <b>CC</b> at the top right of the video.", "captions", "turn on captions", "closed captions", "cc", hint = "If CC is missing, this video has no captions.", spot = Spot.VIDEO)),
    yt("yt-loud", "Make a video louder", "When you can't hear it well", R.drawable.ic_say, "volume sound hear lakas tunog",
        video,
        tap("Press the <b>top volume button</b> on the side of your phone.", hint = "It is the long button on the edge. Press it a few times.", wait = true)),
    yt("yt-back", "Go back a little", "Hear something again", R.drawable.ic_reply, "rewind again repeat seconds ulit",
        video,
        Step(Kind.TAP, "Tap the <b>left side of the video</b> two times, quickly.", hint = "It goes back 10 seconds. The right side goes forward.", spot = Spot.VIDEO_LEFT, wait = true)),
    yt("yt-slow", "Slow a video down", "When people talk too fast", R.drawable.ic_clock, "speed fast slower bagal",
        video, middle,
        tap("Tap the <b>gear</b> at the top right of the video.", "more options", "settings", hint = "Look at the top right corner of the video.", pic = R.drawable.ic_gear, spot = Spot.VIDEO),
        tap("Tap <b>Playback speed</b>.", "playback speed*", hint = "It is near the bottom."),
        tap("Tap the <b>minus sign</b> until it says about <b>0.75</b>.", "decrease playback speed", hint = "Then tap the video to close this.")),
    yt("yt-skip", "Skip an ad", "Go straight to your video", R.drawable.ic_end, "advertisement commercial patalastas",
        video,
        tap("Wait a few seconds. When you see <b>Skip</b> at the bottom right of the video, tap it.", "skip", "skip ad", "skip ads", "skip*", hint = "Some ads can't be skipped. No ad? Then there is nothing to do.", wait = true)),
    yt("yt-sub", "Follow a channel you like", "See its new videos first", R.drawable.ic_bell, "subscribe channel subscription",
        video,
        tap("Tap <b>Subscribe</b> below the video.", "subscribe*", hint = "It is free. New videos then show up under Subscriptions.")),
    yt("yt-again", "Watch a video again", "Find what you saw before", R.drawable.ic_clock, "history before old rewatch ulit",
        tap("Tap <b>You</b> at the bottom right.", "you", hint = "Look at the bottom right corner."),
        pick("Tap a video under <b>History</b>.", "These are the videos you watched before.", listOf("video player"))),
    yt("yt-share", "Send a video to someone", "Share it with your family", R.drawable.ic_send, "share family friend messenger padala",
        video,
        tap("Tap the <b>arrow</b> below the video.", "share", hint = "It is next to the thumbs up and thumbs down.", pic = R.drawable.ic_send),
        tap("Tap <b>Messenger</b>, or another app you use.", "messenger", "whatsapp", "viber", "messages", hint = "Swipe the small pictures to the left to see more apps. Then choose the person and tap Send.")),
)

/* ---------- Facebook ---------- */
private val MIND = listOf("what's on your mind?", "what's on your mind*", "make a post on facebook", "write something*")
private val write = Step(Kind.TAP, "Tap <b>What's on your mind?</b> near the top.", MIND, "Swipe down to go to the top of Facebook.", pic = R.drawable.ic_pen)
private val post = tap("Tap <b>Post</b> at the top right.", "post", "share", "next", hint = "Check who can see it: Friends means only your friends. Public means everyone.", spot = Spot.TOP_RIGHT)
private val glass = tap("Tap the <b>magnifying glass</b> at the top right.", "search", "search facebook", "search*", hint = "Look at the top right.", pic = R.drawable.ic_find)
private val who = type("Type the person's <b>name</b>.", "search", "search facebook", "search*")
private val person = pick("Tap the <b>right person</b>.", "Look at the picture to be sure it is them.", listOf("add friend", "message", "friends"))
private val me = Step(Kind.TAP, "Tap <b>your picture</b> next to What's on your mind.", listOf("go to profile", "your profile*", "profile picture*", "profile, tab*"), "It opens your own page.")
private fun fb(id: String, name: String, about: String, icon: Int, words: String, vararg s: Step) = Guide(id, name, about, icon, "facebook fb $words", s.toList(), when (id) { "fb-photo", "fb-post", "fb-delete" -> Group.FB_POST; "fb-birthday", "fb-add", "fb-accept" -> Group.FB_FRIENDS; "fb-profile" -> Group.FB_ME; else -> Group.FB_READ }, FACEBOOK)

val FACEBOOK_GUIDES = listOf(
    fb("fb-photo", "Post a photo", "Show a picture to your friends", R.drawable.ic_pic, "picture image upload share larawan",
        write,
        tap("Tap <b>Photo/video</b>.", "photo/video", "photo/video*", "photo", "add photo", hint = "Look for the small green picture.", pic = R.drawable.ic_pic),
        pick("Tap the <b>photo</b> you want. Then tap <b>Done</b> or <b>Next</b>.", "If your phone asks, allow Facebook to see your photos.", listOf("post", "share")),
        post),
    fb("fb-post", "Write a post", "Tell your friends something", R.drawable.ic_pen, "status write share sulat",
        write, type("Type what you want to <b>say</b>.", "what's on your mind?", "what's on your mind*"), post),
    fb("fb-like", "Like a post", "Show that you like it", R.drawable.ic_like, "thumbs up heart react gusto",
        tap("Find a post you like. Tap <b>Like</b> below it.", "like", "like button*", "like*", hint = "It is the thumbs up. Swipe up to see more posts.", pic = R.drawable.ic_like)),
    fb("fb-comment", "Comment on a post", "Answer what someone posted", R.drawable.ic_chat, "answer reply write komento",
        tap("Tap <b>Comment</b> below the post.", "comment", "comment button*", "comment*", hint = "It is the small speech bubble. Swipe up to see more posts.", pic = R.drawable.ic_chat),
        type("Type your <b>comment</b>.", "write a comment*", "comment as*", "write a public comment*", hint = "Other people can read it too."),
        tap("Tap the <b>arrow</b> to send it.", "send", "post", "post comment", hint = "Look for the arrow beside your words.", pic = R.drawable.ic_send, spot = Spot.SEND)),
    fb("fb-share", "Share a post", "Pass it on to your friends", R.drawable.ic_send, "repost pass forward",
        tap("Tap <b>Share</b> below the post.", "share", "share button*", "share*", hint = "It is the bent arrow. Swipe up to see more posts.", pic = R.drawable.ic_send),
        tap("Tap <b>Share now</b>.", "share now", "share now*", "post", hint = "Check who can see it first: Friends or Public.")),
    fb("fb-birthday", "Wish a happy birthday", "Write on a friend's page", R.drawable.ic_cake, "greeting birthday bati kaarawan",
        glass, who, person,
        tap("Tap <b>Write something</b> on their page.", "write something*", "write on*", "post", hint = "Swipe up a little if you don't see it.", pic = R.drawable.ic_pen),
        type("Type your <b>greeting</b>.", "write something*", "what's on your mind*"), post),
    fb("fb-add", "Add a friend", "Ask someone to be your friend", R.drawable.ic_add, "friend request invite kaibigan",
        glass, who, person,
        tap("Tap <b>Add friend</b>.", "add friend", "add friend*", hint = "Only add people you know.", pic = R.drawable.ic_add)),
    fb("fb-accept", "Accept a friend request", "Say yes to someone you know", R.drawable.ic_group, "confirm friend request approve tanggap",
        tap("Tap <b>Friends</b>.", "friends", "friends*", "friend requests*", hint = "It is the button with two people, in the row with the little house.", pic = R.drawable.ic_group),
        tap("Do you know them? Then tap <b>Confirm</b>.", "confirm", "confirm*", hint = "If you don't know the person, tap Delete.")),
    fb("fb-profile", "Change my profile picture", "Put a new photo of yourself", R.drawable.ic_camera, "avatar photo picture me larawan",
        me,
        tap("Tap your <b>round picture</b> at the top.", "edit profile picture", "profile picture*", "update profile picture*", hint = "The big round one with a small camera."),
        tap("Tap <b>Select profile picture</b>.", "select profile picture", "choose profile picture", "upload photo", "change profile picture", "update profile picture", hint = "It may say Choose profile picture."),
        pick("Tap the <b>photo</b> you want.", "Choose one where your face is easy to see.", listOf("save", "done")),
        tap("Tap <b>Save</b>.", "save", "done", "set", hint = "Look at the top right or at the bottom.")),
    fb("fb-delete", "Delete my post", "Take back something you posted", R.drawable.ic_trash, "remove erase trash burahin",
        me,
        tap("Find your post. Tap the <b>three dots</b> at its top right.", "post menu", "more options", "more*", hint = "Swipe up to find the post."),
        tap("Tap <b>Move to trash</b>.", "move to trash*", "move to recycle bin*", "move to bin*", "delete post", "delete", hint = "Swipe up in this list to see it.", pic = R.drawable.ic_trash),
        tap("Tap <b>Move</b> to be sure.", "move", "move to trash", "delete", hint = "The post then leaves your page.")),
)

/* ---------- Gmail ---------- */
private val mail = pick("Tap the <b>email</b> you want to open.", "Dark letters mean you have not read it yet.", listOf("reply", "forward", "reply all"))
private val compose = tap("Tap <b>Compose</b> at the bottom right.", "compose", hint = "It is the button with a pencil.", pic = R.drawable.ic_pen, spot = Spot.COMPOSE)
private val address = type("Next to <b>To</b>, type the person's <b>email address</b>.", "to", "to*", hint = "Type the first letters of a name. If you see the person, tap them.")
private val arrow = tap("Tap the <b>arrow</b> at the top right to send it.", "send", hint = "The arrow looks like a paper plane.", pic = R.drawable.ic_send, spot = Spot.TOP_2)
private fun gm(id: String, name: String, about: String, icon: Int, words: String, vararg s: Step) = Guide(id, name, about, icon, "gmail email e-mail mail $words", s.toList(), when (id) { "gm-reply", "gm-write", "gm-photo", "gm-forward" -> Group.WRITE; "gm-delete", "gm-undo" -> Group.TIDY; else -> Group.READ }, GMAIL)

val EMAIL_GUIDES = listOf(
    gm("gm-read", "Read an email", "See who wrote to you", R.drawable.ic_mail, "open letter basa sulat",
        mail, tap("Swipe up to read it all. When you are done, tap the <b>arrow</b> at the top left.", "navigate up", "back", hint = "It takes you back to your other emails.", spot = Spot.BACK, wait = true)),
    gm("gm-reply", "Answer an email", "Write back to someone", R.drawable.ic_reply, "reply respond sagot",
        mail,
        tap("Tap <b>Reply</b> at the bottom.", "reply", hint = "Swipe up to the end of the email to see it.", pic = R.drawable.ic_reply),
        type("Type your <b>answer</b>.", "compose email", "reply", "body"), arrow),
    gm("gm-write", "Write a new email", "Send a letter to someone", R.drawable.ic_pen, "compose send new letter sulat",
        compose, address,
        type("Tap <b>Subject</b>. Type what it is about, in a few words.", "subject"),
        type("Tap below it and type your <b>message</b>.", "compose email", "body"), arrow),
    gm("gm-photo", "Send a photo by email", "Add a picture to your email", R.drawable.ic_clip, "attach attachment picture image larawan",
        compose, address,
        tap("Tap the <b>paper clip</b> at the top right.", "attach file", "attach", "add attachment*", hint = "It is next to the arrow.", pic = R.drawable.ic_clip, spot = Spot.TOP_3),
        tap("Tap <b>Photos</b>.", "photos", "attach file", "gallery", hint = "It may say Attach file."),
        pick("Tap the <b>photo</b> you want. Then tap <b>Add</b> or <b>Done</b>, if you see it.", "The photo then shows up in your email.", listOf("send")), arrow),
    gm("gm-open", "Open a file in an email", "See a photo or paper someone sent", R.drawable.ic_box, "attachment pdf document picture buksan",
        mail, tap("Swipe up to the <b>file</b> below the message and tap it.", "attachment*", "preview*", hint = "Only open files from people you know.", spot = Spot.LIST)),
    gm("gm-save", "Save a file from an email", "Keep a photo or paper", R.drawable.ic_down, "download attachment pdf picture save i-save",
        mail, tap("Swipe up to the file. Tap the small <b>down arrow</b> on it.", "download attachment*", "download*", "save*", hint = "It is saved in Files, under Downloads.", pic = R.drawable.ic_down)),
    gm("gm-find", "Find an old email", "Search by name or word", R.drawable.ic_find, "search look lost hanap",
        tap("Tap <b>Search in mail</b> at the top.", "search in mail", "search in emails", "search*", hint = "Look for the long box at the top.", pic = R.drawable.ic_find),
        type("Type the person's <b>name</b>, or a word from the email.", "search in mail", "search in emails", "search*"),
        pick("Tap the <b>magnifying glass</b> on the keyboard. Then tap the <b>email</b>.", "The newest emails are at the top.", listOf("reply", "forward", "reply all"))),
    gm("gm-forward", "Forward an email", "Pass it on to someone else", R.drawable.ic_send, "pass share send ipasa",
        mail,
        tap("Tap <b>Forward</b> at the bottom.", "forward", hint = "Swipe up to the end of the email to see it.", pic = R.drawable.ic_send),
        address, arrow),
    gm("gm-delete", "Delete an email", "Throw away what you don't need", R.drawable.ic_trash, "remove erase trash bin burahin",
        mail, tap("Tap the <b>trash can</b> at the top.", "delete", hint = "Did you make a mistake? Tap Undo at the bottom.", pic = R.drawable.ic_trash, spot = Spot.TOP_3)),
    gm("gm-undo", "Get back a deleted email", "Take it out of the trash", R.drawable.ic_box, "undelete restore recover trash bin ibalik",
        tap("Tap the <b>three lines</b> at the top left.", "open navigation drawer", "menu", hint = "It opens a list.", spot = Spot.BACK),
        tap("Tap <b>Trash</b>.", "trash", "bin", hint = "Swipe up in this list to see it. It may say Bin.", pic = R.drawable.ic_trash),
        pick("Tap the <b>email</b> you want back.", "Emails stay here for 30 days.", listOf("more options")),
        tap("Tap the <b>three dots</b> at the top right.", "more options", "more", hint = "The ones at the very top.", spot = Spot.TOP_ICON),
        tap("Tap <b>Move to</b>.", "move to", "move to inbox", "move", hint = "It may say Move to Inbox."),
        tap("Tap <b>Primary</b> or <b>Inbox</b>.", "primary", "inbox", hint = "Then the email is back with the others.")),
)
