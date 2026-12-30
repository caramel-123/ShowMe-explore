package com.showme.phone

import android.graphics.Rect
import android.graphics.RectF

/** One look at a page of YouTube, Facebook or Gmail, and the questions a guide asks about it. */
class See(val l: Look, val keys: Int, val at: Int, val top: Int, val dp: (Int) -> Int, val was: String, val held: Boolean) {
    /** Which page this is. */
    var page = ""
    fun has(vararg n: String) = find(*n) != null
    fun count(vararg n: String) = n.count { find(it) != null }
    fun title(vararg n: String) = l.title(n.toList()) != null
    /** A small picture before a word is sometimes read as a letter: "4 share" is Share. */
    fun find(vararg n: String) = l.any(*n) ?: n.firstNotNullOfOrNull { w -> l.lines.firstOrNull { it.t.length <= w.length + 3 && it.t.endsWith(" $w") } }
    /** The words themselves, with room around them. */
    fun on(x: Line?): RectF? = x?.let { RectF((it.box.left - dp(16)).coerceAtLeast(2).toFloat(), (it.box.top - dp(13)).toFloat(), (it.box.right + dp(16)).coerceAtMost(l.w - 2).toFloat(), (it.box.bottom + dp(13)).toFloat()) }
    fun on(vararg n: String) = on(find(*n))
    /** A square around one point. */
    fun at(x: Int, y: Int, r: Int = 22) = RectF((x - dp(r)).toFloat(), (y - dp(r)).toFloat(), (x + dp(r)).toFloat(), (y + dp(r)).toFloat())
    /** Button number n from the right in the bar at the top. Android's own bars have one every 48 dp. */
    fun bar(n: Int, down: Int = 28) = at(l.w - dp(48 * n - 24), top + dp(down))
    val back get() = at(dp(26), top + dp(28))
    private fun ink(x: Int, y: Int, bg: Int): Boolean { val p = l.color(x, y); return listOf(16, 8, 0).sumOf { kotlin.math.abs((p shr it and 255) - (bg shr it and 255)) } > 110 }
    /** The magnifying glass in the bar at the top. Its handle fills the lower right corner, and the corners beside that are empty. */
    val glass: RectF? get() { val y = top + dp(28); val bg = l.color(l.w / 2, top + dp(3))
        val all = l.icons(l.w * 9 / 20, y - dp(11), y + dp(11), dp(6)).filter { it.width() in dp(12)..dp(34) }
        fun square(i: Rect): Rect? { val r = Rect(i.right, y + dp(20), i.left, y - dp(20)); for (yy in y - dp(20)..y + dp(20) step 2) for (x in i.left - 2..i.right + 2 step 2) if (ink(x, yy, bg)) { r.left = minOf(r.left, x); r.right = maxOf(r.right, x); r.top = minOf(r.top, yy); r.bottom = maxOf(r.bottom, yy) }; return r.takeIf { it.width() > dp(10) && it.height() in it.width() * 3 / 4..it.width() * 4 / 3 } }
        fun corner(r: Rect, right: Boolean, low: Boolean): Boolean { val n = r.width() * 15 / 100; val xs = if (right) r.right - n..r.right else r.left..r.left + n; val ys = if (low) r.bottom - n..r.bottom else r.top..r.top + n; return xs.any { x -> ys.any { ink(x, it, bg) } } }
        return all.firstNotNullOfOrNull { i -> square(i)?.takeIf { corner(it, true, true) && !corner(it, false, true) && !corner(it, true, false) } }?.let { at(it.centerX(), it.centerY()) } }
    /** The first thing in the list, as an example. Ads are left out. */
    fun example(from: Float = .13f, plain: Boolean = false): RectF? { val ads = l.lines.filter { it.t == "sponsored" || it.t.startsWith("sponsored ") || it.t == "ad" }.map { it.box.centerY() }; val end = if (keys > 0) l.h - keys - dp(70) else l.h - dp(150)
        val x = l.lines.firstOrNull { it.box.top > l.h * from && it.box.bottom < end && it.box.left < l.w * .6f && it.t.length > 3 && !(plain && head(it)) && ads.none { a -> kotlin.math.abs(a - it.box.centerY()) < dp(90) } } ?: return null
        return RectF(dp(4).toFloat(), (x.box.top - dp(16)).toFloat(), (l.w - dp(4)).toFloat(), (x.box.bottom + dp(16)).toFloat()) }

