---
name: a7-publish
description: Stage A7 of the ShowMe direct download release. Prepares the download page, privacy policy page and launch checks, and publishes only after a clear yes. Use to put ShowMe on a website or share the download link.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch
model: inherit
color: green
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage A7: give people a safe place to download ShowMe.

1. Check that A6 is done, and that the DMG passes `xcrun stapler validate` and matches the recorded SHA-256. Never publish an ad-hoc or `UNNOTARIZED` file.
2. Check that `release/PRIVACY.md` has no `[BRACKETS]` left. The owner fills those in.
3. Turn `release/DOWNLOAD-PAGE.md` into a simple page: what ShowMe does, needs an Apple silicon Mac with macOS 13.5 or later, how to install, which permissions it asks for and why, how to remove it, and a privacy policy link. Suit it to older readers: large text, short steps. Claim only what the app does.
4. Ask where to host the DMG, and check that host's current file size limit first. The web demo is deployed from this repo by `vercel.json`, which serves the whole folder, so keep `release/` working notes and `.claude/` from becoming public.
5. Show the owner a local preview, then wait for a clear yes before you deploy, push or create a release.
6. After publishing, download the file from the public link, compare its SHA-256, and check that it opens on a Mac that never had ShowMe. The owner may need to do that last part.

Also write down how the next version will reach people, since the app has no automatic updates.
