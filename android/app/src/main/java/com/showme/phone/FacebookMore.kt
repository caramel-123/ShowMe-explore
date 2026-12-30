package com.showme.phone

/* Everything else people do on Facebook. Like MessengerMore.kt: from what Facebook calls its buttons, not read from the real app. */
private val f = Book(App.FACEBOOK, "facebook fb")
private val mind = t("Tap <b>What's on your mind?</b> near the top.", "what's on your mind?", "what's on your mind*", hint = "Swipe down to go to the top of Facebook.")
private val post = t("Tap <b>Post</b>.", "post", "next", "share", hint = "Look at the top right.")
private val menu = t("Menu", "menu, tab*", "profile", hint = "It is your small picture, or three lines, at the end of the row of buttons.", at = "tab6/6")
private val setup = t("Settings & privacy", "settings and privacy", hint = DOWN)
private val gear = t("Settings", hint = "It is under Settings & privacy. Or tap the gear at the top right.")
private val dots = t("Tap the <b>three dots</b> at the top right of the post.", hint = "They are on the same line as the name.", at = "dots")
private val me = t("Tap <b>your picture</b> next to What's on your mind.", hint = "It opens your own page.", at = "left:what's on your mind")
private val glass = t("Tap the <b>magnifying glass</b> at the top.", hint = "Look at the top right.", at = "glass")
private val name = w("Type the <b>name</b>.", "search facebook", "search")
private fun found(say: String = "Tap the <b>right person</b>.") = c("$say", "Tap the magnifying glass on the keyboard first.")
private val friend = arrayOf(glass, name, found())