    /** A question or an explanation above a list, such as "Who can see your post?". That is nothing to tap. */
    private fun head(x: Line) = x.raw.trim().endsWith("?") || x.t.length > 40 || HEADS.any { x.t.startsWith(it) }

    /* YouTube */
    /** "0:05 / 10:35" is only there while the buttons on the video are showing. */
    val clock get() = l.lines.firstOrNull { it.t.matches(CLOCK) && it.box.bottom < l.h * .6f || l.w > l.h && it.t.matches(CLOCK) }
    /** The middle of the video, worked out from the clock at its bottom. */
    private fun mid(): Pair<Int, Int> { val c = clock; val bottom = if (c == null) top + l.w * 9 / 16 else c.box.centerY() + dp(28); return l.w / 2 to (top + bottom) / 2 }
    val middle get() = mid().let { at(it.first, it.second, 34) }
    private fun white(x: Int, y: Int) = l.color(x, y).let { (it shr 16 and 255) > 205 && (it shr 8 and 255) > 205 && (it and 255) > 205 }
    /** A triangle is white in its middle. Two lines have a gap there. */
    val paused get() = clock != null && mid().let { (x, y) -> listOf(-2, 0, 2).all { white(x + dp(it), y) } }
    /** The arrow after Skip is sometimes read as a letter: "skip i". */
    val skip get() = on(l.lines.firstOrNull { it.t in listOf("skip", "skip ad", "skip ads") || it.t.length <= 9 && it.t.matches(Regex("(.{1,2} )?skip( ads?)?( .{1,2})?")) })
    val speed get() = l.lines.firstNotNullOfOrNull { Regex("^(\\d[. ]\\d\\d) ?x$").find(it.raw.trim().lowercase())?.groupValues?.get(1)?.replace(' ', '.')?.toFloatOrNull() }
    /* Gmail */
    /** The page before this one was the one to write an email on. */
    val writing get() = was in listOf("to", "about", "body", "ready", "photo")
    val file get() = l.lines.firstOrNull { FILE.containsMatchIn(it.raw) && it.box.top > l.h * .15f }
    /** A long name counts also with a stray letter before or after it, such as a small picture that was read as one. */
    fun holds(vararg n: String) = l.lines.firstOrNull { x -> n.any { it in x.t } }
    fun begins(vararg n: String) = l.lines.firstOrNull { x -> n.any { x.t.startsWith(it) } }
    companion object { private val HEADS = listOf("who can ", "choose ", "select ", "what do you ", "why are you ", "tell us ", "your post "); val CLOCK = Regex("\\d+:\\d\\d ?/ ?\\d+:\\d\\d(:\\d\\d)?"); val FILE = Regex("\\.(pdf|jpe?g|png|heic|docx?|xlsx?|pptx?|mp4|mov|zip|txt)\\b", RegexOption.IGNORE_CASE) }
}

/** `on`: the pages this step belongs to. `aim`: where exactly to tap, when it can be seen. */
private class Leg(vararg val on: String, val aim: (See.() -> RectF?)? = null)
private class Way(val end: See.() -> Boolean, vararg val legs: Leg)

