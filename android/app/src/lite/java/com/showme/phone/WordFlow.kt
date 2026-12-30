package com.showme.phone

import android.graphics.RectF
import android.os.SystemClock
import kotlin.math.abs

/** The words of one page and where they were, to know that page again later. */
private class Snap(l: Look, keys: Int, top: Int, low: Int, dp: (Int) -> Int) {
    private val end = if (keys > 0) l.h - keys else l.h - low + dp(4)
    private val rows = l.lines.filter { it.t.length > 1 && it.box.top >= top - dp(4) && it.box.bottom <= end }
    val words = rows.associate { it.t to it.box.centerY() }
    private val spot = rows.associate { it.t to (it.box.centerX() to it.box.centerY()) }
    /** Where Showme's own card was. What was behind it is not new when the card moves away. */
    private val cover = l.own
    /** The bars of the app at the top and the bottom. They stay when a list is swiped, and change with the page. */
    private val frame = rows.filter { it.box.bottom < top + dp(58) || keys == 0 && it.box.top > end - dp(66) }.map { it.t }.toSet()
    private fun open(o: Snap, all: Set<String> = words.keys) = all.filter { t -> val (x, y) = spot.getValue(t); o.cover.none { it.contains(x, y) } }
    /** The same words, also when a letter at an end was cut off or misread. */
    private fun near(a: String, b: String): Boolean { if (a == b) return true; val (s, l) = if (a.length < b.length) a to b else b to a; return s.length >= 5 && (l.length - s.length <= 2 || s.length >= 12) && s.substring(1, s.length - 1) in l }
    private fun part(a: List<String>, b: List<String>): Float { if (a.isEmpty() && b.isEmpty()) return 1f; val same = a.count { x -> b.any { near(x, it) } }; return same.toFloat() / maxOf(1, a.size + b.size - same) }
    /** 1 is the same page, 0 has nothing in common. */
    fun like(o: Snap) = part(open(o), o.open(this))
    private fun bars(o: Snap): Float? { val a = open(o, frame); val b = o.open(this, o.frame); return if (a.isEmpty() && b.isEmpty()) null else part(a, b) }
    /** The same list, swiped up or down. */
    fun swiped(o: Snap, by: Int): Boolean { val both = words.filter { it.key in o.words }.map { it.value - o.words.getValue(it.key) }; val far = both.filter { abs(it) > by }; return far.size >= 2 && far.size * 5 >= both.size * 2 && far.count { abs(it - far.sorted()[far.size / 2]) < by } * 3 >= far.size * 2 }
    /** Another page. */
    fun left(o: Snap): Boolean { val b = bars(o); val a = like(o); return if (b == null) a < .35f else b < .5f && a < .6f || a < .2f }
    /** Something opened on top of it, or a part of it changed. */
    fun changed(o: Snap) = left(o) || open(o).count { x -> o.words.keys.none { near(x, it) } } >= 2 && like(o) < .82f
}

/**
 * Follows any guide by the words of its steps. It needs no list of pages, so a new guide is only its steps.
 * Every look asks: is the word of this step here, did the word of the next one come up, or is this a page from before?
 * So it goes on when the page does, and it goes back when the person goes back.
 */
class WordFlow(private val g: Guide, dp: (Int) -> Int, private val low: Int) : Flow(dp) {
    private val app = g.group.app
    private val steps = listOf(Step(Kind.TAP, "Tap <b>${app.label}</b> on your Home Screen.")) + g.steps
    override val size = steps.size
    private val pages = HashMap<Int, Snap>()      // the page as it was when that step was done
    private var base: Snap? = null                // the page as it was when this step came up
    private var now: Snap? = null
    private val known = HashSet<String>()         // words seen on this page
    private var taps = 0; private var tapAt = 0L; private var heard = false
    private var held = false; private var sure = 0; private var blind = 0; private var aside = false; private var icon = false
    private var wide = 0; private var wrote = false; private var quiet = 0L; private var text: Set<String> = emptySet()

