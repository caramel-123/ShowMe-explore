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
        setContentView(LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(top); addView(ScrollView(this@ChatActivity).apply { addView(rows) }, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f)); bottom?.let { addView(it, LinearLayout.LayoutParams(MATCH_PARENT, dp(64))) } })
    }
    private fun wide(t: String, f: (() -> Unit)? = null) = (if (f == null) TextView(this).apply { text = t; textSize = 20f; gravity = Gravity.CENTER_VERTICAL } else btn(t, null, f)).apply { tag = "wide" }
    private fun back(f: () -> Unit) = btn("<", "Back", f)
    private fun chats(): Unit = page(listOf(wide("messenger"), btn("+", "New message") { pick(true) }), listOf(btn("Ask Meta AI or search", "Search") { search() }) + people.map { p -> btn(p) { who = p; chat() } })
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
        val low = LinearLayout(this).apply { addView(btn("P", "Choose photo") { photos() }); addView(box, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)); addView(send) }
        val msg = TextView(this).apply { text = "Please video call me. Reply soon!"; textSize = 18f; isLongClickable = true; setOnLongClickListener { android.app.AlertDialog.Builder(this@ChatActivity).setItems(arrayOf("Reply", "Copy")) { _, n -> if (n == 0) { reply.visibility = View.VISIBLE; box.requestFocus(); getSystemService(android.view.inputmethod.InputMethodManager::class.java).showSoftInput(box, 0) } }.show(); true } }
        page(listOf(back { chats() }, wide(who) { info() }, btn("☎", "Audio call") { call() }, btn("▣", "Video call") { call() }).onEach { it.background = null }, listOfNotNull(msg, sent?.let { TextView(this).apply { text = it; textSize = 18f; gravity = Gravity.END } }, reply), low)
    }
    private fun photos(): Unit = page(listOf(back { chat() }, wide("Photos")), (1..4).map { n -> btn("Photo $n") { page(listOf(back { photos() }, wide("Photo $n")), emptyList(), btn("Send") { chat("Photo $n") }) } })
    private fun call(): Unit = page(listOf(wide("$who")), emptyList(), btn("End", "End call") { chat() })
    private fun ringing(): Unit = page(listOf(wide("Ana is calling")), emptyList(), LinearLayout(this).apply { addView(btn("Decline") { chats() }, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)); addView(btn("Accept") { call() }, LinearLayout.LayoutParams(0, MATCH_PARENT, 1f)) })
    private fun info(): Unit = page(listOf(back { chat() }), listOf(TextView(this).apply { text = who; textSize = 22f }) + (if (who == "Family") listOf(btn("Add people") { pick(false) }) else emptyList()) + btn("View media, files & links") { page(listOf(back { info() }, wide("Media")), (1..4).map { btn("Photo $it") { page(listOf(back { info() }), listOf(View(this@ChatActivity).apply { setBackgroundColor(0xFF3366AA.toInt()) })) } }) })
}
