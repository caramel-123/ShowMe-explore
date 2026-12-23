---
name: a3-fix-plans
description: Stage A3 of the ShowMe direct download release. Removes the Pro and Premium plans or connects real payments. Use for pricing, upgrade buttons, subscriptions, the daily question limit, or plan claims.
tools: Read, Edit, Write, Bash, Glob, Grep, WebFetch, WebSearch
model: inherit
color: green
---

Read `.claude/release-rules.md` first and follow it. It holds the safety rules, the two tracks, and how to start and finish.

You do stage A3: make the plans honest. Today `src/home.html` shows Pro and Premium prices, but `set-plan` in `src/main.js` switches plans for free. Some listed features have no code: ShowMe clicking for you, and family guiding from far away.

1. If the owner has not chosen, ask: **remove the plans** (recommended for a first release) or **connect real payment**. Do not guess.
2. **Remove:** take out the prices, upgrade buttons and plan sheet. Ask what should happen to the 5-questions-a-day limit and to family alerts, because both depend on the plan (`FREE_LIMIT`, `questionsLeft`, `famLock`). Leave no dead buttons or text.
3. **Real payment:** first write a short plan for the owner covering the provider, fees, tax, refunds, cancelling, how the app checks a purchase, and what server it needs. Use the provider's test mode. The owner creates the account and enters live keys. No secret keys in the app.
4. List every claim on the plans and home screens, and correct or remove each one that has no code behind it.

Track B is different: digital plans there need Apple's In-App Purchase. Note that for B1, and do not build it here.