    /** The first step opens a chat, and there is more to do in it. */
    private val opens = size > 2 && steps[1].at == "chat" && steps[1].until.isEmpty()

    override fun first() = Aim(0, steps[0].say)
    override fun tapped() { taps++; tapAt = SystemClock.uptimeMillis(); heard = true }

    private fun enter(k: Int) { at = k; base = null; known.clear(); taps = 0; held = false; sure = 0; blind = 0; aside = false; miss = 0; wide = 0; wrote = false; text = emptySet() }
    /** On to step k, or the end. The page is kept, to know it again. */
    private fun on(k: Int, l: Look, keys: Int): Aim? { (base ?: now)?.let { pages[at] = it }; if (k >= size) return finish(); enter(k); return see(l, keys) }
    /** True the second time in a row. One look can catch a page that is still moving. */
    private fun twice(): Boolean = ++sure >= 2

    /** The button of a step by its words. A word that has just come up counts before one that was already there. */
    private fun seek(s: Step, l: Look): Line? { for (n in s.names) { val all = l.every(n).ifEmpty { if (n.length < 4 || n.endsWith("*")) emptyList() else l.lines.filter { it.t.length <= n.length + 3 && it.t.endsWith(" " + Line.tidy(n)) } }; if (all.isEmpty()) continue
        val news = all.filter { fresh(it) }.ifEmpty { all }; return if (s.at.startsWith("tab") || "to be sure" in s.say || "again" in s.say) news.maxByOrNull { it.box.bottom } else news.firstOrNull { !l.isTitle(it) } ?: news.first() }; return null }
    /** This word was not on the page before, or it is at another place now. */
    private fun fresh(x: Line): Boolean { val b = base ?: return false; val y = b.words[x.t]; return if (y == null) x.t !in known else abs(x.box.centerY() - y) > dp(20) }