/** Which page of the app this is. The first one that fits counts, so the small windows on top come first. */
private val PAGES: Map<String, List<Pair<String, See.() -> Boolean>>> = mapOf(
    "YouTube" to listOf(
        "wide" to { l.w > l.h },
        "share" to { has("copy link") },
        "speed" to { speed != null && (has("1.25", "0.25", "1.5", "1 25", "0 25", "1 5", "normal") || was == "speed") },
        "gear" to { has("quality*") && has("playback speed*") },
        "ad" to { !has("shorts", "subscriptions") && holds("visit advertiser", "advertiser survey", "answering one question") != null || skip != null && (begins("sponsored") != null || has("visit advertiser", "learn more", "install", "subscribe") || was == "watch" || was == "ad") },
        "paused" to { clock != null && paused },
        "tools" to { clock != null },
        "watch" to { has("subscribe", "subscribed", "join") && (has("download", "share", "remix", "save", "thanks", "clip") || begins("comments") != null || l.lines.any { it.t.endsWith(" more") && (it.t.contains("views") || it.t.contains(" ago") || it.t.contains("likes") || it.t.contains("watching")) }) },
        "typing" to { keys > 0 || (holds("search youtube") != null) && !has("shorts", "subscriptions") },
        "again" to { has("history") && has("shorts", "subscriptions") },
        "main" to { has("shorts", "subscriptions") }),
    "Facebook" to listOf(
        "sure" to { l.lines.any { '?' in it.raw && (it.t.startsWith("move ") || it.t.startsWith("delete") || it.t.startsWith("are you sure")) } || count("move", "cancel") == 2 || count("delete", "cancel") == 2 },
        "dots" to { has("move to trash", "move to recycle bin", "move to bin", "delete post") || count("edit post", "edit privacy", "edit audience", "pin post", "turn off notifications for this post", "save post") >= 2 },
        "choose" to { has("select profile picture", "choose profile picture", "see profile picture", "view profile picture", "add frame") },
        "now" to { has("share now") || count("share to", "send in messenger", "copy link", "share to a group", "more options") >= 2 },
        "photos" to { title("camera roll", "gallery", "recents", "recent", "select photo", "select photos", "photos", "photo library") || has("select multiple", "select multiple files", "camera roll") },
        "crop" to { was in listOf("photos", "crop", "choose") && has("save", "drag to adjust", "make temporary") },
        "post" to { title("create post", "new post", "write post", "post to", "edit post") || (title("post", "next") && has("photo/video", "tag people", "feeling/activity", "check in", "live video", "add to your post")) || title("post") && was in listOf("post", "empty") },
        "comment" to { begins("write a comment", "comment as", "write a public comment", "write a reply", "add a comment") != null || was in listOf("comment", "typed") && keys > 0 },
        "asked" to { has("confirm", "friend requests", "people you may know") && !(holds("what's on your mind") != null) },
        "typing" to { keys > 0 || title("search", "search facebook") && !(holds("what's on your mind") != null) },
        "found" to { count("all", "posts", "people", "reels", "pages", "groups", "events", "photos", "marketplace") >= 3 && !has("about", "intro", "edit profile", "add friend") || was == "typing" && has("add friend", "see all") },
        "mine" to { has("edit profile", "add to story", "manage posts") },
        "person" to { has("add friend", "cancel request", "requested", "message") && (has("about", "posts", "intro", "friends", "photos", "following", "follow")) || begins("write something to") != null },
        "feed" to { holds("what's on your mind") != null || count("like", "comment", "share") >= 2 }),
    "Gmail" to listOf(
        "where" to { title("move to", "move to:") || has("move to", "move to:", "change labels") && count("primary", "inbox", "social", "promotions", "updates") >= 2 },
        "dots" to { count("move to", "move to inbox", "snooze", "mark as important", "mark as not important", "change labels", "mute", "report spam", "print", "star") >= 3 },
        "add" to { (writing || was == "add") && has("photos", "attach file") && count("camera", "files", "drive", "insert from drive", "photos", "attach file") >= 2 && !has("albums", "collections") },
        "photos" to { (writing || was in listOf("add", "photos")) && (has("albums", "collections", "recent", "select up to", "browse") || begins("this app can only", "select photos") != null) },
        "write" to { !(has("attachment") && has("date", "is unread", "from")) && (title("compose") || has("subject", "compose email") || begins("from ") != null && begins("to") != null || l.lines.any { it.t == "from" } || writing && keys > 0) },
        "list" to { count("starred", "snoozed", "important", "sent", "scheduled", "outbox", "drafts", "all mail", "spam", "trash", "bin", "all inboxes", "promotions", "social", "updates") >= 5 && !(holds("search in mail", "search in emails") != null) },
        "trash" to { title("trash", "bin") || has("empty trash now", "empty bin now", "empty trash", "empty bin") },
        "letter" to { has("reply", "forward", "reply all") && keys == 0 || begins("to me") != null },
        "typing" to { keys > 0 && was in listOf("inbox", "typing", "typed", "found") },
        "inbox" to { (holds("search in mail", "search in emails") != null) },
        "found" to { was in listOf("typing", "typed", "found") && keys == 0 }))

