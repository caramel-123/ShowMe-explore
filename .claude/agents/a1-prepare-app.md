---
name: a1-prepare-app
description: Stage A1 of the ShowMe direct download release. Finishes preparing the app: signing configuration, known code problems, privacy wording, privacy policy and instructions. Use to prepare ShowMe or fix an open item in release/REPORT.md.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch, Skill
skills:
  - app-store-compliance
model: inherit
color: green
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage A1: get the code and documents ready for a public direct download.

1. Re-check each open item in `release/REPORT.md` against the code. Pro and Premium belong to stage A3, not you.
2. **Slider and switch steps first.** `namesOf` in `src/main.js` puts `@` before names that mean "circle the control on this row". `helper/axfind.js` understands that; `helper/axfind.swift` does not, and the app uses the Swift helper whenever it is present. It also ignores the `press` and `probe` modes. Pick the smallest reliable fix (teach the Swift helper, or send those searches to the script finder) and cover every guide with `ctrl: true`.
3. Screenshots for picture reading go to `/tmp` and can be left behind after a timeout. Use a private folder and clean up leftovers at start.
4. "Everything stays on this Mac" must mention the speech model download and family emails. Keep `release/PRIVACY.md` true to the code. Leave contact details as blanks for the owner.
5. Keep `npm run dist` working with no Apple account, and `npm run release` failing loudly without a certificate.

Show the owner any wording or behaviour people will notice before you change it, unless they already agreed.
