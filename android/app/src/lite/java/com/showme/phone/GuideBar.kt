package com.showme.phone

import android.annotation.SuppressLint
import android.content.Context
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.widget.LinearLayout
import kotlin.math.abs

/** The help bar during a guide, as on the Mac: logo, the step you are on, Stop. Tapping the text asks something new. */
class GuideBar(c: Context, ask: () -> Unit, home: () -> Unit, stop: () -> Unit) : Slab(c) {
    private val text = Ui.text(c, "", 16f, Ui.INK).apply { maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; gravity = Gravity.CENTER_VERTICAL; background = Ui.box(Ui.dp(c, 20).toFloat(), Ui.FILL); setPadding(Ui.dp(c, 16), 0, Ui.dp(c, 12), 0); isClickable = true; setOnClickListener { ask() } }
    private val end = Ui.button(c, "Stop", Ui.SUN, Ui.INK, 15f, stop)
    init {
        fun dp(v: Int) = Ui.dp(c, v)
        clipToPadding = false; clipChildren = false; setPadding(dp(8), dp(4), dp(8), dp(6))
        addView(LinearLayout(c).apply {
            gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(28).toFloat(), Ui.WHITE); Ui.lift(this, 4); setPadding(dp(10), dp(6), dp(7), dp(6))
            addView(Ui.logo(c).apply { contentDescription = "Press and hold for the Showme home page"; setOnLongClickListener { home(); true } }, LinearLayout.LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL)))
            addView(text, LinearLayout.LayoutParams(0, dp(40), 1f).apply { marginStart = dp(7) })
            addView(end, LinearLayout.LayoutParams(dp(66), dp(40)).apply { marginStart = dp(7) })
        }, LayoutParams(-1, dp(52)))
    }
    fun set(t: String, done: Boolean) { text.text = t; text.typeface = android.graphics.Typeface.create(Ui.font(context), if (done) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL); end.text = if (done) "Done" else "Stop" }
}

/** Lets a floating piece be dragged from any spot, also from a button or the words on it. A short tap still works as a tap. It stays where it is put. */
class Drag(private val wm: WindowManager, private val v: View, private val moved: () -> Unit, private val other: (MotionEvent) -> Unit = {}) {
    var used = false
    private var x0 = 0f; private var y0 = 0f; private var px = 0; private var py = 0; private var on = false; private val slop = ViewConfiguration.get(v.context).scaledTouchSlop
    private fun down(e: MotionEvent) { val p = v.layoutParams as WindowManager.LayoutParams; x0 = e.rawX; y0 = e.rawY; px = p.x; py = p.y; on = false }
    private fun far(e: MotionEvent): Boolean { if (!on && (abs(e.rawX - x0) > slop || abs(e.rawY - y0) > slop)) on = true; return on }
    @SuppressLint("ClickableViewAccessibility")
    fun start() {
        (v as? Slab)?.grab = { e -> when (e.actionMasked) { MotionEvent.ACTION_DOWN -> { down(e); false }; MotionEvent.ACTION_MOVE -> far(e); else -> false } }
        v.setOnTouchListener { _, e ->
            val p = v.layoutParams as WindowManager.LayoutParams; val d = v.resources.displayMetrics
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> down(e)
                MotionEvent.ACTION_MOVE -> if (far(e)) { used = true; p.x = (px + e.rawX - x0).toInt().coerceIn(-v.width / 2, d.widthPixels - v.width / 2); p.y = (py + e.rawY - y0).toInt().coerceIn(0, maxOf(0, d.heightPixels - v.height / 2)); wm.updateViewLayout(v, p); moved() }
                else -> other(e)
            }
            true
        }
    }
}
