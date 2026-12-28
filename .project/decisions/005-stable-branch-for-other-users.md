---
status: accepted
date: 2026-12-28
superseded-by:
---

## Context
- Someone else uses the Test page with their own Google Sheet. Every merge to `main` went live for them at once.
- Mahee wants to change the app freely, including the quiz, without breaking it for them.
- Sheet connection and quiz pace are saved in the browser per address, so they must keep their address.

Alternatives considered:
- **Separate quiz app**: rejected for now. Sign-in, sheet and settings code would exist twice.
- **New address for them**: rejected. They would have to sign in, connect the sheet and set the pace again.
- **Approving each deployment in Vercel**: rejected. An urgent fix would release all unfinished work too.
- **On/off switches in the code**: rejected as the main protection. Shared code can still break.
- **Settings saved in the sheet**: does not solve this, but may be useful later.

## Decision
- `stable` is what they use, at the current address. It changes only when Mahee decides to release.
- `main` is Mahee's own version, at Vercel's address for that branch.

## Consequences
- Easier: nothing merged to `main` can reach them.
- Harder: releases are a separate step, and an urgent quiz fix has to go to both branches.
- `src/modules/vocab-test/quizContract.test.ts` checks what they depend on before a release.
- Still shared: the Google sign-in project. Deleting its client or changing its secret signs them out.
- Reconsider a separate app if the quiz should work differently for Mahee than for them.
- Steps: [docs/releasing.md](../../docs/releasing.md).
