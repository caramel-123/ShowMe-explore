package com.showme.phone

import android.graphics.RectF

/** What to show now. `box`: exactly where to tap, in screen pixels. `spot`: about where, when there are no words to find. */
/** `swipe`: the thing is not on the screen yet, and a moving arrow shows which way to swipe. 1 = up. */
/** `up`: where the card goes when something slides up from the bottom. 0 = the bottom, as always. 1 = the top. 2 = under the video. */
data class Aim(val step: Int, val say: String, val more: String = "", val pic: Int = 0, val box: RectF? = null, val spot: Spot? = null, val done: Boolean = false, val swipe: Int = 0, val up: Int = 0)

/**
 * Follows a guide by looking at the page, not by counting taps. Every look answers again: which step belongs to this page?
 * So going back shows the earlier step, and skipping ahead shows the later one.
 */
abstract class Flow(val dp: (Int) -> Int) {
    abstract val size: Int
    var at = 0; protected set
    protected var miss = 0
    /** Height of the phone's own bar at the top, in pixels. */
    /** The page is right, but the thing to tap was not found on it. */
    var lost = false
    var top = 0
    /** The names of the apps on this phone, to know a Home Screen. */
    var names: Set<String> = emptySet()
    abstract fun first(): Aim
    /** Nothing: the page is not clear yet, keep what is shown. */
    abstract fun see(l: Look, keys: Int): Aim?
    open fun tapped() {}
    protected fun finish() = Aim(size, "", done = true).also { at = size }
    /** The round picture above an app's name on the Home Screen. */
    protected fun icon(l: Line) = RectF(l.box.exactCenterX() - dp(34), (l.box.top - dp(74)).toFloat(), l.box.exactCenterX() + dp(34), (l.box.top - dp(6)).toFloat())
    /** The icon itself, measured in the picture, so the dot sits right in its middle. */
    protected fun icon(look: Look, l: Line): RectF { val x = l.box.centerX(); val c = look.column(x, l.box.top - dp(2), l.box.top - dp(96))
        return if (c != null && c.second - c.first in dp(28)..dp(84)) RectF(x - dp(30).toFloat(), c.first.toFloat(), x + dp(30).toFloat(), c.second.toFloat()) else icon(l) }

    companion object {
        /** `low`: the height of the phone's own bar at the bottom. */
        fun of(g: Guide, dp: (Int) -> Int, low: Int): Flow = if (g.loose) WordFlow(g, dp, low) else ROUTES[g.id]?.let { SettingsFlow(it, dp) } ?: if (AppFlow.knows(g)) AppFlow(g, dp) else ChatFlow(g, dp)
    }
}

/* ---------- Settings ---------- */

