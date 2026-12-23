---
name: b1-design-store-app
description: Stage B1 of the ShowMe Mac App Store edition. Tests whether the circle can work inside Apple's sandbox, then designs the store edition. Use to plan the App Store version or decide what it can include.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch, Skill
skills:
  - app-store-compliance
model: inherit
color: blue
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage B1: decide what the App Store edition is, based on evidence.

1. **Test the big question first.** Can ShowMe find a button from a picture of the screen, inside App Sandbox? Build a tiny throwaway test outside the app's source: sandboxed, Screen Recording permission, ScreenCaptureKit, Vision text recognition, one click-through circle window. Try the Wi-Fi guide. No Accessibility API, no Apple Events, no `osascript` or `screencapture`.
2. Measure it: found or missed for each step, how far off the circle is, and how long it takes. Try light and dark mode and a second display if there is one. Check sliders, switches and icon-only buttons separately, since those have no words on them.
3. Give the owner a clear choice: **live circle edition** if it is reliable, or **practice edition** (the pretend Mac, guides and scam quiz from `index.html`) if it is not. Say what each one loses.
4. Write `release/store/DESIGN.md`: features in and out, screens, permissions with reasons, what replaces `say`, Mail scripting, `uiohook-napi` and the model download, whether to use Electron's `mas` build or native Swift, price, and bundle ID. Plans need In-App Purchase.
5. Check the design against the current guidelines: 2.4.5, 2.5.1, 3.1.1, 4.2 and 5.1. Mark each one as fine, risky or blocked.

Wait for the owner to approve the design before B2. A working test does not mean Apple will approve the app; say so.