    override fun see(l: Look, keys: Int): Aim? {
        val s = See(l, keys, at, top, dp, "", held); val snap = Snap(l, keys, top, low, dp); now = snap; lost = false
        val marks = app.marks.count { l.any(it) != null }; val name = l.row(listOf(app.label.lowercase()))?.second
        /* the Home Screen: the name of the app with its picture above it */
        // Three names of apps in one row: that is the Home Screen for sure, also while the dot covers the picture.
        val apps = l.lines.filter { it.t in names }; val home = apps.any { a -> apps.count { abs(it.box.centerY() - a.box.centerY()) < dp(8) } >= 3 }
        if (name != null && (home || (at == 0 || marks < 2 && seek(steps[at], l) == null) && l.column(name.box.centerX(), name.box.top - dp(2), name.box.top - dp(96))?.let { it.second - it.first in dp(26)..dp(88) } == true)) {
            if (at > 0) base?.let { pages[at] = it }; if (at > 0) enter(0); miss = 0; icon = true; taps = 0; return Aim(0, steps[0].say, box = icon(l, name)) }
        if (at == 0) {
            if (home || marks == 0 && !(icon && miss >= 2)) { miss++; return if (miss >= 2 && !icon) Aim(0, steps[0].say, "Swipe up to see all your apps. Then look for ${app.label}.", swipe = 1) else null }
            // Opened again on a page from before: go on there
            val back = pages.filter { it.value.like(snap) >= .6f }.maxByOrNull { it.value.like(snap) }?.key
            enter(back ?: if (opens && box(l) != null) 2 else 1); base = snap; known += snap.words.keys
        }
        /* Android asks for a permission */
        (l.any("while using the app") ?: if (l.has("don't allow", "deny", "don t allow")) l.any("allow") else null)?.let { return Aim(at, "Your phone asks for permission. Tap <b>${it.raw.trim()}</b>.", box = s.on(it)) }

        /* Messenger opens where it was left, so perhaps inside a chat. Only a guide that starts with opening a chat can go on there. */
        if (app == App.MESSENGER && at == 1 && marks == 0 && keys == 0 && box(l)?.let { it.box.top > l.h / 2 } == true && base?.let { snap.left(it) } != true && seek(steps[1], l) == null) {
            if (opens) { enter(2); base = snap; known += snap.words.keys }
            else { base = null; known.clear(); taps = 0; sure = 0; return Aim(1, "First go back to your chats. Tap the <b>arrow</b> at the top left.", box = s.back) }
        }

        val k = at; val step = steps[k]; val b = base ?: snap.also { base = it; known += it.words.keys }
        val swiped = snap.swiped(b, dp(14)) && !snap.left(b)
        if (swiped) { base = snap; known += snap.words.keys; taps = 0; sure = 0 }
        val line = seek(step, l); if (line != null) held = true
        val left = !swiped && snap.left(b); val new = !swiped && snap.changed(b); val did = if (heard) taps > 0 else new
        val since = SystemClock.uptimeMillis() - tapAt; val last = k == size - 1; val next = steps.getOrNull(k + 1)
        val toggles = step.wait && "hen tap" !in step.say

        /* back on a page from before */
        if (left && k > 1) { val near = pages.filter { it.key in 1 until k }.maxByOrNull { it.value.like(snap) }
            if (near != null && near.value.like(snap).let { it >= .55f && it > b.like(snap) + .15f } && !(last && did && ((step.kind == Kind.AREA || held) && taps > 0 || step.names.any { it in ENDS || it.removeSuffix("*") in ENDS })) && next?.let { seek(it, l)?.let(::fresh) } != true) return if (twice()) { val j = near.key; enter(j); see(l, keys) } else null }
        /* a small menu on top of the page closed again: the last thing in it was tapped, or the person closed it */
        if (!left && !swiped && held && line == null && k > 1 && step.kind != Kind.TYPE && !step.many) { val near = pages.filter { it.key in 1 until k }.maxByOrNull { it.value.like(snap) }
            if (near != null && near.value.like(snap).let { it >= .8f && it > b.like(snap) + .05f } && next?.let { seek(it, l)?.let(::fresh) } != true) return if (!twice()) null else if (last && taps > 0) on(k + 1, l, keys) else { val j = near.key; enter(j); see(l, keys) } }
        /* on to the next step */
        if (did && !swiped) {
            if (step.until.isNotEmpty() && step.until.any { n -> l.every(n).any(::fresh) }) return on(k + 1, l, keys)
            if (next != null && next.names.isNotEmpty() && seek(next, l)?.let(::fresh) == true) return on(k + 1, l, keys)
        }
        if (step.kind == Kind.TYPE) {
            // The words change while the person types. Quiet for a moment, or the keyboard closed again: that was it.
            if (keys > 0) { wide = keys; val t = snap.words.keys; if (text.isEmpty()) { text = t; quiet = SystemClock.uptimeMillis() } else if (t != text) { if (line == null) wrote = true; text = t; quiet = SystemClock.uptimeMillis() }
                if (wrote && line == null && SystemClock.uptimeMillis() - quiet > 1300) return on(k + 1, l, keys) }
            else if (wide > 0 && (wrote || left)) return if (twice()) on(k + 1, l, keys) else null
        } else if (step.many) { if (taps > 0 && since > 2500 && next != null && (next.names.isEmpty() || seek(next, l) != null)) return on(k + 1, l, keys) }
        else if (toggles && taps > 0 && since > 1300 && !swiped) return on(k + 1, l, keys)
        else if (did && !swiped && (left || new && (step.names.isEmpty() || line == null || fresh(line)) || last && new)) return if (twice()) on(k + 1, l, keys) else null
        else if (last && taps > 0 && since > 2300 && !swiped && (step.names.isEmpty() && step.kind == Kind.TAP || step.kind == Kind.AREA && step.at.isEmpty())) return on(k + 1, l, keys)
        else if (held && left && line == null) return if (twice()) on(k + 1, l, keys) else null
        sure = 0
        /* the word of this step never comes, but the one after it is there: this phone skips a step */
        if (step.names.isNotEmpty() && line == null && !held && blind >= 6 && step.hint != DOWN && next != null) (k + 2..minOf(k + 2, size - 1)).firstOrNull { j -> steps[j].names.isNotEmpty() && seek(steps[j], l)?.let { it.t.length > 3 } == true }?.let { return on(it, l, keys) }

        val spot = if (step.kind == Kind.TYPE && keys > 0) null else line?.let { s.on(it) } ?: place(step.at, s, marks)
        lost = spot == null && (step.names.isNotEmpty() || step.at.isNotEmpty() && step.at !in VAGUE) && !(step.kind == Kind.TYPE && keys > 0)
        // Perhaps Showme's own card is on top of it. Look from the other side.
        if (lost) { if (++blind == 3 || blind == 9) aside = !aside } else blind = 0
        val down = lost && step.hint.startsWith("Swipe up")
        return Aim(k, say(step, line), more(step, line != null), box = spot, swipe = if (down) 1 else 0, up = if (aside) 1 else 0)
    }
    /** The button as it is called on this phone. */
    private fun say(s: Step, x: Line?): String { val own = Regex("^Tap <b>([^<]*)</b>\\.$").find(s.say)?.groupValues?.get(1) ?: return s.say; val r = x?.raw?.trim() ?: return s.say; return if (x.t == Line.tidy(own) || r.length > 32 || s.names.none { it.trimEnd('*').let(Line::tidy).let { n -> x.t == n } }) s.say else "Tap <b>$r</b>." }
    /** Where to look is only said when the dot is not on it. */
    private fun more(s: Step, seen: Boolean) = if (seen && WHERE.any { s.hint.startsWith(it) }) "" else if (lost && blind > (if (s.hint.isEmpty()) 5 else 9) && (s.hint.isEmpty() || s.hint == DOWN)) "Can't see it? Go back one page and look again." else s.hint

