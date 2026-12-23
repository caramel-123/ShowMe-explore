# ShowMe for Android

A native app that helps people with their phone, one step at a time, and reads each step aloud. Settings guides are the main part. Messenger and YouTube guides come after them. It only points: it never taps for the person. It has no internet permission.

There are two versions:

- **ShowMe Easy** (`lite`): sees the page with Android's screen sharing and reads the words on it **on the phone** (ML Kit text recognition, its network parts taken out). It shows the step that belongs to that page, and an orange dot on the thing to tap. So it follows when the person goes back, skips ahead or takes a wrong turn. Android asks for screen sharing each time Start is tapped.
- **ShowMe** (`full`): circles the real button and moves on by itself. Needs Accessibility, which some phones refuse for apps installed from a file.

How ShowMe Easy works:

- `Sight.kt` gets the picture of the screen, notices when it changed and reads the words. It only looks while a guide is open. No picture is saved. The app has no internet permission.
- `Flow.kt` answers one question for every picture: which step belongs to this page? `SettingsFlow` looks for the deepest row it knows (`ROUTES`: names on stock Android, Samsung and Xiaomi), starting with the Settings icon on the Home Screen. `ChatFlow` recognises the pages of Messenger and YouTube.
- `CardService.kt` shows the step, the dot, a moving arrow when the person has to swipe first, and the help bar (both a little see-through), out of the way of the thing to tap. In Messenger the bar sits a little higher, because the message box at the bottom is how ShowMe knows it is a chat.
- `WindowActivity.kt`: Android hides floating things on most Settings pages. ShowMe notices because its own card is missing from the picture. Then the step moves to a small window (Picture in Picture) that also shows the row to look for. When the setting itself has changed, the guide is done.
- `Bubble.kt`: after **Start** only the small logo is on the screen. It can be dragged, and tapping it opens the help bar with the text field. The "?" in the text field shows the things people often ask. Dropping the logo on the ✕ at the bottom takes it off the screen until Start is tapped again. It comes back after a restart (Xiaomi may need Autostart on for ShowMe). Then the first question asks for screen sharing again.

- `app/` is ShowMe. Settings and YouTube guides and the search are in `PhoneGuides.kt`. Messenger guides are in `Guides.kt`.
- `practicechat/` is a pretend chat app for testing in the emulator. It is not shipped.

## Put it on a phone (Android 8 or later)

1. Send `ShowMe-Easy-0.7.1.apk` to the phone, for example with Google Drive or a USB cable.
2. Open it on the phone. Allow the app you opened it from to install apps, if asked.
3. Open ShowMe, read the notice and tap **I agree**.
4. Follow the screen to turn it on. For the full version, if Android says "Restricted setting", open ShowMe's app page, tap the three dots, then **Allow restricted settings**, and try again.
5. Messenger must be installed, signed in and in English.

## Build

    ./gradlew :app:assembleDebug      # also works with the practice chat app
    ./gradlew :app:assembleRelease    # Messenger only, for a real phone

Without internet, add `-x lintVitalAnalyzeFullRelease -x lintVitalAnalyzeLiteRelease` and the matching `Report` and plain `lintVital` tasks

Needs Java 17 and the Android SDK. Build files go to `~/ShowMe-builds/android`.

## Not done yet

- Checked in the emulator (stock Android 15): the way through brightness, letters, sound, dark mode, battery, date and time, language, alerts and free up space, and all ten Messenger guides in the practice chat, with going back. Two screenshots of the real Messenger on a Redmi Note 13 were recognised.
- Not checked to the end: Wi-Fi, Bluetooth, wallpaper, update and screen lock. YouTube has not been checked at all. Nothing has been tried on a Xiaomi or Samsung phone with this version.
- Messenger and Settings must be in English.
- The release file is signed with a test key. The Play Store needs your own key, a newer target version, a privacy policy, and Google's approval for the Accessibility permission.

## Look

Colors and shapes follow the Mac app (`src/home.html`, `src/card.html`, `src/panel.html`) and live in `Look.kt`: yellow `#FFD60A` to orange `#FF8A00` from the logo, on dark cards without outlines. The logo (`EyeLogo.kt`) is drawn in code so its dot can look around. The launcher icons are vectors in `app/src/main/res/drawable`.
