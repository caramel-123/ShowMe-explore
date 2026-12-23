package com.showme.phone

import android.content.Context
import android.content.Intent
import android.provider.Settings

/** Where a guide happens: a page of the phone's Settings, or another app. */
class Place(val pkg: String?, private vararg val pages: String, private val row: String = "") {
    /** The first page this phone has. Names differ per Android version and brand, so each list ends with plain Settings. */
    fun intent(c: Context): Intent? = if (pkg != null) c.packageManager.getLaunchIntentForPackage(pkg)
        else (pages.toList() + Settings.ACTION_SETTINGS).map { Intent(it) }.firstOrNull { it.resolveActivity(c.packageManager) != null }?.apply {
            // The same note Settings' own search uses: scroll to this row and light it up. Phones that do not know it ignore it.
            if (row.isNotEmpty()) { putExtra(":settings:fragment_args_key", row); putExtra(":settings:show_fragment_args", android.os.Bundle().apply { putString(":settings:fragment_args_key", row) }) }
        }
    val name get() = when (pkg) { null -> "Settings"; "com.google.android.youtube" -> "YouTube"; else -> "Messenger" }
}
val MESSENGER = Place("com.facebook.orca")
private val YOUTUBE = Place("com.google.android.youtube")
private fun display(row: String) = Place(null, Settings.ACTION_DISPLAY_SETTINGS, row = row)

private fun tap(say: String, vararg names: String, hint: String = "You may need to scroll down.") = Step(Kind.TAP, say, names.toList(), hint, spot = Spot.LIST)
private fun look(say: String, vararg names: String) = Step(Kind.TAP, say, names.toList(), spot = Spot.LIST, wait = true)
private fun choose(say: String) = Step(Kind.AREA, say, spot = Spot.LIST)