/** One tap on the way. `names`: what the row may be called on different phones, the deepest page first. %s becomes the name that is really on the screen. Without names any page after the last one fits. */
class Stop(val say: String, val names: List<String> = emptyList(), val more: String = "", val pic: Int = 0) {
    fun words(found: String?) = say.replace("%s", found ?: names.lastOrNull().orEmpty().removeSuffix("*").replaceFirstChar { it.uppercase() })
}
private val open = Stop("Tap <b>Settings</b> on your Home Screen.", listOf("settings"), pic = R.drawable.ic_gear)
private fun go(vararg n: String) = Stop("Tap <b>%s</b>.", n.toList())
private val display = go("display and brightness", "display and touch", "display")
private val ROUTES = mapOf(
    "bright" to listOf(open, display, Stop("Tap <b>%s</b>. Then drag the slider to the <b>right</b>.", listOf("brightness level", "brightness")), Stop("Drag the slider to the <b>right</b> to make it brighter.", pic = R.drawable.ic_sun)),
    "text" to listOf(open, display, go("display size and text", "font size and style", "font size", "text size"), Stop("Drag the slider to the <b>right</b> until the letters are easy to read.", pic = R.drawable.ic_text)),
    "volume" to listOf(open, go("sound and vibration", "sounds and vibration", "sound and haptics", "sound"), Stop("Drag the <b>%s</b> slider to the right.", listOf("ring and notification volume", "ring volume", "ringtone volume", "ringtone"), "It makes calls ring louder.", R.drawable.ic_say)),
    "dark" to listOf(open, display, go("dark theme", "dark mode")),
    "wall" to listOf(open, go("wallpaper and style", "wallpaper and personalization", "wallpaper"), Stop("Choose a <b>picture</b>. To use your own, tap Gallery or Photos.", pic = R.drawable.ic_pic), go("set wallpaper", "set as wallpaper", "apply")),
    "wifi" to listOf(open, go("internet", "wi-fi", "wifi", "wlan", "network and internet", "connections"), Stop("Tap the name of <b>your Wi-Fi</b>.", pic = R.drawable.ic_wifi), Stop("Type the Wi-Fi password, then tap <b>%s</b>.", listOf("join", "connect"), "It is often on a sticker on the box.", R.drawable.ic_wifi)),
    "bt" to listOf(open, go("pair new device", "bluetooth", "connected devices", "connections"), Stop("Tap the name of your <b>earphones</b> or <b>speaker</b>.", more = "Turn them on first, or they will not be in the list.", pic = R.drawable.ic_bt), go("pair", "ok")),
    "battery" to listOf(open, go("battery and device care", "battery and performance", "battery"), Stop("Turn on <b>%s</b>.", listOf("use battery saver", "power saving mode", "power saving", "battery saver"), pic = R.drawable.ic_battery)),
    "notif" to listOf(open, go("app notifications", "notifications and control center", "notifications and status bar", "notifications"), Stop("Tap the <b>app</b> that bothers you.", pic = R.drawable.ic_bell), Stop("Turn off <b>%s</b>.", listOf("all notifications*", "show notifications", "allow notifications"))),
    "storage" to listOf(open, go("storage", "battery and device care", "about phone"), go("free up space", "clean up", "cleaner"), Stop("Choose only things you <b>don't need</b>.", more = "Ask someone first if you are not sure.", pic = R.drawable.ic_box)),
    "update" to listOf(open, go("software updates", "software update", "system updates", "system update", "miui version", "system", "about phone"), Stop("Tap <b>%s</b>.", listOf("install now", "download and install", "download update", "check for update", "check for updates"), "Plug in the charger first and stay on Wi-Fi.", R.drawable.ic_down)),
    "lock" to listOf(open, go("set screen lock", "screen lock type", "screen lock", "device unlock", "fingerprints face data and screen lock", "passwords and security", "password and security", "security and privacy", "security", "lock screen"), go("pin code", "pin"), Stop("Type a PIN you will <b>remember</b>. Type it again when it asks.", pic = R.drawable.ic_lock)),
    "lang" to listOf(open, go("system languages", "languages and input", "languages", "language", "general management", "additional settings", "system"), Stop("Tap <b>%s</b>, or tap your language if you see it.", listOf("add a language", "add language"), pic = R.drawable.ic_globe), Stop("Tap the <b>language</b> you want.", pic = R.drawable.ic_globe)),
    "time" to listOf(open, go("date and time", "general management", "additional settings", "system"), Stop("Turn on <b>%s</b>.", listOf("automatic date and time", "use network-provided time", "set time automatically"), pic = R.drawable.ic_clock)),
)

/** Rows of the first page of Settings on different phones. Three of them together are enough to know it, also when its title scrolled away. */
private val MAIN = listOf("network and internet", "connected devices", "connections", "apps", "notifications", "battery", "storage", "sound and vibration", "sounds and vibration", "display", "display and touch", "wallpaper and style", "security and privacy", "location", "system", "about phone", "wi-fi", "bluetooth", "sim cards and mobile networks", "connection and sharing", "home screen", "additional settings", "passwords and security", "lock screen", "general management", "accessibility")

