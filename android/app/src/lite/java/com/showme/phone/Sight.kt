package com.showme.phone

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.WindowManager
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlin.math.abs

/** Words on the screen and where they are, in screen pixels. `t` is tidied for comparing, `raw` is as shown. */
class Line(val raw: String, val box: Rect) { val t = tidy(raw)
    companion object { fun tidy(s: String) = s.lowercase().replace("&", "and").replace(Regex("[^a-z0-9+:/' -]"), " ").replace(Regex("\\s+"), " ").trim() }
}

/** What ShowMe saw at one moment. The picture itself is only used while it is looked at, and never kept. */
class Look(all: List<Line>, val w: Int, val h: Int, private val bmp: Bitmap, private val scale: Float, private val then: List<Rect> = emptyList()) {
    var lines = all; private set
    /** Where Showme's own card and bar were. What is behind them is not known. */
    var own: List<Rect> = emptyList(); private set
    /** Leaves out Showme's own words. `moved`: also where its windows were when the picture was taken, they may have moved since. */
    fun without(now: List<Rect>, moved: Boolean = true) { own = if (moved) now + then else now; lines = lines.filter { l -> own.none { it.contains(l.box.centerX(), l.box.centerY()) } } }
    private val usual = lines.map { it.box.height() }.sorted().let { if (it.isEmpty()) 1 else it[it.size / 2] }
    /** A page's own name: in the bar at the top, or in big letters below it. */
    fun isTitle(l: Line) = l.box.bottom < h * .125f || l.box.top < h * .24f && l.box.height() > usual * 1.45f
    private fun same(a: String, b: String) = a == b || a.length >= 6 && a.length == b.length && a.indices.count { a[it] != b[it] } <= 1 // one misread letter, but "messages" is not "message"
    private fun hit(name: String, title: Boolean): Line? { val n = Line.tidy(name.removeSuffix("*")); return lines.firstOrNull { isTitle(it) == title && (same(it.t, n) || name.endsWith("*") && it.t.startsWith(n)) } }
    /** Every place where this name is on the screen, from top to bottom. */
    fun every(name: String): List<Line> { val n = Line.tidy(name.removeSuffix("*")); return if (n.isEmpty()) emptyList() else lines.filter { same(it.t, n) || name.endsWith("*") && it.t.startsWith(n) } }
    /** The first of these names that is on the screen, with its place in the list. Names go from the deepest page to the first one. */
    fun row(names: List<String>) = names.withIndex().firstNotNullOfOrNull { (i, n) -> hit(n, false)?.let { i to it } }
    fun title(names: List<String>) = names.withIndex().firstNotNullOfOrNull { (i, n) -> hit(n, true)?.let { i to it } }
    fun has(vararg names: String) = names.any { hit(it, false) != null || hit(it, true) != null }
    fun any(vararg names: String) = names.firstNotNullOfOrNull { hit(it, false) ?: hit(it, true) }
    /** Pictures without words in a bar, from left to right: everything in this strip that is not the background. */
    fun icons(left: Int, top: Int, bottom: Int, gap: Int): List<Rect> { val out = ArrayList<Rect>(); val bg = color(left, top); var from = -1; var to = 0; var x = left
        fun differs(x: Int): Boolean { var y = top; while (y < bottom) { val p = color(x, y); if (abs((p shr 16 and 255) - (bg shr 16 and 255)) + abs((p shr 8 and 255) - (bg shr 8 and 255)) + abs((p and 255) - (bg and 255)) > 90) return true; y += 3 }; return false }
        while (x < w) { if (differs(x)) { if (from < 0) from = x; to = x } else if (from >= 0 && x - to > gap) { out += Rect(from, top, to, bottom); from = -1 }; x += 3 }
        if (from >= 0) out += Rect(from, top, to, bottom); return out }
    /** Top and bottom of a picture straight above y, such as an app icon above its name. */
    fun column(x: Int, from: Int, to: Int): Pair<Int, Int>? { val ref = color(x, from); var y = from - 3; var bottom = -1; var top = -1
        fun far(p: Int) = abs((p shr 16 and 255) - (ref shr 16 and 255)) + abs((p shr 8 and 255) - (ref shr 8 and 255)) + abs((p and 255) - (ref and 255)) > 60
        while (y > to) { val f = far(color(x, y)) || far(color(x - 12, y)) || far(color(x + 12, y)); if (f) { if (bottom < 0) bottom = y; top = y } else if (bottom >= 0 && bottom - y > 18) break; y -= 3 }
        return if (bottom > 0 && top > 0) top to bottom else null }
    /** The lowest photo between these heights: a big block on the page with hardly any words in it. */
    fun photo(from: Int, to: Int, high: Int): RectF? { var best: RectF? = null
        for (x in listOf(w * 3 / 10, w / 2, w * 7 / 10)) { var start = -1; var y = from
            while (y <= to) { val bg = color(w / 200, y); val c = color(x, y); val far = y < to && listOf(16, 8, 0).sumOf { abs((c shr it and 255) - (bg shr it and 255)) } > 40
                if (far) { if (start < 0) start = y } else { if (start >= 0 && y - start >= high && lines.count { it.box.centerY() in start..y && it.box.left < x && it.box.right > x } < 3 && (best == null || y > best.bottom)) best = RectF((x - high / 2).toFloat(), start.toFloat(), (x + high / 2).toFloat(), y.toFloat()); start = -1 }
                y += 6 } }
        return best }
    fun color(x: Int, y: Int) = bmp.getPixel((x / scale).toInt().coerceIn(0, bmp.width - 1), (y / scale).toInt().coerceIn(0, bmp.height - 1))
    fun cut(r: RectF): Bitmap? { val l = (r.left / scale).toInt().coerceIn(0, bmp.width - 2); val t = (r.top / scale).toInt().coerceIn(0, bmp.height - 2); val cw = (r.width() / scale).toInt().coerceAtMost(bmp.width - l); val ch = (r.height() / scale).toInt().coerceAtMost(bmp.height - t); return if (cw > 8 && ch > 8) Bitmap.createBitmap(bmp, l, t, cw, ch) else null }
}

