# ShowMe for iPhone

A native app that teaches people to use their iPhone, one step at a time, and reads each step aloud. Settings guides are the main part. After them come step-by-step guides for Messenger (17), YouTube (11), Facebook (10) and email in Gmail (10).

iPhone lets no app draw on top of another app, see what is tapped there, or open a page of Settings. So ShowMe has **its own working copy of the phone**: a Home Screen, Settings, and practice copies of Messenger, YouTube, Facebook and Gmail that can really be tapped, slid and typed in. Nothing on the real iPhone changes, except that the brightness slider moves the real brightness while ShowMe is open.

- **The ring** sits on the spot to tap. Doing the step moves the guide on. There is no Next or Back. After a wrong turn the ring shows the way back.
- **The step card and the help bar** can be dragged, and step aside when they would cover the spot.
- **The floating logo**: tapping the logo in the bar, or Done at the end, makes the bar small. The logo can be dragged anywhere, and tapping it opens the text field.

## Build

Open `ShowMe.xcodeproj` in Xcode 26.6 and press Run. Needs iOS 17 or later.

## Test

Debug builds can walk through the guides by themselves: launch with `-walk all` or `-walk bright,text`. Each step is checked (ring there, nothing covering it, moved on) and a picture is saved in the app's `Documents/walk`. All 62 guides, 220 steps, pass in the iPhone 17 simulator (2026-12-27).

Not checked: a real iPhone, and how closely the pages match the real Settings, Messenger, YouTube, Facebook and Gmail.

## Files

- `PhoneGuides.swift`: Settings guides, and the search that forgives spelling mistakes
- `Guides.swift`: the first Messenger guides
- `AppGuides.swift`: the rest of Messenger, YouTube, Facebook and email
- `Practice.swift`: the pages of Settings, and `Routes`: what to tap for each step, as `thing@page`. A guide needs as many stops as steps.
- `PracticeScreens.swift`: how the screens look
- `PracticeApps.swift`: how Facebook and Gmail look
- `GuideView.swift`: the ring, the step card, the help bar and the floating logo
- `Parked/` is not part of the app: the card that floated over other apps (its picture was black in the iPad simulator, never tried on a real iPhone) and the ring on a screenshot. They were taken out with the finish page on 2026-12-20.