private fun video(vararg on: String) = Leg("main", "again", "found", *on) { example() }
/** Buttons on the video hide after a few seconds. Then the step before comes back by itself. */
private val touch = Leg("watch") { middle }

private val mind = Leg("feed") { on(holds("what's on your mind")) }
private val post = Leg("post") { on(l.title(listOf("post", "share", "next"))?.second ?: find("post", "share now", "next")) }
private val glass = Leg("feed", "asked", "mine") { glass }
private val person = Leg("found") { example(.17f) }
private val me = Leg("feed", "asked") { holds("what's on your mind")?.let { at(dp(30), it.box.centerY()) } }
private val mails = Leg("inbox", "found") { example(.18f) }
private val address = Leg("to") { on(l.lines.firstOrNull { it.t == "to" || it.t.startsWith("to ") }) }
private val send = Leg("ready") { bar(2) }

/** For every guide: the pages of its steps, after "Tap the app on your Home Screen", and how it ends. */
private val WAYS: Map<String, Way> = mapOf(
    "yt-find" to Way({ at == 3 && page in listOf("watch", "tools", "paused", "ad", "wide") }, Leg("main", "again") { bar(1, 24) }, Leg("typing") { on(holds("search youtube")) }, Leg("results", "typed") { if (keys > 0) null else example() }),
    "yt-play" to Way({ at == 4 && page in listOf("tools", "watch", "ad") }, video(), touch, Leg("tools") { middle }, Leg("paused") { middle }),
    "yt-full" to Way({ page == "wide" }, video(), touch, Leg("tools", "paused") { clock?.let { at(l.w - dp(29), it.box.centerY() + dp(4)) } }),
    "yt-cc" to Way({ l.lines.any { it.t.contains("captions on") || it.t.contains("captions are on") || it.t.contains("subtitles") || it.t.contains("captions turned on") || it.t == "english" || it.t.startsWith("english ") || it.t.startsWith("captions off") } }, video(), touch, Leg("tools", "paused") { at(l.w - dp(72), top + dp(26)) }),
    "yt-loud" to Way({ false }, video(), Leg("watch", "tools", "paused", "ad", "wide")),
    "yt-back" to Way({ at == 2 && l.lines.any { it.t.matches(Regex("-? ?10 ?(s|seconds|sec)?")) || it.t.contains("10 seconds") } }, video(), Leg("watch", "tools", "paused", "ad") { at(l.w / 5, middle.centerY().toInt(), 30) }),
    "yt-slow" to Way({ (speed ?: 1f) <= .8f }, video(), touch, Leg("tools", "paused") { at(l.w - dp(24), top + dp(26)) }, Leg("gear") { on("playback speed*") }, Leg("speed") { l.lines.firstOrNull { Regex("^\\d[. ]\\d\\d ?x$").matches(it.raw.trim().lowercase()) }?.let { at(dp(33), it.box.centerY() + dp(29)) } }),
    "yt-skip" to Way({ held && page in listOf("watch", "tools", "wide") }, video(), Leg("ad", "watch", "tools", "paused", "wide") { skip }),
    "yt-sub" to Way({ at == 2 && has("subscribed") }, video(), Leg("watch", "tools", "paused") { on("subscribe") }),
    "yt-again" to Way({ at == 2 && page in listOf("watch", "tools", "paused", "ad", "wide") }, Leg("main") { on(l.lines.lastOrNull { it.t == "you" && it.box.top > l.h * .8f }) }, Leg("again") { find("history")?.let { h -> on(l.lines.firstOrNull { it.box.top > h.box.bottom + dp(40) && it.t.length > 3 && it.box.left < l.w / 2 }) } }),
    "yt-share" to Way({ at == 3 && was == "share" && page != "share" && page != "watch" && page != "tools" }, video(),
        Leg("watch", "tools", "paused") { on("share") ?: find("download")?.let { at(it.box.left - dp(60), it.box.centerY()) } ?: find("subscribe", "subscribed")?.let { s -> l.lines.firstOrNull { it.box.left > s.box.right && kotlin.math.abs(it.box.centerY() - s.box.centerY()) < dp(10) && it.t.matches(Regex("[0-9 ]+[km]?")) }?.let { at(it.box.right + dp(70), it.box.centerY()) }
            // Only pictures in the row: thumbs up, thumbs down, share, download, three dots
            ?: s.box.centerY().let { y -> l.icons(s.box.right + dp(24), y - dp(11), y + dp(11), dp(9)).filter { it.width() in dp(3)..dp(34) }.let { if (it.size in 4..5) at(it[2].centerX(), y) else at(l.w - dp(103), y) } } } },
        Leg("share") { find("messenger", "whatsapp", "viber", "messages")?.let { at(it.box.centerX(), it.box.top - dp(26), 30) } }),

    "fb-photo" to Way({ at == 4 && page == "feed" && was == "post" }, mind, Leg("post") { on("photo/video", "photo", "photos/videos") }, Leg("photos") { on(l.title(listOf("done", "next"))?.second) }, post),
    "fb-post" to Way({ at == 3 && page == "feed" && was == "post" }, mind, Leg("empty") { on(holds("what's on your mind")) }, Leg("post") { post.aim!!(this) }),
    "fb-like" to Way({ held && at == 1 && liked() }, Leg("feed", "mine", "person") { find("like", "liked")?.let { at(it.box.left - dp(16), it.box.centerY()) } }),
    "fb-comment" to Way({ at == 3 && page == "comment" }, Leg("feed", "mine", "person") { on("comment") }, Leg("comment") { on(begins("write a comment", "comment as", "write a public comment", "add a comment")) }, Leg("typed")),
    "fb-share" to Way({ at == 2 && was == "now" && page != "now" }, Leg("feed", "mine", "person") { on("share") }, Leg("now") { on("share now", "post") }),
    "fb-birthday" to Way({ at == 6 && page in listOf("person", "feed") && was == "post" }, glass, Leg("typing"), person, Leg("person") { on(begins("write something", "write on")) }, Leg("empty") { on(begins("write something", "what's on your mind")) }, Leg("post") { post.aim!!(this) }),
    "fb-add" to Way({ at == 4 && has("cancel request", "requested", "request sent") }, glass, Leg("typing"), person, Leg("person") { on("add friend") }),
    "fb-accept" to Way({ at == 2 && has("request accepted", "you are now friends", "you're now friends") || at == 2 && held && page == "asked" && !has("confirm") }, Leg("feed", "mine") { on(l.lines.firstOrNull { it.t == "friends" && (it.box.top > l.h * .85f || it.box.bottom < l.h * .16f) }) }, Leg("asked") { on("confirm") }),
    "fb-profile" to Way({ at == 5 && was == "crop" && page in listOf("mine", "feed") }, me, Leg("mine") { mineTop() }, Leg("choose") { on("select profile picture", "choose profile picture", "upload photo") }, Leg("photos"), Leg("crop") { on("save", "done") }),
    "fb-delete" to Way({ at == 4 && was == "sure" && page != "sure" }, me, Leg("mine") { dots() }, Leg("dots") { on("move to trash", "move to recycle bin", "move to bin", "delete post") }, Leg("sure") { on(find("move", "delete")) }),

    "gm-read" to Way({ at == 2 && was == "letter" && page in listOf("inbox", "found") }, mails, Leg("letter") { back }),
    "gm-reply" to Way({ at == 4 && was in listOf("write", "ready", "body", "to") && page in listOf("letter", "inbox", "found") }, mails, Leg("letter") { on("reply") }, Leg("body") { on("compose email") }, send),
    "gm-write" to Way({ at == 5 && page == "inbox" }, Leg("inbox") { on("compose") }, address, Leg("about") { on("subject") }, Leg("body") { on("compose email") }, send),
    "gm-photo" to Way({ at == 6 && page == "inbox" }, Leg("inbox") { on("compose") }, address, Leg("about", "body", "ready") { bar(3) }, Leg("add") { on("photos", "attach file") }, Leg("photos") { on(l.title(listOf("add", "done"))?.second ?: begins("add (", "add 1")) }, Leg("photo") { bar(2) }),
    "gm-open" to Way({ at == 2 && held && was != "letter" && page == "" || at == 2 && held && page == "" }, mails, Leg("letter") { on(file) }),
    "gm-save" to Way({ at == 2 && (has("download complete", "downloaded", "open downloads", "saved") || begins("downloading", "download started", "saved to") != null) }, mails, Leg("letter") { file?.let { f -> val y = f.box.centerY(); l.icons(f.box.right + dp(8), y - dp(9), y + dp(9), dp(8)).filter { it.width() in dp(3)..dp(40) }.take(2).minByOrNull { it.width() }?.let { at(it.centerX(), y) } ?: at(l.w - dp(80), y) } }),
    "gm-find" to Way({ at == 3 && page == "letter" }, Leg("inbox") { on(holds("search in mail", "search in emails")) }, Leg("typing") { on(holds("search in mail", "search in emails")) }, Leg("typed", "found") { if (keys > 0) null else example(.2f) }),
    "gm-forward" to Way({ at == 4 && was in listOf("write", "ready", "body", "about") && page in listOf("letter", "inbox", "found") }, mails, Leg("letter") { on("forward") }, address, Leg("about", "body", "ready") { bar(2) }),
    "gm-delete" to Way({ at == 2 && was == "letter" && page in listOf("inbox", "found") }, mails, Leg("letter") { bar(3) }),
    "gm-undo" to Way({ at == 6 && was == "where" && page != "where" || at >= 5 && l.lines.any { it.t.contains("moved to") } }, Leg("inbox") { back }, Leg("list") { on(l.row(listOf("trash", "bin"))?.second) }, Leg("trash") { example(.2f) }, Leg("letter") { bar(1) }, Leg("dots") { on("move to inbox", "move to") }, Leg("where") { on("primary", "inbox") }),
)

