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
import android.widget.LinearLayout
import android.widget.ScrollView

/** Looks like the Mac app: dark page, rounded cards with a colored picture, and the help bar at the bottom. */
class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("showme", 0) }
    private lateinit var page: LinearLayout
    private lateinit var bar: HelpBar
    private lateinit var list: LinearLayout
    private var mode = ""

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(16), dp(18), dp(18)) }
        bar = HelpBar(this, { if (mode == "home") rows() }, null, { try { @Suppress("DEPRECATION") startActivityForResult(HelpBar.talk(), HelpBar.TALK) } catch (_: Exception) {} }) { Engine.begin(this, it) }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; isFocusableInTouchMode = true
            addView(ScrollView(context).apply { isFillViewport = true; addView(page) }, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
            addView(bar, LinearLayout.LayoutParams(MATCH_PARENT, dp(52)).apply { setMargins(dp(8), dp(6), dp(8), dp(10)) })
        })
        if (b == null) Engine.asked(this, intent)
    }
    override fun onPause() { super.onPause(); Engine.here(false) }
    override fun onResume() { super.onResume(); Engine.leave(this); Engine.here(true); draw(true); page.postDelayed({ draw() }, 700) } // a permission can take a moment to switch on

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); Engine.asked(this, i); testStart(i) }
    /** Test version only: start a guide from the test script. */
    private fun testStart(i: Intent) { if (resources.getBoolean(R.bool.practice)) GUIDES.firstOrNull { it.id == i.getStringExtra("guide") }?.let { Engine.begin(this, it) } }

    private fun draw(force: Boolean = false) {
        val m = when { !prefs.getBoolean("agreed", false) -> "consent"; !Engine.ready(this) -> "turnOn"; else -> "home" }
        if (m == mode && !force) { if (m == "home") rows(); return }
        mode = m; page.removeAllViews(); bar.visibility = if (m == "home") View.VISIBLE else View.GONE
        when (m) { "consent" -> consent(); "turnOn" -> turnOn(); else -> home() }
    }

    /* ---------- before the guides ---------- */
    private fun consent() {
        brand(false); title("Before we start", Engine.intro)
        Engine.consent.forEach { para(it) }
        big("I agree", true) { prefs.edit().putBoolean("agreed", true).apply(); draw() }
        big("No, thank you", false) { finish() }
    }
    private fun turnOn() {
        brand(false); title("Set up ShowMe", "You only need to do this once.")
        Engine.turnOn.forEachIndexed { i, t ->
            page.addView(LinearLayout(this).apply {
                gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(14).toFloat(), Ui.CARD); setPadding(dp(14), dp(12), dp(14), dp(12))
                addView(Ui.text(context, "${i + 1}", 16f, Ui.INK, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(15).toFloat(), Ui.SUN) }, LinearLayout.LayoutParams(dp(30), dp(30)))
                addView(Ui.text(context, t, 18f, Ui.WHITE), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(12) })
            }, gap(8))
        }
        big(Engine.turnOnButton, true) { startActivity(Engine.settings(this)) }
        para(Engine.trouble)
        big("Open ShowMe's app page", false) { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }
    }
    /* ---------- home ---------- */
    private fun home() {
        brand(true); title("Hi! What do you need help with?", Engine.choose)
        Engine.extras(this, page) { draw(true) }
        list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }; page.addView(list); rows()
        if (Engine.report.isNotEmpty()) big("A button was not found. See report", false) { showReport() }
        para("<small>ShowMe is not made by your phone’s maker, Messenger, Facebook, YouTube or Google. Buttons can look a little different on your phone. Talking uses your phone's own voice typing.</small>", Ui.SUB)
    }
    private fun found() = Search.find(bar.text)
    private fun rows() {
        list.removeAllViews(); val done = prefs.getStringSet("done", emptySet())!!; val all = found(); var group = ""; var app = ""
        for (g in all) {
            val whole = all.size == GUIDES.size // nothing is being searched
            // Help with the phone itself is always in sight. Every app is one row that opens.
            if (whole && g.group.app.isNotEmpty()) {
                if (g.group.app != app) { if (app.isEmpty()) list.addView(Ui.text(this, "Apps", 15f, Ui.SUB, true), gap(18)); app = g.group.app; list.addView(AppRow(app, g.place), gap(8)) }
                if (app !in open) continue
            }
            if (whole && g.group.label != group) { group = g.group.label; if (group != app) list.addView(Ui.text(this, group.removePrefix("$app: ").replaceFirstChar { it.uppercase() }, 15f, Ui.SUB, true), gap(if (app.isEmpty()) 18 else 12)) }
            list.addView(GuideRow(this, g, g.id in done, false) { bar.start(g) }, gap(8))
        }
        if (all.isEmpty()) list.addView(Ui.text(this, "Nothing found. Try “brightness”, “wifi” or “call”.", 18f, Ui.WHITE), gap(16))
    }

    /** The apps whose guides are showing now. */
    private val open = HashSet<String>()
    private fun AppRow(app: String, place: Place) = LinearLayout(this).apply {
        val on = app in open; val n = GUIDES.count { it.group.app == app }; gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(16).toFloat(), if (on) Ui.LINE else Ui.CARD); setPadding(dp(14), dp(14), dp(14), dp(14)); minimumHeight = dp(76)
        addView(android.widget.ImageView(context).apply { setImageResource(when (place.name) { "Messenger" -> R.drawable.ic_chat; "Facebook" -> R.drawable.ic_group; "YouTube" -> R.drawable.ic_play; else -> R.drawable.ic_mail }); setColorFilter(Ui.INK); background = Ui.box(dp(12).toFloat(), Ui.SUN); setPadding(dp(11), dp(11), dp(11), dp(11)) }, LinearLayout.LayoutParams(dp(48), dp(48)))
        addView(LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; addView(Ui.text(context, app, 19f, Ui.WHITE, true)); addView(Ui.text(context, "$n things to learn", 16f, Ui.SUB)) }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(14) })
        addView(Ui.text(context, "›", 28f, Ui.SUB, true).apply { rotation = if (on) 90f else 0f; gravity = Gravity.CENTER }, LinearLayout.LayoutParams(dp(30), dp(40)))
        contentDescription = "$app. $n things to learn. ${if (on) "Close" else "Open"}"; isClickable = true; setOnClickListener { if (on) open -= app else open += app; rows() }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(q: Int, r: Int, i: Intent?) { if (q == HelpBar.TALK) bar.heard(i) else Engine.result(this, q, r, i) }

    private fun showReport() {
        android.app.AlertDialog.Builder(this).setTitle("Problem report").setMessage("Check this before you share it. It lists button names, which may include a person's name.\n\n" + Engine.report)
            .setPositiveButton("Copy") { _, _ -> (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("ShowMe report", Engine.report)) }
            .setNegativeButton("Close", null).show()
    }

    /* ---------- small pieces ---------- */
    private fun dp(v: Int) = Ui.dp(this, v)
    private fun gap(top: Int) = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(top) }
    private fun brand(voice: Boolean) = page.addView(LinearLayout(this).apply {
        gravity = Gravity.CENTER_VERTICAL
        addView(Ui.logo(this@MainActivity), LinearLayout.LayoutParams(dp(40), dp(40))); addView(Ui.text(context, "ShowMe", 20f, Ui.WHITE, true), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(12) })
        if (voice) { val on = prefs.getBoolean("voice", true)
            addView(Ui.round(context, if (on) R.drawable.ic_say else R.drawable.ic_mute, Ui.CARD, if (on) Ui.WHITE else 0xFFFF453A.toInt(), if (on) "Voice is on. Turn off" else "Voice is off. Turn on") { prefs.edit().putBoolean("voice", !on).apply(); draw(true) }, LinearLayout.LayoutParams(dp(48), dp(48))) }
    })
    private fun title(h: String, sub: String) {
        page.addView(Ui.text(this, h, 28f, Ui.WHITE, true).apply { if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true }, gap(20)); page.addView(Ui.text(this, sub, 17f, Ui.SUB), gap(6))
    }
    private fun para(h: String, color: Int = 0xFFE5E5EA.toInt()) = page.addView(Ui.text(this, h, 18f, color), gap(14))
    private fun big(t: String, main: Boolean, tap: () -> Unit) = page.addView(Ui.button(this, t, if (main) Ui.SUN else Ui.LINE, if (main) Ui.INK else Ui.WHITE, 18f, tap).apply { minHeight = dp(54) }, gap(14))
}
