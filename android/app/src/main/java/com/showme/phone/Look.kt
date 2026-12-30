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
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.sin

/** Colors and letters of Showme: soft yellow to orange, white, and warm dark words in Quicksand. The shapes are in Soft.kt. */
object Ui {
    const val SUN = 0xFFFFD60A.toInt(); const val INK = 0xFF2E2415.toInt(); const val WHITE = Color.WHITE
    /** The page, the white cards on it, quiet words, and the pale yellow of text boxes and quiet buttons. */
    const val BG = 0xFFFFF7DE.toInt(); const val CARD = Color.WHITE; const val SUB = 0xFF6B5B40.toInt(); const val FILL = 0xFFFFF0BF.toInt()
    const val ORANGE = 0xFFFF8A00.toInt(); const val AMBER = 0xFFFFB305.toInt()
    /** The first color of the top part, also behind the clock. */
    const val TOP = 0xFFFF9E1F.toInt()
    /** Dark orange, for the word that matters in a sentence. */
    const val LINK = "#A34E00"
    /** The logo has the same size alone and in the bar. */
    const val SMALL = 32

    private var letters: Typeface? = null
    fun font(c: Context): Typeface = letters ?: c.resources.getFont(R.font.quicksand).also { letters = it }
    /** The sunny buttons, from yellow to orange. */
    fun glow(c: Context, r: Float) = Soft(c, 'S', r)
    fun logo(c: Context) = EyeLogo(c)
    fun box(r: Float, fill: Int, line: Int = 0, w: Int = 0) = GradientDrawable().apply { cornerRadius = r; setColor(fill); if (w > 0) setStroke(w, line) }
    fun dp(c: Context, v: Int) = (v * c.resources.displayMetrics.density).toInt()
    fun text(c: Context, t: String, sp: Float, color: Int, bold: Boolean = false) = TextView(c).apply { text = Html.fromHtml(t, 0); textSize = sp; setTextColor(color); typeface = Typeface.create(font(c), if (bold) Typeface.BOLD else Typeface.NORMAL) }
    /** Soft shadow, so white pieces stand out from a white page. */
    fun lift(v: View, by: Int) = v.apply { elevation = dp(v.context, by).toFloat(); if (android.os.Build.VERSION.SDK_INT >= 28) { outlineSpotShadowColor = 0xFF8A5200.toInt(); outlineAmbientShadowColor = 0xFF8A5200.toInt() } }

    /** A big round button. SUN is the main one. */
    fun button(c: Context, t: String, fill: Int, ink: Int, sp: Float, tap: () -> Unit) = TextView(c).apply {
        text = t; textSize = sp; gravity = Gravity.CENTER; typeface = Typeface.create(font(c), Typeface.BOLD); setTextColor(ink); maxLines = 2
        if (!t.contains(' ')) { maxLines = 1; if (android.os.Build.VERSION.SDK_INT >= 26) setAutoSizeTextTypeUniformWithConfiguration(11, sp.toInt(), 1, android.util.TypedValue.COMPLEX_UNIT_SP) } // one word never breaks in two
        background = if (fill == SUN) glow(c, dp(c, 34).toFloat()) else box(dp(c, 34).toFloat(), fill); setPadding(dp(c, 8), dp(c, 6), dp(c, 8), dp(c, 6)); asButton(this, tap)
    }
    fun round(c: Context, art: String, fill: Int, ink: Char, say: String, tap: () -> Unit) = ImageView(c).apply {
        setImageDrawable(Pic(art, ink)); background = box(dp(c, 24).toFloat(), fill); val p = dp(c, 12); setPadding(p, p, p, p); contentDescription = say; asButton(this, tap)
    }
    fun asButton(v: View, tap: () -> Unit) { v.isClickable = true; v.isFocusable = true; v.setOnClickListener { tap() }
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

/** A floating piece. A finger that starts on a button or on words in it can still drag it. */
open class Slab(c: Context) : FrameLayout(c) { var grab: ((MotionEvent) -> Boolean)? = null; override fun onInterceptTouchEvent(e: MotionEvent) = grab?.invoke(e) ?: false }

/** The step card: the number in a flower, what to do, and the speaker. Pale yellow, so it stands out on white pages and on dark ones. */
class StepCard(c: Context, onNext: () -> Unit, onSay: () -> Unit, onStop: (() -> Unit)?) : Slab(c) {
    companion object { /** A spot on the flower, in dp from the corner of the window. CardService looks there to see if the card is really on the screen. */ const val MARK_X = 8 + 12 + 4; const val MARK_Y = 4 + 10 + 17 }
    private val body = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; background = Soft(c, 'Y', Ui.dp(c, 24).toFloat()); Ui.lift(this, 4); setPadding(Ui.dp(c, 12), Ui.dp(c, 10), Ui.dp(c, 10), Ui.dp(c, 12)) }
    private val num = Ui.text(c, "1", 16f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; background = Pic("shape-flower", 'O') }
    private val words = Ui.text(c, "", 18f, Ui.INK, true)
    private val extra = Ui.text(c, "", 15f, Ui.SUB)
    private val next = Ui.button(c, "Next ›", Ui.SUN, Ui.INK, 15f, onNext)
    private val row = LinearLayout(c)
    private val stops = onStop != null
    private fun dp(v: Int) = Ui.dp(context, v)
    val spoken get() = words.text.toString() + " " + extra.text
    val nextLabel get() = next.text.toString()

    init {
        clipToPadding = false; clipChildren = false; setPadding(dp(8), dp(4), dp(8), dp(6)); addView(body, LayoutParams(-1, -2))
        body.addView(LinearLayout(c).apply { isBaselineAligned = false
            addView(num, LinearLayout.LayoutParams(dp(34), dp(34)))
            addView(LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; addView(words); addView(extra, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(2) }) }, LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = dp(10); topMargin = dp(4) })
            addView(Ui.round(c, "volume", Ui.WHITE, 'O', "Say it again", onSay).apply { val p = dp(8); setPadding(p, p, p, p) }, LinearLayout.LayoutParams(dp(38), dp(38)).apply { marginStart = dp(6) })
        })
        body.addView(row.apply { isBaselineAligned = false; setPadding(0, dp(8), dp(4), 0)
            if (onStop != null) addView(Ui.button(c, "Stop", Ui.WHITE, Ui.INK, 16f, onStop), LinearLayout.LayoutParams(0, dp(44), 1f))
            addView(next, LinearLayout.LayoutParams(0, dp(44), 1.5f).apply { if (onStop != null) marginStart = dp(6) }) })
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
