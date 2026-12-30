package com.showme.phone

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import java.util.Locale

/**
 * Draws the dot and the step card on top of the app the guide is about.
 * It reads button names only while a guide is running and only in the apps listed in res/xml/guide_service.xml.
 * It never taps, types or scrolls for the person, and nothing it reads is saved or sent.
 */
class GuideService : AccessibilityService() {
    companion object { var live: GuideService? = null; const val PRACTICE = "com.showme.practicechat"; var report = "" }

    private class Item(val label: String, val text: String, val box: Rect, val editable: Boolean, val typed: String, val inList: Boolean, val enabled: Boolean, val clickable: Boolean, val focused: Boolean)
    private class Screen(val items: List<Item>, val list: Rect?)

    private val main = Handler(Looper.getMainLooper())
    private val wm by lazy { getSystemService(Context.WINDOW_SERVICE) as WindowManager }
    private var guide: Guide? = null
    private var step = 0
    private var target: Rect? = null
    private var seen = false          // the circle (or the list) has been on the screen in this step
    private var missing = 0           // checks in a row without finding the button
    private var tapped = false
    private var stepStart = 0L
    private var shown = ""
    private var ring: Ring? = null
    private var card: StepCard? = null
    private var cardTop = false
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    override fun onServiceConnected() {
        live = this
        tts = TextToSpeech(this) { ttsReady = it == TextToSpeech.SUCCESS; if (ttsReady) { tts?.language = Locale.US; tts?.setSpeechRate(.9f) } }
    }
    override fun onDestroy() { live = null; stop(); tts?.shutdown(); super.onDestroy() }
    override fun onInterrupt() { tts?.stop() }

    /* ---------- start, stop, next ---------- */
    fun open(g: Guide): Intent? = (if (resources.getBoolean(R.bool.practice) && g.place.name in listOf("Facebook", "Gmail")) Intent().setClassName(PRACTICE, "$PRACTICE.AppActivity").putExtra("app", g.place.name.lowercase()) else null) ?: g.place.intent(this) ?: if (g.place === MESSENGER && resources.getBoolean(R.bool.practice)) packageManager.getLaunchIntentForPackage(PRACTICE) else null

