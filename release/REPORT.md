# ShowMe release report

Route: direct download (Developer ID signed and notarized DMG). This is not the Mac App Store, so ShowMe will not appear in the App Store.
Checked: 20 December 2026, version 0.2.0.

**Verdict: blocked.** The signing setup is ready. A public release still needs the owner's Apple certificate and the critical and high items below.

The app-store-compliance scanner treats ShowMe as a web project and prints CLEAR. It ran no Mac app checks, so that is not a pass.

## Open items

| Severity | Rule or reason | Where | Problem | Fix | Who |
|---|---|---|---|---|---|
| Critical | Apple notarization | This Mac | No Developer ID Application certificate and no saved notarytool profile. | `OWNER-STEPS.md` | Owner |
| Medium | Core feature | `helper/axfind.swift`, `swiftFinder` in `src/main.js` | Since 0.3.0 the app uses the script finder only, as the installed 0.2.0 does, because the Swift finder does not understand the `@` mark for sliders and switches. Nothing is broken, but the faster finder is unused. | Teach the Swift finder the `@` mark, then turn it on again. | Claude, later |
| High | Misleading sales claims | `src/home.html:143-168`, `:207-236`, `src/main.js:709` | Pro and Premium show prices, "Billed monthly" and "Upgrade", but Confirm just switches the plan on, free. | Remove the prices and plans, or connect real payment. | Owner decides |
| High | Claims that are not true | `src/home.html:143`, `:148`, `:162`, `:163` | "ShowMe does the clicks for you" and "A family member can guide from far away" have no code behind them. "Priority help" needs a real team. Scam Alert (`:149`) is sold as Pro but runs on Free. | Remove or correct. | Owner decides |
| High | Privacy wording | `src/setup.html:25`, `src/home.html:200` | "Everything stays on this Mac" leaves out the family emails (setup screen) and the speech model download (both). | Correct the wording. | Owner decides |
| High | Privacy policy | `release/PRIVACY.md` | Draft with blanks. | Fill in, put it on a web page. | Owner |
| Medium | Privacy | `helper/axfind.js:287`, `src/main.js:274` | Screenshots for picture reading go to `/tmp` and are deleted after reading. If reading takes too long ShowMe stops the reader, and the screenshot can be left behind where other users of the Mac may be able to open it. | Use a private folder and clean up on start. | Claude, after owner says yes |
| Medium | Consent | `src/main.js:876`, `:879` | Scam Alert is on by default and the speech model downloads at first launch, before anyone uses the microphone. | Ask first, or say so clearly on the setup screen. | Owner decides |
| Medium | Build tools | `/Library/Developer/CommandLineTools/usr/include/swift/module.modulemap` | A leftover 2023 file breaks every Swift build on this Mac. The build script works around it. | Update Command Line Tools when convenient. | Owner, optional |
| Medium | Disk space | This Mac | About 1.6 GB free. A release needs 2.5 GB. | Free up space. | Owner |
| Low | Reliability | `onnxruntime-node` 1.21.0 | The speech library can crash if the program is force-exited after use. Seen in a small test, also outside ShowMe. "Restart ShowMe" uses a forced exit (`app.exit`, `src/main.js`). | Watch for crash messages when quitting or restarting. | Claude, when testing |
| Low | Permission text | Info.plist | Electron adds generic camera and Bluetooth texts. ShowMe never asks for either. | Leave, or remove later. | None needed now |
| Low | Public files | `vercel.json` | The web demo publishes the whole repo folder. If `release/` is committed, these files may be public there. They hold no secrets. | Exclude the folder if unwanted. | Owner decides |

## Dates that apply

- **1 February 2027:** Apple's older Developer ID authority expires, and certificates it issued stop working. Choose **G2 Sub-CA** when creating the certificate. [Apple notice](https://developer.apple.com/news/?id=w4atic4c)
- Privacy and consumer laws depend on the countries you offer ShowMe in. That list is not decided, so they were not assessed.

## What was set up

| File | What it does |
|---|---|
| `package.json` | `npm run dist` still makes a local ad-hoc build with no Apple account. Adds `release:check` and `release`. Leaves out Windows, Linux, Intel and unused web libraries. Minimum macOS is now 13.5. |
| `scripts/build-helper.js` | `npm install` can finish without a compiler. Packaging stops if the button finder is missing, fails to build, or is not arm64. |
| `scripts/release-config.js` | Developer ID, hardened runtime, entitlements, notarization, signed DMG. |
| `scripts/release.js` | Checks first, asks for "yes", builds, notarizes the app and the DMG, staples and verifies. Any problem stops it. The file name says `UNNOTARIZED` until every check passes. |
| `build/entitlements.mac.plist` | JIT, microphone, Apple Events. |
| `build/entitlements.mac.inherit.plist` | JIT only, for nested programs. |

No extra entitlements were added. In a release every library is re-signed with the same Apple team, so `disable-library-validation` should not be needed. If the signed app fails to open, check that first.

Builds go to `ShowMe-builds` in the home folder, not the project. This project is on the iCloud-synced Desktop, and iCloud adds hidden tags that make the app signature invalid. The first test build here failed the signature check for that reason.

Minimum macOS is 13.5 because the click detection library is built for 13.5 and the speech library for 13.3. The app used to claim 12.0.

## Verified

- `npm test` passes: 23/23 phrases, 160/160 everyday phrases, 25/25 scam checks.
- A local ad-hoc build finished. The app, and the copy inside the DMG, pass `codesign --verify --deep --strict`.
- All native code in the app is arm64, including `helper/axfind`. The app is 369 MB (the copy in Applications is 570 MB) and the DMG is 133 MB.
- Speech, image and click libraries load from inside the packaged app. A tiny test model ran correctly.
- With a pretend compiler failure, `npm install`'s helper step still finishes and packaging stops with an error.
- With pretend Apple tools, the release stops for: no certificate, two certificates, wrong certificate, no profile, bad profile, low disk space, and nobody at the keyboard.
- `notarytool` and `stapler` work from Command Line Tools. Full Xcode is not needed.

## Not verified

- Anything that needs the Apple certificate: real signing, notarization, stapling, and the release command from start to finish.
- The app running with hardened runtime and these entitlements.
- The packaged app was not opened. First launch downloads the speech model, and disk space was too low.
- The circle landing on real buttons, microphone, Mail, and permissions after signing.
- macOS 13.5, 14 and 15. Only this Mac (macOS 26) was available.
