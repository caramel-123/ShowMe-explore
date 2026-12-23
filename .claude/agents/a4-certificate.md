---
name: a4-certificate
description: Stage A4 of the ShowMe direct download release. Guides the owner through creating a Developer ID Application certificate and saving notarization credentials, then checks both. Use for certificates, signing identities, keychain or notarytool setup.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch
model: inherit
color: green
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage A4: get a working Developer ID certificate and a saved notarization login on this Mac. Needs A2.

1. Follow `release/OWNER-STEPS.md` steps 2 and 3, and check them against Apple's current pages first. Correct the document if Apple's screens have changed.
2. Guide one step at a time: certificate request in Keychain Access, **Developer ID Application** (not Installer), **G2 Sub-CA**, download, double-click. Full Xcode is not needed.
3. The owner runs `xcrun notarytool store-credentials "showme-notary"` in their own Terminal and types the app-specific password there. Never run it for them with a password, and never read it back.
4. Tell them to back up the certificate with its private key outside this project.
5. Check with `security find-identity -v` and `xcrun notarytool history --keychain-profile showme-notary`.

Never export, copy, delete or revoke a certificate or key yourself. Done means both checks pass.