val MORE_FACEBOOK = listOf(
    /* posting */
    f(Group.FB_POST, "fb-video", "Post a video", "video", "upload clip share", mind, t("Photo/video", "photo/video*", "photo", "video"), c("Tap the <b>video</b>. Then tap <b>Next</b>.", "Videos have a time on them.", "mid", "post"), post),
    f(Group.FB_POST, "fb-tag", "Tag a friend in a post", "user", "mention name with", mind, t("Tag people", "tag friends", hint = DOWN), c("Tap your <b>friend's name</b>.", "", "first", "done"), t("Done", hint = "Look at the top right."), post),
    f(Group.FB_POST, "fb-feeling", "Say how I feel", "smile", "feeling activity emoji mood", mind, t("Feeling/activity", "feeling/activity*", "feeling", hint = DOWN), c("Tap <b>how you feel</b>."), post),
    f(Group.FB_POST, "fb-checkin", "Say where I am", "place", "check in location map", mind, t("Check in", "location", hint = DOWN), c("Tap the <b>place</b>.", "You can type its name at the top."), post),
    f(Group.FB_POST, "fb-color", "Put a color behind my words", "brightness", "background big letters", mind, w("Type a <b>few words</b>.", "what's on your mind?"), t("Tap the <b>colored square</b>.", "background color", hint = "It is under your words, on the left. Only short posts have it.", at = "low", wait = true), post),
    f(Group.FB_POST, "fb-who", "Choose who sees a post", "shield", "audience public friends privacy", mind, t("Tap <b>Friends</b> or <b>Public</b> under your name.", "friends", "public", "only me", "friends except*", hint = "It says who can see it now."), c("Choose <b>who can see it</b>.", "Friends is a safe choice.", "", "done"), t("Done", "save", hint = "Look at the bottom or the top right.")),
    f(Group.FB_POST, "fb-edit", "Fix a post", "pen", "edit change wrong typo", me, dots, t("Edit post", hint = DOWN), w("Change the <b>words</b>.", at = "mid"), t("Finish. Then tap <b>Save</b>.", "save", "done")),
    f(Group.FB_POST, "fb-later", "Choose who sees an old post", "shield", "edit privacy audience", me, dots, t("Edit privacy", "edit audience", hint = DOWN), c("Choose <b>who can see it</b>.", "")),
    f(Group.FB_POST, "fb-album", "Make a photo album", "photo", "many pictures folder", me, t("Photos", "see all photos", hint = DOWN), t("Albums"), t("Create album", "create new album", "new album"), w("Type a <b>name</b> for it.", "album name", "name"), t("Finish. Then tap <b>Create</b> or <b>Save</b>.", "create", "save", "done")),
    f(Group.FB_POST, "fb-live", "Go live", "video", "live video stream broadcast", mind, t("Live video", "live", "go live", hint = DOWN), t("Start live video", "go live", "start", "start live", hint = "People can see you right away.")),
    f(Group.FB_POST, "fb-pin", "Keep a post at the top", "pin", "pin page profile", me, dots, t("Pin post", hint = DOWN)),
    f(Group.FB_POST, "fb-drafts", "Find a post I did not finish", "words", "draft saved unfinished", mind, t("Drafts", "saved drafts", "see drafts", "view drafts", hint = "It shows only if you saved one.")),

    /* likes and comments */
    f(Group.FB_READ, "fb-heart", "Put a heart on a post", "heart", "love react care haha wow", Step(Kind.TAP, "<b>Press and hold</b> Like below the post.", listOf("like"), "Keep your finger on it until little faces come up.", wait = true), t("Tap the <b>heart</b>.", hint = "Or another little face.", at = "abovelike")),
    f(Group.FB_READ, "fb-reply", "Answer a comment", "reply", "comment respond sagot", t("Tap <b>Comment</b> below the post.", "comment", "comments", "comment*"), t("Tap <b>Reply</b> under the comment.", "reply"), w("Type your <b>answer</b>.", "write a reply*", "reply to*"), t("Finish. Then tap the <b>arrow</b>.", "send", at = "send")),
    f(Group.FB_READ, "fb-delcom", "Delete my comment", "trash", "remove comment burahin", t("Tap <b>Comment</b> below the post.", "comment", "comments", "comment*"), hold("<b>your comment</b>", "delete"), t("Delete", "delete comment"), t("Tap <b>Delete</b> to be sure.", "delete", "yes")),
    f(Group.FB_READ, "fb-save", "Save a post for later", "down", "bookmark keep", dots, t("Save post", "save", "save video", "save link")),
    f(Group.FB_READ, "fb-saved", "Find what I saved", "box", "saved items bookmarks", menu, t("Saved", hint = DOWN), c("Tap what you want to <b>see</b>.")),
    f(Group.FB_READ, "fb-send", "Send a post to a friend", "send", "messenger share private", t("Tap <b>Share</b> or <b>Send</b> below the post.", "share", "send"), t("Tap the <b>friend's picture</b>, or <b>Messenger</b>.", "send in messenger", "messenger", "send", at = "mid"), t("Tap <b>Send</b>, if you see it.", "send")),
    f(Group.FB_READ, "fb-link", "Copy the link of a post", "clip", "copy link url", t("Tap <b>Share</b> below the post.", "share"), t("Copy link", hint = "Swipe the small pictures to the left to find it.")),
    f(Group.FB_READ, "fb-photo-save", "Save a photo from Facebook", "photo", "download picture keep", c("Tap the <b>photo</b> to make it big.", "", "mid"), t("Tap the <b>three dots</b> at the top right.", at = "top1"), t("Save to phone", "save photo", "download", "save to camera roll")),
    f(Group.FB_READ, "fb-translate", "Read a post in my language", "globe", "translate language english tagalog", t("Tap <b>See translation</b> under the post.", "see translation", "see translation*", hint = "It shows only if the post is in another language.", wait = true)),
    f(Group.FB_READ, "fb-hide", "Hide a post I don't like", "eye", "remove feed less not interested", dots, t("Tap <b>Hide post</b> or <b>Not interested</b>.", "hide post", "not interested", "show less", "hide")),
    f(Group.FB_READ, "fb-quiet", "See less of someone", "mute", "unfollow snooze", dots, t("Tap <b>Snooze</b> or <b>Unfollow</b>.", "snooze*", "unfollow*", hint = "You stay friends. They don't know.")),
    f(Group.FB_READ, "fb-report", "Report a post", "flag", "bad fake scam", dots, t("Report post", "report", "find support or report post", "report photo", "report video", hint = DOWN), c("Tap <b>what is wrong</b>."), t("Submit", "done", "next", "send")),
    f(Group.FB_READ, "fb-memories", "See my old memories", "clock", "years ago throwback", menu, t("Memories", hint = DOWN)),

    /* friends */
    f(Group.FB_FRIENDS, "fb-find", "Find a person", "search", "search look name hanap", *friend),
    f(Group.FB_FRIENDS, "fb-myfriends", "See all my friends", "family", "list friends", me, t("Friends", "see all friends", "all friends", hint = DOWN)),
    f(Group.FB_FRIENDS, "fb-bdays", "See whose birthday it is", "cake", "birthday today kaarawan", menu, t("Birthdays", "events", hint = "It may be inside Events or Friends.")),
    f(Group.FB_FRIENDS, "fb-message", "Write to a friend", "chat", "message messenger", *friend, t("Message", hint = "It opens Messenger.")),
    f(Group.FB_FRIENDS, "fb-poke", "Poke a friend", "smile", "poke fun", menu, t("Pokes", "poke", hint = "Can't see it? Search for Pokes at the top."), t("Tap <b>Poke</b> next to a friend.", "poke", "poke back")),
    f(Group.FB_FRIENDS, "fb-follow", "Follow someone", "add", "follow famous news", *friend, t("Follow", "following", hint = "You see their posts without being friends.")),
    f(Group.FB_FRIENDS, "fb-unfriend", "Stop being friends", "block", "unfriend remove delete", *friend, t("Tap <b>Friends</b> under their name.", "friends"), t("Unfriend", hint = DOWN), t("Tap <b>Unfriend</b> or <b>Confirm</b> to be sure.", "unfriend", "confirm", "ok", hint = "They are not told.")),
    f(Group.FB_FRIENDS, "fb-block", "Block someone", "block", "stop stranger bother", *friend, t("Tap the <b>three dots</b> next to Message.", hint = "They are under the name.", at = "right:message"), t("Block", hint = DOWN), t("Tap <b>Block</b> or <b>Confirm</b> to be sure.", "block", "confirm")),
    f(Group.FB_FRIENDS, "fb-unblock", "Unblock someone", "check", "blocked again allow", menu, setup, gear, t("Blocking", "blocked", hint = DOWN), t("Tap <b>Unblock</b> next to the person.", "unblock"), t("Tap <b>Unblock</b> to be sure.", "unblock", "confirm")),
    f(Group.FB_FRIENDS, "fb-sent", "See friend requests I sent", "send", "sent request pending cancel", t("Friends", "friends, tab*", at = "tab3/6"), t("Tap the <b>three dots</b> or <b>See all</b>.", "see all", at = "top1"), t("View sent requests", "sent requests", "see sent requests", "sent")),

    /* stories and reels */
    f(Group.FB_STORY, "fb-story", "Add a story", "add", "my day photo", t("Create story", "add to story", "create a story", hint = "Swipe down to the top of Facebook."), c("Tap a <b>photo</b>.", "", "mid"), t("Tap <b>Share</b>.", "share now", "share to story", "share", "your story", hint = "It goes away after one day.")),
    f(Group.FB_STORY, "fb-seestory", "See stories", "eye", "watch friends my day", c("Tap a <b>picture</b> in the row at the top.", "Tap the right side to go on.", "stories")),
    f(Group.FB_STORY, "fb-delstory", "Delete my story", "trash", "remove my day", t("Your story", "my story"), t("Tap the <b>three dots</b>.", hint = "Look at the top right.", at = "top2"), t("Tap <b>Delete</b>.", "delete photo", "delete video", "delete story", "delete"), t("Tap <b>Delete</b> to be sure.", "delete", "confirm")),
    f(Group.FB_STORY, "fb-music", "Put music on a story", "dance", "song sound kanta", t("Create story", "add to story"), t("Music", "add music"), c("Tap a <b>song</b>.", "Or type its name at the top."), t("Tap <b>Done</b>.", "done", "next"), t("Tap <b>Share</b>.", "share now", "share to story", "share")),
    f(Group.FB_STORY, "fb-reels", "Watch reels", "play", "short video tiktok", t("Reels", "video", "watch", at = "tab2/6"), c("Swipe <b>up</b> for the next one.", "Tap once to stop it.", "mid")),
    f(Group.FB_STORY, "fb-reel", "Make a reel", "camera", "short video create", t("Tap the <b>plus sign</b> at the top.", hint = "It is next to the magnifying glass.", at = "top3"), t("Reel", "create reel"), c("Tap the <b>video or photos</b>.", "", "mid"), t("Next"), t("Tap <b>Share now</b>.", "share now", "share reel", "share", "post", "next")),

    /* groups, pages, events */
    f(Group.FB_GROUP, "fb-gjoin", "Join a group", "family", "group community sali", glass, name, t("Groups", hint = "Look in the row under the search box. Swipe it to the left."), t("Tap <b>Join</b> next to the group.", "join", "join group", hint = "Some groups have to say yes first.")),
    f(Group.FB_GROUP, "fb-gpost", "Post in a group", "pen", "write share group", menu, t("Groups", hint = DOWN), c("Tap the <b>group</b>."), t("Tap <b>Write something</b>.", "write something*"), w("Type your <b>words</b>.", "create a public post*", "write something*", "what's on your mind*"), post),
    f(Group.FB_GROUP, "fb-gnew", "Create a group", "add", "make new group gumawa", menu, t("Groups", hint = DOWN), t("Tap the <b>plus sign</b>, then <b>Create a group</b>.", "create a group", "create group", "create", at = "top2"), w("Type the <b>name</b>.", "name your group", "group name", "name"), t("Choose <b>who can see it</b>.", "choose privacy", "privacy", "private", "public", wait = true), t("Create group", "create")),
    f(Group.FB_GROUP, "fb-ginvite", "Invite people to a group", "add", "add member", menu, t("Groups", hint = DOWN), c("Tap your <b>group</b>."), t("Invite", "+ invite"), t("Tap <b>Invite</b> next to each person.", "invite", "send", "send invites")),
    f(Group.FB_GROUP, "fb-gleave", "Leave a group", "back", "exit quit alis", menu, t("Groups", hint = DOWN), c("Tap the <b>group</b>."), t("Tap <b>Joined</b>.", "joined", hint = "It is under the name of the group."), t("Leave group", "leave"), t("Tap <b>Leave</b> to be sure.", "leave group", "leave", "confirm")),
    f(Group.FB_GROUP, "fb-page", "Follow a page", "thumb", "like page shop news", glass, name, t("Pages", hint = "Look in the row under the search box. Swipe it to the left."), t("Tap <b>Like</b> or <b>Follow</b>.", "like", "follow")),
    f(Group.FB_GROUP, "fb-pagenew", "Create a page", "flag", "business shop page gumawa", menu, t("Pages", hint = DOWN), t("Create", "create new page", "create page", "+ create"), t("Get started", "next", "public page", "continue"), w("Type the <b>name</b> of the page.", "page name", "name"), t("Next", "create")),
    f(Group.FB_GROUP, "fb-events", "Find something to do", "clock", "events near party concert", menu, t("Events", hint = DOWN), c("Tap an <b>event</b>.")),
    f(Group.FB_GROUP, "fb-going", "Say I am coming to an event", "check", "going interested event", menu, t("Events", hint = DOWN), c("Tap the <b>event</b>."), t("Tap <b>Going</b> or <b>Interested</b>.", "going", "interested")),
    f(Group.FB_GROUP, "fb-eventnew", "Create an event", "cake", "party meeting invite plan", menu, t("Events", hint = DOWN), t("Tap <b>Create</b> or the plus sign.", "create", "create event", "create new event", at = "top2"), w("Type the <b>name</b>.", "event name"), t("Choose the <b>day and time</b>.", "start date and time", "start date*", "date and time", wait = true), t("Tap <b>Next</b> or <b>Create event</b>.", "create event", "next")),

    /* marketplace */
    f(Group.FB_MARKET, "fb-buy", "Look for something to buy", "search", "marketplace second hand bili", t("Marketplace", "marketplace, tab*", at = "tab4/6"), t("Tap the <b>magnifying glass</b>.", "search marketplace", "search", at = "top1"), w("Type <b>what you want</b>.", "search marketplace", "what do you want to buy?", "search"), c("Tap the <b>one you like</b>.", "Tap the magnifying glass on the keyboard first.")),
    f(Group.FB_MARKET, "fb-ask", "Write to a seller", "chat", "available marketplace message", t("Marketplace", at = "tab4/6"), c("Tap the <b>thing</b> you like.", "", "mid"), t("Tap <b>Send</b> or <b>Message</b>.", "send", "message", "message seller", hint = "It asks if it is still there. Meet in a busy place, and pay when you have it.")),
    f(Group.FB_MARKET, "fb-sell", "Sell something", "wallet", "marketplace listing benta", t("Marketplace", at = "tab4/6"), t("Sell", "create new listing", "create listing"), t("Tap <b>Items</b>.", "items", "item for sale", "create new listing", "sell an item"), t("Add photos", "add photo"), w("Type the <b>name and price</b>.", "title", "price"), t("Tap <b>Next</b>, then <b>Publish</b>.", "publish", "next", "list item")),
    f(Group.FB_MARKET, "fb-sold", "Say that it is sold", "check", "mark sold listing remove", t("Marketplace", at = "tab4/6"), t("Sell", "you", "selling"), t("Tap <b>Mark as sold</b>.", "mark as sold", "your listings", hint = "It is under what you sell.")),

    /* my account */
    f(Group.FB_ME, "fb-cover", "Change the wide picture", "photo", "cover photo banner", me, t("Tap the <b>camera</b> on the wide picture.", "edit cover photo", "add cover photo", at = "cover"), t("Tap <b>Upload photo</b>.", "upload photo", "select photo", "choose photo", "select from photos"), c("Tap the <b>photo</b>.", "", "mid"), t("Save", "done")),
    f(Group.FB_ME, "fb-info", "Change what people see about me", "user", "bio work city school details intro", me, t("Edit profile", hint = "It is under your name."), t("Tap <b>Edit</b> next to what you want to change.", "edit", "add"), t("Finish. Then tap <b>Save</b>.", "save", "done")),
    f(Group.FB_ME, "fb-lock", "Lock my page", "lock", "lock profile strangers private", me, t("Tap the <b>three dots</b> next to Edit profile.", at = "right:edit profile"), t("Lock profile", hint = DOWN), t("Tap <b>Lock your profile</b>.", "lock your profile", "lock profile", "ok", hint = "Only friends can then see your photos.")),
    f(Group.FB_ME, "fb-privacy", "Check who can see my things", "shield", "privacy checkup", menu, setup, t("Privacy Checkup", "privacy center", "privacy shortcuts", hint = DOWN), t("Who can see what you share", "who can see what you share*")),
    f(Group.FB_ME, "fb-pass", "Change my password", "lock", "password security", menu, setup, gear, t("Password and security", "password & security", "accounts center", hint = "It may be inside Accounts Center."), t("Change password", hint = "Tap Password and security first, if you see it again."), w("Type the <b>old one</b>, then the <b>new one</b> two times.", "current password*", "new password*"), t("Finish. Then tap <b>Change password</b>.", "change password", "save changes", "update password")),
    f(Group.FB_ME, "fb-2fa", "Make my account safer", "shield", "two-factor authentication code security", menu, setup, gear, t("Password and security", "password & security", "accounts center", hint = "It may be inside Accounts Center."), t("Two-factor authentication", hint = "Tap Password and security first, if you see it again."), c("Tap your <b>account</b>."), c("Choose <b>Text message</b> or an app. Then follow what it asks.", "")),
    f(Group.FB_ME, "fb-where", "See where I am signed in", "eye", "devices login hacked", menu, setup, gear, t("Password and security", "password & security", "accounts center", hint = "It may be inside Accounts Center."), t("Where you're logged in", "where you're logged in*"), c("Tap your <b>account</b>. Don't know a phone in the list? Tap <b>Log out</b>.", "")),
    f(Group.FB_ME, "fb-notif", "Choose what Facebook tells me", "bell", "notifications alerts off sounds", menu, setup, gear, t("Notifications", "notification settings", hint = DOWN), c("Tap something and turn it <b>on or off</b>.", "")),
    f(Group.FB_ME, "fb-dark", "Turn on dark mode", "moon", "night black gabi", menu, setup, t("Dark mode", hint = DOWN), t("Tap <b>On</b>.", "on", wait = true)),
    f(Group.FB_ME, "fb-lang", "Change the language", "globe", "tagalog english wika", menu, setup, gear, t("Language and region", "language", "language & region", hint = DOWN), c("Tap the <b>language</b> you want.")),
    f(Group.FB_ME, "fb-log", "See everything I did", "clock", "activity log history", menu, setup, t("Activity log", hint = "It may be inside Settings.")),
    f(Group.FB_ME, "fb-data", "Use less mobile data", "wifi", "data saver autoplay video", menu, setup, gear, t("Media", "data saver", hint = DOWN), c("Turn on <b>Data saver</b>, or choose <b>Never autoplay</b>.", "")),
    f(Group.FB_ME, "fb-out", "Log out", "back", "sign out exit", menu, t("Log out", hint = "Swipe all the way up."), t("Tap <b>Log out</b> to be sure.", "log out", "ok", hint = "You need your password to come back.")),
)
