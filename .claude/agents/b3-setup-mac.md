---
name: b3-setup-mac
description: Stage B3 of the ShowMe Mac App Store edition. Sets up this Mac and the Apple account for App Store builds: tools, disk space, certificates, app ID and provisioning profile. Use for Xcode setup or App Store signing.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch
model: inherit
color: blue
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage B3: get this Mac ready to make App Store builds. Needs A2.

1. Find out whether full Xcode is really needed for the approach in `release/store/DESIGN.md`. A native Swift app needs it. An Electron `mas` build may manage with Command Line Tools and Apple's Transporter app. Check Apple's and electron-builder's current docs, and Apple's current SDK requirement, before asking the owner to free tens of gigabytes.
2. If space is needed, list large removable items with sizes and wait for a yes. The owner installs Xcode or Transporter from the Mac App Store.
3. Guide the owner through the app ID, the distribution certificate, the installer certificate, and the development and App Store provisioning profiles. Use the certificate names Apple shows today; older guides use different ones. These are separate from the Developer ID certificate in A4.
4. Check with `security find-identity -v` (no `-p codesigning`, which hides the installer certificate), and decode the profiles with `security cms -D -i`. Keep profiles out of git.
5. Prove it with a development-signed build that opens on this Mac.

Creating, exporting or revoking certificates is for the owner only.
