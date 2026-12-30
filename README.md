# ShowMe: How can my parents keep up with evolving technology?

**Play it:** (paste your Vercel link here)

My parents and lolas get stuck on simple things: connecting to Wi-Fi, making the letters bigger, spotting a scam text. **ShowMe** helps: you say what you need, and a glowing yellow circle shows you exactly where to click, one step at a time, and reads each step out loud.

## Two versions in this repo

| | What it is | Where |
|---|---|---|
| **Web demo (this explorable)** | A pretend Mac that runs in your browser. Ask for help, follow the yellow circle, then try the "Is this a scam?" quiz. | `index.html` |
| **ShowMe for Mac (the real app)** | Circles the *real* buttons in your Mac's System Settings, and in Messenger, Facebook, YouTube, Gmail, Shopee and GrabFood in Safari or Chrome (276 guides). It **must be installed** and can't run in a browser, so the web demo shows how it works. | `src/`, `helper/`, `package.json` |

## What you can explore in the web demo
- **13 guides**: Wi-Fi, earphones, battery, brightness, bigger letters, bigger pointer, louder sound, annoying alerts, dark mode, wallpaper, updates, plus a **Security and protection** group (screen lock, camera permissions, blocking fake apps).
- Type or **talk** (Chrome) to ShowMe. It understands everyday words like "my wifi is not working".
- Each step **reacts**: drag the brightness slider and the window gets brighter; make the text bigger and the letters grow; turn on dark mode and the window turns dark.
- **Is this a scam?** quiz: 6 real-style messages with the warning signs explained.

## Built with
- Web demo: plain HTML, CSS and JavaScript in one file. Voice uses the browser's Web Speech API.
- Mac app: Electron, a Swift helper using the macOS Accessibility API, Whisper for speech-to-text, and the Mac `say` voice.

## How to run
- **Web demo:** open `index.html` in any browser. No install needed.
- **Mac app (macOS 13+):** run `xcode-select --install`, then `npm install`, then `npm start`. Allow Microphone and Accessibility when asked.

## Credits
- Logo, idea and design: me.
- Parts of the code were written with help from Claude (an AI assistant), then tested and changed by me.
