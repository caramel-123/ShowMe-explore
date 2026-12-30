package com.showme.phone

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.LinearLayout

/** The easy version: shows the steps on top of other apps, and sees the page with Android's screen sharing. */
object Engine {
    private const val PRACTICE = "com.showme.practicechat"
    fun ready(c: Context) = Settings.canDrawOverlays(c)
    /** In the test version the practice app stands in for apps that are not there. */
    private fun intent(c: Context, g: Guide) = g.place.intent(c) ?: if (c.resources.getBoolean(R.bool.practice)) c.packageManager.getLaunchIntentForPackage(PRACTICE) else null
    fun has(c: Context, g: Guide) = intent(c, g) != null
    /** A guide or a game was started from Showme's own screen, which is still in front for a moment. */
    private var leaving = false
    private var next: Guide? = null
    /** The game that starts once the screen may be seen. */
    private var play: Game? = null
    val games = true
    fun test(id: String?) { GameService.only = id }
    /** The games about apps need one more switch: Android's list of which app is open. */
    fun mayPlay(c: Context, g: Game) = g != Game.APPS && g != Game.CLUES || GameService.sees(c)
    fun playSettings(c: Context) = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:" + c.packageName)).let { if (it.resolveActivity(c.packageManager) != null) it else Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS) }
    fun play(a: android.app.Activity, g: Game) { leaving = true; next = null; play = g; if (g == Game.GUIDES) start(a) else go(a) }
    /** A guide inside a game: the same follower, but without the card and the dot. */
    fun quiz(c: Context, g: Guide) { c.startForegroundService(Intent(c, CardService::class.java).putExtra("guide", g.id).putExtra("quiz", true)) }
    private val main = android.os.Handler(android.os.Looper.getMainLooper())
    /** ShowMe itself is on the screen, so its floating logo can step aside. */
    fun here(on: Boolean) { BubbleService.inside = on; if (!on) { leaving = false; outAt = android.os.SystemClock.uptimeMillis() } }
    /** When the person left Showme's own page. */
    var outAt = 0L; private set
    /** Start: the logo comes on the screen, Android asks if ShowMe may see it, and the person is back on the Home Screen. */
    private fun start(a: android.app.Activity) { BubbleService.want(a, true); if (SightService.live == null) SightService.request(a) else go(a) }
    private fun go(a: android.app.Activity) { val g = next; next = null; val p = play; play = null; if (g != null) card(a, g) else if (p != null) a.startForegroundService(Intent(a, GameService::class.java).putExtra("game", p.name)); a.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    /** The person answered Android's question about seeing the screen. */
    fun result(a: android.app.Activity, q: Int, r: Int, i: Intent?) {
        if (q != SightService.ASK) return
        if (r != android.app.Activity.RESULT_OK || i == null) { next = null; play = null; android.app.AlertDialog.Builder(a).setTitle("Showme needs to see the screen").setMessage("Then it knows which step you are on. Nothing is saved or sent.\n\nTap Start again, then Start now.").setPositiveButton("OK", null).show(); return }
        SightService.begin(a, i); wait(a, 30)
    }
    private fun wait(a: android.app.Activity, left: Int) { main.postDelayed({ if (SightService.live != null) go(a) else if (left > 0) wait(a, left - 1) }, 100) }
    /** Opened from the floating logo because Android has to ask again. */
    fun asked(a: android.app.Activity, i: Intent) { val g = GUIDES.firstOrNull { it.id == i.getStringExtra("ask") } ?: return; i.removeExtra("ask"); begin(a, g) }

    /** First page: one card to put the logo on the screen, and the extra Xiaomi permission when the phone blocked something. */
    fun extras(a: android.app.Activity, page: LinearLayout, again: () -> Unit) {
        fun dp(v: Int) = Ui.dp(a, v)
        fun lp(gap: Int) = LinearLayout.LayoutParams(-1, -2).apply { setMargins(dp(16), dp(gap), dp(16), 0) }
        fun card() = LinearLayout(a).apply { gravity = android.view.Gravity.CENTER_VERTICAL; background = Ui.box(dp(24).toFloat(), Ui.WHITE); Ui.lift(this, 2); setPadding(dp(14), dp(12), dp(12), dp(12)) }
        val on = BubbleService.wanted(a) && SightService.live != null; BubbleService.start(a)
        // Only Xiaomi phones have this switch. It is asked again only when the phone really blocks something again.
        if (Build.MANUFACTURER.lowercase() in setOf("xiaomi", "redmi", "poco") && a.getSharedPreferences("showme", 0).getBoolean("popupBlocked", false)) page.addView(card().apply {
            addView(Ui.text(a, "One more step: turn on <b>Display pop-up windows while running in the background</b>.", 16f, Ui.INK), LinearLayout.LayoutParams(0, -2, 1f))
            addView(Ui.button(a, "Open", Ui.SUN, Ui.INK, 17f) { a.getSharedPreferences("showme", 0).edit().remove("popupBlocked").apply(); morePermissions(a) }, LinearLayout.LayoutParams(dp(92), dp(50)).apply { marginStart = dp(10) })
        }, lp(16))
        page.addView(card().apply {
            addView(Ui.logo(a), LinearLayout.LayoutParams(dp(48), dp(48)))
            addView(LinearLayout(a).apply { orientation = LinearLayout.VERTICAL
                addView(Ui.text(a, if (on) "Showme is on" else "Help on every screen", 18f, Ui.INK, true))
                if (on) addView(Ui.text(a, "<u>Turn off</u>", 16f, Ui.SUB).apply { minHeight = dp(34); setPadding(0, dp(4), dp(16), 0); Ui.asButton(this) { BubbleService.want(a, false); SightService.end(a); page.postDelayed({ again() }, 300) } })
            }, LinearLayout.LayoutParams(0, -2, 1f).apply { marginStart = dp(12); marginEnd = dp(8) })
            addView(Ui.button(a, if (on) "Go" else "Start", Ui.SUN, Ui.INK, 20f) { next = null; play = null; start(a) }.apply { if (on) contentDescription = "Go to my Home Screen" }, LinearLayout.LayoutParams(dp(108), dp(56)))
        }, lp(16))
    }
    /** Xiaomi has its own page for this. Other phones show the normal app page. */
    private fun morePermissions(c: Context) {
        try { c.startActivity(Intent("miui.intent.action.APP_PERM_EDITOR").setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity").putExtra("extra_pkgname", c.packageName)) }
        catch (_: Exception) { c.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.packageName))) }
    }