/** Page names a guide can ask for that depend on what was typed so far. */
private fun See.detail(p: String, id: String): String = when {
    p == "write" -> { // Gmail's page to write on: which box is still empty?
        val to = l.lines.firstOrNull { it.t == "to" || it.t.startsWith("to ") }
        val empty = to != null && to.t == "to" && l.lines.none { it !== to && it.box.left > to.box.right && kotlin.math.abs(it.box.centerY() - to.box.centerY()) < dp(12) }
        when { id == "gm-photo" && was in listOf("photos", "photo") || id == "gm-photo" && at == 6 -> "photo"
            empty && id != "gm-reply" || keys > 0 && was == "to" && !has("compose email") && !has("subject") && id != "gm-reply" -> "to"
            has("subject") && has("compose email") -> "about"
            has("compose email") -> "body"
            else -> "ready" } }
    p == "post" && begins("what's on your mind", "write something") != null && (id == "fb-post" || id == "fb-birthday") -> "empty"
    p == "comment" && id == "fb-comment" && begins("write a comment", "comment as", "write a public comment", "add a comment") == null -> "typed"
    p == "typing" && id == "yt-find" && !(holds("search youtube") != null) -> "typed"
    p == "typing" && id == "gm-find" && !(holds("search in mail", "search in emails") != null) -> "typed"
    p in listOf("main", "again") && id == "yt-find" && at == 3 -> "results"
    else -> p
}
/** The word Like turns blue once the post is liked. */
private fun See.liked(): Boolean { val x = find("like", "liked") ?: return false; var blue = 0; var n = 0
    for (y in x.box.top until x.box.bottom step 2) for (i in x.box.left until x.box.right step 2) { val c = l.color(i, y); val r = c shr 16 and 255; val b = c and 255; if (b > 150 && b - r > 90) blue++; n++ }
    return n > 0 && blue > n / 14 }
