package com.showme.phone

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.graphics.Rect
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import kotlin.math.abs

/** Puts the logo back after the phone restarts or ShowMe is updated. */
class StartAgain : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { if (i.action == Intent.ACTION_BOOT_COMPLETED || i.action == Intent.ACTION_MY_PACKAGE_REPLACED) try { BubbleService.start(c) } catch (_: Exception) {} } }

/** The floating ShowMe logo, like the small one on the Mac. Drag it anywhere. Tap it and it opens into the help bar, tap it again and only the logo is left. */
class BubbleService : Service() {
    companion object {
        var live: BubbleService? = null
        /** ShowMe's own screen is open. */
        var inside = false; set(v) { field = v; if (v) live?.shrink(); live?.refresh(); CardService.live?.aside(v) }
        /** On after Start, off after Turn off. */
        fun wanted(c: Context) = c.getSharedPreferences("showme", 0).getBoolean("started", false)
        fun want(c: Context, on: Boolean) { c.getSharedPreferences("showme", 0).edit().putBoolean("started", on).apply(); if (on) start(c) else c.stopService(Intent(c, BubbleService::class.java)) }
        fun start(c: Context) { if (live == null && wanted(c) && Engine.ready(c)) c.startForegroundService(Intent(c, BubbleService::class.java)) }
        private val OFTEN = listOf("bright", "text", "volume", "wifi", "battery", "video-call", "send-photo")
    }
    private val wm by lazy { getSystemService(Context.WINDOW_SERVICE) as WindowManager }
    private val main = Handler(Looper.getMainLooper())
    private var view: View? = null
    private var open: Panel? = null
    private var leaving: Panel? = null; private var glide: android.animation.ValueAnimator? = null
    private var bar: HelpBar? = null
    private var list: LinearLayout? = null
    private var often = false
    /** The logo is as small as in the bar. Its window is a little bigger, so it stays easy to hit. */
    private val at by lazy { LayoutParams(dp(52), dp(52), LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; title = "ShowMe logo" } }
    private fun dp(v: Int) = Ui.dp(this, v)