class SettingsFlow(private val stops: List<Stop>, dp: (Int) -> Int) : Flow(dp) {
    override val size = stops.size
    private var held = false // the thing of this step was on the screen
    /** The floating card is in plain sight, on a phone that hides it in Settings. Then a page that fits nothing is not Settings. */
    var away = false
    /** The card is hidden, so this surely is Settings. Then a page that fits nothing is a wrong turn inside it. */
    var deep = false
    override fun first() = aim(0, null)
    private fun aim(k: Int, l: Line?, more: String = stops[k].more, box: RectF? = null, swipe: Int = 0): Aim { if (k != at) held = false; if (l != null) held = true; at = k; return Aim(k, stops[k].words(l?.let { x -> name(x, stops[k].names) }), more, stops[k].pic, box, swipe = swipe) }
    /** The name as the phone writes it. When a letter was misread, the name ShowMe knows. */
    private fun name(l: Line, names: List<String>) = if (names.any { Line.tidy(it) == l.t }) l.raw.trim() else names.firstOrNull { it.length == l.t.length }?.replaceFirstChar { it.uppercase() }?.replace(" and ", " & ") ?: l.raw.trim()
    private fun wide(l: Look, x: Line) = RectF(dp(5).toFloat(), (x.box.top - dp(15)).toFloat(), (l.w - dp(5)).toFloat(), (x.box.bottom + dp(17)).toFloat())

    override fun see(l: Look, keys: Int): Aim? {
        val gear = l.row(stops[0].names)?.second; val inside = l.title(stops[0].names) != null || gear == null && MAIN.count { l.row(listOf(it)) != null } >= 3
        // Some pages show a little Home Screen as an example. A page with the name of a later step is not the Home Screen.
        val page = l.title(MAIN) != null // some page of Settings, which can have a heading that says "Settings"
        if (gear != null && !inside && !page && stops.drop(1).none { it.names.isNotEmpty() && l.title(it.names) != null }) { miss = 0; return aim(0, gear, box = icon(l, gear)) }
        for (k in stops.indices.reversed()) {
            if (k == 0 || k > at + 2 || at == 0 && k > 1 && !inside && l.title(stops[1].names) == null || stops[k].names.isEmpty()) continue
            val r = l.row(stops[k].names); val t = l.title(stops[k].names)
            if (r != null && (t == null || r.first < t.first)) { miss = 0; return aim(k, r.second, box = wide(l, r.second)) }
            if (t != null) { miss = 0; if (k == size - 1) return if (held) null else aim(k, null); return next(k + 1) }
        }
        if (inside) { miss = 0; return next(1) }
        miss++
        // Some last steps happen in another app, such as Files for freeing up space.
        val loose = !page && at > 0 && (stops[at].names.isEmpty() || held && at + 1 < size && stops[at + 1].names.isEmpty())
        if (away && !page && !loose && miss >= 2) return outside(l)
        // The last switch was there and the person left its page: that was it.
        if (at == size - 1 && held && stops[at].names.isNotEmpty() && miss >= 2) return finish()
        if (at > 0 && held && miss >= 2 && at + 1 < size && stops[at + 1].names.isEmpty()) return aim(at + 1, null)
        if (at == 0 && miss >= 2) return aim(0, null, "Swipe up to see all your apps. Then look for Settings.", swipe = 1)
        if (miss < 3) return null
        if ((deep || page) && !loose) return Aim(at, "This is a different page. Tap the <b>arrow</b> at the top left.", "Then I will show you the next step.", 0, RectF(dp(6).toFloat(), l.h * .0875f - dp(22), dp(50).toFloat(), l.h * .0875f + dp(22)))
        if (miss < 4) return null
        return aim(at, null, "Swipe up to see more. Or go back one page.", swipe = 1)
    }
    /** Not in Settings: the way starts at the Home Screen again. */
    private fun outside(l: Look): Aim { miss = 0; val gear = l.row(stops[0].names)?.second; return if (gear != null) aim(0, gear, box = icon(l, gear)) else aim(0, null, "Swipe up to see all your apps. Then look for Settings.", swipe = 1) }
    private fun next(k: Int) = if (stops[k].names.isEmpty()) aim(k, null) else aim(k, null, "Swipe up on the list to see more.", swipe = 1)
}

/* ---------- Messenger ---------- */

private enum class Page { HOME, CHATS, CHAT, GALLERY, DETAILS, NEW, PICK, SEARCH, MEDIA, CALL, MENU, PHOTO, CAMERA, TALK }

class ChatFlow(private val g: Guide, dp: (Int) -> Int) : Flow(dp) {
    private val app = g.place.name
    private val opens = g.id != "answer-call"
    private val steps = (if (opens) listOf(Step(Kind.TAP, "Tap <b>$app</b> on your Home Screen.", listOf(app.lowercase()), pic = R.drawable.ic_chat)) else emptyList()) + g.steps
    override val size = steps.size
    private var last: Page? = null; private var header = ""
    private var typed = ""; private var picks = 0; private var pickedAt = 0L; private var held = false; private var stay = 0
    /** How low the message box is while the smileys are open. */
    private var writes = 0

