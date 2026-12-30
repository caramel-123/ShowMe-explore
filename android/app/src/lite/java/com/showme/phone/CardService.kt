package com.showme.phone

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.UiModeManager
import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.util.Log
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.Toast
import java.util.Locale
import kotlin.math.abs

/**
 * A guide on top of other apps: the step card, the dot on the thing to tap and the help bar.
 * SightService sees the page, Flow says which step belongs to it, and this shows that step. So it also follows when the person goes back.
 * Settings hides floating pieces to keep people safe. There the step moves to the small window (WindowActivity).
 */
class CardService : Service() {
    companion object { var open = false; var live: CardService? = null }
    private val wm by lazy { getSystemService(Context.WINDOW_SERVICE) as WindowManager }
    private val main = Handler(Looper.getMainLooper())
    private var guide: Guide? = null
    /** In a game: it only follows. The card and the dot come when the person is stuck. */
    private var quiz = false
    fun help() { if (!quiz || !dark) return; dark = false; val a = aim ?: return; aim = null; show(a); SightService.live?.again() }
    private var dark = false        // nothing of it is on the screen
    private var flow: Flow? = null
    private var aim: Aim? = null
    private var shownAt = 0L
    private var keys = 0            // height of the keyboard, 0 when it is closed
    private var card: StepCard? = null
    private var ring: Dot? = null
    private var arrow: Swipe? = null
    private var bar: GuideBar? = null
    private var cardDrag: Drag? = null
    private var barDrag: Drag? = null
    private var probe: View? = null
    private var hidden = 0          // how many looks in a row ShowMe's own card was not on the screen
    private var out = 0             // how many looks in a row it was
    private var hides = false       // this phone hides floating pieces in Settings
    private var high = true         // on the Home Screen: which end the card is at, so every icon gets seen
    private var aside = false
    private var asked = false
    private var toasts = false
    private var before: Any? = null // the setting as it was
    private var latest: Any? = null
    private var still = 0
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var waiting = ""