/**
 * Lets ShowMe see the screen, with Android's own screen sharing. The person says yes in Android's own window each time ShowMe is started.
 * Words are read on the phone. No picture is saved, and this app has no internet permission.
 * It only looks while a guide is open.
 */
class SightService : Service() {
    companion object {
        var live: SightService? = null
        const val ASK = 41
        fun request(a: Activity) { val m = a.getSystemService(MediaProjectionManager::class.java)
            @Suppress("DEPRECATION") a.startActivityForResult(if (Build.VERSION.SDK_INT >= 34) m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay()) else m.createScreenCaptureIntent(), ASK) }
        fun begin(c: Context, yes: Intent) { c.startForegroundService(Intent(c, SightService::class.java).putExtra("yes", yes)) }
        fun end(c: Context) { c.stopService(Intent(c, SightService::class.java)) }
    }
    private val main = Handler(Looper.getMainLooper())
    private val thread = HandlerThread("sight").apply { start() }
    private val work = Handler(thread.looper)
    private val reader by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var camera: ImageReader? = null
    private var held: Image? = null
    private var w = 0; private var h = 0; private var scale = 1f
    private val pics = arrayOfNulls<Bitmap>(2); private var turn = 0
    private var seen = IntArray(0); private var changed = 0L; private var read = 0L; private var dirty = false; private var busy = false
    private var tell: ((Look) -> Unit)? = null
    /** ShowMe's own windows. Their words are not part of the page. */
    private var own: () -> List<Rect> = { emptyList() }; private var shine: () -> List<Rect> = { emptyList() }
    private var mine: List<Rect> = emptyList(); private var moving: List<Rect> = emptyList()

    override fun onBind(i: Intent?) = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("sight", "Seeing the screen", NotificationManager.IMPORTANCE_LOW))
        val n = Notification.Builder(this, "sight").setSmallIcon(R.drawable.ic_note).setContentTitle("Showme can see your screen").setContentText("Only while it helps you. Nothing is saved or sent.").build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(3, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION) else startForeground(3, n)
        @Suppress("DEPRECATION") val yes = i?.getParcelableExtra<Intent>("yes")
        if (yes == null || projection != null) { if (projection == null) stopSelf(); return START_NOT_STICKY }
        val p = getSystemService(MediaProjectionManager::class.java).getMediaProjection(Activity.RESULT_OK, yes)
        p.registerCallback(object : MediaProjection.Callback() { override fun onStop() { stopSelf() } }, main); projection = p
        size(); camera = cam()
        display = p.createVirtualDisplay("ShowMe", w, h, resources.displayMetrics.densityDpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, null, null, main)
        live = this; return START_NOT_STICKY
    }
    private fun size() { val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val (rw, rh) = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds.let { it.width() to it.height() } else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { it.x to it.y }
        scale = maxOf(1f, minOf(rw, rh) / 720f); w = (rw / scale).toInt(); h = (rh / scale).toInt() }
    private fun cam() = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 3).apply { setOnImageAvailableListener({ r -> try { r.acquireLatestImage()?.let { held?.close(); held = it } } catch (_: Exception) {} }, work) }
    override fun onConfigurationChanged(c: android.content.res.Configuration) { super.onConfigurationChanged(c); val d = display ?: return; val ow = w; size(); if (w == ow) return
        work.post { held?.close(); held = null; camera?.close(); camera = cam(); pics.fill(null); seen = IntArray(0); d.resize(w, h, resources.displayMetrics.densityDpi); if (tell != null) d.surface = camera?.surface } }

    /** Start looking. `told` gets every screen that is new, on the main thread. */
    fun watch(windows: () -> List<Rect>, glow: () -> List<Rect>, told: (Look) -> Unit) { own = windows; shine = glow; tell = told; seen = IntArray(0); read = 0; dirty = true; changed = 0; display?.surface = camera?.surface; work.removeCallbacks(tick); work.postDelayed(tick, 300) }
    fun rest() { tell = null; display?.surface = null; work.removeCallbacks(tick); work.post { held?.close(); held = null } }
    /** Look again at the same screen, after ShowMe's own windows moved. */
    fun again() { work.post { dirty = true } }

    private val tick = object : Runnable { override fun run() {
        if (tell == null) return
        main.post { mine = own(); moving = shine() }
        try { step() } catch (e: Exception) { Log.w("ShowMe", "sight", e) }
        work.postDelayed(this, 180)
    } }
    private fun step() {
        val img = held ?: return; val now = SystemClock.uptimeMillis(); val s = sign(img)
        if (s.size != seen.size || s.indices.count { s[it] >= 0 && (seen[it] < 0 || abs(s[it] - seen[it]) > 10) } > 5) { seen = s; changed = now; dirty = true }
        // Wait until the page stands still, but not for ever: some pages always move.
        if (!dirty || busy || now - changed < 220 && now - read < 1100) return
        dirty = false; busy = true; read = now; turn = 1 - turn; val then = mine
        val pl = img.planes[0]; val full = pl.rowStride / pl.pixelStride
        val b = pics[turn]?.takeIf { it.width == full && it.height == h } ?: Bitmap.createBitmap(full, h, Bitmap.Config.ARGB_8888).also { pics[turn] = it }
        pl.buffer.rewind(); b.copyPixelsFromBuffer(pl.buffer); val k = scale
        reader.process(InputImage.fromBitmap(b, 0)).addOnSuccessListener({ main.post(it) }) { r ->
            // Names under neighbouring apps can be read as one line. A wide gap starts a new one.
            val all = r.textBlocks.flatMap { it.lines }.flatMap { l ->
                val parts = ArrayList<ArrayList<com.google.mlkit.vision.text.Text.Element>>()
                for (e in l.elements.filter { it.boundingBox != null }.sortedBy { it.boundingBox!!.left }) { val x = e.boundingBox!!; val before = parts.lastOrNull()?.last()?.boundingBox; if (before != null && x.left - before.right < maxOf(x.height(), before.height()) * .95f) parts.last() += e else parts += arrayListOf(e) }
                parts.map { es -> val x = Rect(es[0].boundingBox!!); es.forEach { x.union(it.boundingBox!!) }; Line(es.joinToString(" ") { it.text }, Rect((x.left * k).toInt(), (x.top * k).toInt(), (x.right * k).toInt(), (x.bottom * k).toInt())) } }
            tell?.invoke(Look(all.filter { it.t.isNotEmpty() }.sortedBy { it.box.top }, (w * k).toInt(), (h * k).toInt(), b, k, then))
        }.addOnCompleteListener({ main.post(it) }) { busy = false }
    }
    /** A coarse picture in grays, to notice that the page changed. ShowMe's own windows are left out. */
    private fun sign(img: Image): IntArray { val p = img.planes[0]; val b = p.buffer; val hide = mine + moving; val cols = 24; val rows = 52
        return IntArray(cols * rows) { i -> val x = (i % cols * 2 + 1) * w / (cols * 2); val y = (i / cols * 2 + 1) * h / (rows * 2); val sx = (x * scale).toInt(); val sy = (y * scale).toInt()
            if (hide.any { it.contains(sx, sy) }) -1 else { val at = y * p.rowStride + x * p.pixelStride; ((b.get(at).toInt() and 255) + (b.get(at + 1).toInt() and 255) + (b.get(at + 2).toInt() and 255)) / 3 } } }

    override fun onDestroy() {
        live = null; tell = null; work.removeCallbacksAndMessages(null); display?.release(); projection?.stop(); projection = null
        work.post { held?.close(); held = null; camera?.close(); thread.quitSafely() }
        // Without sight ShowMe cannot follow the steps.
        CardService.live?.stopSelf(); super.onDestroy()
    }
}
