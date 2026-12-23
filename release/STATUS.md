# ShowMe release progress

Each stage has its own agent. Agents update only their own row.

## A. Direct download (the full app)

| Stage | Agent | State | Evidence or what is missing |
|---|---|---|---|
| A1 Prepare | `a1-prepare-app` | in progress | 2026-12-20: signing setup, entitlements and draft documents exist. Slider and switch steps are fixed in 0.3.0. Open: privacy wording, `/tmp` screenshots, see `REPORT.md`. |
| A2 Join Apple | `a2-join-apple-program` | waiting for owner | Membership not confirmed. |
| A3 Pro and Premium | `a3-fix-plans` | not started | Owner must choose: remove the plans, or connect real payment. |
| A4 Certificate | `a4-certificate` | not started | Needs A2. No signing certificate on this Mac on 2026-12-20. |
| A5 Build and test | `a5-build-and-test` | in progress | 2026-12-20: local 0.3.2 build with the new logo and colors passes signature checks. It has not been opened yet. |
| A6 Notarize | `a6-notarize` | not started | Needs A1 to A5. |
| A7 Publish | `a7-publish` | not started | Needs A6 and a finished privacy policy. |

## B. Mac App Store (a separate edition, later)

| Stage | Agent | State | Evidence or what is missing |
|---|---|---|---|
| B1 Design | `b1-design-store-app` | not started | First question: does finding buttons from a screen picture work in the sandbox? |
| B2 Build | `b2-build-store-app` | not started | Needs B1. |
| B3 Set up the Mac | `b3-setup-mac` | not started | Needs A2 and more disk space. |
| B4 Store listing | `b4-store-listing` | not started | Needs B1. Screenshots need B2. |
| B5 Upload and TestFlight | `b5-testflight` | not started | Needs B2, B3 and B4. |
| B6 Submit for review | `b6-submit-review` | not started | Needs B5. |
| B7 Release | `b7-release-store` | not started | Needs Apple's approval. |
