package com.showme.phone

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.SystemClock
import android.text.Html
import android.view.Gravity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.sin

/** Colors and shapes of the ShowMe Mac app (src/home.html, src/card.html, src/overlay.html, src/panel.html). */
object Ui {
    const val SUN = 0xFFFFD60A.toInt(); const val INK = 0xFF111111.toInt(); const val WHITE = Color.WHITE
    const val BG = 0xFF1C1C1E.toInt(); const val CARD = 0xFF2C2C2E.toInt(); const val LINE = 0xFF3A3A3C.toInt(); const val SUB = 0xFFAEAEB2.toInt()
    const val FILL = 0xFF454549.toInt(); const val BAR = 0xFF202023.toInt()
    const val ORANGE = 0xFFFF8A00.toInt()

    const val AMBER = 0xFFFFB305.toInt()
    /** The logo has the same size alone and in the bar. */
    const val SMALL = 32
    /** Cards and bars on top of other apps are a little see-through. */
    const val GLASS = 0xD62C2C2E.toInt(); const val GLASS_BAR = 0xD6202023.toInt(); const val GLASS_FILL = 0xB3454549.toInt()

    /** The logo's own colors, from yellow to orange. */
    fun glow(r: Float) = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(SUN, 0xFFFF8A00.toInt())).apply { cornerRadius = r }
    fun logo(c: Context) = EyeLogo(c)
    fun box(r: Float, fill: Int, line: Int = 0, w: Int = 0) = GradientDrawable().apply { cornerRadius = r; setColor(fill); if (w > 0) setStroke(w, line) }
    fun dp(c: Context, v: Int) = (v * c.resources.displayMetrics.density).toInt()
    fun text(c: Context, t: String, sp: Float, color: Int, bold: Boolean = false) = TextView(c).apply { text = Html.fromHtml(t, 0); textSize = sp; setTextColor(color); if (bold) setTypeface(typeface, Typeface.BOLD) }

    /** A rounded button like the ones on the Mac step card. */
    fun button(c: Context, t: String, fill: Int, ink: Int, sp: Float, tap: () -> Unit) = TextView(c).apply {
        text = t; textSize = sp; gravity = Gravity.CENTER; setTypeface(typeface, Typeface.BOLD); setTextColor(ink); maxLines = 2
        if (!t.contains(' ')) { maxLines = 1; if (android.os.Build.VERSION.SDK_INT >= 26) setAutoSizeTextTypeUniformWithConfiguration(11, sp.toInt(), 1, android.util.TypedValue.COMPLEX_UNIT_SP) } // one word never breaks in two
        background = if (fill == SUN) glow(dp(c, 26).toFloat()) else box(dp(c, 26).toFloat(), fill); setPadding(dp(c, 8), dp(c, 6), dp(c, 8), dp(c, 6)); asButton(this, tap)
    }
    fun round(c: Context, icon: Int, fill: Int, ink: Int, say: String, tap: () -> Unit) = ImageView(c).apply {
        setImageResource(icon); setColorFilter(ink); background = box(dp(c, 24).toFloat(), fill); val p = dp(c, 12); setPadding(p, p, p, p); contentDescription = say; asButton(this, tap)
    }
    private fun asButton(v: View, tap: () -> Unit) { v.isClickable = true; v.isFocusable = true; v.setOnClickListener { tap() }
        v.accessibilityDelegate = object : View.AccessibilityDelegate() { override fun onInitializeAccessibilityNodeInfo(h: View, i: AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(h, i); i.className = "android.widget.Button" } } }

    /** Where to tap: the dot of the logo, fading in and out on the middle of `r`. On a long row it sits near the end, so the words stay readable. */
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    fun spot(r: RectF) = (if (r.width() > r.height() * 2.6f) r.left + r.width() * .82f else r.centerX()) to r.centerY()
    fun dot(c: Canvas, r: RectF, d: Float) {
        val t = (sin(SystemClock.uptimeMillis() / 240.0) * .5 + .5).toFloat(); val (x, y) = spot(r); val s = (13 + 3 * t) * d; val a = (30 + 225 * t).toInt()
        p.shader = null; p.color = Color.argb(a / 5, 0, 0, 0); c.drawCircle(x, y + 1.5f * d, s + 2 * d, p)
        p.color = Color.BLACK; p.shader = LinearGradient(x - s, y - s, x + s, y + s, SUN, ORANGE, Shader.TileMode.CLAMP); p.alpha = a; c.drawCircle(x, y, s, p); p.shader = null; p.alpha = 255
    }
}

/** The step card: the number, what to do, and the speaker. A little see-through, so the page behind it still shows. */
class StepCard(c: Context, onNext: () -> Unit, onSay: () -> Unit, onStop: (() -> Unit)?) : FrameLayout(c) {
    private val body = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; background = Ui.box(Ui.dp(c, 18).toFloat(), Ui.GLASS); setPadding(Ui.dp(c, 12), Ui.dp(c, 10), Ui.dp(c, 8), Ui.dp(c, 10)) }
    private val num = Ui.text(c, "1", 14f, Ui.INK, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(13).toFloat(), Ui.SUN) }
    private val words = Ui.text(c, "", 17f, Ui.WHITE, true)
    private val extra = Ui.text(c, "", 14f, 0xFFD1D1D6.toInt())
    private val next = Ui.button(c, "Next ›", Ui.SUN, Ui.INK, 15f, onNext)
    private val row = LinearLayout(c)
    private val stops = onStop != null
    private fun dp(v: Int) = Ui.dp(context, v)
    val spoken get() = words.text.toString() + " " + extra.text
    val nextLabel get() = next.text.toString()

    init {
        clipToPadding = false; clipChildren = false; setPadding(dp(8), dp(4), dp(8), dp(6)); addView(body, LayoutParams(-1, -2))
        body.addView(LinearLayout(c).apply { isBaselineAligned = false
            addView(num, LinearLayout.LayoutParams(dp(26), dp(26)).apply { topMargin = dp(1) })
            addView(LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; addView(words); addView(extra, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(2) }) }, LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = dp(10) })
            addView(Ui.round(c, R.drawable.ic_say, Ui.GLASS_FILL, Ui.WHITE, "Say it again", onSay).apply { val p = dp(8); setPadding(p, p, p, p) }, LinearLayout.LayoutParams(dp(34), dp(34)).apply { marginStart = dp(6) })
        })
        body.addView(row.apply { isBaselineAligned = false; setPadding(0, dp(8), dp(4), 0)
            if (onStop != null) addView(Ui.button(c, "Stop", Ui.FILL, Ui.WHITE, 15f, onStop), LinearLayout.LayoutParams(0, dp(40), 1f))
            addView(next, LinearLayout.LayoutParams(0, dp(40), 1.5f).apply { if (onStop != null) marginStart = dp(6) }) })
    }
    /** The height this card needs at this width. Windows do not always notice that the text got longer. */
    fun tall(width: Int): Int { measure(MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)); return measuredHeight }
    /** Without `btn` there is no button: doing the step moves it on. */
    @Suppress("UNUSED_PARAMETER") fun set(n: String, title: String, html: String, more: String, icon: Int, btn: String) {
        num.text = n; words.text = Html.fromHtml(html, 0); extra.text = more; extra.visibility = if (more.isEmpty()) View.GONE else View.VISIBLE
        // Android keeps the old height for text that changed at the same width, which cut off the last line.
        listOf(words, extra).forEach { it.requestLayout() }
        next.text = btn; next.visibility = if (btn.isEmpty()) View.GONE else View.VISIBLE; row.visibility = if (btn.isEmpty() && !stops) View.GONE else View.VISIBLE
    }
}