/** Help with the phone itself. This is the main part of ShowMe. Button names cover stock Android, Samsung and Xiaomi. */
val PHONE_GUIDES = listOf(
    Guide("bright", "Make the screen brighter", "When the screen is too dark", R.drawable.ic_sun, "brightness light dark dim see liwanag dilim malabo", listOf(
        tap("Tap <b>Brightness</b>. No slider yet? It may say <b>Brightness level</b>.", "brightness", "brightness level"),
        look("Drag the slider to the <b>right</b> to make it brighter.", "display brightness", "brightness")), Group.SCREEN, display("brightness")),
    Guide("text", "Make the letters bigger", "When words are hard to read", R.drawable.ic_text, "font text size large small read letra laki malaki basa", listOf(
        tap("Tap <b>Text size</b>, <b>Font size</b> or <b>Display size and text</b>.", "text size", "font size", "display size and text", "font size and style"),
        look("Drag the slider to the <b>right</b> until the letters are easy to read.", "font size")), Group.SCREEN, display("text_reading_options")),
    Guide("volume", "Make the sound louder", "When you can't hear it ring", R.drawable.ic_say, "volume sound ring ringtone hear quiet mute tunog lakas mahina", listOf(
        look("Drag the <b>Ringtone</b> slider to the right. This makes calls ring louder.", "ring volume", "ringtone"),
        look("Drag the <b>Media</b> slider to the right. This makes videos and music louder.", "media volume", "media")), Group.SCREEN, Place(null, Settings.ACTION_SOUND_SETTINGS, row = "separate_ring_volume")),
    Guide("dark", "Turn on dark mode", "Easier on the eyes at night", R.drawable.ic_moon, "black night theme eyes gabi", listOf(
        tap("Tap <b>Dark mode</b> or <b>Dark theme</b>.", "dark mode", "dark theme", "dark")), Group.SCREEN, display("dark_ui_mode")),
    Guide("wall", "Change the wallpaper", "Put a photo behind your apps", R.drawable.ic_pic, "background picture photo home screen larawan", listOf(
        choose("Choose a <b>picture</b>, or tap <b>Gallery</b> to use your own photo."),
        tap("Tap <b>Apply</b> or <b>Set wallpaper</b>.", "apply", "set wallpaper", "done")), Group.SCREEN, Place(null, "android.settings.WALLPAPER_SETTINGS", Intent.ACTION_SET_WALLPAPER)),

    Guide("wifi", "Connect to Wi-Fi", "Get on the internet at home", R.drawable.ic_wifi, "wifi internet network connection online signal", listOf(
        look("Check that <b>Wi-Fi</b> is switched on at the top.", "wi-fi", "use wi-fi", "wlan"),
        choose("Tap the name of <b>your Wi-Fi</b>."),
        Step(Kind.TYPE, "Type the Wi-Fi <b>password</b>. It is often on a sticker on the box.", listOf("password")),
        tap("Finish typing, then tap <b>Connect</b>.", "connect", "join")), Group.CONNECT, Place(null, Settings.ACTION_WIFI_SETTINGS)),
    Guide("bt", "Connect earphones or a speaker", "Listen without a wire", R.drawable.ic_bt, "bluetooth headphones headset earbuds pair music", listOf(
        look("Turn on your earphones or speaker. Then check that <b>Bluetooth</b> is switched on here.", "bluetooth", "use bluetooth"),
        choose("Tap the name of your <b>earphones</b> or <b>speaker</b>."),
        tap("Tap <b>Pair</b> if it asks.", "pair", "ok")), Group.CONNECT, Place(null, Settings.ACTION_BLUETOOTH_SETTINGS, row = "add_bt_devices")),
    Guide("battery", "Make the battery last longer", "Turn on battery saver", R.drawable.ic_battery, "power charge saver low empty baterya lowbat", listOf(
        tap("Turn on <b>Battery saver</b>.", "battery saver", "use battery saver", "power saving")), Group.CONNECT, Place(null, Settings.ACTION_BATTERY_SAVER_SETTINGS, row = "battery_saver")),

    Guide("notif", "Stop annoying alerts", "Turn off alerts from one app", R.drawable.ic_bell, "notifications notification popup messages ads istorbo", listOf(
        choose("Tap the <b>app</b> that bothers you."),
        tap("Turn off the switch at the top. It may say <b>Show notifications</b>.", "show notifications", "allow notifications", "all notifications")), Group.CARE, Place(null, "android.settings.ALL_APPS_NOTIFICATION_SETTINGS", "android.settings.NOTIFICATION_SETTINGS", Settings.ACTION_APPLICATION_SETTINGS)),
    Guide("storage", "Free up space", "When the phone says it is full", R.drawable.ic_box, "storage full memory delete clean puno", listOf(
        look("Look at what uses the most space: photos, videos or apps."),
        tap("Tap <b>Free up space</b> or <b>Cleaner</b>.", "free up space", "cleaner", "clean now"),
        look("Choose only things you <b>don't need</b>. Ask someone first if you are not sure.")), Group.CARE, Place(null, Settings.ACTION_INTERNAL_STORAGE_SETTINGS)),
    Guide("update", "Update your phone", "Get the newest fixes", R.drawable.ic_down, "software system upgrade version new", listOf(
        look("Plug in the <b>charger</b> and stay on Wi-Fi."),
        tap("Tap <b>Check for updates</b>, <b>Download</b> or <b>Install</b>.", "check for updates", "check for update", "download and install", "download", "install now")), Group.CARE, Place(null, "android.settings.SYSTEM_UPDATE_SETTINGS", Settings.ACTION_DEVICE_INFO_SETTINGS)),
    Guide("lock", "Turn on a screen lock", "Keep other people out", R.drawable.ic_lock, "password pin code security fingerprint safe", listOf(
        tap("Tap <b>Screen lock</b> or <b>Passwords &amp; security</b>.", "screen lock", "screen lock type", "passwords & security"),
        tap("Choose <b>PIN</b>.", "pin"),
        Step(Kind.TYPE, "Type a PIN you will <b>remember</b>. Type it again when it asks."),
        tap("Tap <b>Next</b>, <b>Confirm</b> or <b>OK</b>.", "confirm", "next", "ok")), Group.CARE, Place(null, Settings.ACTION_SECURITY_SETTINGS, row = "unlock_set_or_change")),
    Guide("lang", "Change the language", "Read the phone in your language", R.drawable.ic_globe, "english filipino tagalog chinese wika", listOf(
        tap("Tap <b>Languages</b> or <b>Add a language</b>.", "system languages", "languages", "language", "add a language"),
        choose("Tap the <b>language</b> you want.")), Group.CARE, Place(null, Settings.ACTION_LOCALE_SETTINGS)),
    Guide("time", "Fix the date and time", "When the clock is wrong", R.drawable.ic_clock, "clock hour day oras petsa", listOf(
        tap("Turn on <b>Set time automatically</b>.", "set time automatically", "automatic date and time", "use network-provided time")), Group.CARE, Place(null, Settings.ACTION_DATE_SETTINGS, row = "auto_time")),
)