/** The big round picture above the name on someone's own page. The name is the tallest line above the buttons. */
private fun See.mineTop(): RectF? = find("edit profile", "add to story", "+ add to story")?.let { e -> l.lines.filter { it.box.bottom < e.box.top - dp(6) && it.box.top > top + dp(120) }.maxByOrNull { it.box.height() }?.let { at(dp(76), it.box.top - dp(62), 34) } }
private val AGO = Regex("(\\d+ ?(m|h|d|w|y|min|mins|hrs?|hours?|days?)|just now|yesterday|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \\d+)\\b.*")
/** The three dots beside the name on the first post: the name is the line above "2h". */
internal fun See.dots(): RectF? { val e = find("edit profile", "add to story", "+ add to story")?.box?.bottom ?: top; val t = l.lines.firstOrNull { it.box.top > e && it.t.matches(AGO) } ?: return null
    val n = (l.lines.lastOrNull { it.box.bottom < t.box.top + dp(6) && t.box.top - it.box.bottom < dp(16) } ?: t).box; val y = n.centerY()
    // Measure them in the picture. On other people's posts a cross may stand to the right of the dots.
    val from = maxOf(l.w - dp(110), n.right + dp(10), t.box.right + dp(10)); if (from > l.w - dp(40)) return at(l.w - dp(24), y)
    val all = l.icons(from, y - dp(14), y + dp(22), dp(8)).filter { it.width() in dp(2)..dp(32) }; val i = (if (all.size >= 2) all[all.size - 2] else all.lastOrNull()) ?: return at(l.w - dp(24), y)
    val bg = l.color(from, i.top); val rows = (i.top..i.bottom step 2).filter { r -> (i.left..i.right step 2).any { c -> val p = l.color(c, r); listOf(16, 8, 0).sumOf { k -> kotlin.math.abs((p shr k and 255) - (bg shr k and 255)) } > 90 } }
    return at(i.centerX(), if (rows.isEmpty()) y else (rows.first() + rows.last()) / 2) }