    override fun first() = aim(0)
    override fun tapped() { if (last == Page.PICK) { picks++; pickedAt = android.os.SystemClock.uptimeMillis() } }
    /** Menus that slide up from the bottom, where the card would hide them. */
    private val up = if (g.id == "mute-chat") 1..4 else if (g.id == "save-photo" || g.id == "smiley") 3..4 else 9..9
    private fun aim(k: Int, box: RectF? = null, more: String = "", swipe: Int = 0): Aim { at = k; return Aim(k, steps[k].say, more, steps[k].pic, box, if (box == null) steps[k].spot else null, swipe = swipe, up = if (k in up) 1 else 0) }

    private fun hint(l: Look) = l.any("message", "aa", "message...", "type a message", "write a message")
    private fun page(l: Look, keys: Int): Page? {
        val top = l.lines.filter { l.isTitle(it) }.map { it.t }; fun t(vararg n: String) = n.any { it in top }
        val box = hint(l)
        when (g.id) {
            "react", "unsend", "mute-chat" -> if (g.id != "mute-chat" && l.lines.count { it.t in listOf("reply", "copy", "forward", "delete", "unsend", "remove", "more", "pin", "edit", "bump", "translate") } >= 2 || l.has("delete for everyone", "unsend for everyone", "delete for you", "unsend for you") ||
                g.id == "mute-chat" && last in listOf(Page.CHATS, Page.MENU) && (l.has("mute", "mute notifications") || l.lines.any { it.t.contains("until i") || it.t.contains("for 1 hour") || it.t.contains("15 minutes") })) return Page.MENU
            "voice-message" -> if (box == null && at >= 2 && last in listOf(Page.CHAT, Page.TALK) && l.lines.any { it.box.top > l.h * .6f && it.t.matches(Regex("\\d+:\\d\\d")) }) return Page.TALK
            // With a face in the message box its word Message is gone.
            "smiley" -> if (box == null && at >= 3 && last == Page.GALLERY && header in top) return Page.GALLERY
            // The camera and a big photo have no words of their own that are always there. They come right after the chat, and its message box is gone.
            "take-photo" -> if (box == null && at >= 2 && (last == Page.CAMERA || last == Page.CHAT && miss >= 2 || l.has("send"))) return Page.CAMERA
            "save-photo" -> if (box == null && at >= 2 && (last == Page.PHOTO || last == Page.CHAT && (miss >= 2 || l.has("save")))) return Page.PHOTO
        }
        return when {
            t("new message") && l.has("to:", "to", "group chat", "create group chat", "create a group chat", "suggested") -> Page.NEW
            t("new group", "create group", "new group chat", "add people", "add members", "add participants", "add to group", "choose people") -> Page.PICK
            t("media", "media files and links", "shared media", "photos and videos") -> Page.MEDIA
            t("gallery", "recents", "recent", "photos", "camera roll", "all photos") || t("photo 1", "photo 2", "photo 3", "photo 4") -> Page.GALLERY
            box != null && box.box.top > l.h * .4 -> if (keys == 0 && box.box.bottom < l.h * .8 && last == Page.CHAT || keys == 0 && box.box.bottom < l.h * .8 && last == Page.GALLERY) Page.GALLERY else Page.CHAT
            listOf("theme", "nicknames", "customization", "more actions", "privacy and support", "chat members", "view media files and links", "media files and links", "quick reaction", "mute", "profile").count { l.has(it) } >= 2 || last in listOf(Page.CHAT, Page.DETAILS, Page.MEDIA, Page.PICK) && l.has("view media files and links", "media files and links") -> Page.DETAILS
            (keys > 0 || t("search", "ask meta ai or search")) && (last == Page.CHATS || last == Page.SEARCH) -> Page.SEARCH
            t("messenger", "chats") || l.any("ask meta ai or search")?.let { keys == 0 } == true -> Page.CHATS
            keys > 0 && last == Page.CHAT && header.isNotEmpty() && header in top -> Page.CHAT
            l.has("ringing", "calling", "contacting", "requesting", "connecting", "ringing...", "end call") || top.any { it.startsWith("calling ") } -> Page.CALL
            l.row(listOf("messenger")) != null -> Page.HOME
            // A picture and a name beside the back arrow: a chat, also when its message box is not in sight
            last in listOf(Page.CHATS, Page.SEARCH, Page.CHAT) && keys == 0 && l.lines.any { l.isTitle(it) && it.box.left in dp(84)..dp(150) && it.box.top > l.h * .05f && it.t.length > 1 } -> Page.CHAT
            last == Page.SEARCH && top.any { it.length > 1 && !it.contains(":") } -> Page.SEARCH // a name was typed and the keyboard is closed
            else -> null
        }
    }