val YOUTUBE_GUIDES = listOf(
    Guide("yt-find", "Find a video", "Search for a song or a show", R.drawable.ic_find, "youtube search watch music song palabas", listOf(
        Step(Kind.TAP, "Tap the <b>magnifying glass</b> at the top right.", listOf("search", "search youtube"), "Look at the top right.", spot = Spot.TOP_RIGHT, pic = R.drawable.ic_find),
        Step(Kind.TYPE, "Type what you want to <b>watch</b>.", listOf("search youtube", "search")),
        choose("Tap the <b>search</b> button on the keyboard, then tap a <b>video</b>.")), Group.YOUTUBE, YOUTUBE),
    Guide("yt-full", "Make a video full screen", "See it bigger", R.drawable.ic_video, "youtube bigger large whole", listOf(
        choose("Tap a <b>video</b> to open it."),
        Step(Kind.AREA, "Tap the <b>middle of the video</b> once.", spot = Spot.VIDEO),
        Step(Kind.TAP, "Tap the <b>square</b> at the bottom right of the video.", listOf("enter fullscreen", "enter full screen", "full screen"), "Look at the bottom right of the video.", spot = Spot.VIDEO)), Group.YOUTUBE, YOUTUBE),
    Guide("yt-cc", "Turn on captions", "Read what people say", R.drawable.ic_text, "youtube subtitles words read hear cc", listOf(
        choose("Tap a <b>video</b> to open it."),
        Step(Kind.AREA, "Tap the <b>middle of the video</b> once.", spot = Spot.VIDEO),
        Step(Kind.TAP, "Tap <b>CC</b> at the top of the video.", listOf("captions", "turn on captions", "cc"), "Look at the top right of the video.", spot = Spot.VIDEO)), Group.YOUTUBE, YOUTUBE),
)

/** Finds guides for what someone typed or said. Small spelling mistakes are fine: "brighness" finds brightness. */
object Search {
    private val skip = setOf("how", "the", "and", "can", "want", "with", "you", "what", "for", "are", "adjust", "change", "make", "turn", "set", "fix", "phone", "help", "please", "need", "paano", "ang", "mga", "yung", "cant", "dont", "not", "working", "too", "put", "get", "use")
    private fun tokens(t: String) = t.lowercase().replace("wi-fi", "wifi").replace("'", "").split(Regex("[^\\p{L}\\p{N}]+")).filter { it.length > 2 }
    private fun apart(a: String, b: String): Int {
        var p = IntArray(b.length + 1) { it }
        for (i in 1..a.length) { val n = IntArray(b.length + 1); n[0] = i; for (j in 1..b.length) n[j] = minOf(p[j] + 1, n[j - 1] + 1, p[j - 1] + if (a[i - 1] == b[j - 1]) 0 else 1); p = n }
        return p[b.length]
    }
    private fun score(w: String, g: Guide): Int {
        fun near(x: String) = when { x == w -> 3; w.length >= 4 && (x.startsWith(w) || x.length >= 4 && w.startsWith(x)) -> 2; w.length >= 4 && x.length >= 4 && apart(w, x) <= (if (w.length >= 7) 2 else 1) -> 2; else -> 0 }
        return maxOf((tokens(g.name).maxOfOrNull { near(it) } ?: 0) * 2, tokens(g.about + " " + g.words).maxOfOrNull { near(it) } ?: 0)
    }
    fun ranked(t: String): List<Pair<Guide, Int>>? {
        val all = tokens(t); val w = all.filter { it !in skip }.ifEmpty { all }; if (w.isEmpty()) return null
        return GUIDES.map { g -> g to w.sumOf { score(it, g) } }.filter { it.second > 0 }.sortedByDescending { it.second }
    }
    fun find(t: String) = ranked(t)?.map { it.first } ?: GUIDES
    /** The one clear answer, or nothing when several fit equally well. */
    fun best(t: String): Guide? = ranked(t)?.let { r -> r.firstOrNull()?.takeIf { r.size == 1 || it.second > r[1].second }?.first }
}