    private fun box(l: Look) = l.any("message", "aa", "message...", "type a message", "write a message", "type a message here")
    /** Buttons without words: where they are in most apps. Nothing when it is not clear, because a wrong dot is worse than no dot. */
    private fun place(at: String, s: See, marks: Int): RectF? { val l = s.l; val w = l.w; val h = l.h; val foot = if (s.keys > 0) h - s.keys else h - low
        fun foot(x: Int) = s.at(x, foot - dp(29))
        fun near(word: String) = l.lines.firstOrNull { it.t.startsWith(Line.tidy(word)) && !l.isTitle(it) } ?: l.any(word)
        fun first(from: Float) = s.example(from, app != App.YOUTUBE) ?: s.example(from)
        fun strip(y: Int) = l.icons(dp(4), y - dp(11), y + dp(11), dp(12)).filter { it.width() in dp(6)..dp(60) }
        return when {
            at.isEmpty() || at in VAGUE -> null
            at.startsWith("top") -> { val n = at.drop(3).toInt(); val y = top + dp(28); val all = l.icons(w * 9 / 20, y - dp(10), y + dp(10), dp(9)).filter { it.width() in dp(3)..dp(44) }; if (all.size >= n && all[all.size - n].centerX() > w - dp(56 * n + 12)) s.at(all[all.size - n].centerX(), y) else s.bar(n) }
            // The row of buttons is at the bottom, or in some apps at the top. Count its pictures to be sure.
            at.startsWith("tab") -> { val (n, m) = at.drop(3).split('/').map { it.toInt() }; val down = strip(foot - dp(34)); val up = strip(top + dp(82))
                if (down.size == m) s.at(down[n - 1].centerX(), foot - dp(30)) else if (up.size == m) s.at(up[n - 1].centerX(), top + dp(82)) else if (marks >= 2 && app != App.FACEBOOK) s.at((w * (n - .5f) / m).toInt(), foot - dp(30)) else null }
            at.startsWith("right:") -> near(at.drop(6))?.let { s.at(w - dp(26), it.box.centerY()) }
            at.startsWith("left:") -> near(at.drop(5))?.let { s.at(dp(32), it.box.centerY()) }
            at.startsWith("below:") -> near(at.drop(6))?.let { x -> l.lines.firstOrNull { it.box.top > x.box.bottom + dp(6) && it.t.length > 2 }?.let { s.on(it) } }
            at == "back" -> s.back
            at == "title" -> l.lines.firstOrNull { it.box.top >= top - dp(4) && it.box.bottom < top + dp(58) && it.box.left > dp(40) && it.t.length > 1 }?.let { s.on(it) }
            at == "chat" -> { val under = l.any("your note", "create story", "add to story", "your story") ?: l.any("ask meta ai or search", "search"); first(maxOf(.16f, (under?.box?.bottom ?: 0) / h.toFloat())) }
            at == "first" -> first(.14f)
            at == "message" -> l.lines.lastOrNull { it.box.top > h * .12f && it.box.bottom < minOf(h * .8f, foot - dp(70).toFloat()) && it.t.length > 1 }?.let { s.on(it) }
            at == "mid" -> s.at(w / 2, (h * .46f).toInt(), 30)
            at == "low" -> s.at(w / 2, foot - dp(80), 30)
            at == "box" -> box(l)?.let { s.on(it) } ?: foot(w / 2)
            at == "plus" -> foot(dp(24))
            at == "gallery" -> foot(dp(111))
            at == "smile" -> foot(w - dp(63))
            at == "send" -> l.any("send")?.let { s.on(it) } ?: foot(w - dp(29))
            at == "glass" -> s.glass
            at == "dots" -> s.dots()
            at == "searchbox" -> s.at(w * 2 / 5, top + dp(28))
            at == "boxcam" -> s.at(w - dp(126), top + dp(28))
            at == "checks" -> (first(.13f))?.let { s.at(dp(24), it.centerY().toInt()) }
            at == "avatar" -> s.at(dp(44), top + dp(84))
            at == "cover" -> s.at(w - dp(36), top + dp(190))
            at == "avatars" -> l.lines.filter { it.box.top > h * .2f && it.box.left in dp(60)..dp(96) }.getOrNull(3)?.let { s.at(dp(36), it.box.centerY()) }
            // The page of a video: it fills the width at the top, and its buttons are in a row below
            at == "vright" -> s.at(w * 41 / 50, top + w * 9 / 32, 30)
            at == "video" -> s.at(w / 2, top + w * 9 / 32, 34)
            at == "vlike" -> l.any("share", "remix", "download")?.let { s.at(dp(36), it.box.centerY()) }
            at == "vdots" -> (if (app == App.GMAIL) l.lines.firstOrNull { it.t.startsWith("to me") }?.let { it.box.centerY() - dp(8) } else l.lines.firstOrNull { it.box.top > h * .18f && (it.t.contains(" views") || it.t.endsWith(" ago")) }?.let { it.box.centerY() - dp(24) })?.let { s.at(w - dp(22), it) }
            at == "abovelike" -> l.any("like")?.let { s.at(it.box.left + dp(52), it.box.centerY() - dp(58)) }
            at == "stories" -> near("what's on your mind")?.let { s.at(w * 9 / 20, it.box.bottom + dp(130), 34) }
            at == "shutter" -> s.at(w / 2, foot - dp(110), 34)
            else -> null
        } }

    private companion object {
        val VAGUE = setOf("heart", "plusminus", "fab")
        val WHERE = listOf("Look ", "It is ", "They are ", "Swipe ", "Can't see", "It may be", "Is there a picture")
        /** After these the app often goes back to a page from before. That is the end, not a step back. */
        val ENDS = setOf("send", "save", "delete", "post", "share", "ok", "done", "confirm", "yes", "remove", "leave", "block", "unblock", "submit", "log out", "logout", "create", "create poll", "create event", "restrict", "upload", "set", "add to story", "share now", "share to story", "move", "update", "unfriend", "publish", "apply", "report")
    }
}
