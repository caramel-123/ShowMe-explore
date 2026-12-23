package com.showme.phone

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.widget.LinearLayout

/** The easy version: shows the steps on top of other apps, and sees the page with Android's screen sharing. */
object Engine {
    private const val PRACTICE = "com.showme.practicechat"
    fun ready(c: Context) = Settings.canDrawOverlays(c)
    /** In the test version the practice chat stands in for Messenger. */
    private fun intent(c: Context, g: Guide) = g.place.intent(c) ?: if (g.place === MESSENGER && c.resources.getBoolean(R.bool.practice)) c.packageManager.getLaunchIntentForPackage(PRACTICE) else null
    fun has(c: Context, g: Guide) = intent(c, g) != null
    private var begun = 0L
    private var next: Guide? = null
    private val main = android.os.Handler(android.os.Looper.getMainLooper())
    /** ShowMe itself is on the screen, so its floating logo can step aside. */
    fun here(on: Boolean) { BubbleService.inside = on }
    /** Start: the logo comes on the screen, Android asks if ShowMe may see it, and the person is back on the Home Screen. */
    private fun start(a: android.app.Activity) { BubbleService.want(a, true); if (SightService.live == null) SightService.request(a) else go(a) }
    private fun go(a: android.app.Activity) { val g = next; next = null; if (g != null) card(a, g); a.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    /** The person answered Android's question about seeing the screen. */
    fun result(a: android.app.Activity, q: Int, r: Int, i: Intent?) {
        if (q != SightService.ASK) return
        if (r != android.app.Activity.RESULT_OK || i == null) { next = null; android.app.AlertDialog.Builder(a).setTitle("ShowMe needs to see the screen").setMessage("Without it, ShowMe cannot know which step you are on. Nothing is saved or sent.\n\nTap Start again, then tap Start now.").setPositiveButton("OK", null).show(); return }
        SightService.begin(a, i); wait(a, 30)
    }
    private fun wait(a: android.app.Activity, left: Int) { main.postDelayed({ if (SightService.live != null) go(a) else if (left > 0) wait(a, left - 1) }, 100) }
    /** Opened from the floating logo because Android has to ask again. */
    fun asked(a: android.app.Activity, i: Intent) { val g = GUIDES.firstOrNull { it.id == i.getStringExtra("ask") } ?: return; i.removeExtra("ask"); begin(a, g) }

    /** Home screen: the Start button, and the extra Xiaomi permission when the phone blocked something. */
    fun extras(a: android.app.Activity, page: LinearLayout, again: () -> Unit) {
        fun dp(v: Int) = Ui.dp(a, v)
        fun lp(top: Int) = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(top) }
        val on = BubbleService.wanted(a) && SightService.live != null; BubbleService.start(a)
        if (a.getSharedPreferences("showme", 0).getBoolean("popupBlocked", false)) page.addView(LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL; background = Ui.box(dp(16).toFloat(), 0x33FFB305); setPadding(dp(16), dp(14), dp(16), dp(16))
            addView(Ui.text(a, "The floating logo needs one more permission", 18f, Ui.WHITE, true))
            addView(Ui.text(a, "Tap the button below. Then turn on <b>Display pop-up windows while running in the background</b>.", 17f, Ui.SUB), lp(4))
            addView(Ui.button(a, "Open the permission", Ui.SUN, Ui.INK, 17f) { morePermissions(a) }.apply { minHeight = dp(50) }, lp(12))
        }, lp(16))
        page.addView(LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL; gravity = android.view.Gravity.CENTER_HORIZONTAL; background = Ui.box(dp(22).toFloat(), Ui.CARD); setPadding(dp(18), dp(22), dp(18), dp(18))
            addView(Ui.logo(a), LinearLayout.LayoutParams(dp(84), dp(84)))
            addView(Ui.text(a, if (on) "ShowMe is on. Tap the logo on your screen when you need help." else "Puts the ShowMe logo on your screen. Tap it when you need help.", 17f, Ui.WHITE).apply { gravity = android.view.Gravity.CENTER }, lp(14))
            addView(Ui.button(a, if (on) "Go to my Home Screen" else "Start", Ui.SUN, Ui.INK, 20f) { next = null; start(a) }.apply { minHeight = dp(60) }, lp(16))
            if (on) addView(Ui.button(a, "Turn off", Ui.LINE, Ui.WHITE, 17f) { BubbleService.want(a, false); SightService.end(a); page.postDelayed({ again() }, 300) }.apply { minHeight = dp(50) }, lp(8))
        }, lp(16))
        page.addView(Ui.text(a, "Or choose what you need:", 17f, Ui.SUB), lp(20))
    }
    /** Xiaomi has its own page for this. Other phones show the normal app page. */
    private fun morePermissions(c: Context) {
        try { c.startActivity(Intent("miui.intent.action.APP_PERM_EDITOR").setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity").putExtra("extra_pkgname", c.packageName)) }
        catch (_: Exception) { c.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.packageName))) }
    }

    /** Back on ShowMe's own screen: the old card is no longer needed there. */
    fun leave(c: Context) { if (android.os.SystemClock.uptimeMillis() - begun > 1500) c.stopService(Intent(c, CardService::class.java)) }
    fun begin(c: Context, g: Guide) {
        begun = android.os.SystemClock.uptimeMillis()
        if (c is android.app.Activity) { next = g; start(c); return }
        if (SightService.live != null) { card(c, g); return }
        // Android has to ask again, and only ShowMe's own screen can do that.
        val i = Intent(c, MainActivity::class.java).putExtra("ask", g.id); BubbleService.live?.launch(i) { BubbleService.inside || SightService.live != null } ?: c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    private fun card(c: Context, g: Guide) { c.startForegroundService(Intent(c, CardService::class.java).putExtra("guide", g.id)) }
    val report = ""
    const val intro = "ShowMe shows you how to use your phone, one step at a time."
    const val choose = "Tap Start, then ask. ShowMe shows you each step."
    val consent = listOf("ShowMe needs two permissions. With <b>display over other apps</b> it shows the steps, an orange dot on what to tap, and a small logo on top of other apps.",
        "With <b>screen sharing</b> it sees the page you are on, so it knows which step comes next, also when you go back. Android asks you for this each time you tap Start.",
        "ShowMe looks only while a guide is open. The words are read <b>on this phone</b>. Nothing is saved, and ShowMe has no internet access, so nothing can be sent. It never taps for you.")
    val turnOn = listOf("Tap the yellow button below.", "If you see a list, tap <b>ShowMe Easy</b>.", "Turn on <b>Display over other apps</b>.", "Come back here.")
    const val turnOnButton = "Open the permission"
    fun settings(c: Context) = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + c.packageName))
    const val trouble = "<b>Can't find it?</b> Open ShowMe's app page below and look for <b>Other permissions</b> or <b>Display over other apps</b>."
}
