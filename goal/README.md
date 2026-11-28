# Goal Home

A countdown to a revenue goal, with daily tasks and a payment ledger. It runs as a page at `/goal/` (made for a tablet) and as Scriptable scripts on an iPhone. A sync function keeps them matching.

No personal dates are stored in this repository. Each device holds its own key date.

## Set up once

1. Pick a long random token. Any 32 or more letters and digits will do.
2. In Netlify, open Site configuration, Environment variables, and add `GOAL_SYNC_TOKEN` with that token. Deploy the site again.
3. On the tablet, open `/goal/`, find Sync at the bottom of the ledger, tap Set up sync and paste the token.
4. On the iPhone, open Goal Home, tap Set up sync under Settings and paste the same token.

## How sync works

- Every device saves on itself first. Changes go to the server a moment later.
- Each record has a time stamp. When two devices change the same record, the newer one wins.
- A deleted payment leaves a small marker so the delete reaches every device.
- With no signal, nothing is lost. The device syncs when it is back online.
- If the token is wrong or missing, the page and scripts still work on the device alone.

## Files

- `goal/`: the tablet page, its manifest, offline worker and icons.
- `netlify/functions/goal-sync.mjs`: the server. Stores data with Netlify Blobs.
- `netlify/lib/goal-sync.mjs`: the merge rules. Tests: `npm test`.
- `scriptable/`: the iPhone scripts. Run `Goal Updater` on the iPhone to fetch the latest.

## Changing the plan

The task list lives in `scriptable/goal-plan.js`. The tablet page holds its own copy inside `goal/index.html` (the `PLAN` line). Change both so the devices show the same tasks.
