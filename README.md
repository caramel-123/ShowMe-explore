# ShowMe for Mac

Say what you need ("my wifi is not working", "make the letters bigger") and ShowMe puts a glowing yellow circle on the real button in System Settings, one step at a time, and reads each step out loud.

## What's inside
- **Overlay**: a see-through layer over your whole screen that draws the yellow circle. Clicks go straight through it.
- **ShowMe panel**: the small floating window with the yellow talk button, a type box and quick buttons. Close it and it lives in the menu bar.
- **Button finder** (`helper/axfind.swift`): uses the Mac Accessibility API (the same tool screen readers use) to find where a button is on screen.
- **Voice in**: Whisper (speech-to-text) runs on your laptop. It downloads once (about 80 MB) the first time.
- **Voice out**: the built-in Mac voice (`say`).
- **17 guides**: Wi-Fi, Bluetooth, battery, brightness, bigger text, zoom, volume, notifications, dark mode, storage, updates, date and time, language, password, location, wallpaper, bigger pointer.

## Run it (first time)
You need Node.js (nodejs.org) and Apple's command line tools.

```bash
xcode-select --install        # skip if already installed
cd ~/Desktop/ShowMe-desktop
npm install                   # also builds the button finder
npm start
```

Then allow two things once:
1. **Microphone**: click Allow when asked.
2. **Accessibility**: System Settings > Privacy & Security > Accessibility, then turn on the app you ran `npm start` from (Terminal or Visual Studio Code). Quit and run `npm start` again.

## Use it
- Click the yellow button (or press **Option + Space** anywhere) and say what you need.
- Follow the yellow circle. ShowMe moves to the next step by itself when you click the right thing.
- Say "say again", "next" or "stop" at any time.

## Test
```bash
npm test     # checks that common phrases pick the right guide
```

## Known limits (prototype)
- Mac only for now (macOS 13 Ventura or newer). Windows would use Windows UI Automation instead of the Accessibility API.
- Guides cover System Settings. Other apps need their own guides.
- Button names can differ slightly between macOS versions. If a circle does not appear, ShowMe tells you what to look for.