    override fun see(l: Look, keys: Int): Aim? {
        if (!opens) { val r = l.any("accept", "answer"); if (r != null) { held = true; miss = 0; return aim(0, tight(l, r)) }; return if (held && ++miss >= 2) finish() else null }
        var p = page(l, keys)
        // A call has no words of its own. After the chat, an unknown page that stays is the call.
        if (p == null) { miss++; if ((g.id == "video-call" || g.id == "voice-call") && (last == Page.CHAT && at == 2 && miss >= 3 || last == Page.CALL)) p = Page.CALL } else miss = 0
        if (p == Page.CHAT && last != Page.CHAT) header = l.lines.firstOrNull { l.isTitle(it) && it.box.left > dp(40) && it.t.length > 1 }?.t.orEmpty()
        // A person and then Done were tapped so fast that the last step never came up
        if (g.id == "add-to-group" && last == Page.PICK && picks >= 2 && at >= 4 && (p == Page.DETAILS || p == Page.CHAT)) return finish()
        if (p != Page.PICK) picks = 0
        val was = last; if (p != null) { stay = if (p == last) stay + 1 else 0; last = p }

        if (g.id == "smiley" && p == Page.GALLERY) hint(l)?.let { writes = it.box.centerY() }
        // What is in the box just above the keyboard
        val bar = if (p == Page.CHAT && keys > 0 && hint(l) == null) l.lines.lastOrNull { it.box.bottom <= l.h - keys && it.box.top > l.h - keys - dp(76) } else null
        val before = typed; if (p == Page.CHAT) typed = bar?.t.orEmpty()
        val answering = l.lines.any { it.t.startsWith("replying to") || it.t.startsWith("reply to") }
        val replyWord = l.row(listOf("reply"))?.second
        val send = l.any("send")

        // The end of the guide
        fun sent() = at == size - 1 && p == Page.CHAT && before.isNotEmpty() && typed.isEmpty() && (hint(l) != null || l.lines.any { it.t.contains(before) })
        if (at == size - 1) when (g.id) {
            "send-message", "reply", "group-chat" -> if (sent()) return finish()
            "video-call", "voice-call" -> if (was == Page.CALL && p in listOf(Page.CHAT, Page.CHATS)) return finish()
            "send-photo", "find-person" -> if (p == Page.CHAT) return finish()
            "add-to-group" -> if (p == Page.DETAILS || p == Page.CHAT) return finish()
            "see-photos" -> if (p == null && miss >= 2 || p == Page.GALLERY) return finish()
            "take-photo", "voice-message" -> if (p == Page.CHAT) return finish()
            "smiley" -> if (hint(l) != null && (p == Page.CHAT || p == Page.GALLERY)) return finish()
            "react", "unsend" -> if (was == Page.MENU && p != Page.MENU) return finish()
            "save-photo" -> if (l.lines.any { it.t == "saved" || it.t.startsWith("saved to") || it.t.startsWith("photo saved") || it.t.startsWith("image saved") }) return finish()
            "mute-chat" -> if (p == Page.CHATS) return finish()
        }
        if (p == null) return if (at == 0 && miss >= 2) aim(0, more = "Swipe up to see all your apps. Then look for $app.", swipe = 1) else if (miss < 5) null else if (at == 0) null else aim(at, more = "Can't see it? Go back, or open $app again.")
        if (p == Page.HOME) return aim(0, l.row(listOf(app.lowercase()))?.second?.let { icon(l, it) })

        val fits: List<Boolean> = listOf(false) + when (g.id) {
            "video-call", "voice-call" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.CALL)
            "send-message" -> listOf(p == Page.CHATS) + writing(p, keys)
            "send-photo" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.GALLERY && send == null, p == Page.GALLERY && send != null)
            "reply" -> listOf(p == Page.CHATS, p == Page.CHAT && replyWord == null && !answering && !(keys > 0 && at >= 3), replyWord != null, p == Page.CHAT && (answering || keys > 0 && at >= 3) && typed.isEmpty(), p == Page.CHAT && typed.isNotEmpty())
            "see-photos" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.DETAILS, p == Page.MEDIA)
            "find-person" -> listOf(p == Page.CHATS, p == Page.SEARCH && asks(l), p == Page.SEARCH && !asks(l))
            "group-chat" -> { val made = at >= 4; listOf(p == Page.CHATS, p == Page.NEW, p == Page.PICK && !chosen(), p == Page.PICK && chosen()) + writing(p, keys).map { it && made } }
            "add-to-group" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.DETAILS, p == Page.PICK && !chosen(), p == Page.PICK && chosen())
            "take-photo" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.CAMERA && send == null, p == Page.CAMERA && send != null)
            "voice-message" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.TALK)
            "smiley" -> listOf(p == Page.CHATS, p == Page.CHAT && at < 3, p == Page.GALLERY && hint(l) != null, p == Page.GALLERY && hint(l) == null || p == Page.CHAT && at >= 3 && hint(l) == null)
            "react" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.MENU)
            "save-photo" -> listOf(p == Page.CHATS, p == Page.CHAT, p == Page.PHOTO)
            "unsend" -> { val all = l.has("delete for everyone", "unsend for everyone", "delete for you", "unsend for you"); listOf(p == Page.CHATS, p == Page.CHAT, p == Page.MENU && !all, p == Page.MENU && all) }
            "mute-chat" -> { val long = l.lines.any { it.t.contains("until i") || it.t.contains("for 1 hour") || it.t.contains("15 minutes") || it.t.contains("24 hours") }; listOf(p == Page.CHATS, p == Page.MENU && !long, p == Page.MENU && long) }
            else -> emptyList()
        }
        val k = if (fits.getOrElse(at) { false }) at else (at + 1 until size).firstOrNull { fits[it] } ?: (at - 1 downTo 0).firstOrNull { fits[it] }
        // A page of this app that has nothing to do with the guide
        if (k == null) return if (stay < 2) null else Aim(at, "This is a different page. <b>Go back</b>.", "Then I will show you the next step.")
        if (g.id == "save-photo" && k == 2) return aim(k, l.photo(top + dp(60), l.h - dp(120), dp(56)), more = "Swipe down to see older photos.").also { lost = it.box == null }.let { if (it.box == null) it.copy(spot = null) else it }
        val box = exact(k, l, keys, bar) ?: example(steps[k].spot, l, keys)
        // The page of one person has no Add. That is where you come out after tapping a person instead of the group.
        if (g.id == "add-to-group") lost = k == 3 && box == null
        if (g.id == "add-to-group" && k == 3 && box == null && stay >= 1) return aim(k, null, more = "No Add here? Then this is one person. Go back and tap your group.")
        return aim(k, box)
    }
    private fun writing(p: Page, keys: Int) = listOf(p == Page.CHAT && keys == 0 && typed.isEmpty(), p == Page.CHAT && keys > 0 && typed.isEmpty(), p == Page.CHAT && typed.isNotEmpty())
    private fun asks(l: Look) = l.lines.any { it.box.top < l.h * .2 && (it.t == "search" || it.t == "ask meta ai or search") }
    /** The person tapped some names and then waited. */
    private fun chosen() = picks > 0 && android.os.SystemClock.uptimeMillis() - pickedAt > if (g.id == "group-chat") 2500 else 900
    private fun tight(l: Look, x: Line) = RectF((x.box.left - dp(16)).coerceAtLeast(2).toFloat(), (x.box.top - dp(13)).toFloat(), (x.box.right + dp(16)).coerceAtMost(l.w - 2).toFloat(), (x.box.bottom + dp(13)).toFloat())

    /** Any person, chat or message will do: the dot sits on one of them as an example. */
    private fun example(s: Spot?, l: Look, keys: Int): RectF? { if (s != Spot.CHATS && s != Spot.LIST && s != Spot.MESSAGES) return null
        val from = if (s == Spot.CHATS) maxOf(l.h * .16f, (l.any("create story", "your story", "add to story") ?: l.any("ask meta ai or search", "search"))?.box?.bottom?.plus(dp(4))?.toFloat() ?: 0f) else l.h * .12f; val to = if (keys > 0) l.h - keys - dp(70) else l.h - dp(130)
        val rows = l.lines.filter { it.box.top > from && it.box.bottom < to && it.box.left < l.w * .6f && it.t.length > 1 }
        val x = (if (s == Spot.MESSAGES) rows.lastOrNull { it.box.bottom < l.h * .8f } else rows.firstOrNull()) ?: return null
        return if (s == Spot.MESSAGES) tight(l, x) else RectF(dp(4).toFloat(), (x.box.top - dp(16)).toFloat(), (l.w - dp(4)).toFloat(), (x.box.bottom + dp(16)).toFloat()) }
    /** The exact place, when the thing to tap has words. */
    private fun exact(k: Int, l: Look, keys: Int, bar: Line?): RectF? { val s = steps[k]
        return when {
            s.names === BOX -> hint(l)?.let { h -> RectF((h.box.left - dp(16)).toFloat(), (h.box.top - dp(13)).toFloat(), maxOf(h.box.right + dp(16), l.w - dp(70)).toFloat(), (h.box.bottom + dp(13)).toFloat()) } ?: bar?.let { RectF((it.box.left - dp(16)).toFloat(), (it.box.top - dp(13)).toFloat(), (l.w - dp(70)).toFloat(), (it.box.bottom + dp(13)).toFloat()) }
            g.id == "smiley" && k == size - 1 && writes > 0 -> RectF((l.w - dp(48)).toFloat(), (writes - dp(22)).toFloat(), (l.w - dp(2)).toFloat(), (writes + dp(22)).toFloat())
            g.id == "mute-chat" && k == size - 1 -> l.lines.firstOrNull { it.t.contains("1 hour") || it.t.contains("8 hours") }?.let { tight(l, it) }
            s.names === SEND && l.any("send") != null -> tight(l, l.any("send")!!)
            s.names === SEND && bar != null -> RectF((l.w - dp(60)).toFloat(), (bar.box.exactCenterY() - dp(27)), (l.w - dp(2)).toFloat(), bar.box.exactCenterY() + dp(27))
            // The phone and the camera at the top right, in this order, right of the name
            // From the right: the info button, the camera, the phone. A little picture after the name, such as ✨, is left of them.
            s.spot == Spot.CALLS -> { val n = l.lines.firstOrNull { l.isTitle(it) && it.t == header }; val y = n?.box?.centerY() ?: (l.h * .083f).toInt(); val from = maxOf((n?.box?.right ?: 0) + dp(30), l.w - dp(180))
                val all = l.icons(from, y - dp(11), y + dp(11), dp(9)).filter { it.left > from + 3 && it.width() in dp(7)..dp(58) }; val which = if (g.id == "voice-call") 0 else 1
                val it = if (all.size >= 3) all[all.size - 3 + which] else if (all.size == 2) all[which] else null
                it?.let { r -> RectF(r.exactCenterX() - dp(18), y - dp(18).toFloat(), r.exactCenterX() + dp(18), y + dp(18).toFloat()) } }
            s.spot == Spot.PICTURE || s.spot == Spot.NEW || s.spot == Spot.CAMERA || s.spot == Spot.MIC || s.spot == Spot.SMILE || s.spot == Spot.SHUTTER || s.kind != Kind.TAP -> null
            s.spot == Spot.SEARCH -> l.any("ask meta ai or search", "search")?.let { RectF(dp(8).toFloat(), (it.box.top - dp(14)).toFloat(), (l.w - dp(8)).toFloat(), (it.box.bottom + dp(14)).toFloat()) }
            else -> l.row(s.names)?.second?.let { tight(l, it) } ?: s.names.firstNotNullOfOrNull { l.any(it) }?.let { tight(l, it) }
        } }
}
