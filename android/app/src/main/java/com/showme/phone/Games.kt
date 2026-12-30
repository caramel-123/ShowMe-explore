package com.showme.phone

import android.content.Context

/** Short missions on the real phone, with a countdown: open your own apps, guess which app a clue is about, change a real setting, do a real guide without the dot. */
enum class Game(val label: String, val about: String, val art: String) {
    APPS("Find the app", "10 apps, 10 seconds each", "search"),
    CLUES("Which app?", "10 clues, 10 seconds each", "ask"),
    SETTINGS("Change a setting", "5 real settings", "settings"),
    GUIDES("Do it yourself", "4 guides without the dot", "trophy");
    fun stars(c: Context) = c.getSharedPreferences("games", 0).getInt(name, 0)
    fun won(c: Context, stars: Int) { if (stars > stars(c)) c.getSharedPreferences("games", 0).edit().putInt(name, stars).apply() }
}