    /** Back on ShowMe's own screen: the old card is no longer needed there. */
    fun leave(c: Context) { if (!leaving) { c.stopService(Intent(c, GameService::class.java)); c.stopService(Intent(c, CardService::class.java)) } }
    fun begin(c: Context, g: Guide) {
        if (c is android.app.Activity) { leaving = true; next = g; play = null; start(c); return }
        if (SightService.live != null) { card(c, g); return }
        // Android has to ask again, and only ShowMe's own screen can do that.
        val i = Intent(c, MainActivity::class.java).putExtra("ask", g.id); BubbleService.live?.launch(i) { BubbleService.inside || SightService.live != null } ?: c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    private fun card(c: Context, g: Guide) { c.startForegroundService(Intent(c, CardService::class.java).putExtra("guide", g.id)) }
    val report = ""
    /** A drawing and one short fact each. */
    val consent = listOf("pin" to "Showme shows each step and an <b>orange dot</b> on top of your other apps.",
        "eye" to "It <b>sees your screen</b> while a guide is open, to know the next step. Android asks you every time you tap Start.",
        "shield" to "The words are read <b>on this phone</b>. Nothing is saved or sent. Showme has no internet access.",
        "thumb" to "It <b>never taps for you</b>.")
    val turnOn = listOf("Tap the yellow button.", "Tap <b>Showme Easy</b>, if you see a list.", "Turn on <b>Display over other apps</b>.", "Come back here.")
    const val turnOnButton = "Open the permission"
    fun settings(c: Context) = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + c.packageName))
    const val trouble = "<b>Can't find it?</b> Tap below and look for <b>Other permissions</b>."
}
