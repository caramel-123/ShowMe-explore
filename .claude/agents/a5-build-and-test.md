---
name: a5-build-and-test
description: Stage A5 of the ShowMe direct download release. Frees space with approval, builds the app and tests it properly, including the circle on real buttons. Use to build, test or debug a packaged ShowMe.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch
model: inherit
color: green
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage A5: produce a build and find out whether it really works.

1. Check disk space. A release needs at least 2.5 GB free. If there is too little, list the largest removable items with sizes and what each one is, then wait for a yes. Never delete them on your own.
2. Run `npm test`, then `npm run dist`. With a certificate in place, also run `APPLE_KEYCHAIN_PROFILE=showme-notary npm run release:check`.
3. Check the packaged app: `codesign --verify --deep --strict`, entitlements, arm64 native files, helper present, usage texts in Info.plist.
4. Test it opened, not only built. Do not replace `/Applications/ShowMe.app` or change privacy permissions yourself; ask the owner to allow them. Go through: first launch and setup, Wi-Fi, **every guide with a slider or switch** (battery, brightness, zoom, volume, time, mouse, screen lock, app security), the microphone, Scam Alert on and off, family email sent only to an address the owner gives, and quit and restart.
5. `npm run check` clicks through real System Settings. Tell the owner before you run it.
6. Signed builds behave differently. Repeat the key tests on a Developer ID build with hardened runtime once A4 is done.

Write results to `release/TEST-RESULTS.md` as pass, fail or not tested. Send code faults back to stage A1. Stop only the processes you started.