    override fun onBind(i: Intent?) = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("logo", "Floating logo", NotificationManager.IMPORTANCE_MIN))
        startForeground(2, Notification.Builder(this, "logo").setSmallIcon(R.drawable.ic_note).setContentTitle("Showme is ready to help").setContentText("Tap the floating logo when you need help.").build())
        if (!Engine.ready(this)) { stopSelf(); return START_NOT_STICKY }
        live = this; add(); return START_STICKY
    }
    override fun onDestroy() { shrink(); live = null; main.removeCallbacksAndMessages(null); view?.let { wm.removeView(it) }; view = null; super.onDestroy() }
    override fun onConfigurationChanged(c: android.content.res.Configuration) { super.onConfigurationChanged(c); shrink(); view?.let { keepInside(); wm.updateViewLayout(it, at) } }
    /** Out of the way while a guide, the help bar or ShowMe itself is on the screen. */
    fun refresh() { view?.visibility = if (!inside && !CardService.open && open == null && leaving == null && GameService.live == null) View.VISIBLE else View.GONE }

    private fun screen(): Rect = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { Rect(0, 0, it.x, it.y) }
    private fun keepInside() { val s = screen(); at.x = at.x.coerceIn(0, maxOf(0, s.width() - at.width)); at.y = at.y.coerceIn(dp(30), maxOf(dp(30), s.height() - at.height - dp(48))) }

    @SuppressLint("ClickableViewAccessibility")
    private fun add() {
        if (view != null) return
        val v = FrameLayout(this).apply { contentDescription = "Showme. Tap for help. Drag to move."; isClickable = true; addView(Ui.logo(this@BubbleService), FrameLayout.LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL), Gravity.CENTER)); setOnClickListener { expand() } }
        val p = getSharedPreferences("showme", 0); val s = screen(); at.x = p.getInt("logoX", s.width() - dp(60)); at.y = p.getInt("logoY", s.height() / 2); keepInside()
        var dx = 0f; var dy = 0f; var moved = false; val slop = ViewConfiguration.get(this).scaledTouchSlop; var x0 = 0f; var y0 = 0f
        v.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { dx = at.x - e.rawX; dy = at.y - e.rawY; x0 = e.rawX; y0 = e.rawY; moved = false }
                MotionEvent.ACTION_MOVE -> { if (!moved && (abs(e.rawX - x0) > slop || abs(e.rawY - y0) > slop)) { moved = true; bin(true) }; if (moved) { at.x = (e.rawX + dx).toInt(); at.y = (e.rawY + dy).toInt(); keepInside(); wm.updateViewLayout(v, at); over(near()) } }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { val drop = moved && near(); bin(false)
                    if (drop) remove() else if (moved) p.edit().putInt("logoX", at.x).putInt("logoY", at.y).apply() else if (e.actionMasked == MotionEvent.ACTION_UP) v.performClick() }
            }
            true
        }
        wm.addView(v, at); view = v; refresh()
    }

    /* ---------- dropping the logo at the bottom takes it off the screen ---------- */
    private var trash: View? = null
    private var on = false
    private fun binAt(): Pair<Int, Int> { val s = screen(); return s.width() / 2 to s.height() - dp(118) }
    private fun near(): Boolean { val (bx, by) = binAt(); return abs(at.x + at.width / 2 - bx) < dp(56) && abs(at.y + at.height / 2 - by) < dp(56) }
    private fun bin(show: Boolean) {
        if (!show) { trash?.let { wm.removeView(it) }; trash = null; on = false; return }
        if (trash != null) return; val (bx, by) = binAt()
        val t = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
            addView(Ui.text(this@BubbleService, "✕", 24f, Ui.INK, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(28).toFloat(), Ui.WHITE) }, LinearLayout.LayoutParams(dp(56), dp(56)))
            addView(Ui.text(this@BubbleService, "Remove", 14f, Ui.WHITE, true).apply { setShadowLayer(4f, 0f, 1f, 0xCC000000.toInt()) }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(4) }) }
        wm.addView(t, LayoutParams(dp(110), dp(90), LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCHABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; x = bx - dp(55); y = by - dp(28); title = "ShowMe remove" })
        trash = t; t.alpha = 0f; t.animate().alpha(1f).setDuration(150)
    }
    private fun over(yes: Boolean) { if (yes == on) return; on = yes; val c = (trash as? LinearLayout)?.getChildAt(0) ?: return; c.background = Ui.box(dp(28).toFloat(), if (yes) 0xFFFF453A.toInt() else Ui.WHITE); (c as? android.widget.TextView)?.setTextColor(if (yes) Ui.WHITE else Ui.INK); c.animate().scaleX(if (yes) 1.18f else 1f).scaleY(if (yes) 1.18f else 1f).setDuration(120); if (yes) view?.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS) }
    /** Off until Start is tapped again in the ShowMe app. */
    private fun remove() { android.widget.Toast.makeText(this, "Showme is off. Open Showme and tap Start to bring the logo back.", android.widget.Toast.LENGTH_LONG).show(); SightService.end(this); want(this, false) }

    /** The open bar and its list. A finger can drag it from any spot, also from the text box. Only the list keeps its own swipes. */
    private inner class Panel(c: Context) : LinearLayout(c) {
        private var x0 = 0f; private var y0 = 0f; private var from = 0; private var on = false; private var inList = false; private val slop = ViewConfiguration.get(context).scaledTouchSlop
        private val spot get() = layoutParams as WindowManager.LayoutParams
        var used = false
        override fun dispatchKeyEvent(e: KeyEvent): Boolean { if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) shrink(true); return true }; return super.dispatchKeyEvent(e) }
        override fun dispatchTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_OUTSIDE) { shrink(true); return true }
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.rawX; y0 = e.rawY; from = spot.y; on = false; inList = getChildAt(0).let { it.visibility == View.VISIBLE && e.y < it.bottom } }
            return super.dispatchTouchEvent(e)
        }
        private fun far(e: MotionEvent): Boolean { if (!on && !inList && (abs(e.rawX - x0) > slop || abs(e.rawY - y0) > slop)) on = true; return on }
        override fun onInterceptTouchEvent(e: MotionEvent) = e.actionMasked == MotionEvent.ACTION_MOVE && far(e)
        /** The text box may not keep the finger to itself. */
        override fun requestDisallowInterceptTouchEvent(no: Boolean) { if (inList) super.requestDisallowInterceptTouchEvent(no) }
        @SuppressLint("ClickableViewAccessibility") override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                // Up and down it stays where it is put. Sideways it follows the finger and slides back, so nothing of it is ever lost.
                MotionEvent.ACTION_MOVE -> if (far(e)) { used = true; val s = screen(); getChildAt(1).translationX = e.rawX - x0; val p = spot; p.y = (from + y0 - e.rawY).toInt().coerceIn(0, maxOf(0, s.height() - height - dp(36))); wm.updateViewLayout(this, p) }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (on) getChildAt(1).animate().translationX(0f).setDuration(180)
            }
            return true
        }
    }
    /** The logo opens into the help bar, at the height where the logo is. */
    fun expand() {
        if (open != null) return
        often = false; val s = screen()
        val b = HelpBar(this, { rows() }, { shrink(true) }, { talk() }, { often = !often; rows() }) { g -> shrink(); Engine.begin(this, g) }
        val l = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(6), dp(8), dp(6), dp(8)) }
        val box = object : ScrollView(this) { override fun onMeasure(w: Int, h: Int) = super.onMeasure(w, View.MeasureSpec.makeMeasureSpec(dp(330), View.MeasureSpec.AT_MOST)) }.apply { background = Ui.box(dp(22).toFloat(), Ui.WHITE); Ui.lift(this, 5); clipToOutline = true; addView(l) }
        val v = Panel(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), dp(8), dp(8), dp(8)); clipToPadding = false; clipChildren = false
            addView(box, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(8) }); addView(b, LinearLayout.LayoutParams(MATCH_PARENT, dp(52))) }
        val p = LayoutParams(MATCH_PARENT, WRAP_CONTENT, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_TOUCH_MODAL or LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.BOTTOM; title = "ShowMe help"; @Suppress("DEPRECATION") softInputMode = LayoutParams.SOFT_INPUT_ADJUST_RESIZE or LayoutParams.SOFT_INPUT_STATE_HIDDEN
            y = if (CardService.open) 0 else spot() }
        b.home = { home() }
        // The logo that was tapped is the logo in the bar: it glides to its place while the bar grows out of it.
        val from = if (view?.visibility == View.VISIBLE) at.x + at.width / 2f - dp(8) else -1f; b.visibility = View.INVISIBLE
        open = v; bar = b; list = l; rows(); CardService.live?.aside(true)
        // With the keyboard open the bar sits right on top of it.
        b.focused = { on -> if (on && p.y != 0 && open === v) { if (v.used) keep(b); p.y = 0; v.used = false; wm.updateViewLayout(v, p) } }
        wm.addView(v, p)
        v.viewTreeObserver.addOnPreDrawListener(object : android.view.ViewTreeObserver.OnPreDrawListener { override fun onPreDraw(): Boolean {
            v.viewTreeObserver.removeOnPreDrawListener(this); b.visibility = View.VISIBLE; val x = if (from < 0) dp(24).toFloat() else from
            val xy = IntArray(2); b.getLocationOnScreen(xy); val dy = if (from < 0) 0f else (at.y + at.height / 2f - xy[1] - b.height / 2f).coerceIn(-dp(8).toFloat(), dp(8).toFloat())
            b.merge(x, 0f); b.translationY = dy; main.postDelayed({ refresh() }, 34) // the first picture of the bar is there: now the loose logo can go
            run(0f, 1f, 340, { t -> b.merge(x, t); b.translationY = dy * (1 - t) }) {}
            return true } })
    }
    /** How far from the bottom the bar has to be, so that it is as high as the logo. */
    private fun spot(): Int { val low = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.windowInsets.getInsetsIgnoringVisibility(android.view.WindowInsets.Type.navigationBars()).bottom else resources.getIdentifier("navigation_bar_height", "dimen", "android").let { if (it > 0) resources.getDimensionPixelSize(it) else 0 }
        return (screen().height() - (at.y + at.height / 2) - dp(34) - low).coerceIn(0, screen().height() - dp(90)) }
    private fun run(a: Float, b: Float, ms: Long, each: (Float) -> Unit, end: () -> Unit) { glide?.cancel(); glide = android.animation.ValueAnimator.ofFloat(a, b).apply { duration = ms; interpolator = android.view.animation.PathInterpolator(.3f, 0f, .1f, 1f); addUpdateListener { each(it.animatedValue as Float) }
        addListener(object : android.animation.AnimatorListenerAdapter() { override fun onAnimationEnd(x: android.animation.Animator) = end() }); start() } }

    /** The logo's own place goes along with the bar that was dragged. */
    private fun keep(b: View) { val xy = IntArray(2); b.getLocationOnScreen(xy); at.y = xy[1] + dp(26) - at.height / 2; keepInside(); getSharedPreferences("showme", 0).edit().putInt("logoY", at.y).apply(); view?.let { wm.updateViewLayout(it, at) } }
    /** Only the logo is left, where the bar was dragged to. The same move backwards: the bar runs back into the logo while it glides to its spot. */
    fun shrink(soft: Boolean = false) {
        if (!soft) leaving?.let { glide?.cancel() }
        val v = open ?: return; val b = bar ?: return; val xy = IntArray(2); b.getLocationOnScreen(xy)
        if (v.used) keep(b)
        glide?.cancel(); b.hideKeys(); open = null; bar = null; list = null; if (!inside) CardService.live?.aside(false)
        if (!soft || inside || CardService.open || !v.isAttachedToWindow || !android.animation.ValueAnimator.areAnimatorsEnabled()) { wm.removeView(v); refresh(); return }
        // The keyboard no longer moves it. It stays touchable for this moment: Android makes windows that are not touchable grey.
        leaving = v; v.getChildAt(0).let { if (it.visibility == View.VISIBLE) it.visibility = View.INVISIBLE }; b.translationX = 0f; val p = v.layoutParams as LayoutParams; val to = spot(); val y0 = (to + (at.y + at.height / 2) - (xy[1] + b.height / 2)).coerceAtLeast(0)
        p.flags = p.flags or LayoutParams.FLAG_NOT_FOCUSABLE; p.y = y0; wm.updateViewLayout(v, p); val x = at.x + at.width / 2f - dp(8)
        run(1f, 0f, 300, { t -> b.merge(x, minOf(t, .999f)); val y = (to + (y0 - to) * t).toInt(); if (y != p.y && v.isAttachedToWindow) { p.y = y; wm.updateViewLayout(v, p) } }) { leaving = null; refresh(); main.postDelayed({ if (v.isAttachedToWindow) wm.removeView(v) }, 34) }
    }
    /** Press and hold on the logo in the bar: Showme's own home page. */
    fun home() { launch(Intent(this, MainActivity::class.java).putExtra("home", true).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)) { inside } }

    private fun rows() {
        val l = list ?: return; val t = bar?.text.orEmpty(); l.removeAllViews()
        val hits = if (t.isBlank()) emptyList() else Search.ranked(t).orEmpty().map { it.first }.take(6)
        val show = if (t.isNotBlank()) hits else if (often) OFTEN.mapNotNull { id -> GUIDES.firstOrNull { it.id == id } } else emptyList(); val some = show.isNotEmpty() || t.length >= 3
        (l.parent as View).visibility = if (some) View.VISIBLE else View.GONE
        if (show.isEmpty()) l.addView(Ui.text(this, "Nothing found. Try “brightness”, “photo” or “call”.", 16f, Ui.INK).apply { setPadding(dp(12), dp(8), dp(12), dp(8)) })
        show.forEachIndexed { i, g -> l.addView(GuideRow(this, g, i, false, true, true) { bar?.start(g) }) }
        // Dragged up high there is no room for the list above the bar: come down a little.
        val v = open ?: return; val p = v.layoutParams as? WindowManager.LayoutParams ?: return; val most = screen().height() - dp(330); if (some && v.isAttachedToWindow && p.y > most) { p.y = most; wm.updateViewLayout(v, p) }
    }
    /** What the person said. */
    fun heard(i: Intent?) { expand(); bar?.heard(i) }
    private fun talk() { TalkActivity.shown = false; launch(Intent(this, TalkActivity::class.java)) { TalkActivity.shown } }

    /** Some phones, such as Xiaomi, stop apps from opening a screen from a floating button until one more permission is on. Say so instead of doing nothing. */
    fun launch(i: Intent, worked: () -> Boolean) {
        shrink(); try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
        // A slow phone gets a second look before Showme says that something stopped it. When it works, the old warning goes away.
        fun fine() = worked().also { if (it) getSharedPreferences("showme", 0).edit().remove("popupBlocked").apply() }
        main.postDelayed({ if (!fine()) main.postDelayed({ if (!fine()) blocked() }, 1500) }, 1500)
    }
    private fun blocked() {
        getSharedPreferences("showme", 0).edit().putBoolean("popupBlocked", true).apply()
        val c = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(16), dp(18), dp(16)); background = Ui.box(dp(22).toFloat(), Ui.WHITE) }
        c.addView(Ui.text(this, "Your phone stopped Showme", 19f, Ui.INK, true))
        c.addView(Ui.text(this, "Open the <b>Showme Easy</b> app. It shows how to fix this.", 17f, Ui.SUB), LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(6) })
        c.addView(Ui.button(this, "OK", Ui.SUN, Ui.INK, 17f) { wm.removeView(c) }, LinearLayout.LayoutParams(MATCH_PARENT, dp(48)).apply { topMargin = dp(12) })
        wm.addView(c, LayoutParams(screen().width() - dp(24), WRAP_CONTENT, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.CENTER })
    }
}

/** The phone's own voice typing needs a screen of its own. This one is see-through and leaves as soon as the person has spoken. */
class TalkActivity : Activity() {
    companion object { var shown = false }
    private var asked = false
    override fun onResume() { super.onResume(); shown = true; if (asked) return; asked = true; try { @Suppress("DEPRECATION") startActivityForResult(HelpBar.talk(), HelpBar.TALK) } catch (_: Exception) { finish() } }
    @Deprecated("Deprecated in Java") override fun onActivityResult(q: Int, r: Int, i: Intent?) { finish(); if (i != null) BubbleService.live?.heard(i) }
}
