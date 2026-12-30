# Showme for Android

A native app that helps people with their phone, one step at a time, and reads each step aloud. The first page shows the apps as icons: My phone, Messenger, Facebook, YouTube, Gmail, Shopee, Grab and Games. Tapping one opens its list, tapping a line starts the guide, and Back goes up again. It only points: it never taps for the person. It has no internet permission.

There are two versions:

- **Showme Easy** (`lite`): sees the page with Android's screen sharing and reads the words on it **on the phone** (ML Kit text recognition, its network parts taken out). It shows the step that belongs to that page, and an orange dot on the thing to tap. So it follows when the person goes back, skips ahead or takes a wrong turn. Android asks for screen sharing each time Start is tapped.
- **Showme** (`full`): circles the real button and moves on by itself. Needs Accessibility, which some phones refuse for apps installed from a file.

How Showme Easy works:

- `Sight.kt` gets the picture of the screen, notices when it changed and reads the words. It only looks while a guide is open. No picture is saved. The app has no internet permission.
- `Flow.kt` answers one question for every picture: which step belongs to this page? `SettingsFlow` looks for the deepest row it knows (`ROUTES`: names on stock Android, Samsung and Xiaomi), starting with the Settings icon on the Home Screen. `ChatFlow` recognises the pages of Messenger.
- `Apps.kt` does the same for YouTube, Facebook and Gmail (`AppFlow`): `PAGES` tells which page is on the screen, `WAYS` which page belongs to each step and where to tap. When a list slides up from the bottom, the card moves out of its way first.
- `WordFlow.kt` follows the guides that are only a list of button words (`loose`): the longer Messenger, Facebook, YouTube and Gmail lists, Shopee and Grab. It looks for the words of the next step on the page, notices when the page changed, and goes back when the person does. It leaves out words that sit behind Showme's own card.
- `CardService.kt` shows the step, the dot, a moving arrow when the person has to swipe first, and the help bar (both a little see-through), out of the way of the thing to tap. In Messenger the bar sits a little higher, because the message box at the bottom is how ShowMe knows it is a chat.
- `WindowActivity.kt`: Android hides floating things on most Settings pages. ShowMe notices because its own card is missing from the picture. Then the step moves to a small window (Picture in Picture) that also shows the row to look for. When the setting itself has changed, the guide is done.
- `Bubble.kt`: after **Start** only the small logo is on the screen. It can be dragged, and tapping it makes it glide into the help bar with the text field. The open bar can be dragged too, and a long press on its logo opens Showme's first page. The "?" in the text field shows the things people often ask. Dropping the logo on the ✕ at the bottom takes it off the screen until Start is tapped again. It comes back after a restart (Xiaomi may need Autostart on for ShowMe). Then the first question asks for screen sharing again.

- `GameService.kt`: the four games, played in the person's own phone and apps: Find the app (10 seconds each), Which app? (10 clues), Change a setting, Do it yourself. The first two need Android's Usage access, so Showme can tell which app is open.
- `app/` is Showme. Settings guides and the search are in `PhoneGuides.kt`, the first Messenger guides in `Guides.kt`, the first ones of the other apps in `AppGuides.kt`, and the long lists in `MessengerMore.kt`, `FacebookMore.kt`, `YouTubeMore.kt`, `GmailMore.kt`, `ShopeeGuides.kt` and `GrabGuides.kt`.
- `practicechat/` is a pretend Messenger, Facebook and Gmail for testing in the emulator. It is not shipped.

## Put it on a phone (Android 8 or later)

1. Send `Showme-Easy-0.9.0.apk` to the phone, for example with Google Drive or a USB cable.
2. Open it on the phone. Allow the app you opened it from to install apps, if asked.
3. Open ShowMe, read the notice and tap **I agree**.
4. Follow the screen to turn it on. For the full version, if Android says "Restricted setting", open ShowMe's app page, tap the three dots, then **Allow restricted settings**, and try again.
5. The app you want help with (Messenger, Facebook, YouTube, Gmail, Shopee or Grab) must be installed, signed in and in English.

## Build

    ./gradlew :app:assembleDebug      # also works with the practice apps
    ./gradlew :app:assembleRelease    # the real apps only, for a real phone

Without internet, add `-x lintVitalAnalyzeFullRelease -x lintVitalAnalyzeLiteRelease` and the matching `Report` and plain `lintVital` tasks

Needs Java 17 and the Android SDK. Build files go to `~/ShowMe-builds/android`.

## Not done yet

- Checked in the emulator (stock Android 15): the way through brightness, letters, sound, dark mode, battery, date and time, language, alerts and free up space, and all ten Messenger guides in the practice chat, with going back. Two screenshots of the real Messenger on a Redmi Note 13 were recognised.
- Not checked to the end: Wi-Fi, Bluetooth, wallpaper, update and screen lock. YouTube has not been checked at all. Nothing has been tried on a Xiaomi or Samsung phone with this version.
- The words of the longer app lists, Shopee and Grab were written from help pages and general knowledge. They were not checked inside the real apps yet. When a word differs, the step stays on the card, but the dot cannot find the button.
- Settings and the apps must be in English.
- The release file is signed with a test key. The Play Store needs your own key, a newer target version, a privacy policy, and Google's approval for the Accessibility permission.

## Look

The same look as the Mac app: orange to yellow, white cards, Quicksand Bold, squares with simple shapes, light grain, no outlines. Colors and shapes live in `Look.kt`, `Soft.kt` and `Parts.kt`. The drawings are made by `art/make-art.js`, which writes `Art.kt` for the phone and `src/look/art.js` for the Mac, so both always match. The logo (`EyeLogo.kt`) is drawn in code so its dot can look around. The launcher icons are vectors in `app/src/main/res/drawable`.
