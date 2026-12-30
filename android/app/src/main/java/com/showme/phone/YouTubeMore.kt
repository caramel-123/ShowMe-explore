package com.showme.phone

/* Everything else people do on YouTube. */
private val y = Book(App.YOUTUBE, "youtube video")
private val video = c("Tap a <b>video</b> to open it.", "Skip the ones that say Sponsored. Those are ads.")
private val you = t("You", hint = "Look at the bottom right corner.", at = "tab5/5")
private val gear = t("Tap the <b>gear</b> at the top right.", "settings", at = "top1")
private val dots = t("Tap the <b>three dots</b> next to the video's name.", at = "vdots")
private val channel = t("Tap the channel's <b>round picture</b>.", hint = "It is below the video, next to Subscribe.", at = "left:subscribe")

val MORE_YOUTUBE = listOf(
    y(Group.WATCH, "yt-voice", "Search with my voice", "mic", "speak talk say salita", t("Tap the <b>magnifying glass</b> at the top right.", "search youtube", at = "top1"), t("Tap the <b>microphone</b>.", hint = "Look at the top right.", at = "top1"), c("Say what you want. Then tap a <b>video</b>.")),
    y(Group.WATCH, "yt-fwd", "Go forward a little", "skip", "skip seconds ahead fast", video, t("Tap the <b>right side of the video</b> two times, quickly.", hint = "It goes 10 seconds ahead.", at = "vright", wait = true)),
    y(Group.WATCH, "yt-small", "Look around while it plays", "tv", "mini player small minimize", video, c("Put your finger on the video and swipe <b>down</b>.", "It goes on in a small box at the bottom. Tap it to make it big.", "video")),
    y(Group.WATCH, "yt-shorts", "Watch short videos", "play", "shorts tiktok reels", t("Shorts", at = "tab2/5"), c("Swipe <b>up</b> for the next one.", "Tap once to stop it.", "mid")),
    y(Group.WATCH, "yt-about", "Read what a video is about", "words", "description details info", video, t("Tap <b>...more</b> under the video's name.", "more", "...more", hint = "Then swipe up to read it.", at = "vdots")),
    y(Group.WATCH, "yt-words", "Read the words of a video", "letters", "transcript text lyrics", video, t("Tap <b>...more</b> under the video's name.", "more", "...more"), t("Show transcript", "transcript", hint = "$DOWN Not every video has it.")),
    y(Group.WATCH, "yt-chapters", "Jump to a part of a video", "skip", "chapters part time", video, t("Tap <b>...more</b> under the video's name.", "more", "...more"), t("Tap a part under <b>Chapters</b>.", "chapters", "view all", hint = "$DOWN Not every video has it.")),
    y(Group.WATCH, "yt-cast", "Watch on my TV", "tv", "cast television big screen", t("Tap the <b>TV picture</b> at the top.", hint = "Your TV and phone need the same Wi-Fi.", at = "top3"), c("Tap the <b>name of your TV</b>.")),
    y(Group.WATCH, "yt-next", "Choose what plays next", "add", "queue next list", c("Tap a <b>video</b> to open it."), c("Swipe up to the other videos. Tap the <b>three dots</b> next to one.", "", "vdots"), t("Play next in queue", "add to queue", "play next")),
    y(Group.WATCH, "yt-comments", "Read the comments", "chat", "what people say", video, t("Comments", "comments*", hint = "It is below the video.")),

    y(Group.SHARE, "yt-like", "Like a video", "thumb", "thumbs up good gusto", video, t("Tap the <b>thumbs up</b> below the video.", hint = "Tap it again to take it back.", at = "vlike", wait = true)),
    y(Group.SHARE, "yt-comment", "Write a comment", "pen", "comment say write", video, t("Comments", "comments*", hint = "It is below the video."), w("Tap the box and type your <b>comment</b>.", "add a comment...", "add a comment*"), t("Finish. Then tap the <b>arrow</b>.", "send", at = "send")),
    y(Group.SHARE, "yt-later", "Save a video for later", "clock", "watch later save keep", video, t("Tap <b>Save</b> below the video.", "save", hint = "Swipe the row of buttons to the left."), t("Tap <b>Watch later</b>.", "watch later", "done", hint = "Some phones save it right away.")),
    y(Group.SHARE, "yt-seelater", "See videos I saved", "box", "watch later saved list", you, t("Watch later", hint = DOWN), c("Tap a <b>video</b>.")),
    y(Group.SHARE, "yt-list", "Make my own list", "add", "playlist songs create", video, t("Tap <b>Save</b> below the video.", "save", hint = "Swipe the row of buttons to the left."), t("New playlist", "+ new playlist", "create new playlist"), w("Type a <b>name</b>.", "title", "name", "choose a title"), t("Finish. Then tap <b>Create</b>.", "create", "done")),
    y(Group.SHARE, "yt-lists", "Play my list", "play", "playlist songs", you, t("Tap your list under <b>Playlists</b>.", "playlists", at = "below:playlists"), t("Tap <b>Play all</b>.", "play all", "play")),
    y(Group.SHARE, "yt-down", "Keep a video for no internet", "down", "download offline save", video, t("Tap <b>Download</b> below the video.", "download", hint = "Swipe the row to the left. Some videos need YouTube Premium.")),
    y(Group.SHARE, "yt-downs", "Watch without internet", "wifi", "downloads offline", you, t("Downloads", "downloaded", hint = DOWN), c("Tap a <b>video</b>.")),
    y(Group.SHARE, "yt-copy", "Copy a video's link", "clip", "copy link url", video, t("Share", hint = "It is below the video."), t("Copy link")),
    y(Group.SHARE, "yt-clip", "Send only a part of a video", "pen", "clip cut part", video, t("Tap <b>Clip</b> below the video.", "clip", hint = "Swipe the row to the left. Not every video has it."), w("Type what it is <b>about</b>.", "add a description*", "description*"), t("Share clip", "share")),

    y(Group.CHANNELS, "yt-subs", "See videos of channels I follow", "tv", "subscriptions new", t("Subscriptions", at = "tab4/5"), c("Tap a <b>video</b>, or a round picture at the top.")),
    y(Group.CHANNELS, "yt-channel", "See all videos of a channel", "family", "channel page more", video, channel, t("Videos"), c("Tap a <b>video</b>.")),
    y(Group.CHANNELS, "yt-bell", "Know when there is a new video", "bell", "notification alert bell", video, t("Tap <b>Subscribed</b> below the video.", "subscribed", hint = "Not there? Tap Subscribe first."), t("Tap <b>All</b>.", "all", "personalized")),
    y(Group.CHANNELS, "yt-unsub", "Stop following a channel", "block", "unsubscribe remove", video, t("Tap <b>Subscribed</b> below the video.", "subscribed"), t("Unsubscribe", hint = DOWN), t("Tap <b>Unsubscribe</b> to be sure, if it asks.", "unsubscribe")),
    y(Group.CHANNELS, "yt-notint", "Stop videos I don't like", "eye", "not interested hide recommend", dots, t("Tap <b>Not interested</b>.", "not interested", "don't recommend channel", hint = "Or tap Don't recommend channel.")),
    y(Group.CHANNELS, "yt-report", "Report a video", "flag", "bad fake scam", dots, t("Report", hint = DOWN), c("Tap <b>what is wrong</b>."), t("Report", "submit", "next")),

    y(Group.YT_MAKE, "yt-upload", "Put my video on YouTube", "video", "upload post share", t("Tap the <b>plus sign</b> at the bottom.", "create", at = "tab3/5"), t("Upload a video", "video", "upload"), c("Tap the <b>video</b>.", "", "mid", "next"), t("Next"), w("Type a <b>name</b> for it.", "create a title*", "title*", "caption your short"), t("Finish. Then tap <b>Upload</b>.", "upload video", "upload", "next", "upload short", hint = "Public means everyone can see it.")),
    y(Group.YT_MAKE, "yt-makeshort", "Make a short video", "camera", "short record create", t("Tap the <b>plus sign</b> at the bottom.", "create", at = "tab3/5"), t("Short", "create a short"), t("Tap the <b>red button</b> to start. Tap it again to stop.", at = "shutter", wait = true), t("Next", "done"), t("Upload short", "upload", "next")),
    y(Group.YT_MAKE, "yt-live", "Go live", "tv", "live stream broadcast", t("Tap the <b>plus sign</b> at the bottom.", "create", at = "tab3/5"), t("Tap <b>Go live</b> or <b>Live</b>.", "go live", "live", hint = "The first time, YouTube makes you wait one day."), t("Tap <b>Next</b>, then <b>Go live</b>.", "go live", "next")),
    y(Group.YT_MAKE, "yt-mine", "See my own videos", "eye", "my channel uploads", you, t("Your videos", hint = DOWN)),
    y(Group.YT_MAKE, "yt-delmine", "Delete my video", "trash", "remove upload burahin", you, t("Your videos", hint = DOWN), dots, t("Delete", hint = DOWN), t("Tap <b>Delete</b> to be sure.", "delete", "delete from youtube", "ok")),

    y(Group.YT_ME, "yt-clear", "Clear what I watched", "trash", "history delete remove", you, t("Tap <b>View all</b> next to History.", "view all", "history"), t("Tap the <b>three dots</b> at the top right.", at = "top1"), t("Clear all watch history", "clear watch history"), t("Clear watch history", "clear", "ok")),
    y(Group.YT_ME, "yt-incog", "Watch in secret", "eye", "incognito private history", you, t("Tap <b>Turn on Incognito</b>.", "turn on incognito", "incognito", hint = "Look at the top, or tap your picture.")),
    y(Group.YT_ME, "yt-dark", "Make YouTube dark", "moon", "dark theme night black", you, gear, t("General", "accessibility"), t("Appearance", "theme"), t("Dark theme", "dark", wait = true)),
    y(Group.YT_ME, "yt-kids", "Hide videos not for children", "shield", "restricted mode kids apo", you, gear, t("General"), t("Turn on <b>Restricted Mode</b>.", "restricted mode", hint = DOWN, wait = true)),
    y(Group.YT_ME, "yt-data", "Use less mobile data", "wifi", "data saver quality", you, gear, t("Data saving", hint = DOWN), t("Turn on <b>Data saving mode</b>.", "data saving mode", wait = true)),
    y(Group.YT_ME, "yt-alerts", "Choose what YouTube tells me", "bell", "notifications off", you, gear, t("Notifications", hint = DOWN), c("Turn each one <b>on or off</b>.", "")),
    y(Group.YT_ME, "yt-break", "Remind me to rest", "clock", "take a break bedtime reminder", you, gear, t("Tap <b>Time management</b>.", "time management", "general", "wellbeing", hint = DOWN), t("Remind me to take a break", "remind me to take a break*", wait = true)),
    y(Group.YT_ME, "yt-switch", "Use another account", "user", "switch account sign in", you, t("Switch account", "switch accounts"), c("Tap the <b>account</b>, or <b>Add account</b>.")),
)
