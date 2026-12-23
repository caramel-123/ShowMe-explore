package com.showme.phone

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import kotlin.random.Random

/**
 * The ShowMe logo. The dot looks around inside the ring like an eye: it rests for a moment, then glances somewhere else.
 * Nothing is drawn while it rests, so it does not use up the battery. It keeps still when animations are turned off on the phone.
 */
class EyeLogo(c: Context) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = LinearGradient(59.4f, 49.6f, 206.4f, 216.2f, Ui.SUN, 0xFFFF8A00.toInt(), Shader.TileMode.CLAMP) }
    private val ring = Path().apply { fillType = Path.FillType.EVEN_ODD; addCircle(128f, 128f, 98f, Path.Direction.CW); addCircle(128f, 128f, 58f, Path.Direction.CW) }
    private var x = 14f; private var y = -14f // from the middle, as in the still logo
    private var glance: ValueAnimator? = null
    private val look = Runnable { move() }

    init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }
    override fun onWindowVisibilityChanged(v: Int) { super.onWindowVisibilityChanged(v); removeCallbacks(look); glance?.cancel(); if (v == VISIBLE && ValueAnimator.areAnimatorsEnabled()) postDelayed(look, 1200) }
    override fun onDetachedFromWindow() { super.onDetachedFromWindow(); removeCallbacks(look); glance?.cancel() }
    private fun move() {
        val places = listOf(14f to -14f, -19f to -8f, -16f to 13f, 8f to 20f, 23f to 3f, 0f to -23f, 0f to 0f); val (tx, ty) = places.filter { it.first != x || it.second != y }.random(); val fx = x; val fy = y
        glance = ValueAnimator.ofFloat(0f, 1f).apply { duration = 420; interpolator = AccelerateDecelerateInterpolator(); addUpdateListener { val k = it.animatedValue as Float; x = fx + (tx - fx) * k; y = fy + (ty - fy) * k; if (k == 1f) { x = tx; y = ty }; invalidate() }; start() }
        postDelayed(look, 420L + Random.nextLong(900, 2400))
    }
    override fun onDraw(c: Canvas) { val k = minOf(width, height) / 200f; c.save(); c.translate((width - 200 * k) / 2, (height - 200 * k) / 2); c.scale(k, k); c.translate(-28f, -28f); c.drawPath(ring, p); c.drawCircle(128 + x, 128 + y, 22f, p); c.restore() }
}
