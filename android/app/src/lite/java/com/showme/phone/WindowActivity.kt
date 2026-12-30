package com.showme.phone

import android.app.Activity
import android.app.PictureInPictureParams
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Bundle
import android.text.Html
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.util.Rational
import android.view.View

/**
 * The step in a small window (Picture in Picture), for pages that hide floating cards, such as Settings.
 * It also shows the row to look for, cut out of the page itself. CardService says what to show and closes it.
 */
class WindowActivity : Activity() {
    companion object {
        var live: WindowActivity? = null
        private var num = 1; private var of = 1; private var say = ""; private var cut: Bitmap? = null
        fun show(n: Int, total: Int, words: String, row: Bitmap?) { val same = n == num && words == say; num = n; of = total; say = words; if (row != null || !same) cut = row; live?.card?.show(num, of, say, cut) }
    }
    private lateinit var card: CardFace
    private var small = false

    override fun onCreate(b: Bundle?) { super.onCreate(b); if (CardService.live == null) { finishAndRemoveTask(); return }; card = CardFace(this); setContentView(card); card.show(num, of, say, cut); live = this }
    /** It must have been drawn once before it shrinks, or it can stay blank. */
    override fun onResume() { super.onResume(); if (!::card.isInitialized || isInPictureInPictureMode) return; if (small) home() else card.whenDrawn { if (!isFinishing && !isInPictureInPictureMode) try { enterPictureInPictureMode(PictureInPictureParams.Builder().setAspectRatio(Rational(16, 10)).build()) } catch (_: Exception) { finishAndRemoveTask() } } }
    override fun onPictureInPictureModeChanged(on: Boolean, c: Configuration) { super.onPictureInPictureModeChanged(on, c); if (on) { small = true; CardService.live?.windowed(true) } }
    override fun onStop() { super.onStop(); if (!isInPictureInPictureMode && small && !isFinishing) { finishAndRemoveTask(); CardService.live?.stopSelf() } } // closed with the X
    override fun onDestroy() { if (live === this) { live = null; CardService.live?.windowed(false) }; super.onDestroy() }
    /** Opening the window to full size goes back to the list of guides. */
    private fun home() { startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finishAndRemoveTask() }
    fun where(): Rect? { if (!isInPictureInPictureMode) return null; val p = IntArray(2); card.getLocationOnScreen(p); return Rect(p[0], p[1], p[0] + card.width, p[1] + card.height) }

    /** The step card, drawn to fill a window of any size. */
    private class CardFace(c: Context) : View(c) {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG); private val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Typeface.create(Ui.font(c), Typeface.BOLD) }
        private var num = "1"; private var head = ""; private var say: CharSequence = ""; private var cut: Bitmap? = null
        private val back = Soft(c, 'Y'); private var drawn = false; private var then: (() -> Unit)? = null
        fun whenDrawn(f: () -> Unit) { if (drawn) f() else then = f }
        fun show(n: Int, of: Int, words: String, row: Bitmap?) {
            num = if (n == 0) "✓" else "$n"; head = if (n == 0) "Well done!" else "Step $n of $of"; cut = row
            say = Html.fromHtml(words.replace("<b>", "<font color='${Ui.LINK}'>").replace("</b>", "</font>"), 0); contentDescription = "$head. $say"; invalidate()
        }
        override fun onDraw(c: Canvas) {
            back.setBounds(0, 0, width, height); back.draw(c); val k = minOf(width / 800f, height / 500f); c.save(); c.translate((width - 800 * k) / 2, (height - 500 * k) / 2); c.scale(k, k)
            p.color = Ui.ORANGE; c.drawCircle(76f, 72f, 38f, p); tp.textAlign = Paint.Align.CENTER; tp.color = Ui.WHITE; tp.textSize = 46f; c.drawText(num, 76f, 88f, tp)
            tp.textAlign = Paint.Align.LEFT; tp.color = Ui.SUB; tp.textSize = 40f; c.drawText(head, 134f, 86f, tp)
            val row = cut; val room = if (row == null) 340f else 190f
            tp.color = Ui.INK; var z = 72f; var l: StaticLayout
            do { tp.textSize = z; l = StaticLayout.Builder.obtain(say, 0, say.length, tp, 722).setAlignment(Layout.Alignment.ALIGN_NORMAL).build(); z -= 4f } while (l.height > room && z > 34f)
            c.save(); c.translate(40f, 128f); l.draw(c); c.restore()
            if (row != null) { // the row itself, as it looks on the page, with the dot on it
                val wide = minOf(row.width.toFloat(), row.height * 6.2f); val box = RectF(30f, 346f, 770f, 346f + minOf(130f, 740f * row.height / wide)); val round = Path().apply { addRoundRect(box, 44f, 44f, Path.Direction.CW) }
                c.save(); c.clipPath(round); c.drawBitmap(row, Rect(0, 0, wide.toInt(), row.height), box, p); c.restore()
                Ui.dot(c, box, 2.1f); postInvalidateDelayed(40)
            }
            c.restore(); drawn = true; then?.let { f -> then = null; postDelayed(f, 120) } // a few frames later it is really on the screen
        }
    }
}
