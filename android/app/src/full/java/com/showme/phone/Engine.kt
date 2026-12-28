package com.showme.phone

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings

/** The full version: circles the real button by reading the screen (Accessibility). */
object Engine {
    fun ready(c: Context) = GuideService.live != null
    fun has(c: Context, g: Guide) = GuideService.live?.open(g) != null
    fun leave(c: Context) {}
    fun asked(a: android.app.Activity, i: Intent) {}
    fun result(a: android.app.Activity, q: Int, r: Int, i: Intent?) {}
    fun here(on: Boolean) {}
    fun extras(a: android.app.Activity, page: android.widget.LinearLayout, again: () -> Unit) {}
    fun begin(c: Context, g: Guide) { GuideService.live?.begin(g) }
    val report get() = GuideService.report
    const val intro = "ShowMe puts an orange dot on the button to tap."
    const val choose = "Choose one. ShowMe opens the right page and circles what to tap."
    val consent = listOf("ShowMe needs the phone's <b>Accessibility</b> permission. It uses it to:",
        "• read the <b>names and places of buttons</b> on the screen you are learning. This can include names and messages that are showing.",
        "• notice when you have tapped or typed, so it can show the next step.",
        "<b>It only does this while a guide is running, and only in Settings, Messenger, Facebook, YouTube and Gmail.</b> Nothing is saved or sent. ShowMe has no internet access, and it never taps for you.")
    val turnOn = listOf("Tap the yellow button below.", "Find <b>ShowMe</b>. It may be under <b>Installed apps</b> or <b>Downloaded apps</b>.", "Turn it on and tap <b>Allow</b>.", "Come back here.")
    const val turnOnButton = "Open Accessibility settings"
    fun settings(c: Context) = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
    const val trouble = "<b>Is the switch grey, or does it say “Restricted setting”?</b> Tap the button below, tap the three dots at the top right, then <b>Allow restricted settings</b>. After that, try again."
}