/** Follows a guide in YouTube, Facebook or Gmail. Like the others it asks at every look: which step belongs to this page? */
class AppFlow(private val g: Guide, dp: (Int) -> Int) : Flow(dp) {
    companion object { fun knows(g: Guide) = g.id in WAYS }
    private val app = g.place.name; private val way = WAYS.getValue(g.id)
    private val steps = listOf(Step(Kind.TAP, "Tap <b>$app</b> on your Home Screen.", pic = 0)) + g.steps
    override val size = steps.size
    private var last = ""; private var held = false; private var stay = 0; private var blind = 0; private var aside = false
    /** Windows that slide up from the bottom. The card moves out of their way before they open. */
    private val slides = when (app) { "YouTube" -> listOf("share", "speed", "gear"); "Facebook" -> listOf("now", "choose", "dots"); else -> listOf("where") }
    private fun up(k: Int): Int { fun s(i: Int) = i in 1 until size && way.legs[i - 1].on.any { it in slides }
        return if (!s(k) && !(s(k + 1) && app != "Gmail") && !(s(k + 2) && app == "YouTube")) 0 else if (app == "YouTube") 2 else 1 }
    init { check(way.legs.size == g.steps.size) { "${g.id}: ${way.legs.size} pages for ${g.steps.size} steps" } }

