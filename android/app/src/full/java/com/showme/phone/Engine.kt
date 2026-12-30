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
    /** The games need floating cards, which only the easy version has. */
    val games = false
    fun test(id: String?) {}
    fun mayPlay(c: Context, g: Game) = false
    fun playSettings(c: Context) = Intent(Settings.ACTION_SETTINGS)
    fun play(a: android.app.Activity, g: Game) {}
    /** A drawing and one short fact each. */
    val consent = listOf("pin" to "Showme puts an <b>orange dot</b> on the button to tap. For this it needs the phone's <b>Accessibility</b> permission.",
        "eye" to "It reads the <b>names and places of buttons</b> on the screen you are learning. This can include names and messages that are showing.",
        "clock" to "It does this <b>only while a guide is open</b>, and only in Settings, Messenger, Facebook, YouTube, Gmail, Shopee and Grab.",
        "shield" to "Nothing is saved or sent. Showme has no internet access, and it <b>never taps for you</b>.")
    val turnOn = listOf("Tap the yellow button below.", "Find <b>Showme</b>. It may be under <b>Installed apps</b> or <b>Downloaded apps</b>.", "Turn it on and tap <b>Allow</b>.", "Come back here.")
    const val turnOnButton = "Open Accessibility settings"
    fun settings(c: Context) = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
    const val trouble = "<b>Is the switch grey, or does it say “Restricted setting”?</b> Tap the button below, tap the three dots at the top right, then <b>Allow restricted settings</b>. After that, try again."
}
