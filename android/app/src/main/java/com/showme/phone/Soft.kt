package com.showme.phone

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.drawable.Drawable
import android.view.View

/*
 * The look of the pubmats: soft yellow to orange with a little grain, geometric shapes and squares.
 * Kinds of color: W white, Y pale yellow, O soft orange, B the background of the top part, S the sunny buttons.
 * Two squares that touch never have the same kind.
 */
private fun colors(kind: Char) = when (kind) {
    'Y' -> intArrayOf(0xFFFFF4C2.toInt(), 0xFFFFD93B.toInt()); 'O' -> intArrayOf(0xFFFFBE45.toInt(), 0xFFFF9410.toInt())
    'B' -> intArrayOf(Ui.TOP, 0xFFFFA821.toInt(), 0xFFFFD012.toInt()); 'S' -> intArrayOf(0xFFFFD60A.toInt(), 0xFFFFA82E.toInt()); else -> intArrayOf(Ui.WHITE, Ui.WHITE)
}
private fun gradient(kind: Char, r: RectF) = if (kind == 'B') LinearGradient(0f, r.top, 0f, r.bottom, colors(kind), floatArrayOf(0f, .5f, 1f), Shader.TileMode.CLAMP) else LinearGradient(r.left, r.top, r.right, r.bottom, colors(kind), null, Shader.TileMode.CLAMP)

private var speckle: Bitmap? = null
/** The fine grain on everything that is not white. */
private fun grain(c: Context) = Paint().apply { val b = speckle ?: BitmapFactory.decodeResource(c.resources, R.drawable.grain).also { speckle = it }; shader = BitmapShader(b, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT) }

/** A soft colored background with round corners. */
class Soft(c: Context, private val kind: Char, private val round: Float = 0f) : Drawable() {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val g = grain(c); private val r = RectF(); private var see = 255
    override fun onBoundsChange(b: android.graphics.Rect) { r.set(b); p.shader = if (kind == 'W') null else gradient(kind, r); if (kind == 'W') p.color = Ui.WHITE }
    override fun draw(c: Canvas) { p.alpha = see; val q = minOf(round, r.height() / 2); c.drawRoundRect(r, q, q, p); if (kind != 'W') { g.alpha = see; c.drawRoundRect(r, q, q, g) } }
    override fun getOutline(o: android.graphics.Outline) { o.setRoundRect(bounds, minOf(round, bounds.height() / 2f)); o.alpha = 1f }
    override fun setAlpha(a: Int) { see = a; invalidateSelf() }
    override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.TRANSLUCENT
}

/** One drawing from Art.kt. */
class Art private constructor(text: String) {
    private class Piece(val path: Path, val wide: Float, val cut: Boolean)
    private val pieces = text.split('|').map { t ->
        val cut = t[0] == 'h'; var i = if (cut) 1 else 0; val kind = t[i++]; val from = i; while (kind == 's' && (t[i].isDigit() || t[i] == '.')) i++
        Piece(path(t.substring(i)).apply { fillType = if (kind == 'o') Path.FillType.EVEN_ODD else Path.FillType.WINDING }, if (kind == 's') t.substring(from, i).toFloat() else 0f, cut)
    }
    private val holes = pieces.any { it.cut }
    fun draw(c: Canvas, r: RectF, p: Paint) {
        // Holes are really cut out, so the color behind the drawing shows through.
        val all = if (holes) c.saveLayer(r, null) else c.save(); c.translate(r.left, r.top); c.scale(r.width() / 100, r.height() / 100)
        for (q in pieces) { p.style = if (q.wide > 0) Paint.Style.STROKE else Paint.Style.FILL; p.strokeWidth = q.wide; p.strokeCap = Paint.Cap.ROUND; p.strokeJoin = Paint.Join.ROUND; p.xfermode = if (q.cut) CUT else null; c.drawPath(q.path, p) }
        p.xfermode = null; p.style = Paint.Style.FILL; c.restoreToCount(all)
    }
    companion object {
        private val CUT = PorterDuffXfermode(PorterDuff.Mode.DST_OUT); private val made = HashMap<String, Art>()
        fun of(name: String) = made.getOrPut(name) { Art(ART[name] ?: ART.getValue("shape-circle")) }
        private fun path(t: String) = Path().apply { Regex("([MLCZ])([^MLCZ]*)").findAll(t).forEach { m -> val v = m.groupValues[2].trim().split(' ').filter { it.isNotEmpty() }.map { it.toFloat() }
            when (m.groupValues[1]) { "M" -> moveTo(v[0], v[1]); "L" -> lineTo(v[0], v[1]); "C" -> cubicTo(v[0], v[1], v[2], v[3], v[4], v[5]); else -> close() } } }
        /** The solid drawing that belongs to an icon of a guide. */
        fun name(icon: Int) = when (icon) {
            R.drawable.ic_sun -> "brightness"; R.drawable.ic_text -> "letters"; R.drawable.ic_say -> "volume"; R.drawable.ic_moon -> "moon"; R.drawable.ic_pic -> "photo"; R.drawable.ic_wifi -> "wifi"; R.drawable.ic_bt -> "ears"
            R.drawable.ic_battery -> "battery"; R.drawable.ic_bell -> "bell"; R.drawable.ic_box -> "box"; R.drawable.ic_down -> "down"; R.drawable.ic_lock -> "lock"; R.drawable.ic_globe -> "globe"; R.drawable.ic_clock -> "clock"
            R.drawable.ic_video -> "video"; R.drawable.ic_phone -> "call"; R.drawable.ic_chat -> "chat"; R.drawable.ic_find -> "search"; R.drawable.ic_group -> "family"; R.drawable.ic_reply -> "reply"; R.drawable.ic_add -> "add"
            R.drawable.ic_camera -> "camera"; R.drawable.ic_mic -> "mic"; R.drawable.ic_smile -> "smile"; R.drawable.ic_like -> "heart"; R.drawable.ic_trash -> "trash"; R.drawable.ic_mute -> "mute"; R.drawable.ic_mail -> "mail"
            R.drawable.ic_pen -> "pen"; R.drawable.ic_clip -> "clip"; R.drawable.ic_play -> "play"; R.drawable.ic_cake -> "cake"; R.drawable.ic_send -> "send"; R.drawable.ic_end -> "skip"; else -> "settings" }
    }
}

