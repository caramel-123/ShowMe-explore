package com.showme.practicechat

import android.app.Activity
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.widget.*

/** A pretend chat app for testing ShowMe in the emulator. It is not Messenger and is not shipped. */
class ChatActivity : Activity() {
    private val people = listOf("Ana", "Ben", "Lola Rosa", "Family")
    private var who = "Ana"; private val chosen = HashSet<String>()
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    override fun onCreate(b: Bundle?) { super.onCreate(b); if (intent.getBooleanExtra("ringing", false)) ringing() else chats() }
    override fun onNewIntent(i: android.content.Intent) { super.onNewIntent(i); if (picture(i)) return; if (i.getBooleanExtra("ringing", false)) ringing() else if (i.hasExtra("reset")) chats() }

    /** Shows a screenshot as if it were the app, to check what ShowMe makes of it. */
    private fun picture(i: android.content.Intent): Boolean { val f = i.getStringExtra("pic") ?: return false; val b = android.graphics.BitmapFactory.decodeFile(java.io.File(getExternalFilesDir(null), f).path) ?: return false
        window.setDecorFitsSystemWindows(false); window.insetsController?.hide(android.view.WindowInsets.Type.systemBars()); window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = 1 }
        setContentView(ImageView(this).apply { setImageBitmap(b); scaleType = ImageView.ScaleType.FIT_XY }); return true }
    private fun btn(t: String, d: String? = null, f: () -> Unit) = Button(this).apply { text = t; isAllCaps = false; contentDescription = d; minWidth = dp(48); minimumWidth = dp(48); setOnClickListener { f() } }
    private fun page(bar: List<View>, list: List<View>, bottom: View? = null) {
        val top = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL; bar.forEach { addView(it, LinearLayout.LayoutParams(if (it.tag == "wide") 0 else -2, dp(56), if (it.tag == "wide") 1f else 0f)) } }
        val rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; list.forEach { addView(it, LinearLayout.LayoutParams(MATCH_PARENT, dp(64))) }; addView(Space(this@ChatActivity), LinearLayout.LayoutParams(1, dp(900))) }
        setContentView(LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(top); addView(ScrollView(this@ChatActivity).apply { addView(rows) }, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f)); bottom?.let { addView(it, LinearLayout.LayoutParams(MATCH_PARENT, if (it is LinearLayout && it.orientation == LinearLayout.VERTICAL) -2 else dp(64))) } })
    }
    private fun wide(t: String, f: (() -> Unit)? = null) = (if (f == null) TextView(this).apply { text = t; textSize = 20f; gravity = Gravity.CENTER_VERTICAL } else btn(t, null, f)).apply { tag = "wide" }
    private fun back(f: () -> Unit) = btn("<", "Back", f)
    private fun chats(): Unit = page(listOf(wide("messenger"), btn("+", "New message") { pick(true) }, btn("f", "Facebook") {}), listOf(btn("Ask Meta AI or search", "Search") { search() }) + people.map { p -> btn(p) { who = p; chat() }.apply { setOnLongClickListener { android.app.AlertDialog.Builder(this@ChatActivity).setItems(arrayOf("Archive", "Mute", "Mark as unread")) { _, n -> if (n == 1) android.app.AlertDialog.Builder(this@ChatActivity).setItems(arrayOf("For 15 minutes", "For 1 hour", "For 24 hours", "Until I turn it back on")) { _, _ -> chats() }.show() }.show(); true } } })
    private fun search() { val box = EditText(this).apply { hint = "Search"; setSingleLine(); tag = "wide"; textSize = 18f }; page(listOf(back { chats() }, box), people.map { p -> btn(p) { who = p; chat() } }); box.requestFocus() }
    private fun pick(isNew: Boolean) { chosen.clear(); if (isNew) page(listOf(back { chats() }, wide("New message")), listOf(btn("Group chat") { choose("Create") }) + people.take(3).map { p -> btn(p) { who = p; chat() } }) else choose("Done") }
    private fun choose(ok: String) { val go = btn(ok) { who = "Family"; if (ok == "Create") chat() else info() }.apply { isEnabled = false }
        page(listOf(back { chats() }, wide(if (ok == "Create") "New group" else "Add people"), go), people.take(3).map { p -> CheckBox(this).apply { text = p; setOnCheckedChangeListener { _, on -> if (on) chosen += p else chosen -= p; go.isEnabled = chosen.size >= if (ok == "Create") 2 else 1 } } }) }
    private fun chat(sent: String? = null) {
        val send = btn("👍", "Send a like") {}
        val box = EditText(this).apply { hint = "Message"; setSingleLine(); addTextChangedListener(object : TextWatcher { override fun beforeTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun onTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}
            override fun afterTextChanged(e: Editable) { val on = e.isNotBlank(); send.text = if (on) ">" else "👍"; send.contentDescription = if (on) "Send" else "Send a like" } }) }
        send.setOnClickListener { if (box.text.isNotBlank()) chat(box.text.toString()) }
        val reply = TextView(this).apply { text = "Replying to Ana"; textSize = 15f; visibility = View.GONE }
        // As in the real one: plus, camera, picture and microphone of 40 dp each, the box, a smiley at its right end, and the thumb
        fun small(t: String, d: String, f: () -> Unit) = TextView(this).apply { text = t; textSize = 19f; gravity = Gravity.CENTER; contentDescription = d; isClickable = true; setOnClickListener { f() } }
        val faces = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; visibility = View.GONE; setBackgroundColor(0xFFEFEFF4.toInt()) }
        listOf(listOf("😀", "😂", "😍", "😊"), listOf("👍", "🎉", "🌹", "🙏"), listOf("❤", "😢", "😮", "😎")).forEach { r -> faces.addView(LinearLayout(this).apply { r.forEach { e -> addView(small(e, "Emoji $e") { box.append(e) }, LinearLayout.LayoutParams(0, dp(90), 1f)) } }) }
        val bar = LinearLayout(this).apply { listOf(small("⊕", "Open more actions") {}, small("📷", "Open camera") { camera() }, small("🖼", "Choose photo") { photos() }, small("🎤", "Record voice clip") { talk() }).forEach { addView(it, LinearLayout.LayoutParams(dp(40), dp(60))) }; addView(box, LinearLayout.LayoutParams(0, dp(60), 1f)); addView(small("☺", "Emoji") { faces.visibility = View.VISIBLE }, LinearLayout.LayoutParams(dp(38), dp(60))); send.minWidth = dp(44); send.minimumWidth = dp(44); addView(send, LinearLayout.LayoutParams(dp(46), dp(60))) }
        val low = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(bar); addView(faces) }
        val msg = TextView(this).apply { text = "Please video call me. Reply soon!"; textSize = 18f; isLongClickable = true; setOnLongClickListener { android.app.AlertDialog.Builder(this@ChatActivity).setItems(arrayOf("Reply", "Copy", "Forward", "Delete")) { _, n -> if (n == 3) android.app.AlertDialog.Builder(this@ChatActivity).setItems(arrayOf("Delete for everyone", "Delete for you")) { _, _ -> chat() }.show() else if (n == 0) { reply.visibility = View.VISIBLE; box.requestFocus(); getSystemService(android.view.inputmethod.InputMethodManager::class.java).showSoftInput(box, 0) } }.show(); true } }
        page(listOf(back { chats() }, wide(who) { info() }, btn("☎", "Audio call") { call() }, btn("▣", "Video call") { call() }).onEach { it.background = null }, listOfNotNull(View(this).apply { setBackgroundColor(0xFF7FB4D8.toInt()); contentDescription = "Photo from Ana"; setOnClickListener { big() } }, msg, sent?.let { TextView(this).apply { text = it; textSize = 18f; gravity = Gravity.END } }, reply), low)
    }
    private fun camera(): Unit { val dark = View(this).apply { setBackgroundColor(0xFF334455.toInt()) }; setContentView(FrameLayout(this).apply { addView(dark); addView(btn("⬤", "Take photo") { setContentView(FrameLayout(this@ChatActivity).apply { addView(View(context).apply { setBackgroundColor(0xFF7FB4D8.toInt()) }); addView(btn("Send") { chat("Photo") }, FrameLayout.LayoutParams(dp(110), dp(56), Gravity.BOTTOM or Gravity.END).apply { setMargins(0, 0, dp(12), dp(40)) }) }) }, FrameLayout.LayoutParams(dp(90), dp(90), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply { bottomMargin = dp(60) }) }) }
    private fun talk(): Unit = page(listOf(back { chat() }, wide(who)), emptyList(), LinearLayout(this).apply { addView(btn("🗑", "Delete voice clip") { chat() }); addView(TextView(context).apply { text = "0:04"; textSize = 18f; gravity = Gravity.CENTER }, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)); addView(btn("➤", "Send voice clip") { chat() }) })
    private fun big(): Unit = setContentView(FrameLayout(this).apply { setBackgroundColor(0xFF000000.toInt()); addView(View(context).apply { setBackgroundColor(0xFF7FB4D8.toInt()) }, FrameLayout.LayoutParams(MATCH_PARENT, dp(400), Gravity.CENTER)); addView(btn("Save") { Toast.makeText(context, "Saved", Toast.LENGTH_LONG).show() }, FrameLayout.LayoutParams(dp(100), dp(56), Gravity.BOTTOM or Gravity.START).apply { bottomMargin = dp(40) }) })
    private fun photos(): Unit = page(listOf(back { chat() }, wide("Photos")), (1..4).map { n -> btn("Photo $n") { page(listOf(back { photos() }, wide("Photo $n")), emptyList(), btn("Send") { chat("Photo $n") }) } })
    private fun call(): Unit = page(listOf(wide("$who")), emptyList(), btn("End", "End call") { chat() })
    private fun ringing(): Unit = page(listOf(wide("Ana is calling")), emptyList(), LinearLayout(this).apply { addView(btn("Decline") { chats() }, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)); addView(btn("Accept") { call() }, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)) })
    private fun info(): Unit = page(listOf(back { chat() }), listOf(TextView(this).apply { text = who; textSize = 22f }) + (if (who == "Family") listOf(btn("Add people") { pick(false) }) else emptyList()) + btn("View media, files & links") { page(listOf(back { info() }, wide("Media")), (1..4).map { btn("Photo $it") { page(listOf(back { info() }), listOf(View(this@ChatActivity).apply { setBackgroundColor(0xFF3366AA.toInt()) })) } }) })
}