    /** Said at the last step in place of its words. */
    var note: String? = null
    /** Things YouTube does without a word that can be read: two quick taps go back 10 seconds, a tap on CC turns the words on. */
    private var tap = 0L; private var did = false; private var saving = false; private var fileY = 0
    override fun tapped() { val t = android.os.SystemClock.uptimeMillis(); if (at == size - 1 && (g.id == "yt-back" && t - tap in 40..900 || g.id == "yt-cc" && held)) did = true; saving = at == size - 1 && g.id == "gm-save" && held; tap = t }
    override fun first() = aim(0)
    private fun aim(k: Int, box: RectF? = null, more: String? = null, swipe: Int = 0): Aim { if (k != at) held = false; if (box != null) held = true; at = k
        return Aim(k, note?.takeIf { k == size - 1 } ?: steps[k].say, more ?: (if (note != null && k == size - 1) "Still no sound? Earphones or Bluetooth may be on." else steps[k].hint), steps[k].pic, box, if (box == null && swipe == 0) steps[k].spot?.takeIf { it != Spot.LIST && it != Spot.VIDEO } else null, swipe = swipe, up = if (at == 0) 0 else if (up(k) > 0) up(k) else if (aside) 1 else 0) }

    override fun see(l: Look, keys: Int): Aim? {
        val s = See(l, keys, at, top, dp, last, held)
        val name = app.lowercase(); val home = l.row(listOf(name))?.second
        var p = PAGES.getValue(app).firstOrNull { it.second(s) }?.first.orEmpty()
        // The name of the app under its picture is the Home Screen, unless this is a page of the app that says its own name.
        if (home != null && (p == "" || p == "main" && !l.has("shorts", "subscriptions") || p == "typing" && keys == 0)) { miss = 0; last = ""; return aim(0, icon(l, home), more = "") }
        p = s.detail(p, g.id); s.page = p
        if (at > 0 && (did || way.end(s))) return finish()
        // The down arrow was tapped. The email is still there and did not move, so it was not a swipe and no file was opened.
        if (g.id == "gm-save") { val y = s.file?.box?.centerY(); if (saving && p != "" && (p != "letter" || y == null || kotlin.math.abs(y - fileY) > dp(12))) saving = false
            if (saving && p == "letter" && android.os.SystemClock.uptimeMillis() - tap > 900) return finish(); if (y != null && !saving) fileY = y }
        if (p == "") { miss++; if (at == 0) return if (miss >= 2) aim(0, more = "Swipe up to see all your apps. Then look for $app.", swipe = 1) else null
            if (miss == 3) { aside = !aside; return aim(at) } // the words that tell which page this is may be under the card
            return if (miss < 6) null else aim(at, more = "Can't see it? Go back, or open $app again.").also { last = "" } }
        lost = false; miss = 0; stay = if (p == last) stay + 1 else 0; last = p
        fun fits(k: Int) = k in 1 until size && p in way.legs[k - 1].on
        val k = if (fits(at)) at else (at + 1 until size).firstOrNull { fits(it) } ?: (at - 1 downTo 1).firstOrNull { fits(it) }
        // An ad before the video. The step waits until it is over.
        if (p == "ad" && k == null) { val skip = s.skip; lost = skip == null
            return Aim(at.coerceAtLeast(1), if (skip != null) "This is an ad. Tap <b>Skip</b>." else "This is an <b>ad</b>. Wait a few seconds.", if (skip != null) "Then your video starts." else "Tap Skip when you see it.", box = skip, up = 2) }
        // A page of this app that has nothing to do with the guide
        if (k == null) return if (stay < 2) null else Aim(at, "This is a different page. <b>Go back</b>.", "Then I will show you the next step.")
        val find = way.legs[k - 1].aim; val box = find?.invoke(s); lost = find != null && box == null
        // Nothing found on the right page: maybe ShowMe's own card is on top of it, so the card goes to the other side.
        if (k != at) { blind = 0; aside = false }; if (find != null && box == null) { if (++blind == 3) aside = !aside } else blind = 0
        val none = box == null && l.has("try searching to get started") && p == "main" && g.id != "yt-find"
        return aim(k, box, if (none) "No videos here yet? Tap the magnifying glass at the top right and look for one." else null)
    }
}