/** A drawing as a picture for a view. ink: W white, O orange, Y pale yellow, I dark. */
class Pic(name: String, private val ink: Char) : Drawable() {
    private val art = Art.of(name); private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val r = RectF()
    override fun onBoundsChange(b: android.graphics.Rect) { val s = minOf(b.width(), b.height()).toFloat(); r.set(b.exactCenterX() - s / 2, b.exactCenterY() - s / 2, b.exactCenterX() + s / 2, b.exactCenterY() + s / 2); paint(p, ink, r) }
    override fun draw(c: Canvas) = art.draw(c, r, p)
    override fun setAlpha(a: Int) {}
    override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("Deprecated in Java") override fun getOpacity() = PixelFormat.TRANSLUCENT
    companion object { fun paint(p: Paint, ink: Char, r: RectF) { p.shader = null; when (ink) { 'W' -> p.color = Ui.WHITE; 'I' -> p.color = Ui.INK
        'O' -> { p.color = Ui.INK; p.shader = LinearGradient(0f, 0f, 100f, 100f, 0xFFFFA82E.toInt(), Ui.ORANGE, Shader.TileMode.CLAMP) }
        else -> { p.color = Ui.INK; p.shader = LinearGradient(0f, 0f, 100f, 100f, colors('Y'), null, Shader.TileMode.CLAMP) } } } }
}

/** One square of a pattern: its place on the grid, its color (a space: none), the shape in it, the color of the shape and how much of the square it fills. */
class Square(val x: Float, val y: Float, val w: Float, val h: Float, val kind: Char, val shape: String = "", val ink: Char = 'W', val part: Float = .72f)

/** Squares with shapes, as on the pubmats. The grid is `cols` wide. Without `rows` it fills the height it gets. */
class Pattern(c: Context, private val cols: Float, private val rows: Float, private val squares: List<Square>) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val g = grain(c); private val r = RectF(); private val q = RectF()
    init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }
    override fun onMeasure(w: Int, h: Int) { val wide = MeasureSpec.getSize(w); if (MeasureSpec.getMode(h) == MeasureSpec.EXACTLY) setMeasuredDimension(wide, MeasureSpec.getSize(h)) else setMeasuredDimension(wide, Math.round(wide / cols * rows)) }
    override fun onDraw(c: Canvas) {
        val u = width / cols; val v = height / rows
        for (s in squares) {
            r.set(Math.round(s.x * u).toFloat(), Math.round(s.y * v).toFloat(), Math.round((s.x + s.w) * u).toFloat(), Math.round((s.y + s.h) * v).toFloat())
            if (s.kind != ' ') { p.color = Ui.WHITE; p.shader = if (s.kind == 'W') null else gradient(s.kind, r); c.drawRect(r, p); if (s.kind != 'W') c.drawRect(r, g) }
            if (s.shape.isEmpty()) continue
            val z = minOf(r.width(), r.height()) * s.part; q.set(r.centerX() - z / 2, r.centerY() - z / 2, r.centerX() + z / 2, r.centerY() + z / 2); Pic.paint(p, s.ink, q); Art.of(if ("shape-" + s.shape in ART) "shape-" + s.shape else s.shape).draw(c, q, p)
        }
        p.shader = null
    }
}
