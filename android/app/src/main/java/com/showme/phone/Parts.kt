package com.showme.phone

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.speech.RecognizerIntent
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout

/** The same help bar as on the Mac: logo, question, microphone, Help. Used at the bottom of ShowMe and by the floating logo. */
class HelpBar(private val a: Context, private val changed: () -> Unit, small: (() -> Unit)?, talk: () -> Unit, often: (() -> Unit)? = null, private val go: (Guide) -> Unit) : LinearLayout(a) {
    companion object { const val TALK = 7
        fun talk() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_PROMPT, "What do you need help with?") }
    var focused: (Boolean) -> Unit = {}
    private fun dp(v: Int) = Ui.dp(context, v)
    private val ask = EditText(a).apply {
        hint = "What do you need?"; textSize = 16f; setTextColor(Ui.WHITE); setHintTextColor(0xFFA1A1A6.toInt()); setSingleLine(); imeOptions = EditorInfo.IME_ACTION_SEARCH or EditorInfo.IME_FLAG_NO_EXTRACT_UI
        background = Ui.box(Ui.dp(a, 20).toFloat(), 0xB32E2E33.toInt()); setPadding(Ui.dp(a, 14), 0, Ui.dp(a, if (often != null) 40 else 12), 0)
        addTextChangedListener(object : TextWatcher { override fun beforeTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun onTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun afterTextChanged(e: Editable) = changed() })
        setOnEditorActionListener { _, _, _ -> help(); true }; setOnFocusChangeListener { _, on -> focused(on) }
    }
    val text get() = ask.text.toString()

    init {
        gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(28).toFloat(), Ui.GLASS_BAR); setPadding(dp(8), dp(6), dp(7), dp(6)); isClickable = true
        // With large letters or a small phone, the question needs the room more than the logo does.
        val roomy = resources.configuration.screenWidthDp / resources.configuration.fontScale >= 370
        if (roomy || small != null) addView(Ui.logo(a).apply { if (small != null) { isClickable = true; contentDescription = "Only the logo"; setOnClickListener { small() } } }, LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL)))
        // The "?" sits inside the box. The things people often ask show only after it is tapped.
        addView(android.widget.FrameLayout(a).apply { addView(ask, android.widget.FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
            if (often != null) addView(Ui.text(a, "?", 15f, Ui.WHITE, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(14).toFloat(), 0x80636366.toInt()); contentDescription = "Things people often ask"; isClickable = true; setOnClickListener { hideKeys(); often() } }, android.widget.FrameLayout.LayoutParams(dp(28), dp(28), Gravity.END or Gravity.CENTER_VERTICAL).apply { marginEnd = dp(6) })
        }, LayoutParams(0, dp(40), 1f).apply { marginStart = if (roomy || small != null) dp(7) else 0 })
        if (Companion.talk().resolveActivity(a.packageManager) != null) addView(Ui.round(a, R.drawable.ic_mic, Ui.FILL, Ui.WHITE, "Talk") { talk.invoke() }.apply { val p = dp(9); setPadding(p, p, p, p) }, LayoutParams(dp(40), dp(40)).apply { marginStart = dp(7) })
        addView(Ui.button(a, "Help", Ui.SUN, Ui.INK, 16f) { help() }, LayoutParams(dp(66), dp(40)).apply { marginStart = dp(7) })
    }
    /** What the person said, from the phone's own voice typing. */
    fun heard(i: Intent?) { i?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()?.let { ask.setText(it); ask.setSelection(it.length); help() } }
    /** One clear answer starts straight away. Otherwise the list shows what fits. */
    private fun help() { hideKeys(); if (text.isNotBlank()) Search.best(text)?.let { start(it) } }
    fun hideKeys() { (a.getSystemService(Activity.INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(ask.windowToken, 0); ask.clearFocus() }

    /** Opens the guide, or says which app is missing. */
    fun start(g: Guide) {
        hideKeys()
        if (g.place.pkg == null || Engine.has(a, g)) { ask.setText(""); go(g); return }
        if (a !is Activity) { android.widget.Toast.makeText(a, "${g.place.name} is not on this phone. Install it first.", android.widget.Toast.LENGTH_LONG).show(); return }
        AlertDialog.Builder(a).setTitle("${g.place.name} is not on this phone").setMessage("Install it first and sign in. Then come back here.")
            .setPositiveButton("Get ${g.place.name}") { _, _ -> try { a.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=${g.place.pkg}"))) } catch (_: Exception) {} }
            .setNegativeButton("Close", null).show()
    }
}

/** One guide in a list: colored picture, name, what it is for. */
class GuideRow(a: Context, g: Guide, done: Boolean, small: Boolean, tap: () -> Unit) : LinearLayout(a) {
    init {
        fun dp(v: Int) = Ui.dp(a, v)
        val pic = dp(if (small) 38 else 46)
        gravity = Gravity.CENTER_VERTICAL; minimumHeight = dp(if (small) 54 else 74); setPadding(dp(if (small) 8 else 14), dp(if (small) 6 else 10), dp(14), dp(if (small) 6 else 10)); if (!small) background = Ui.box(dp(16).toFloat(), Ui.CARD)
        isClickable = true; isFocusable = true; contentDescription = g.name + ". " + g.about + if (done) ". Done before." else ""; setOnClickListener { tap() }
        addView(ImageView(a).apply { setImageResource(g.icon); setColorFilter(g.group.color); background = Ui.box(dp(12).toFloat(), (g.group.color and 0x00FFFFFF) or 0x33000000); val p = pic / 4; setPadding(p, p, p, p) }, LayoutParams(pic, pic))
        addView(LinearLayout(a).apply { orientation = VERTICAL; addView(Ui.text(a, g.name, if (small) 17f else 18f, Ui.WHITE, true)); if (!small) addView(Ui.text(a, g.about, 15f, Ui.SUB)) }, LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(14) })
        if (done && !small) addView(ImageView(a).apply { setImageResource(R.drawable.ic_ok); setColorFilter(Ui.AMBER) }, LayoutParams(dp(24), dp(24))) else addView(Ui.text(a, "›", 26f, Ui.SUB))
    }
}
