package com.showme.phone

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView

/** The first page shows only the apps. Tap one and its whole list opens. The help bar is always at the bottom. */
class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("showme", 0) }
    private lateinit var scroll: ScrollView
    private lateinit var page: LinearLayout
    private lateinit var bar: HelpBar
    private lateinit var cap: View
    private var list: LinearLayout? = null
    private var mode = ""
    /** The app whose list is open. */
    private var app: App? = null
    /** The page with the games is open. */
    private var play = false
    private var clockH = 0

    override fun onCreate(b: Bundle?) {
        super.onCreate(b); play = b?.getBoolean("play") == true; app = b?.getString("app")?.let { n -> App.entries.firstOrNull { it.name == n } }
        page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        bar = HelpBar(this, { if (mode == "home") typed() }, null, { try { @Suppress("DEPRECATION") startActivityForResult(HelpBar.talk(), HelpBar.TALK) } catch (_: Exception) {} }) { Engine.begin(this, it) }
        scroll = ScrollView(this).apply { isFillViewport = true; isVerticalScrollBarEnabled = false; addView(page) }
        val all = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; isFocusableInTouchMode = true; clipChildren = false; clipToPadding = false
            // The orange stays behind the clock when a long list is swiped up.
            cap = View(context).apply { setBackgroundColor(Ui.TOP); alpha = 0f }
            addView(FrameLayout(context).apply { addView(scroll, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)); addView(cap, FrameLayout.LayoutParams(MATCH_PARENT, 0)) }, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
            addView(bar, LinearLayout.LayoutParams(MATCH_PARENT, dp(52)).apply { setMargins(dp(10), dp(8), dp(10), dp(12)) })
        }
        // The orange goes on behind the clock.
        @Suppress("DEPRECATION") window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        all.setOnApplyWindowInsetsListener { v, i ->
            @Suppress("DEPRECATION") val t = i.systemWindowInsetTop; @Suppress("DEPRECATION") v.setPadding(i.systemWindowInsetLeft, 0, i.systemWindowInsetRight, i.systemWindowInsetBottom)
            if (t != clockH) { clockH = t; cap.layoutParams = FrameLayout.LayoutParams(MATCH_PARENT, t); if (mode.isNotEmpty()) v.post { draw(true) } }
            if (android.os.Build.VERSION.SDK_INT >= 30) WindowInsets.CONSUMED else @Suppress("DEPRECATION") i.consumeSystemWindowInsets()
        }
        scroll.setOnScrollChangeListener { _, _, y, _, _ -> cap.alpha = (y / dp(24).toFloat()).coerceIn(0f, 1f) }
        setContentView(all)
        if (b == null) Engine.asked(this, intent)
    }
    override fun onSaveInstanceState(b: Bundle) { super.onSaveInstanceState(b); b.putBoolean("play", play); app?.let { b.putString("app", it.name) } }
    override fun onPause() { super.onPause(); Engine.here(false) }
    override fun onResume() { super.onResume(); Engine.leave(this); Engine.here(true); draw(true); wants?.let { if (Engine.mayPlay(this, it)) begin(it) }; page.postDelayed({ draw() }, 700) } // a permission can take a moment to switch on

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (i.getBooleanExtra("home", false)) go(null); Engine.asked(this, i); testStart(i) }
    /** Test version only: open an app's list or start a guide from the test script. */
    private fun testStart(i: Intent) { if (!resources.getBoolean(R.bool.practice)) return; i.getStringExtra("app")?.let { n -> app = App.entries.firstOrNull { it.name == n }; play = n == "GAMES"; draw(true); scroll.scrollTo(0, 0) }; i.getStringExtra("game")?.let { n -> Engine.test(i.getStringExtra("only")); begin(Game.valueOf(n)) }; GUIDES.firstOrNull { it.id == i.getStringExtra("guide") }?.let { Engine.begin(this, it) } }

    @Deprecated("Deprecated in Java") override fun onBackPressed() { if (bar.text.isNotEmpty()) bar.clear() else if (app != null || play) go(null) else @Suppress("DEPRECATION") super.onBackPressed() }
    private fun go(to: App?, games: Boolean = false) { bar.hideKeys(); app = to; play = games; if (bar.text.isNotEmpty()) bar.clear(); draw(true); scroll.scrollTo(0, 0) }

    private fun draw(force: Boolean = false) {
        val m = when { !prefs.getBoolean("agreed", false) -> "consent"; !Engine.ready(this) -> "turnOn"; else -> "home" }
        if (m == mode && !force) return
        val at = scroll.scrollY; mode = m; page.removeAllViews(); list = null; bar.visibility = if (m == "home") View.VISIBLE else View.GONE
        when (m) { "consent" -> consent(); "turnOn" -> turnOn(); else -> if (bar.text.isNotBlank()) search() else if (play) games() else app?.let { inside(it) } ?: home() }
        scroll.post { scroll.scrollTo(0, at) }
    }

    /* ---------- before the guides ---------- */
    private fun consent() {
        hero("Before we start", false)
        facts(Engine.consent)
        big("I agree", true) { prefs.edit().putBoolean("agreed", true).apply(); scroll.scrollTo(0, 0); draw() }
        big("No, thank you", false) { finish() }
    }
    private fun turnOn() {
        hero("Turn on Showme", false)
        val box = card(); Engine.turnOn.forEachIndexed { i, t ->
            box.addView(LinearLayout(this).apply {
                gravity = Gravity.CENTER_VERTICAL; setPadding(dp(14), dp(9), dp(14), dp(9))
                addView(Ui.text(context, "${i + 1}", 16f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; background = Pic("shape-flower", 'O') }, LinearLayout.LayoutParams(dp(38), dp(38)))
                addView(Ui.text(context, t, 18f, Ui.INK), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(12) })
            })
        }
        big(Engine.turnOnButton, true) { startActivity(Engine.settings(this)) }
        para(Engine.trouble)
        big("Open Showme's app page", false) { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }
    }
    /** A few short facts in one white card, each with its own drawing. */
    private fun facts(all: List<Pair<String, String>>) { val box = card(); all.forEachIndexed { i, (art, t) -> box.addView(LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL; setPadding(dp(14), dp(10), dp(14), dp(10))
        addView(chip(context, art, kind(i), 12).apply { setPadding(dp(9), dp(9), dp(9), dp(9)) }, LinearLayout.LayoutParams(dp(46), dp(46)))
        addView(Ui.text(context, t, 17f, Ui.INK), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(14) }) }) } }

    /* ---------- the first page: only the apps ---------- */
    private fun home() {
        hero("Hi! What do you need help with?", true)
        Engine.extras(this, page) { draw(true) }
        val wide = resources.configuration.screenWidthDp; val cols = if (wide / resources.configuration.fontScale < 330) 2 else if (wide > 560) 4 else 3
        val tiles: List<(Char) -> View> = App.entries.map { a -> { k: Char -> tile(face(this, a, 58), a.label, "${a.label}. ${GUIDES.count { it.group.app == a }} things to learn", k) { go(a) } } } +
            if (!Engine.games) emptyList() else listOf { k: Char -> tile(chip(this, "game", 'O', 17).apply { setPadding(dp(11), dp(11), dp(11), dp(11)) }, "Games", "Games. Missions with a countdown", k) { go(null, true) } }
        val rows = (tiles.size + cols - 1) / cols; val fill = listOf("clover", "sunburst", "leaf", "ring")
        val grid = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; clipToOutline = true; background = Ui.box(dp(24).toFloat(), Ui.WHITE) }
        for (r in 0 until rows) grid.addView(LinearLayout(this).apply { for (c in 0 until cols) {
            val at = r * cols + c; val kind = if ((r + c) % 2 == 1) 'Y' else 'W'; val last = at - tiles.size
            addView(tiles.getOrNull(at)?.invoke(kind) ?: Pattern(context, 1f, 1f, listOf(Square(0f, 0f, 1f, 1f, if (last % 2 == 0) 'O' else kind, fill[last % 4], if (last % 2 == 0) 'W' else 'O', .6f))), LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)) } }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        page.addView(Ui.lift(grid, 2), side(18))
        if (Engine.report.isNotEmpty()) big("A button was not found. See report", false) { showReport() }
        page.addView(Ui.text(this, "Not made by the companies behind these apps.", 13f, Ui.SUB).apply { gravity = Gravity.CENTER }, side(16).apply { bottomMargin = dp(8) })
    }
    private fun tile(pic: View, name: String, say: String, kind: Char, tap: () -> Unit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; background = Soft(context, kind); setPadding(dp(4), dp(16), dp(4), dp(14)); minimumHeight = dp(122)
        addView(pic, LinearLayout.LayoutParams(dp(58), dp(58))); addView(Ui.text(context, name, 16f, Ui.INK, true).apply { gravity = Gravity.CENTER; maxLines = 1 }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(8) })
        contentDescription = say; Ui.asButton(this, tap)
    }

    /* ---------- the games ---------- */
    private var wants: Game? = null
    private fun begin(g: Game) {
        if (Engine.mayPlay(this, g)) { wants = null; Engine.play(this, g); return }
        android.app.AlertDialog.Builder(this).setTitle("One permission first").setMessage("Android calls it Usage access. With it, Showme sees which app you opened during a game. Nothing is saved or sent.\n\nTurn it on for Showme Easy. Then come back.")
            .setPositiveButton("Open") { _, _ -> wants = g; try { startActivity(Engine.playSettings(this)) } catch (_: Exception) {} }.setNegativeButton("Not now", null).show()
    }
    private fun games() {
        page.addView(LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = Soft(context, 'B'); setPadding(dp(16), clockH + dp(12), dp(16), dp(20))
            addView(head(chip(context, "game", 'W', 13).apply { setPadding(dp(8), dp(8), dp(8), dp(8)) }, "Games"))
            addView(Ui.text(context, "Real missions on your own phone, with a countdown.", 18f, Ui.INK, true), LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(12) }) })
        Game.entries.forEachIndexed { i, g -> val won = g.stars(this)
            page.addView(LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(24).toFloat(), Ui.WHITE); Ui.lift(this, 2); minimumHeight = dp(96); clipToOutline = true
                addView(Pattern(context, 1f, 1f, listOf(Square(0f, 0f, 1f, 1f, kind(i), g.art, if (kind(i) == 'O') 'W' else 'O', .56f))), LinearLayout.LayoutParams(dp(96), MATCH_PARENT))
                addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL
                    addView(Ui.text(context, g.label, 20f, Ui.INK, true)); addView(Ui.text(context, g.about, 16f, Ui.SUB))
                    addView(LinearLayout(context).apply { for (s in 1..3) addView(android.widget.ImageView(context).apply { setImageDrawable(Pic("star", 'O')); alpha = if (s <= won) 1f else .22f }, LinearLayout.LayoutParams(dp(22), dp(22)).apply { marginEnd = dp(3) }) }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(4) })
                }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { setMargins(dp(16), dp(10), dp(12), dp(10)) })
                contentDescription = "${g.label}. ${g.about}. $won of 3 stars"; Ui.asButton(this) { begin(g) }
            }, side(if (i == 0) 18 else 12)) }
        page.addView(View(this), LinearLayout.LayoutParams(1, dp(12)))
    }
    private fun head(pic: View, name: String) = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL
        addView(Ui.round(context, "back", Ui.WHITE, 'O', "Back to all apps") { go(null) }.apply { setPadding(dp(13), dp(13), dp(13), dp(13)) }, LinearLayout.LayoutParams(dp(50), dp(50)))
        addView(pic, LinearLayout.LayoutParams(dp(44), dp(44)).apply { marginStart = dp(12) })
        addView(Ui.text(context, name, 27f, Ui.WHITE, true).apply { shade(this); if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(12) }) }

    /* ---------- the list of one app ---------- */
    private fun inside(a: App) {
        val mine = GUIDES.filter { it.group.app == a }; val groups = mine.map { it.group }.distinct(); val heads = HashMap<Group, View>()
        page.addView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; background = Soft(context, 'B'); setPadding(dp(16), clockH + dp(12), dp(16), dp(16))
            addView(head(face(context, a, 44), a.label))
            // Jump to a part of a long list
            if (groups.size > 3) addView(Flowing(context, dp(8)).apply { groups.forEach { g -> addView(Ui.text(context, g.label, 15f, Ui.INK, true).apply { background = Ui.box(dp(20).toFloat(), Ui.WHITE); gravity = Gravity.CENTER; setPadding(dp(14), 0, dp(14), 0); minHeight = dp(40)
                Ui.asButton(this) { heads[g]?.let { h -> scroll.smoothScrollTo(0, h.top - dp(8)) } } }) } }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(14) })
        })
        val done = prefs.getStringSet("done", emptySet())!!
        for (g in groups) { val h = Ui.text(this, g.label, 18f, Ui.INK, true).apply { if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true }; heads[g] = h; page.addView(h, side(20).apply { leftMargin = dp(22) }); rows(card(8), mine.filter { it.group == g }, done, false) }
        page.addView(View(this), LinearLayout.LayoutParams(1, dp(12)))
    }
    private fun rows(box: LinearLayout, all: List<Guide>, done: Set<String>, where: Boolean) = all.forEachIndexed { i, g -> box.addView(GuideRow(this, g, i, g.id in done, false, where) { bar.start(g) }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)) }

    /* ---------- while typing: what fits, from all apps ---------- */
    private fun typed() { if (bar.text.isBlank() == (list != null)) { draw(true); scroll.scrollTo(0, 0) } else if (list != null) hits() }
    private fun search() { page.addView(View(this).apply { background = Soft(context, 'B') }, LinearLayout.LayoutParams(MATCH_PARENT, clockH + dp(10))); list = card(14); hits() }
    private fun hits() { val l = list ?: return; l.removeAllViews(); val all = Search.find(bar.text).let { f -> app?.let { a -> f.sortedBy { it.group.app != a } } ?: f }.take(30)
        if (all.isEmpty()) l.addView(Ui.text(this, "Nothing found. Try “brightness”, “photo” or “call”.", 18f, Ui.INK).apply { setPadding(dp(16), dp(12), dp(16), dp(12)) }) else rows(l, all, emptySet(), true) }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(q: Int, r: Int, i: Intent?) { if (q == HelpBar.TALK) bar.heard(i) else Engine.result(this, q, r, i) }

    private fun showReport() {
        android.app.AlertDialog.Builder(this).setTitle("Problem report").setMessage("Check this before you share it. It lists button names, which may include a person's name.\n\n" + Engine.report)
            .setPositiveButton("Copy") { _, _ -> (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Showme report", Engine.report)) }
            .setNegativeButton("Close", null).show()
    }

    /* ---------- small pieces ---------- */
    private fun dp(v: Int) = Ui.dp(this, v)
    private fun side(gap: Int) = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(dp(16), dp(gap), dp(16), 0) }
    private fun card(gap: Int = 16) = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = Ui.box(dp(22).toFloat(), Ui.WHITE); setPadding(dp(4), dp(6), dp(4), dp(6)); Ui.lift(this, 2); page.addView(this, side(gap)) }
    /** White words on orange need a little help to be easy to read. */
    private fun shade(t: android.widget.TextView) = t.setShadowLayer(dp(5).toFloat(), 0f, dp(1).toFloat(), 0x99B35400.toInt())
    /** The top part: the logo, big words and a staircase of squares, as on the pubmats. */
    private fun hero(t: String, voice: Boolean) {
        val squares = listOf(Square(5f, 0f, 1f, 1f, 'Y', "flower", 'O'), Square(4f, 1f, 1f, 1f, 'O', "sunburst", 'W'), Square(5f, 1f, 1f, 1f, 'W', "eye", 'O', .62f),
            Square(3f, 2f, 1f, 1f, 'Y', "leaf", 'O'), Square(4f, 2f, 1f, 1f, 'W', "clover", 'O'), Square(5f, 2f, 1f, 1f, 'O', "ring", 'W'))
        page.addView(FrameLayout(this).apply { background = Soft(context, 'B')
            val u = resources.displayMetrics.widthPixels / 6
            addView(Pattern(context, 6f, 3f, squares), FrameLayout.LayoutParams(MATCH_PARENT, u * 3, Gravity.BOTTOM))
            addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), clockH + dp(12), dp(16), dp(18)); minimumHeight = clockH + dp(76) + u * 3
                addView(LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL
                    addView(LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(26).toFloat(), Ui.WHITE); setPadding(dp(8), 0, dp(18), dp(1)); addView(Ui.logo(context), LinearLayout.LayoutParams(dp(36), dp(36))); addView(Ui.text(context, "Showme", 23f, Ui.ORANGE, true), LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginStart = dp(8) }) }, LinearLayout.LayoutParams(WRAP_CONTENT, dp(52)))
                    addView(View(context), LinearLayout.LayoutParams(0, 1, 1f))
                    if (voice) { val on = prefs.getBoolean("voice", true); addView(Ui.round(context, if (on) "volume" else "mute", Ui.WHITE, 'O', if (on) "Voice is on. Turn off" else "Voice is off. Turn on") { prefs.edit().putBoolean("voice", !on).apply(); draw(true) }, LinearLayout.LayoutParams(dp(52), dp(52))) } })
                addView(Ui.text(context, t, 30f, Ui.WHITE, true).apply { shade(this); setLineSpacing(0f, .95f); if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true }, LinearLayout.LayoutParams((u * 3.9f).toInt(), WRAP_CONTENT).apply { topMargin = dp(16) }) }) })
    }
    private fun para(h: String) = page.addView(Ui.text(this, h, 16f, Ui.SUB), side(16).apply { leftMargin = dp(22); rightMargin = dp(22) })
    private fun big(t: String, main: Boolean, tap: () -> Unit) = page.addView(Ui.button(this, t, if (main) Ui.SUN else Ui.WHITE, Ui.INK, 19f, tap).apply { minHeight = dp(58) }, side(14).apply { bottomMargin = dp(4) })
}

/** Puts small buttons next to each other and goes on in a new row when one is full. */
class Flowing(c: android.content.Context, private val gap: Int) : android.view.ViewGroup(c) {
    private fun lay(wide: Int, put: Boolean): Int { var x = 0; var y = 0; var high = 0
        for (i in 0 until childCount) { val v = getChildAt(i); if (x > 0 && x + v.measuredWidth > wide) { x = 0; y += high + gap; high = 0 }; if (put) v.layout(x, y, x + v.measuredWidth, y + v.measuredHeight); x += v.measuredWidth + gap; high = maxOf(high, v.measuredHeight) }
        return y + high }
    override fun onMeasure(w: Int, h: Int) { val wide = MeasureSpec.getSize(w); measureChildren(MeasureSpec.makeMeasureSpec(wide, MeasureSpec.AT_MOST), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)); setMeasuredDimension(wide, lay(wide, false)) }
    override fun onLayout(n: Boolean, l: Int, t: Int, r: Int, b: Int) { lay(r - l, true) }
}
