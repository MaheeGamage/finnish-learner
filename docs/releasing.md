# Releasing

| Branch | Who uses it | Address |
|---|---|---|
| `stable` | Other users | https://finnish-learner.vercel.app |
| `main` | Mahee | https://finnish-learner-git-main-maheegamages-projects.vercel.app |

Work goes to `main` as usual. Nothing reaches other users until it is merged into `stable`. The
reasons are in [decision 005](../.project/decisions/005-stable-branch-for-other-users.md).

## One-time setup

Until step 3 is done, merges to `main` still go live for everyone.

1. **Google Cloud** → APIs & Services → Credentials → the OAuth client → Authorized redirect URIs.
   Add this one and keep the existing ones:

   ```
   https://finnish-learner-git-main-maheegamages-projects.vercel.app/api/auth/callback/google
   ```

2. **Vercel** → the project → Settings → Environment Variables. For **Preview**, make sure these exist:
   - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`: same values as Production.
   - `AUTH_SECRET`: any random string.
   - `AUTH_URL`: only for branch `main`, set to `main`'s address from the table.

   Do not change the Production values.
3. **Vercel** → Settings → Environments → Production → Branch Tracking. Change `main` to `stable`.
4. **GitHub** → Settings → Rules → Rulesets. Add one for `stable` that requires a pull request and
   blocks force pushes and deletion.

To check it: merge something to `main`. Vercel should list it as Preview, not Production.

## Release to other users

1. On `main`, run `npm test`. `quizContract.test.ts` covers their saved settings, sheet columns and
   word scheduling.
2. On `main`'s address, do a full quiz with a connected sheet.
3. Open a pull request from `main` to `stable` and merge it with a merge commit, not a squash.
4. Open the live Test page. If something is wrong, use **Instant Rollback** in Vercel.

## Urgent quiz fix

Branch from `stable`, merge the fix into `stable`, then merge `stable` into `main`.
