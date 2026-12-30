package com.showme.phone

import android.animation.ValueAnimator
import android.app.AppOpsManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.content.res.Resources
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.drawable.Drawable
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.util.Log
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.ImageView
import android.widget.LinearLayout
import java.util.Locale
import kotlin.random.Random

/**
 * A game on the real phone. A small card with the mission and the clock floats over the person's own apps.
 * Which app was opened comes from Android's usage list, a setting from its real value, and a guide from the same follower that shows the dot.
 * Showme only looks. The person taps everything.
 */
class GameService : Service() {
    companion object { var live: GameService? = null
        /** Android's own switch for seeing which app is open. */
        fun sees(c: Context) = (c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager).let { o -> @Suppress("DEPRECATION") o.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), c.packageName) == AppOpsManager.MODE_ALLOWED }
        /** Guides that only look for something. Nothing is sent, bought or deleted in a game. */
        /** For testing: one mission of our choice. */
        var only: String? = null
        private val SAFE = listOf("yt-find", "yt-subs", "yt-seelater", "yt-shorts", "yt-comments", "gm-find", "gm-stars", "gm-spam", "gm-allmail", "gm-sent", "fb-saved", "fb-memories", "fb-find", "fb-myfriends", "fb-bdays", "fb-events", "fb-buy",
            "ms-requests", "ms-archived", "sp-find", "sp-likes", "sp-myvouch", "sp-track", "sp-old", "sp-mall", "gr-foodfind", "gr-hist", "gr-vouch", "gr-points")
        /** Money apps close by themselves or warn when something floats over them. They are left alone. */
        private val MONEY = Regex("bank|gcash|maya|pay|wallet|bdo|bpi|crypto|coin|trade|invest|cash|money|loan|credit", RegexOption.IGNORE_CASE)
        /** What people do, and the apps for it. */
        private val CLUES = listOf(
            Clue("com.facebook.orca", "com.facebook.mlite", "com.whatsapp", "com.viber.voip", "org.telegram.messenger", "com.google.android.apps.messaging", "com.android.mms", "com.samsung.android.messaging", "jp.naver.line.android", say = listOf("message your family", "send a photo to a friend")),
            Clue("com.facebook.katana", "com.facebook.lite", "com.instagram.android", say = listOf("see what your friends posted", "show everyone your new photo")),
            Clue("com.google.android.youtube", "com.ss.android.ugc.trill", "com.zhiliaoapp.musically", say = listOf("watch a video", "learn a recipe from a video")),
            Clue("com.google.android.gm", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail", "com.android.email", say = listOf("read your email", "send a letter without paper")),
            Clue("dial", "com.google.android.dialer", "com.samsung.android.dialer", "com.android.dialer", say = listOf("call a phone number", "call the doctor")),
            Clue("shot", "com.android.camera", "com.android.camera2", "com.google.android.GoogleCamera", "com.sec.android.app.camera", say = listOf("take a photo", "take a picture of your grandchild")),
            Clue("com.miui.gallery", "com.google.android.apps.photos", "com.sec.android.gallery3d", say = listOf("look at your old photos", "find a photo you took last year")),
            Clue("com.android.deskclock", "com.google.android.deskclock", "com.sec.android.app.clockpackage", say = listOf("wake up at 6 in the morning", "count down while you cook")),
            Clue("com.google.android.apps.maps", "com.waze", say = listOf("find the way to a place", "see how far the hospital is")),
            Clue("com.grabtaxi.passenger", "com.ubercab", "com.angkas.passenger", "com.movek.joyride", say = listOf("get a ride home", "ask a car to pick you up")),
            Clue("com.global.foodpanda.android", "com.grabtaxi.passenger", say = listOf("order food to your door")),
            Clue("com.shopee.ph", "com.shopee.sg", "com.shopee.my", "com.lazada.android", "com.einnovation.temu", "com.zzkko", say = listOf("buy something and get it delivered", "look for cheap slippers")),
            Clue("com.android.chrome", "com.google.android.googlequicksearchbox", "com.mi.globalbrowser", "com.sec.android.app.sbrowser", "org.mozilla.firefox", "com.opera.browser", "com.microsoft.emmx", say = listOf("look for something on the internet", "open a website")),
            Clue("com.android.vending", "com.xiaomi.mipicks", "com.sec.android.app.samsungapps", say = listOf("get a new app", "update your apps")),
            Clue("com.miui.calculator", "com.google.android.calculator", "com.android.calculator2", "com.sec.android.app.popupcalculator", say = listOf("add up your shopping list", "know how much is 12 times 25")),
            Clue("com.xiaomi.calendar", "com.google.android.calendar", "com.android.calendar", "com.samsung.android.calendar", say = listOf("remember a birthday", "see what day it is next Friday")),
            Clue("com.android.settings", say = listOf("connect to Wi-Fi", "make the letters bigger")),
            Clue("com.miui.weather2", "com.sec.android.daemonapp", "com.google.android.apps.weather", say = listOf("know if it will rain")),
            Clue("com.spotify.music", "com.miui.player", "com.google.android.apps.youtube.music", "com.sec.android.app.music", say = listOf("listen to your favorite song")),
            Clue("com.miui.notes", "com.google.android.keep", "com.samsung.android.app.notes", say = listOf("write down something to remember")),
            Clue("com.google.android.contacts", "com.samsung.android.app.contacts", "com.android.contacts", say = listOf("save a new friend's number")),
            Clue("us.zoom.videomeetings", "com.google.android.apps.tachyon", "com.google.android.apps.meetings", say = listOf("join a video meeting")),
            Clue("com.mi.android.globalFileexplorer", "com.google.android.apps.nbu.files", "com.google.android.documentsui", "com.sec.android.app.myfiles", say = listOf("find a file you downloaded")),
            Clue("com.google.android.apps.docs", say = listOf("keep your files safe online")),
            Clue("com.android.soundrecorder", "com.google.android.apps.recorder", "com.sec.android.app.voicenote", say = listOf("record your own voice")),
            Clue("com.netflix.mediaclient", say = listOf("watch a movie at home")))
        private val DAILY = setOf("phone", "messages", "camera", "gallery", "photos", "clock", "calculator", "calendar", "contacts", "settings", "play store", "chrome", "google", "maps", "youtube", "gmail", "music", "files", "file manager", "notes", "recorder", "weather", "drive", "compass", "browser", "messenger", "facebook", "whatsapp", "viber")
    }
    private class Mission(val title: String, val sub: String, val hint: String, val pic: Drawable?, val seconds: Int, val yes: String, val begin: () -> Unit = {}, val end: () -> Unit = {}, val help: () -> Unit = {}, val back: Mission? = null, val counts: Boolean = true, val answer: String = "", val face: Drawable? = null, val read: Int = 0, val can: () -> Boolean = { true }, val check: () -> Boolean) { var tries = 0 }

    private val wm by lazy { getSystemService(Context.WINDOW_SERVICE) as WindowManager }
    private val main = Handler(Looper.getMainLooper())
    private var game = Game.APPS; private var fast = false
    /** The games about apps: ten seconds for each one, always. */
    private val short get() = game == Game.APPS || game == Game.CLUES
    private val queue = ArrayDeque<Mission>(); private var now: Mission? = null
    private var goal = 0; private var done = 0; private var late = 0; private var until = 0L; private var rest = false; var hinted = false; private set
    private var pill: Slab? = null; private var over: View? = null
    private lateinit var pic: ImageView; private lateinit var title: android.widget.TextView; private lateinit var sub: android.widget.TextView; private lateinit var clock: android.widget.TextView; private lateinit var squares: LinearLayout
    private var tts: TextToSpeech? = null; private var ready = false; private var words = ""
    private fun dp(v: Int) = Ui.dp(this, v)
    private val off = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { stopSelf() } }

    override fun onBind(i: Intent?) = null
    override fun onCreate() { super.onCreate(); tts = TextToSpeech(this) { ready = it == TextToSpeech.SUCCESS; if (ready) { tts?.language = Locale.US; tts?.setSpeechRate(.95f); if (words.isNotEmpty()) say(words) } }
        registerReceiver(off, IntentFilter(Intent.ACTION_SCREEN_OFF)); try { cam.registerTorchCallback(light, main) } catch (_: Exception) {} }
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("game", "Game is open", NotificationManager.IMPORTANCE_LOW))
        startForeground(4, Notification.Builder(this, "game").setSmallIcon(R.drawable.ic_note).setContentTitle("A Showme game is open").setContentText("Tap the ✕ on the card to stop.").build())
        game = Game.entries.firstOrNull { it.name == i?.getStringExtra("game") } ?: Game.APPS
        if (!Engine.ready(this)) { stopSelf(); return START_NOT_STICKY }
        live = this; BubbleService.live?.refresh(); begin(); return START_NOT_STICKY
    }
    override fun onDestroy() { live = null; now?.end?.invoke(); main.removeCallbacksAndMessages(null); unregisterReceiver(off); try { cam.unregisterTorchCallback(light) } catch (_: Exception) {}; tts?.shutdown()
        listOf(pill, over).forEach { v -> v?.let { wm.removeView(it) } }; pill = null; over = null; BubbleService.live?.refresh(); super.onDestroy() }
    private fun say(t: String) { words = t; if (ready && getSharedPreferences("showme", 0).getBoolean("voice", true)) tts?.speak(t, TextToSpeech.QUEUE_FLUSH, null, "game") }

    /* ---------- the run ---------- */
    private fun begin() {
        main.removeCallbacksAndMessages(null); over?.let { wm.removeView(it) }; over = null; queue.clear(); now = null; done = 0; late = 0; rest = false; before.clear(); fast = game.stars(this) == 3
        queue += when (game) { Game.APPS -> apps(); Game.CLUES -> clues(); Game.SETTINGS -> fixes(); Game.GUIDES -> guides() }; goal = queue.size
        if (goal == 0) { stopSelf(); return }
        build(); main.postDelayed({ next() }, 500)
    }
    private fun next() {
        var m = queue.removeFirstOrNull() ?: return finish()
        // Not possible right now, such as the flashlight while the camera is busy: leave it out.
        while (!m.can()) { if (m.counts) goal--; m = queue.removeFirstOrNull() ?: return finish() }
        now = m; rest = false; hinted = m.tries > 0; seen = System.currentTimeMillis(); last = ""
        until = SystemClock.uptimeMillis() + (m.seconds + if (short) 0 else m.tries * 15) * 1000L + m.read; m.begin(); if (hinted) m.help()
        val tell = m.answer.ifEmpty { m.hint }; title.text = m.title; title.textSize = if (m.title.length > 26) 17f else 20f; sub.text = if (hinted) tell else m.sub; pic.setImageDrawable(if (hinted) m.face ?: m.pic else m.pic); count(); clock.background = Pic("shape-flower", 'O'); say(m.title + ". " + if (hinted) tell else ""); log("start"); tick.run()
        // Some phones hide floating cards inside Settings. The mission then also shows as a short message.
        if (game == Game.SETTINGS && getSharedPreferences("showme", 0).getBoolean("hides", false)) android.widget.Toast.makeText(this, m.title, android.widget.Toast.LENGTH_LONG).show()
    }
    private val tick = object : Runnable { override fun run() {
        val m = now ?: return; if (rest) return; val left = until - SystemClock.uptimeMillis()
        if (m.check()) { good(m); return }
        if (left <= 0) { slow(m); return }
        clock.text = minOf((left + 999) / 1000, m.seconds.toLong() + if (short) 0 else m.tries * 15).toString(); clock.contentDescription = "${clock.text} seconds left"
        if (!hinted && left < m.seconds * 500L) { hinted = true; sub.text = m.hint; m.help() }
        main.postDelayed(this, 250)
    } }
    private fun good(m: Mission) {
        rest = true; m.end(); if (m.counts) done++; count(); m.back?.let { queue.addFirst(it) }; log("done")
        clock.text = ""; clock.background = Pic("check", 'O'); title.textSize = 20f; title.text = m.yes; sub.text = ""; pill?.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); say(m.yes)
        if (ValueAnimator.areAnimatorsEnabled()) { clock.scaleX = .5f; clock.scaleY = .5f; clock.animate().scaleX(1f).scaleY(1f).setDuration(260) }
        main.postDelayed({ next() }, 1500)
    }
    /** Out of time: it comes back once at the end, with the hint. */
    private fun slow(m: Mission) { rest = true; m.end(); late++; log("late"); clock.text = "0"; val again = m.counts && m.tries++ == 0; if (again) queue += m; title.textSize = 20f; title.text = "Time is up"; sub.text = if (again) "You can try this one again later." else "Let's go on."; say("Time is up."); main.postDelayed({ next() }, 1900) }
    private fun log(t: String) { if (resources.getBoolean(R.bool.practice)) Log.d("ShowMe", "game|$game|${now?.title}|$t|$done/$goal") }

    /* ---------- find the app ---------- */
    private var seen = 0L; private var last = ""
    /** The app that was opened since the last look. */
    private fun opened(): String? { val end = System.currentTimeMillis(); var p: String? = null
        try { val e = getSystemService(UsageStatsManager::class.java).queryEvents(seen - 200, end + 500); val x = UsageEvents.Event(); while (e.hasNextEvent()) { e.getNextEvent(x); @Suppress("DEPRECATION") if (x.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND && x.timeStamp > seen) { p = x.packageName; seen = x.timeStamp } } } catch (_: Exception) {}
        return p }
    private val homes by lazy { packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0).map { it.activityInfo.packageName }.toSet() + packageName + "com.android.systemui" }
    /** The apps on this phone: package, name, and where its icon is. */
    private val own by lazy { val pm = packageManager
        pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).filter { val p = it.activityInfo.packageName; p !in homes && !p.startsWith("com.showme.phone") && "stk" !in p && "simtool" !in p }.distinctBy { it.activityInfo.packageName }.map { Triple(it.activityInfo.packageName, it.loadLabel(pm).toString().trim(), it) } }
    /** One of the right apps is open. For another app it says which one that is. */
    private fun found(right: Set<String>, look: String): Boolean { val p = opened() ?: return false; if (p in right) return true
        if (p != last && p !in homes) { last = p; own.firstOrNull { it.first == p }?.let { sub.text = "This is ${it.second}. Go back and look again."; say("This is ${it.second}. $look") } }; return false }
    private fun apps(): List<Mission> {
        val all = own.filter { it.second.length in 2..22 && !MONEY.containsMatchIn(it.second) && !MONEY.containsMatchIn(it.first) }.distinctBy { it.second.lowercase() }
        // First the apps people know: the ones they put on the phone themselves, and the everyday ones.
        val (known, others) = all.shuffled().partition { it.second.lowercase() in DAILY || it.third.activityInfo.applicationInfo.flags and ApplicationInfo.FLAG_SYSTEM == 0 }
        return (known + others).take(10).map { (pkg, name, info) -> Mission("Open $name", "Look for it on your phone.", "Swipe up on your Home Screen, or left and right.", if (fast) Pic("search", 'O') else info.loadIcon(packageManager), 10, "You found it!") { found(setOf(pkg), "Look for $name.") } }
    }

    /* ---------- which app: a clue, and every app on this phone that fits is right ---------- */
    private fun clues(): List<Mission> {
        fun first(i: Intent) = i.resolveActivity(packageManager)?.packageName ?: ""
        val dial = first(Intent(Intent.ACTION_DIAL)); val shot = first(Intent(android.provider.MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)); val mine = own.associateBy { it.first }
        val all = CLUES.mapNotNull { c -> val right: List<String> = (c.apps.toList() + when (c.apps.first()) { "dial" -> dial; "shot" -> shot; else -> "" }).filter { it in mine }; if (right.isEmpty()) null else c to right }.shuffled()
        // Every kind of app once. When the phone has only a few of them, another clue for the same app.
        return (all.map { (c, r) -> c.say.random() to r }.let { one -> one + all.flatMap { (c, r) -> c.say.filter { s -> one.none { it.first == s } }.map { it to r } }.shuffled() }).take(10).map { (say, right) ->
            val app = mine.getValue(right.first()); val name = app.second
            Mission("You use this when you want to $say", "Which app is it? Open it.", "Its name starts with ${name.first().uppercase()}.", Pic("ask", 'O'), 10, "Yes, $name!", answer = "It is $name. Open it.", face = app.third.loadIcon(packageManager), read = 2500) { found(right.toSet(), "Look for another one.") } }
    }
    private class Clue(vararg val apps: String, val say: List<String>)

    /* ---------- change a setting: the real value tells if it worked ---------- */
    private val before = LinkedHashMap<String, () -> Boolean>()
    private val cam by lazy { getSystemService(Context.CAMERA_SERVICE) as CameraManager }
    private var torch = false; private var free = false
    private val light = object : CameraManager.TorchCallback() { override fun onTorchModeChanged(id: String, on: Boolean) { torch = on; free = true }; override fun onTorchModeUnavailable(id: String) { free = false } }
    private fun sys(n: String, or: Int) = Settings.System.getInt(contentResolver, n, or)
    private fun fixes(): List<Mission> {
        val sound = getSystemService(AudioManager::class.java); val power = getSystemService(PowerManager::class.java); val out = ArrayList<Mission>()
        fun one(art: String, say: String, hint: String, back: String?, value: () -> Any?, can: () -> Boolean = { true }, ok: (Any?, Any?) -> Boolean) { var was: Any? = null; val home = value()
            val again = back?.let { Mission(it, "Put it back as it was.", hint, Pic(art, 'O'), 45, "All back!", counts = false) { value() == home } }
            if (back != null) before[say] = { value() == home }
            out += Mission(say, "Do it in the real Settings.", hint, Pic(art, 'O'), if (fast) 35 else 60, "You did it!", begin = { was = value() }, back = again, can = can) { ok(was, value()) } }
        fun flip(art: String, on: String, off: String, hint: String, can: () -> Boolean = { true }, value: () -> Boolean) = if (value()) one(art, off, hint, on, value, can) { a, b -> a != b } else one(art, on, hint, off, value, can) { a, b -> a != b }
        val max = Resources.getSystem().let { r -> r.getIdentifier("config_screenBrightnessSettingMaximum", "integer", "android").let { if (it > 0) try { r.getInteger(it) } catch (_: Exception) { 255 } else 255 } }.coerceAtLeast(255)
        val swipe = "Swipe down from the top of the screen"
        val lightNow = { sys(Settings.System.SCREEN_BRIGHTNESS, 100) }; if (lightNow() < max * .55f) one("brightness", "Make the screen brighter", "$swipe. Slide the sun.", null, lightNow) { a, b -> (b as Int) - (a as Int) > max / 14 } else one("brightness", "Make the screen darker", "$swipe. Slide the sun.", null, lightNow) { a, b -> (a as Int) - (b as Int) > max / 14 }
        fun loud(stream: Int, up: String, down: String, hint: String) { val v = { sound.getStreamVolume(stream) }; if (v() < sound.getStreamMaxVolume(stream)) one("volume", up, hint, null, v) { a, b -> (b as Int) > (a as Int) } else one("volume", down, hint, null, v) { a, b -> (b as Int) < (a as Int) } }
        loud(AudioManager.STREAM_RING, "Make the ring louder", "Make the ring softer", "Open Settings, then Sound."); loud(AudioManager.STREAM_MUSIC, "Make videos louder", "Make videos softer", "Press the buttons on the side of the phone.")
        flip("moon", "Turn on dark mode", "Turn off dark mode", "$swipe. Or Settings, then Display.") { resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES }
        flip("turn", "Let the screen turn", "Stop the screen from turning", "$swipe. Look for rotate.") { sys(Settings.System.ACCELEROMETER_ROTATION, 0) == 1 }
        val size = { Settings.System.getFloat(contentResolver, Settings.System.FONT_SCALE, 1f) }; if (size() < 1.3f) one("letters", "Make the letters bigger", "Settings, then Display, then Text size.", "Make the letters as before", size) { a, b -> (b as Float) > (a as Float) + .02f }
        val wait = { sys(Settings.System.SCREEN_OFF_TIMEOUT, 60000) }; if (wait() < 600000) one("clock", "Keep the screen on longer", "Settings, then Display, then Sleep or Screen timeout.", null, wait) { a, b -> (b as Int) > (a as Int) }
        if (packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_FLASH)) flip("brightness", "Turn on the flashlight", "Turn off the flashlight", "$swipe. Tap Flashlight.", { free }) { torch }
        if (!getSystemService(BatteryManager::class.java).isCharging) flip("battery", "Turn on Battery Saver", "Turn off Battery Saver", "$swipe. Or Settings, then Battery.") { power.isPowerSaveMode }
        // Never the other way: someone's hearing aid could be on Bluetooth.
        if (Settings.Global.getInt(contentResolver, "bluetooth_on", 1) == 0) flip("ears", "Turn on Bluetooth", "Turn off Bluetooth", "$swipe. Tap Bluetooth.") { Settings.Global.getInt(contentResolver, "bluetooth_on", 1) == 1 }
        val five = out.shuffled().take(5); before.keys.retainAll(five.map { it.title }.toSet()); return five
    }

    /* ---------- do it yourself: a real guide without the dot ---------- */
    private var solved = ""
    /** CardService saw that the guide was done. */
    fun solved(id: String) { solved = id }
    private fun guides(): List<Mission> = (only?.let { listOf(it) } ?: SAFE).mapNotNull { id -> GUIDES.firstOrNull { it.id == id } }.filter { Engine.has(this, it) }.shuffled().take(4).map { g ->
        Mission(g.name, "Do it in ${g.group.app.label}.", "Follow the orange dot.", g.group.app.pkg?.let { p -> (listOf(p) + Place(p).others).firstNotNullOfOrNull { try { packageManager.getApplicationIcon(it) } catch (_: Exception) { null } } } ?: logo(this, g.group.app) ?: Pic(g.group.app.art, 'O'), (if (fast) 25 else 40) + g.steps.size * 12, "You did it!",
            begin = { solved = ""; Engine.quiz(this, g) }, end = { stopService(Intent(this, CardService::class.java)) }, help = { CardService.live?.help() }) { solved == g.id } }

    /* ---------- the card with the clock ---------- */
    private fun screen(): Rect = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { Rect(0, 0, it.x, it.y) }
    private fun bars(): Pair<Int, Int> { fun size(n: String) = resources.getIdentifier(n, "dimen", "android").let { if (it > 0) resources.getDimensionPixelSize(it) else 0 }
        return if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.windowInsets.let { i -> i.getInsetsIgnoringVisibility(WindowInsets.Type.statusBars() or WindowInsets.Type.displayCutout()).top to i.getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars()).bottom } else size("status_bar_height") to size("navigation_bar_height") }
    /** Where the card is, so its own words are not read as part of the page. */
    fun where(): Rect? = pill?.let { val p = it.layoutParams as LayoutParams; Rect(p.x, p.y, p.x + it.width, p.y + it.height) }
    private fun count() { squares.removeAllViews(); for (i in 0 until goal) squares.addView(View(this).apply { background = Ui.box(dp(3).toFloat(), if (i < done) Ui.ORANGE else 0xFFFFE3A6.toInt()) }, LinearLayout.LayoutParams(0, dp(8), 1f).apply { if (i > 0) marginStart = dp(4) }); squares.contentDescription = "$done of $goal done" }
    private fun lp(w: Int, h: Int, extra: Int) = LayoutParams(w, h, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or extra, PixelFormat.TRANSLUCENT).apply { title = "ShowMe game"; if (Build.VERSION.SDK_INT >= 28) layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
    private fun build() {
        if (pill != null) { count(); return }
        val s = Slab(this).apply { clipToPadding = false; clipChildren = false; setPadding(dp(8), dp(4), dp(8), dp(8))
            addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; background = Ui.box(dp(26).toFloat(), Ui.WHITE); Ui.lift(this, 5); setPadding(dp(12), dp(10), dp(8), dp(12))
                addView(LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL; minimumHeight = dp(56)
                    pic = ImageView(context); addView(pic, LinearLayout.LayoutParams(dp(46), dp(46)))
                    addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; title = Ui.text(context, "Get ready", 20f, Ui.INK, true).apply { maxLines = 4 }; sub = Ui.text(context, "", 15f, Ui.SUB).apply { maxLines = 3 }; addView(title); addView(sub) }, LinearLayout.LayoutParams(0, WRAP, 1f).apply { marginStart = dp(12); marginEnd = dp(8) })
                    clock = Ui.text(context, "", 20f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; background = Pic("shape-flower", 'O') }; addView(clock, LinearLayout.LayoutParams(dp(56), dp(56)))
                    addView(Ui.text(context, "✕", 18f, Ui.SUB, true).apply { gravity = Gravity.CENTER; contentDescription = "Stop the game"; Ui.asButton(this) { stopSelf() } }, LinearLayout.LayoutParams(dp(40), dp(52))) })
                squares = LinearLayout(context); addView(squares, LinearLayout.LayoutParams(-1, WRAP).apply { topMargin = dp(8); marginEnd = dp(8) }) }) }
        val (sb, nb) = bars(); val r = screen()
        // On the Home Screen it is at the top. Inside an app the buttons are at the top, so there it sits lower.
        wm.addView(s, lp(r.width(), WRAP, 0).apply { gravity = Gravity.TOP or Gravity.START; y = if (short) sb + dp(4) else r.height() - nb - dp(if (game == Game.GUIDES) 186 else 124) })
        pill = s; Drag(wm, s, {}).start(); count(); if (ValueAnimator.areAnimatorsEnabled()) { val c = s.getChildAt(0); c.scaleX = .86f; c.scaleY = .86f; c.animate().scaleX(1f).scaleY(1f).setDuration(220) }
    }

    /* ---------- the end ---------- */
    private fun finish() {
        now = null; pill?.let { wm.removeView(it) }; pill = null; val stars = if (done * 2 < goal) 0 else if (late == 0) 3 else if (late <= 2) 2 else 1; game.won(this, stars); val left = before.filter { !it.value() }.keys
        val card = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = Soft(context, 'B', dp(28).toFloat()); clipToOutline = true; outlineProvider = object : android.view.ViewOutlineProvider() { override fun getOutline(v: View, o: android.graphics.Outline) = o.setRoundRect(0, 0, v.width, v.height, dp(28).toFloat()) }
            addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(20), dp(26), dp(20), dp(20))
                addView(Ui.text(context, if (done == goal) "You did it!" else "Good try!", 36f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; setShadowLayer(dp(5).toFloat(), 0f, dp(1).toFloat(), 0x99B35400.toInt()) })
                addView(LinearLayout(context).apply { gravity = Gravity.CENTER; for (i in 1..3) addView(ImageView(context).apply { setImageDrawable(Pic("star", 'W')); alpha = if (i <= stars) 1f else .35f }, LinearLayout.LayoutParams(dp(64), dp(64)).apply { setMargins(dp(3), 0, dp(3), 0) }); contentDescription = "$stars of 3 stars" }, LinearLayout.LayoutParams(-1, WRAP).apply { topMargin = dp(12) })
                addView(Ui.text(context, "$done of $goal done", 20f, Ui.INK, true).apply { gravity = Gravity.CENTER }, LinearLayout.LayoutParams(-1, WRAP).apply { topMargin = dp(12) })
                if (left.isNotEmpty()) addView(Ui.text(context, "Not put back yet: ${left.joinToString(", ") { it.lowercase() }}.", 16f, Ui.INK).apply { gravity = Gravity.CENTER }, LinearLayout.LayoutParams(-1, WRAP).apply { topMargin = dp(8) })
                addView(Ui.button(context, "Play again", Ui.WHITE, Ui.INK, 20f) { begin() }, LinearLayout.LayoutParams(-1, dp(58)).apply { topMargin = dp(18) })
                addView(Ui.button(context, "Done", 0x66FFFFFF, Ui.INK, 18f) { stopSelf() }, LinearLayout.LayoutParams(-1, dp(52)).apply { topMargin = dp(10) }) })
            val u = 1f; addView(Pattern(context, 6f, 1f, listOf(Square(0f, 0f, u, u, 'Y', "leaf", 'O'), Square(1f, 0f, u, u, 'W', "clover", 'O'), Square(2f, 0f, u, u, 'O', "ring", 'W'), Square(3f, 0f, u, u, 'Y', "sunburst", 'O'), Square(4f, 0f, u, u, 'W', "eye", 'O', .62f), Square(5f, 0f, u, u, 'O', "flower", 'W'))), LinearLayout.LayoutParams(-1, WRAP)) }
        val all = android.widget.FrameLayout(this).apply { if (done == goal && ValueAnimator.areAnimatorsEnabled()) addView(Rain(context), android.widget.FrameLayout.LayoutParams(-1, -1)); addView(card, android.widget.FrameLayout.LayoutParams(-1, WRAP, Gravity.CENTER).apply { setMargins(dp(20), 0, dp(20), 0) }) }
        wm.addView(all, lp(-1, -1, LayoutParams.FLAG_DIM_BEHIND).apply { dimAmount = .4f }); over = all; say(if (done == goal) "You did it!" else "Good try! $done of $goal done."); if (resources.getBoolean(R.bool.practice)) Log.d("ShowMe", "game|$game|end|$done/$goal|late $late|stars $stars|left $left")
    }
    /** Shapes that fall once when all is done. */
    private class Rain(c: Context) : View(c) {
        private class Bit(val x: Float, val from: Float, val size: Float, val fast: Float, val turn: Float, val art: Art, val ink: Char)
        private val bits = List(34) { Bit(Random.nextFloat(), -Random.nextFloat() * .9f, 14f + Random.nextInt(22), .9f + Random.nextFloat() * .7f, Random.nextFloat() * 500 - 250, Art.of("shape-" + listOf("flower", "leaf", "clover", "circle", "quarter", "sunburst").random()), "WYO".random()) }
        private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val r = RectF(); private var t = 0f; private val d = resources.displayMetrics.density
        init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO; ValueAnimator.ofFloat(0f, 2.2f).apply { duration = 3200; interpolator = null; addUpdateListener { t = it.animatedValue as Float; invalidate() }; start() } }
        override fun onDraw(c: Canvas) { if (t >= 2.2f) return; for (b in bits) { val y = (b.from + t * b.fast) * height; val s = b.size * d; if (y < -s || y > height + s) continue; c.save(); c.translate(b.x * width, y); c.rotate(b.turn * t); r.set(-s / 2, -s / 2, s / 2, s / 2); Pic.paint(p, b.ink, r); b.art.draw(c, r, p); c.restore() } }
    }
}
private const val WRAP = android.view.ViewGroup.LayoutParams.WRAP_CONTENT
