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

/** The same help bar as on the Mac: logo, question, microphone, Help. Used at the bottom of Showme and by the floating logo. */
class HelpBar(private val a: Context, private val changed: () -> Unit, small: (() -> Unit)?, talk: () -> Unit, often: (() -> Unit)? = null, private val go: (Guide) -> Unit) : LinearLayout(a) {
    companion object { const val TALK = 7
        fun talk() = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_PROMPT, "What do you need help with?") }
    var focused: (Boolean) -> Unit = {}
    /** Press and hold on the logo. */
    var home: (() -> Unit)? = null
    private var logo: View? = null
    private val shape = android.graphics.RectF()
    /** The logo and the bar as one piece. At 0 there is only the logo, with its middle at `x`. Towards 1 it glides to its place and the bar grows out of it. */
    fun merge(x: Float, t: Float) {
        val l = logo ?: return
        if (t >= 1f) { l.translationX = 0f; l.translationZ = 0f; clipToOutline = false; outlineProvider = android.view.ViewOutlineProvider.BACKGROUND; elevation = dp(5).toFloat(); for (i in 0 until childCount) getChildAt(i).clipBounds = null; return }
        if (!clipToOutline) { outlineProvider = object : android.view.ViewOutlineProvider() { override fun getOutline(v: View, o: android.graphics.Outline) = o.setRoundRect(shape.left.toInt(), shape.top.toInt(), Math.ceil(shape.right.toDouble()).toInt(), Math.ceil(shape.bottom.toDouble()).toInt(), shape.height() / 2) }; clipToOutline = true }
        val r = l.width / 2f; val own = l.left + r; val high = (height / 2f - r) * (1 - minOf(1f, t * 2.4f))
        l.translationX = (x - own) * (1 - t); l.translationZ = 1f; elevation = dp(5) * t
        shape.set((x - r) * (1 - t), high, x + r + (width - x - r) * t, height - high); invalidateOutline()
        // The text field starts where the logo ends, so it comes out from behind it and is never seen through its hole.
        val edge = (l.left + l.translationX + l.width + dp(4)).toInt()
        for (i in 0 until childCount) getChildAt(i).let { c -> if (c !== l) c.clipBounds = android.graphics.Rect((edge - c.left).coerceIn(0, c.width), 0, c.width, c.height) }
    }
    private fun dp(v: Int) = Ui.dp(context, v)
    private val ask = EditText(a).apply {
        hint = "What do you need?"; textSize = 16f; setTextColor(Ui.INK); setHintTextColor(0xFF7D6B4B.toInt()); typeface = Ui.font(a); setSingleLine(); imeOptions = EditorInfo.IME_ACTION_SEARCH or EditorInfo.IME_FLAG_NO_EXTRACT_UI
        background = Ui.box(Ui.dp(a, 20).toFloat(), Ui.FILL); setPadding(Ui.dp(a, 14), 0, Ui.dp(a, if (often != null) 40 else 12), 0)
        addTextChangedListener(object : TextWatcher { override fun beforeTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun onTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun afterTextChanged(e: Editable) = changed() })
        setOnEditorActionListener { _, _, _ -> help(); true }; setOnFocusChangeListener { _, on -> focused(on) }
    }
    val text get() = ask.text.toString()
    fun clear() { hideKeys(); ask.setText("") }

    init {
        gravity = Gravity.CENTER_VERTICAL; background = Ui.box(dp(28).toFloat(), Ui.WHITE); Ui.lift(this, 5); setPadding(dp(8), dp(6), dp(7), dp(6)); isClickable = true
        // With large letters or a small phone, the question needs the room more than the logo does.
        val roomy = resources.configuration.screenWidthDp / resources.configuration.fontScale >= 370
        if (roomy || small != null) addView(Ui.logo(a).apply { if (small != null) { isClickable = true; contentDescription = "Only the logo. Press and hold for the Showme home page"; setOnClickListener { small() }; setOnLongClickListener { home?.invoke(); home != null } }; logo = this }, LayoutParams(dp(Ui.SMALL), dp(Ui.SMALL)))
        // The "?" sits inside the box. The things people often ask show only after it is tapped.
        addView(android.widget.FrameLayout(a).apply { addView(ask, android.widget.FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
            if (often != null) addView(Ui.text(a, "?", 15f, Ui.INK, true).apply { gravity = Gravity.CENTER; background = Ui.box(dp(14).toFloat(), Ui.WHITE); contentDescription = "Things people often ask"; isClickable = true; setOnClickListener { hideKeys(); often() } }, android.widget.FrameLayout.LayoutParams(dp(28), dp(28), Gravity.END or Gravity.CENTER_VERTICAL).apply { marginEnd = dp(6) })
        }, LayoutParams(0, dp(40), 1f).apply { marginStart = if (roomy || small != null) dp(7) else 0 })
        if (Companion.talk().resolveActivity(a.packageManager) != null) addView(Ui.round(a, "mic", Ui.FILL, 'O', "Talk") { talk.invoke() }.apply { val p = dp(9); setPadding(p, p, p, p) }, LayoutParams(dp(40), dp(40)).apply { marginStart = dp(7) })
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

/** Two soft colors in turn, so that two squares next to each other are never the same. */
internal fun kind(i: Int) = "YO"[i % 2]
/** A small square with a solid drawing on it. */
internal fun chip(a: Context, art: String, kind: Char, round: Int) = ImageView(a).apply { setImageDrawable(Pic(art, if (kind == 'O') 'W' else 'O')); background = Soft(a, kind, Ui.dp(a, round).toFloat()); scaleType = ImageView.ScaleType.CENTER_INSIDE; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }

/** The picture of an app: its own icon when it is on this phone, otherwise the real logo we carry. Only "My phone" has a drawing of ours. */
internal fun face(a: Context, app: App, size: Int): ImageView {
    val own = app.pkg?.let { p -> (listOf(p) + Place(p).others).firstNotNullOfOrNull { try { a.packageManager.getApplicationIcon(it) } catch (_: Exception) { null } } }
    val pic = own ?: logo(a, app)
    return if (pic != null) ImageView(a).apply { setImageDrawable(pic); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO } else chip(a, app.art, 'O', size / 4).apply { val p = Ui.dp(a, size / 5); setPadding(p, p, p, p) }
}

/** The real logo of an app (the icon of its App Store page). */
internal fun logo(a: Context, app: App): android.graphics.drawable.Drawable? = when (app) {
    App.PHONE -> null; App.MESSENGER -> R.drawable.logo_messenger; App.FACEBOOK -> R.drawable.logo_facebook; App.YOUTUBE -> R.drawable.logo_youtube
    App.GMAIL -> R.drawable.logo_gmail; App.SHOPEE -> R.drawable.logo_shopee; App.GRAB -> R.drawable.logo_grab
}?.let { a.getDrawable(it) }

/** One guide in a list: a solid drawing on a soft square, and its name. `where`: the app, when guides of all apps are mixed. */
class GuideRow(a: Context, g: Guide, i: Int, done: Boolean, small: Boolean, where: Boolean, tap: () -> Unit) : LinearLayout(a) {
    init {
        fun dp(v: Int) = Ui.dp(a, v)
        gravity = Gravity.CENTER_VERTICAL; minimumHeight = dp(if (small) 54 else 62); setPadding(dp(10), dp(6), dp(12), dp(6))
        contentDescription = g.name + (if (where) ", in ${g.group.app.label}" else "") + if (done) ". Done before." else ""; Ui.asButton(this, tap)
        val pic = dp(if (small) 38 else 44); addView(chip(a, g.art, kind(i), 12).apply { val p = pic / 5; setPadding(p, p, p, p) }, LayoutParams(pic, pic))
        addView(LinearLayout(a).apply { orientation = VERTICAL; addView(Ui.text(a, g.name, if (small) 17f else 18f, Ui.INK, true)); if (where) addView(Ui.text(a, g.group.app.label, 14f, Ui.SUB)) }, LayoutParams(0, WRAP_CONTENT, 1f).apply { marginStart = dp(12); marginEnd = dp(8) })
        if (done) addView(ImageView(a).apply { setImageDrawable(Pic("check", 'O')) }, LayoutParams(dp(20), dp(20)))
    }
}