    fun begin(g: Guide) {
        stop(); guide = g; openApp(); go(0)
        main.removeCallbacks(loop); main.postDelayed(loop, 600)
    }
    private fun openApp() { guide?.let { g -> open(g)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } } }
    /** The package a guide may read: the one its page belongs to. */
    private fun home(g: Guide) = open(g)?.let { it.`package` ?: it.component?.packageName ?: it.resolveActivity(packageManager)?.packageName }
    fun stop() {
        guide = null; main.removeCallbacksAndMessages(null); tts?.stop(); shown = ""
        ring?.let { wm.removeView(it) }; ring = null; card?.let { wm.removeView(it) }; card = null
    }
    private fun go(i: Int) { step = i; target = null; seen = false; missing = 0; tapped = false; stepStart = SystemClock.uptimeMillis() }
    private fun advance() { val g = guide ?: return; if (step + 1 < g.steps.size) { go(step + 1); check() } else done() }
    private fun done() {
        val g = guide ?: return
        main.removeCallbacks(loop); ring?.show(null)
        if (resources.getBoolean(R.bool.practice)) android.util.Log.d("ShowMe", "${g.id}|DONE|||")
        getSharedPreferences("showme", 0).run { edit().putStringSet("done", HashSet(getStringSet("done", emptySet())!!) + g.id).apply() }
        say("Well done!", "You did it: <b>${g.name}</b>.", "More guides"); guide = null
    }

    private val loop = object : Runnable { override fun run() { if (guide != null) { check(); main.postDelayed(this, 400) } } }

    override fun onAccessibilityEvent(e: AccessibilityEvent) {
        if (guide == null) return
        if (e.eventType == AccessibilityEvent.TYPE_VIEW_CLICKED) {
            val box = Rect().also { e.source?.getBoundsInScreen(it) }; val t = target
            if (t != null && guide!!.steps[step].kind == Kind.TAP && !box.isEmpty && (t.contains(box.centerX(), box.centerY()) && box.contains(t.centerX(), t.centerY()))) { tapped = true; main.postDelayed({ if (tapped) advance() }, 250) }
        }
    }

    /* ---------- look at the screen and decide ---------- */
    private fun check() {
        val g = guide ?: return; val s = g.steps[step]
        val top = windows.filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION }.maxByOrNull { it.layer }?.root
        val pkg = top?.packageName?.toString() ?: return
        val head = "${g.name} · Step ${step + 1} of ${g.steps.size}"
        if (pkg == packageName) { ring?.show(null); card?.visibility = View.GONE; return }
        if (pkg.endsWith("permissioncontroller")) { ring?.show(null); say(head, "Your phone is asking for permission. To go on, choose <b>While using the app</b> or <b>Allow</b>.", "Next"); return }
        if (pkg != home(g)) { ring?.show(null); say(head, "Open <b>${g.place.name}</b> to go on.", "Open"); return }

        val scr = read(top)
        val after = g.steps.getOrNull(step + 1)
        fun match(x: Step?): Rect? = x?.let { find(scr, it.names, it.kind == Kind.TYPE, it.title) }
        // A chat is open when its message box is there.
        val ready = when { s.fromChats && s.kind == Kind.AREA -> find(scr, BOX, true, false) != null; s.until.isNotEmpty() -> find(scr, s.until, false, false) != null; after == null || after.kind == Kind.AREA -> false; else -> match(after) != null }

        when (s.kind) {
            Kind.AREA -> {
                if (ready) {
                    // Already inside a chat before choosing anyone: go back first, so nobody is called or messaged by mistake.
                    if (s.fromChats && !seen) { target = find(scr, BACK, false, false); ensure(); ring?.show(target); place(target); say(head, "First go back to your chats. Tap the <b>back arrow</b>.", "Next"); trace(); return }
                    advance(); return
                }
                target = scr.list; if (target != null) seen = true
            }
            Kind.TYPE -> {
                val b = scr.items.firstOrNull { it.editable && it.typed.length >= if (after?.kind == Kind.AREA) 2 else 1 }
                if (b != null && (after?.kind == Kind.AREA || ready)) { advance(); return }
                target = scr.items.firstOrNull { it.editable }?.box
            }
            Kind.TAP -> {
                // Tapping into a text box often sends no "clicked" signal, so look at the cursor instead.
                if (after?.kind == Kind.TYPE && scr.items.any { it.editable && it.focused }) { advance(); return }
                target = match(s)
                if (target != null) { seen = true; missing = 0 } else {
                    missing++
                    if (seen && missing >= 2 && (ready || after == null || after.kind != Kind.TAP)) { advance(); return }
                    if (!seen && s.fromChats) find(scr, BACK, false, false)?.let { if (missing > 2) { target = it; ensure(); ring?.show(it); place(it); say(head, "First go back to your chats. Tap the <b>back arrow</b>.", "Next"); return } }
                }
            }
        }
        val lost = target == null && SystemClock.uptimeMillis() - stepStart > 2500
        if (lost) report = describe(g, s, scr)
        ensure(); place(target)
        // A long list: stop the line above the card.
        val c = card; ring?.show(target?.let { t -> if (c != null && !cardTop && t.height() > resources.displayMetrics.heightPixels * .4) Rect(t).apply { val at = IntArray(2); c.getLocationOnScreen(at); if (at[1] > this.top + dp(80)) this.bottom = minOf(this.bottom, at[1] - dp(14)) } else t })
        say(head, s.say, "Next", if (lost) s.hint else "")
        trace()
    }
    /** Test version only: where the circle is, so a test can tap there. */
    private fun trace() { if (resources.getBoolean(R.bool.practice)) android.util.Log.d("ShowMe", "${guide?.id}|$step|${guide?.steps?.get(step)?.kind}|${target?.flattenToString()}|${card?.spoken}") }

    /** Everything on the screen that has a name, plus the biggest scrolling list. */
    private fun read(root: AccessibilityNodeInfo): Screen {
        val items = ArrayList<Item>(); var list: Rect? = null; var n = 0
        fun walk(node: AccessibilityNodeInfo, hit: Rect?, inList: Boolean, depth: Int) {
            if (n++ > 2500 || depth > 60 || !node.isVisibleToUser) return
            val b = Rect().also { node.getBoundsInScreen(it) }
            if (node.isScrollable && b.height() > 200) { val l = list; if (l == null || b.width() * b.height() > l.width() * l.height()) list = b }
            val box = if (node.isClickable || node.isEditable) b else hit
            val hint = node.hintText?.toString().orEmpty(); val txt = node.text?.toString().orEmpty()
            val typed = if (node.isEditable && !node.isShowingHintText && txt != hint) txt else ""
            val label = node.contentDescription?.toString() ?: if (node.isEditable) hint.ifEmpty { txt } else txt
            if ((label.isNotBlank() || node.isEditable || node.isClickable) && !b.isEmpty) items += Item(clean(label), clean(txt), box ?: b, node.isEditable, typed, inList, node.isEnabled, box != null, node.isFocused)
            for (i in 0 until node.childCount) node.getChild(i)?.let { walk(it, box, inList || node.isScrollable, depth + 1) }
        }
        walk(root, null, false, 0)
        return Screen(items, list)
    }
    private fun clean(s: String) = s.trim().trimEnd('.', ',').lowercase(Locale.ROOT).replace('\u00a0', ' ')

    /** The best button with one of these names. Exact names win, then earlier names, then buttons outside the chat itself. */
    private fun find(s: Screen, names: List<String>, editable: Boolean, title: Boolean): Rect? {
        var best: Item? = null; var score = 0
        for (it in s.items) {
            if (!it.enabled || !it.clickable || (editable && !it.editable)) continue
            for ((i, n) in names.withIndex()) {
                val hit = if (n.endsWith("*")) it.label.startsWith(n.dropLast(1)) || it.text.startsWith(n.dropLast(1)) else it.label == n || it.text == n
                if (!hit) continue
                val v = 1000 - i * 10 - (if (n.endsWith("*")) 300 else 0) - (if (it.inList) 400 else 0)
                if (v > score) { score = v; best = it }
                break
            }
        }
        if (best != null) return best.box
        if (!title) return null
        val h = resources.displayMetrics.heightPixels
        return s.items.filter { it.clickable && !it.inList && it.box.bottom < h * .16 && it.label !in BACK && it.box.width() < resources.displayMetrics.widthPixels * .95 }.maxByOrNull { it.box.width() }?.box
    }

    /** For "Copy problem report": button names only, nothing from inside the chat or the typed text. */
    private fun describe(g: Guide, s: Step, scr: Screen) = "Showme ${packageManager.getPackageInfo(packageName, 0).versionName}, Android ${android.os.Build.VERSION.RELEASE}\nGuide: ${g.name}, step ${g.steps.indexOf(s) + 1}\nLooked for: ${s.names.joinToString()}\nButtons on the screen:\n" +
        scr.items.filter { it.clickable && !it.inList && it.label.isNotBlank() && it.typed.isEmpty() && it.label.length <= 40 }.map { "- " + it.label }.distinct().take(40).joinToString("\n")

    /* ---------- the circle and the card ---------- */
    private fun ensure() {
        if (ring == null) ring = Ring(this).also { wm.addView(it, lp(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT, LayoutParams.FLAG_NOT_TOUCHABLE or LayoutParams.FLAG_LAYOUT_NO_LIMITS)) }
        if (card == null) {
            card = StepCard(this, { onNext() }, { card?.let { speak(it.spoken) } }, { stop() })
            wm.addView(card, lp(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, 0).apply { gravity = Gravity.BOTTOM; width = resources.displayMetrics.widthPixels; y = dp(28) })
            cardTop = false
        }
        card?.visibility = View.VISIBLE
    }
    private fun onNext() = when (card?.nextLabel) { "Open" -> openApp(); "More guides" -> { stop(); startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }; else -> advance() }
    private fun lp(w: Int, h: Int, extra: Int) = LayoutParams(w, h, LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or extra, PixelFormat.TRANSLUCENT)
        .apply { title = "ShowMe guide"; if (android.os.Build.VERSION.SDK_INT >= 28) layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }

    /** Keep the card away from the button it talks about. */
    private fun place(t: Rect?) {
        val h = resources.displayMetrics.heightPixels
        val want = if (t == null || t.height() > h * .4) cardTop && t != null else t.centerY() > h * .5
        val c = card ?: return; if (want == cardTop) return
        cardTop = want; val p = c.layoutParams as LayoutParams; p.gravity = if (want) Gravity.TOP else Gravity.BOTTOM; p.y = dp(if (want) 44 else 28); wm.updateViewLayout(c, p)
    }
    /** `more` is the extra tip under the step. It comes when the button can't be found, and only the tip is read aloud then. */
    private fun say(head: String, html: String, btn: String, more: String = "") {
        ensure(); if (html + more == shown) return
        val tip = more.isNotEmpty() && shown == html; shown = html + more; val s = guide?.steps?.getOrNull(step)
        card?.let { it.set(if (head == "Well done!") "✓" else "${step + 1}", head, html, more, if (head == "Well done!") 0 else s?.pic ?: 0, if (btn != "Next") btn else if (s?.many == true || s?.wait == true) "Done ✓" else ""); (it.layoutParams as LayoutParams).let { p -> p.height = it.tall(p.width); wm.updateViewLayout(it, p) }; speak(if (tip) more else it.spoken) }
    }
    private fun speak(t: String) { if (ttsReady && getSharedPreferences("showme", 0).getBoolean("voice", true)) tts?.speak(t, TextToSpeech.QUEUE_FLUSH, null, "step") }
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private class Ring(c: Context) : View(c) {
        private val at = IntArray(2); private var box: Rect? = null; private val d = resources.displayMetrics.density
        fun show(r: Rect?) { if (r == box) return; box = r?.let { Rect(it) }; invalidate() }
        override fun onDraw(c: Canvas) {
            val b = box ?: return; getLocationOnScreen(at)
            val r = RectF(b).apply { offset(-at[0].toFloat(), -at[1].toFloat()); inset(-6 * d, -6 * d); left = left.coerceAtLeast(6 * d); right = right.coerceAtMost(width - 6 * d); top = top.coerceAtLeast(14 * d); bottom = bottom.coerceAtMost(height - 6 * d) }
            Ui.dot(c, r, d)
            postInvalidateDelayed(40)
        }
    }
}