    override fun onBind(i: Intent?) = null
    override fun onCreate() {
        super.onCreate(); learn()
        tts = TextToSpeech(this) { ttsReady = it == TextToSpeech.SUCCESS; if (ttsReady) { tts?.language = Locale.US; tts?.setSpeechRate(.9f); if (waiting.isNotEmpty()) speak(waiting) } }
    }
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("guide", "Guide is open", NotificationManager.IMPORTANCE_LOW))
        startForeground(1, Notification.Builder(this, "guide").setSmallIcon(R.drawable.ic_note).setContentTitle("Showme is helping you").setContentText("Tap Stop on the bar when you are done.").build())
        val g = GUIDES.firstOrNull { it.id == i?.getStringExtra("guide") }; val eye = SightService.live
        if (g == null || eye == null || !Engine.ready(this)) { stopSelf(); return START_NOT_STICKY }
        main.removeCallbacksAndMessages(null); guide = g; quiz = i?.getBooleanExtra("quiz", false) == true; dark = quiz && GameService.live?.hinted != true; open = true; live = this; aside = false; BubbleService.live?.refresh(); build()
        WindowActivity.live?.finishAndRemoveTask(); hidden = 0; out = 0; high = true; asked = false; toasts = false; aim = null; before = setting(); latest = before; still = 0
        flow = Flow.of(g, ::dp, bars().second).also { it.top = bars().first; it.names = names }; card?.visibility = if (dark) View.GONE else View.VISIBLE; if (dark) listOf(bar, ring, arrow).forEach { it?.visibility = View.GONE }; show(flow!!.first()); eye.watch(::windows, ::glow, ::saw); main.postDelayed(watch, 1000)
        return START_NOT_STICKY
    }
    override fun onDestroy() {
        open = false; live = null; SightService.live?.rest(); WindowActivity.live?.finishAndRemoveTask(); BubbleService.live?.refresh(); main.removeCallbacksAndMessages(null); tts?.shutdown()
        listOf(ring, card, bar, probe, arrow).forEach { v -> v?.let { wm.removeView(it) } }; ring = null; arrow = null; card = null; bar = null; probe = null
        super.onDestroy()
    }

    /* ---------- following the page ---------- */
    private fun saw(l: Look) {
        val f = flow ?: return; if (f.at >= f.size || aside) return
        // Showme's own page is still there, or was a moment ago: that is not the app.
        if (BubbleService.inside || SystemClock.uptimeMillis() - Engine.outAt < 500) { main.removeCallbacks(more); main.postDelayed(more, 420); return }
        // Where Settings hides the card, the page behind it counts at once.
        val gone = covered(l); l.without(if (gone) listOfNotNull(WindowActivity.live?.where()) else windows(), !gone)
        // On a phone that hides it there, a card in plain sight means the person has left Settings.
        if (f is SettingsFlow) { f.away = hides && !gone && out >= 3; f.deep = gone && hidden >= 2 }
        val a = f.see(l, keys)
        if (resources.getBoolean(R.bool.practice)) Log.d("ShowMeSees", "${guide?.id} at=${f.at} aim=${a?.step} '${a?.say}' keys=$keys box=${a?.box?.let { "${it.left.toInt()},${it.top.toInt()},${it.right.toInt()},${it.bottom.toInt()}" }} | " + l.lines.joinToString(" / ") { (if (l.isTitle(it)) "#" else "") + it.t }.take(600))
        if (a != null) show(a, l)
        // A few typed letters are too small to notice as a new page, so with the keyboard open it looks again and again.
        if (keys > 0) { main.removeCallbacks(later); main.postDelayed(later, 1500) }
        if (a != null && !f.lost) unsure = 0
        // Not clear yet, or the thing to tap was not found. A page that stands still sends nothing new: look again a few times.
        else if (unsure++ < 8) { main.removeCallbacks(more); main.postDelayed(more, 420) }
    }
    private var unsure = 0
    /** The names of all apps on this phone. Three of them on one page: that is a Home Screen. */
    @Volatile private var names: Set<String> = emptySet()
    private fun learn() = Thread { try { names = packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).map { Line.tidy(it.loadLabel(packageManager).toString()) }.filter { it.length > 2 }.toSet() } catch (_: Exception) {}; flow?.names = names }.start()
    private val more = Runnable { SightService.live?.again() }
    private val later = Runnable { SightService.live?.again() }
    private fun show(a: Aim, l: Look? = null) {
        val g = guide ?: return; val c = card ?: return; val old = aim; aim = a
        if (a.done) { finish(g); return }
        if (dark) { if (old?.step != a.step && resources.getBoolean(R.bool.practice)) Log.d("ShowMe", "quiz|${g.id}|${a.step}"); return }
        val news = old == null || old.step != a.step || old.say != a.say
        if (news || old?.more != a.more) {
            c.set("${a.step + 1}", "", a.say, a.more, 0, "")
            bar?.set("Step ${a.step + 1} of ${flow!!.size}: ${g.name}", false); shownAt = SystemClock.uptimeMillis()
        }
        // Nothing found on the Home Screen: perhaps the card is on top of it. Look from the other end.
        if (a.step == 0 && a.box == null && l != null && old?.box == null) { high = !high }
        val cut = if (WindowActivity.live != null && a.box != null && a.box.width() > a.box.height() * 2) l?.cut(WindowActivity.live?.where()?.takeIf { it.left > dp(90) && it.top < a.box.bottom && it.bottom > a.box.top }?.let { RectF(a.box.left, a.box.top, it.left - dp(4).toFloat(), a.box.bottom) } ?: a.box) else null
        WindowActivity.show(a.step + 1, flow!!.size, words(a), cut)
        place(a)
        if (news) { if (toasts) Toast.makeText(this, c.spoken, Toast.LENGTH_LONG).show(); speak(c.spoken) }
        if (news && resources.getBoolean(R.bool.practice)) Log.d("ShowMe", "${g.id}|${a.step}|${a.spot}|${c.spoken}")
    }
    private fun words(a: Aim) = if (a.more.isEmpty()) a.say else a.say + "<br><small>" + a.more + "</small>"
    private fun finish(g: Guide) {
        SightService.live?.rest(); main.removeCallbacks(watch)
        getSharedPreferences("showme", 0).run { edit().putStringSet("done", HashSet(getStringSet("done", emptySet())!!) + g.id).apply() }
        if (quiz) { GameService.live?.solved(g.id); listOf(card, bar, ring, arrow).forEach { it?.visibility = View.GONE }; stopSelf(); return }
        // No page at the end: the bar says it for a moment, then everything leaves by itself.
        card?.visibility = View.GONE; ring?.visibility = View.GONE; arrow?.visibility = View.GONE; bar?.set("Well done!", true); bar?.visibility = View.VISIBLE
        bar?.let { b -> val (_, h) = screen(); wm.updateViewLayout(b, (b.layoutParams as LayoutParams).apply { x = 0; y = h - bars().second - dp(62) }) }
        WindowActivity.show(0, 0, "You did it: <b>${g.name}</b>.", null); speak("Well done! You did it: ${g.name}.")
        if (resources.getBoolean(R.bool.practice)) Log.d("ShowMe", "${g.id}|${flow!!.size}|null|Well done!")
        main.postDelayed({ stopSelf() }, 5000)
    }

    /** Is ShowMe's own card or bar really in the picture? The orange flower and the logo are easy to recognise. Nothing: it has only just moved. */
    private fun visible(l: Look): Boolean? {
        if (SystemClock.uptimeMillis() - shownAt < 450) return null
        val c = card ?: return null; val b = bar ?: return null; val onCard = c.visibility == View.VISIBLE; if (!onCard && b.visibility != View.VISIBLE) return null
        val p = (if (onCard) c else b).layoutParams as LayoutParams; val px = if (onCard) l.color(p.x + dp(StepCard.MARK_X), p.y + dp(StepCard.MARK_Y)) else l.color(p.x + dp(8 + 10 + 3), p.y + dp(4 + 26))
        return Color.red(px) > 200 && Color.green(px) in 110..235 && Color.blue(px) < 110
    }
    /** Settings can hide everything that floats, to keep people safe. Then the step moves to the small window. Outside Settings it comes back. */
    private fun covered(l: Look): Boolean {
        val there = visible(l) ?: return hidden >= 2
        hidden = if (there) 0 else hidden + 1; out = if (there) out + 1 else 0
        if (there) { toasts = false; if (out >= 2) WindowActivity.live?.finishAndRemoveTask(); return false }
        if (!hides) getSharedPreferences("showme", 0).edit().putBoolean("hides", true).apply(); hides = true
        if (hidden < 2) SightService.live?.again()
        if (hidden < 2 || asked || WindowActivity.live != null || flow !is SettingsFlow) return true // only Settings needs the small window
        asked = true
        try { startActivity(Intent(this, WindowActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)) } catch (_: Exception) {}
        // Xiaomi may refuse the window until a permission is on. Then the steps are said aloud and shown as short messages.
        main.postDelayed({ if (WindowActivity.live == null) { toasts = true; getSharedPreferences("showme", 0).edit().putBoolean("popupBlocked", true).apply(); card?.let { Toast.makeText(this, it.spoken, Toast.LENGTH_LONG).show() } } else aim?.let { show(it) } }, 1800)
        return true
    }
    /** The small window opened or closed. */
    fun windowed(on: Boolean) { if (on) aim?.let { WindowActivity.show(it.step + 1, flow?.size ?: 0, words(it), null) } else { asked = false; hidden = 0 }; aim?.let { if (!it.done) place(it) }; SightService.live?.again() }

    /** Looks whether the setting itself changed and then stayed the same, so a slider can be moved in peace. */
    private val watch = object : Runnable { override fun run() {
        val f = flow ?: return; val now = setting(); still = if (now == latest) still + 1 else 0; latest = now
        // Already as loud as it can go: then pressing the button changes nothing, so say it.
        if (guide?.id == "yt-loud" && f is AppFlow && f.note == null && f.at == f.size - 1 && now == before && now == getSystemService(AudioManager::class.java).getStreamMaxVolume(AudioManager.STREAM_MUSIC)) { f.note = "The sound is <b>already as loud</b> as it can go."; SightService.live?.again() }
        if (now != null && now != before && f.at >= f.size - 2 && still >= 2) show(Aim(f.size, "", done = true)) else main.postDelayed(this, 700)
    } }
    private fun setting(): Any? = try { val r = contentResolver; val a = getSystemService(AudioManager::class.java)
        when (guide?.id) {
            "bright" -> Settings.System.getInt(r, Settings.System.SCREEN_BRIGHTNESS)
            "text" -> Settings.System.getFloat(r, Settings.System.FONT_SCALE, 1f)
            "volume" -> a.getStreamVolume(AudioManager.STREAM_RING)
            "yt-loud" -> a.getStreamVolume(AudioManager.STREAM_MUSIC)
            "dark" -> getSystemService(UiModeManager::class.java).nightMode
            "wall" -> WallpaperManager.getInstance(this).getWallpaperId(WallpaperManager.FLAG_SYSTEM)
            "wifi" -> getSystemService(ConnectivityManager::class.java).let { it.getNetworkCapabilities(it.activeNetwork)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true }
            "battery" -> getSystemService(PowerManager::class.java).isPowerSaveMode
            "lock" -> getSystemService(KeyguardManager::class.java).isDeviceSecure
            "lang" -> android.content.res.Resources.getSystem().configuration.locales[0].toLanguageTag()
            "time" -> Settings.Global.getInt(r, Settings.Global.AUTO_TIME)
            else -> null
        } } catch (_: Exception) { null }

    /* ---------- windows ---------- */
    private fun build() {
        if (card != null) return
        card = StepCard(this, {}, { speak(card!!.spoken, true) }, null)
        // A tap in another app arrives without a place. It is only used to count chosen people.
        cardDrag = Drag(wm, card!!, {}) { e -> if (e.actionMasked == MotionEvent.ACTION_OUTSIDE) { flow?.tapped(); main.postDelayed(more, 1000); main.removeCallbacks(later); main.postDelayed(later, 2700) } }.also { it.start() }
        bar = GuideBar(this, { BubbleService.live?.expand() }, { BubbleService.live?.home() }, { stopSelf() }); barDrag = Drag(wm, bar!!, {}).also { it.start() }
        // Android ignores taps that go through a solid window. At this see-through level the tap reaches the app.
        arrow = Swipe(this); wm.addView(arrow, lp(dp(90), dp(220), LayoutParams.FLAG_NOT_TOUCHABLE).apply { gravity = Gravity.TOP or Gravity.START }); arrow!!.visibility = View.GONE
        ring = Dot(this); wm.addView(ring, lp(1, 1, LayoutParams.FLAG_NOT_TOUCHABLE).apply { gravity = Gravity.TOP or Gravity.START; alpha = .8f })
        wm.addView(card, lp(screen().first, LayoutParams.WRAP_CONTENT, LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH).apply { gravity = Gravity.TOP or Gravity.START })
        wm.addView(bar, lp(screen().first, LayoutParams.WRAP_CONTENT, 0).apply { gravity = Gravity.TOP or Gravity.START; y = screen().second - bars().second - dp(62) })
        // An empty sliver that cannot be touched. It only learns how tall the keyboard is.
        if (Build.VERSION.SDK_INT >= 30) probe = View(this).also { v ->
            v.setOnApplyWindowInsetsListener { _, n -> val k = n.getInsets(WindowInsets.Type.ime()).bottom; if (k != keys) { keys = k; aim?.let { if (!it.done) place(it) }; SightService.live?.again() }; n }
            wm.addView(v, LayoutParams(1, LayoutParams.MATCH_PARENT, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_ALT_FOCUSABLE_IM or LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT)
                .apply { title = "ShowMe keyboard"; gravity = Gravity.START; alpha = 0f; setFitInsetsTypes(0) })
        }
    }
    private fun lp(w: Int, h: Int, extra: Int) = LayoutParams(w, h, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_LAYOUT_NO_LIMITS or extra, PixelFormat.TRANSLUCENT)
        .apply { title = "ShowMe guide"; if (Build.VERSION.SDK_INT >= 28) layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
    private fun screen(): Pair<Int, Int> = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds.let { it.width() to it.height() } else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { it.x to it.y }

    /** Heights of the phone's top bar and bottom bar. */
    private fun bars(): Pair<Int, Int> = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.windowInsets.let { i -> i.getInsetsIgnoringVisibility(WindowInsets.Type.statusBars() or WindowInsets.Type.displayCutout()).top to i.getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars()).bottom }
        else size("status_bar_height") to size("navigation_bar_height")
    private fun size(n: String) = resources.getIdentifier(n, "dimen", "android").let { if (it > 0) resources.getDimensionPixelSize(it) else 0 }

    private fun rect(v: View?): Rect? { if (v == null || v.visibility != View.VISIBLE) return null; val p = v.layoutParams as LayoutParams; val w = if (p.width > 0) p.width else v.width; val h = if (p.height > 0) p.height else v.height; return Rect(p.x, p.y, p.x + w, p.y + h) }
    /** ShowMe's own windows, whose words are not part of the page. Where Settings hides them, the page behind them counts. */
    private fun windows(): List<Rect> = (if (hidden >= 2) emptyList() else listOfNotNull(rect(card), rect(bar), rect(arrow))) + listOfNotNull(WindowActivity.live?.where(), GameService.live?.where())
    /** The dot that fades in and out. */
    private fun glow(): List<Rect> = listOfNotNull(rect(ring), rect(arrow))

    /** The help bar opened on top: step aside until it closes. */
    fun aside(on: Boolean) { aside = on; if (on) listOf(card, bar, ring, arrow).forEach { it?.visibility = View.GONE } else if (dark) return else if (aim?.done == true) bar?.visibility = View.VISIBLE else { aim?.let { place(it) }; SightService.live?.again() } }

    /** The step above the help bar, and both out of the way of the thing to tap. */
    private fun place(a: Aim) {
        if (aside || dark) return
        val (w, h) = screen(); val (sb, nb) = bars(); val r = ring ?: return; val c = card ?: return; val b = bar ?: return
        val spot = a.spot; val barHigh = dp(62); val cardHigh = c.tall(w); val top = sb + dp(54); val pip = WindowActivity.live != null
        fun x(v: Int) = (if (v < 0) w + dp(v) else dp(v)).toFloat()
        val button = a.box ?: when {
            spot == null -> null
            spot == Spot.SEND && keys > 0 -> (h - keys).toFloat().let { RectF(w * .86f, it - dp(64), w * .999f, it) }
            spot.low -> RectF(x(spot.l), (h - nb - dp(spot.t)).toFloat(), x(spot.r), (h - nb - dp(spot.b)).toFloat())
            spot.b > 0 -> RectF(x(spot.l), (sb + dp(spot.t)).toFloat(), x(spot.r), (sb + dp(spot.b)).toFloat())
            else -> null
        }
        fun covers(y: Int, high: Int) = button != null && y < button.bottom && button.top < y + high
        // Apps have their own buttons at the very bottom, and Messenger its message box. They stay free: the person needs them, and they tell ShowMe which page this is.
        val lift = if (flow !is SettingsFlow && a.step > 0) dp(62) else 0
        val cp = c.layoutParams as LayoutParams; cp.height = cardHigh; val bp = b.layoutParams as LayoutParams; val low = (if (keys > 0) h - keys else h - nb - barHigh) - lift - cardHigh
        val lost = a.step == 0 && a.box == null; val under = (h * .455f).toInt(); val away = a.up > 0
        if (cardDrag?.used != true || covers(cp.y, cardHigh)) { cp.x = 0; cp.y = when {
            lost -> if (high) top else low
            spot == Spot.MESSAGES -> top
            a.up == 2 && !covers(under, cardHigh + barHigh) -> under
            a.up > 0 && !covers(top, cardHigh) -> top
            !covers(low, cardHigh) -> low
            button == null || button.top > top + cardHigh -> top
            else -> (button.bottom + dp(4)).toInt() } }
        // On the Home Screen the bar stays with the card, so it never hides the row of apps at the bottom.
        if (barDrag?.used != true || covers(bp.y, barHigh)) { bp.x = 0; bp.y = h - nb - barHigh - lift
            if (lost && high || away && cp.y < h / 2 || covers(bp.y, barHigh)) bp.y = if (!covers(cp.y + cardHigh - dp(8), barHigh) && cp.y < h / 2) cp.y + cardHigh - dp(8) else button?.let { (it.top - barHigh).toInt() } ?: bp.y
            if (bp.y < cp.y + cardHigh - dp(10) && cp.y < bp.y + barHigh - dp(10)) bp.y = cp.y - barHigh + dp(8) }
        c.visibility = if (pip) View.GONE else View.VISIBLE; b.visibility = if (keys > 0 || quiz) View.GONE else View.VISIBLE // the keyboard needs the room
        wm.updateViewLayout(c, cp); wm.updateViewLayout(b, bp)
        val end = if (cp.y > h / 2 || spot == Spot.MESSAGES && false) cp.y + dp(2) else if (keys > 0) h - keys else h - nb - barHigh - lift
        // Only a guessed area can be too small to point at. A real button is pointed at, however small.
        val at = button ?: (if (spot == null) null else RectF(x(spot.l), maxOf(sb + dp(spot.t), if (cp.y < h / 2) cp.y + cardHigh - dp(10) else 0).toFloat(), x(spot.r), end.toFloat()))?.takeIf { it.height() > dp(34) }
        r.visibility = if (at == null) View.GONE else View.VISIBLE
        // Which way to swipe, between the card and the bar
        arrow?.let { s -> s.visibility = if (a.swipe != 0 && at == null && !pip) View.VISIBLE else View.GONE
            if (a.swipe != 0) { val upper = cp.y < h / 2; val from = if (upper) maxOf(cp.y + cardHigh, if (bp.y < h / 2) bp.y + barHigh else 0) else sb; val to = if (upper) (if (bp.y > h / 2) bp.y else h - nb) else minOf(cp.y, bp.y); val free = (from + to) / 2; wm.updateViewLayout(s, (s.layoutParams as LayoutParams).apply { x = w / 2 - dp(45); y = free - dp(110) }) } }
        if (at != null) { val (cx, cy) = Ui.spot(at); wm.updateViewLayout(r, (r.layoutParams as LayoutParams).apply { width = dp(40); height = dp(40); x = cx.toInt() - dp(20); y = cy.toInt() - dp(20) }) }
        if (resources.getBoolean(R.bool.practice)) Log.d("ShowMeDot", "${guide?.id}|${a.step}|" + (at?.let { Ui.spot(it) }?.let { "${it.first.toInt()},${it.second.toInt()}" } ?: "none") + "|card ${cp.y}-${cp.y + cardHigh}|bar ${bp.y}-${bp.y + barHigh}")
    }
    private fun speak(t: String, always: Boolean = false) { waiting = t; if (ttsReady && (always || getSharedPreferences("showme", 0).getBoolean("voice", true))) tts?.speak(t, TextToSpeech.QUEUE_FLUSH, null, "step") }
    private fun dp(v: Int) = Ui.dp(this, v)

    /** An arrow that keeps moving up: swipe this way. */
    private class Swipe(c: Context) : View(c) {
        private val d = resources.displayMetrics.density; private val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { strokeCap = android.graphics.Paint.Cap.ROUND; strokeJoin = android.graphics.Paint.Join.ROUND }
        override fun onDraw(c: Canvas) {
            val t = (SystemClock.uptimeMillis() % 1400) / 1400f; val y = height * (.82f - .62f * t); val a = (255 * minOf(1f, minOf(t * 4, (1 - t) * 3))).toInt(); val x = width / 2f
            p.style = android.graphics.Paint.Style.FILL; p.color = Ui.ORANGE; p.alpha = a / 3; c.drawCircle(x, y + 34 * d, 9 * d, p); p.alpha = a; c.drawCircle(x, y + 12 * d, 13 * d, p)
            p.style = android.graphics.Paint.Style.STROKE; p.strokeWidth = 6 * d; p.color = Ui.SUN; p.alpha = a; val path = android.graphics.Path().apply { moveTo(x - 16 * d, y - 6 * d); lineTo(x, y - 22 * d); lineTo(x + 16 * d, y - 6 * d) }; c.drawPath(path, p)
            if (visibility == VISIBLE) postInvalidateDelayed(33)
        }
    }
    private class Dot(c: Context) : View(c) {
        private val d = resources.displayMetrics.density; private val r = RectF()
        override fun onDraw(c: Canvas) {
            r.set(0f, 0f, width.toFloat(), height.toFloat()); Ui.dot(c, r, d)
            if (visibility == VISIBLE) postInvalidateDelayed(33)
        }
    }
}
