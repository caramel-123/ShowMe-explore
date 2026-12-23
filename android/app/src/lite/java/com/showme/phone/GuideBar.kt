package com.showme.phone

import android.annotation.SuppressLint
import android.content.Context
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import kotlin.math.abs

/** The help bar during a guide, as on the Mac: logo, the step you are on, Stop. Tapping the text asks something new. */
class GuideBar(c: Context, ask: () -> Unit, stop: () -> Unit) : FrameLayout(c) {
    private val text = Ui.text(c, "", 16f, 0xFFD1D1D6.toInt()).apply { maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; gravity = Gravity.CENTER_VERTICAL; background = Ui.box(Ui.dp(c, 20).toFloat(), 0xB32E2E33.toInt()); setPadding(Ui.dp(c, 16), 0, Ui.dp(c, 12), 0); isClickable = true; setOnClickListener { ask() } }
    private val end = Ui.button(c, "Stop", Ui.FILL, Ui.WHITE, 15f, stop)
    init {
        fun dp(v: Int) = Ui.dp(c, v)
        clipToPadding = false; clipChildren = false; setPadding(dp(8), dp(4), dp(8), dp(6))
        addView(LinearLayout(c).apply {
            gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(28).toFloat(), Ui.GLASS_BAR); setPadding(dp(10), dp(6), dp(7), dp(6))
            addView(Ui.logo(c), LinearLayout.LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL)))
            addView(text, LinearLayout.LayoutParams(0, dp(40), 1f).apply { marginStart = dp(7) })
            addView(end, LinearLayout.LayoutParams(dp(66), dp(40)).apply { marginStart = dp(7) })
        }, LayoutParams(-1, dp(52)))
    }
    fun set(t: String, done: Boolean) { text.text = t; text.setTextColor(if (done) Ui.WHITE else 0xFFD1D1D6.toInt()); end.text = if (done) "Done" else "Stop"; end.setTextColor(if (done) Ui.INK else Ui.WHITE); end.background = Ui.dp(context, 26).toFloat().let { if (done) Ui.glow(it) else Ui.box(it, Ui.FILL) } }
}

/** Lets a floating piece be dragged by any spot that is not a button. It stays where it is put. */
class Drag(private val wm: WindowManager, private val v: View, private val moved: () -> Unit, private val other: (MotionEvent) -> Unit = {}) {
    var used = false
    @SuppressLint("ClickableViewAccessibility")
    fun start() {
        var x0 = 0f; var y0 = 0f; var px = 0; var py = 0; var on = false; val slop = ViewConfiguration.get(v.context).scaledTouchSlop
        v.setOnTouchListener { _, e ->
            val p = v.layoutParams as WindowManager.LayoutParams; val d = v.resources.displayMetrics
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { x0 = e.rawX; y0 = e.rawY; px = p.x; py = p.y; on = false }
                MotionEvent.ACTION_MOVE -> { if (!on && (abs(e.rawX - x0) > slop || abs(e.rawY - y0) > slop)) on = true
                    if (on) { used = true; p.x = (px + e.rawX - x0).toInt().coerceIn(-v.width / 2, d.widthPixels - v.width / 2); p.y = (py + e.rawY - y0).toInt().coerceIn(0, maxOf(0, d.heightPixels - v.height / 2)); wm.updateViewLayout(v, p); moved() } }
                else -> other(e)
            }
            true
        }
    }
}
