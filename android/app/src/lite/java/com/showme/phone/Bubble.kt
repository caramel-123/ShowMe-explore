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
    private var open: LinearLayout? = null
    private var bar: HelpBar? = null
    private var list: LinearLayout? = null
    private var often = false
    /** The logo is as small as in the bar. Its window is a little bigger, so it stays easy to hit. */
    private val at by lazy { LayoutParams(dp(52), dp(52), LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; title = "ShowMe logo" } }
    private fun dp(v: Int) = Ui.dp(this, v)

    override fun onBind(i: Intent?) = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("logo", "Floating logo", NotificationManager.IMPORTANCE_MIN))
        startForeground(2, Notification.Builder(this, "logo").setSmallIcon(R.drawable.ic_note).setContentTitle("ShowMe is ready to help").setContentText("Tap the floating logo when you need help.").build())
        if (!Engine.ready(this)) { stopSelf(); return START_NOT_STICKY }
        live = this; add(); return START_STICKY
    }
    override fun onDestroy() { shrink(); live = null; main.removeCallbacksAndMessages(null); view?.let { wm.removeView(it) }; view = null; super.onDestroy() }
    override fun onConfigurationChanged(c: android.content.res.Configuration) { super.onConfigurationChanged(c); shrink(); view?.let { keepInside(); wm.updateViewLayout(it, at) } }
    /** Out of the way while a guide, the help bar or ShowMe itself is on the screen. */
    fun refresh() { view?.visibility = if (!inside && !CardService.open && open == null) View.VISIBLE else View.GONE }

    private fun screen(): Rect = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { Rect(0, 0, it.x, it.y) }
    private fun keepInside() { val s = screen(); at.x = at.x.coerceIn(0, maxOf(0, s.width() - at.width)); at.y = at.y.coerceIn(dp(30), maxOf(dp(30), s.height() - at.height - dp(48))) }

    @SuppressLint("ClickableViewAccessibility")
    private fun add() {
        if (view != null) return
        val v = FrameLayout(this).apply { contentDescription = "ShowMe. Tap for help. Drag to move."; isClickable = true; addView(Ui.logo(this@BubbleService), FrameLayout.LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL), Gravity.CENTER)); setOnClickListener { expand() } }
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
            addView(Ui.text(this@BubbleService, "✕", 24f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(28).toFloat(), Ui.GLASS_BAR) }, LinearLayout.LayoutParams(dp(56), dp(56)))
            addView(Ui.text(this@BubbleService, "Remove", 14f, Ui.WHITE, true).apply { setShadowLayer(4f, 0f, 1f, 0xCC000000.toInt()) }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(4) }) }
        wm.addView(t, LayoutParams(dp(110), dp(90), LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCHABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START; x = bx - dp(55); y = by - dp(28); title = "ShowMe remove" })
        trash = t; t.alpha = 0f; t.animate().alpha(1f).setDuration(150)
    }
    private fun over(yes: Boolean) { if (yes == on) return; on = yes; val c = (trash as? LinearLayout)?.getChildAt(0) ?: return; c.background = Ui.box(dp(28).toFloat(), if (yes) 0xE6FF453A.toInt() else Ui.GLASS_BAR); c.animate().scaleX(if (yes) 1.18f else 1f).scaleY(if (yes) 1.18f else 1f).setDuration(120); if (yes) view?.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS) }
    /** Off until Start is tapped again in the ShowMe app. */
    private fun remove() { android.widget.Toast.makeText(this, "ShowMe is off. Open ShowMe and tap Start to bring the logo back.", android.widget.Toast.LENGTH_LONG).show(); SightService.end(this); want(this, false) }

    /** The logo opens into the help bar, at the height where the logo is. */
    @SuppressLint("ClickableViewAccessibility")
    fun expand() {
        if (open != null) return
        often = false; val s = screen()
        val b = HelpBar(this, { rows() }, { shrink() }, { talk() }, { often = !often; rows() }) { g -> shrink(); Engine.begin(this, g) }
        val l = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), dp(10), dp(8), dp(8)) }
        val box = object : ScrollView(this) { override fun onMeasure(w: Int, h: Int) = super.onMeasure(w, View.MeasureSpec.makeMeasureSpec(dp(330), View.MeasureSpec.AT_MOST)) }.apply { background = Ui.box(dp(22).toFloat(), Ui.BAR); clipToOutline = true; addView(l) }
        val v = object : LinearLayout(this) {
            override fun dispatchKeyEvent(e: KeyEvent): Boolean { if (e.keyCode == KeyEvent.KEYCODE_BACK) { if (e.action == KeyEvent.ACTION_UP) shrink(); return true }; return super.dispatchKeyEvent(e) }
            override fun dispatchTouchEvent(e: MotionEvent): Boolean { if (e.actionMasked == MotionEvent.ACTION_OUTSIDE) { shrink(); return true }; return super.dispatchTouchEvent(e) }
        }.apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), dp(8), dp(8), dp(8)); clipToPadding = false; clipChildren = false
            addView(box, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(8) }); addView(b, LinearLayout.LayoutParams(MATCH_PARENT, dp(52))) }
        val p = LayoutParams(MATCH_PARENT, WRAP_CONTENT, LayoutParams.TYPE_APPLICATION_OVERLAY, LayoutParams.FLAG_NOT_TOUCH_MODAL or LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.BOTTOM; title = "ShowMe help"; @Suppress("DEPRECATION") softInputMode = LayoutParams.SOFT_INPUT_ADJUST_RESIZE or LayoutParams.SOFT_INPUT_STATE_HIDDEN
            y = if (CardService.open) 0 else (s.height() - (at.y + at.height / 2) - dp(34) - dp(26)).coerceIn(0, s.height() - dp(220)) }
        open = v; bar = b; list = l; rows(); CardService.live?.aside(true)
        // With the keyboard open the bar sits right on top of it.
        b.focused = { on -> if (on && p.y != 0 && open === v) { p.y = 0; wm.updateViewLayout(v, p) } }
        wm.addView(v, p); refresh()
        b.pivotX = (at.x + at.width / 2).toFloat(); b.pivotY = dp(32).toFloat(); b.scaleX = .16f; b.scaleY = .7f; b.alpha = .2f; b.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(190)
    }
    /** Only the logo is left. */
    fun shrink() { val v = open ?: return; bar?.hideKeys(); open = null; bar = null; list = null; wm.removeView(v); refresh(); if (!inside) CardService.live?.aside(false) }

    private fun rows() {
        val l = list ?: return; val t = bar?.text.orEmpty(); l.removeAllViews()
        val hits = if (t.isBlank()) emptyList() else Search.ranked(t).orEmpty().map { it.first }.take(5)
        val show = if (t.isNotBlank()) hits else if (often) OFTEN.mapNotNull { id -> GUIDES.firstOrNull { it.id == id } } else emptyList()
        (l.parent as View).visibility = if (show.isEmpty() && t.length < 3) View.GONE else View.VISIBLE
        l.addView(Ui.text(this, if (show.isEmpty()) "Nothing found. Try “brightness”, “wifi” or “call”." else if (t.isNotBlank()) "Tap what you need" else "Things people often ask", 14f, Ui.SUB, true).apply { setPadding(dp(8), dp(2), dp(8), dp(6)) })
        show.forEach { g -> l.addView(GuideRow(this, g, false, true) { bar?.start(g) }) }
    }
    /** What the person said. */
    fun heard(i: Intent?) { expand(); bar?.heard(i) }
    private fun talk() { TalkActivity.shown = false; launch(Intent(this, TalkActivity::class.java)) { TalkActivity.shown } }

    /** Some phones, such as Xiaomi, stop apps from opening a screen from a floating button until one more permission is on. Say so instead of doing nothing. */
    fun launch(i: Intent, worked: () -> Boolean) {
        shrink(); try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
        main.postDelayed({ if (!worked()) blocked() }, 1500)
    }
    private fun blocked() {
        getSharedPreferences("showme", 0).edit().putBoolean("popupBlocked", true).apply()
        val c = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(14), dp(16), dp(14)); background = Ui.box(dp(20).toFloat(), Ui.CARD) }
        c.addView(Ui.text(this, "Your phone stopped ShowMe from opening", 19f, Ui.WHITE, true))
        c.addView(Ui.text(this, "Open the <b>ShowMe Easy</b> app yourself. The yellow box at the top shows how to fix it.", 17f, 0xFFCCCCCC.toInt()), LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(6) })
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
