---
status: in-review
owner: both
goal: "[[002-build-v2-mvp]]"
---

## Description
- **Problem:** words touched while reading never reached the sheet, and would have been saved as `menimme`, not `mennä`.
- **Cause:** the live build had `NEXT_PUBLIC_VOCAB_SAVING_ENABLED=false`, and nothing on screen said so.
- [x] Save the base form with its own meaning
- [x] Save the sentence in `Example`, if the sheet has that column
- [x] Say in the tooltip whether the word was saved, and if not, why
- [x] Add words right below the last one, also in a Google Sheets "Table"
- [x] One tap saves once

## Done when
- [ ] Human touches a word on the phone and its base form appears in the sheet

## Outputs
- [saveWord.ts](../../src/modules/reader/saveWord.ts) — looked-up word → base form, meaning, save
- [sheetRows.ts](../../src/modules/vocab-store/adapters/sheetRows.ts) — finds the row and writes it
- [SaveStatusLine.tsx](../../src/modules/reader/components/SaveStatusLine.tsx) — the tooltip line
- [[006-reader-saves-base-forms]] — decision, waiting for sign-off

## Log
- 2026-12-27: Cause found [ai] by a second Claude session with browser access, in the live bundle.
- 2026-12-27: Built [ai]. Choices, all easy to change:
  - Unknown words fall back to Wiktionary's base form, then to the word as written.
  - A single selected word is treated like a touched one; phrases are saved as before.
  - Saves run one at a time, because the server reads the sheet to find the next free row.
  - All texts on a page now share one analyser, so saving can wait for it.
- 2026-12-27: Checked [ai] with unit tests and in a browser (phone and desktop) against a stand-in
  for `/api/vocab`. Writing to a real Google Sheet, including a Table, is not tested yet.
- 2026-12-29: Merged `main` [ai]. The live address now belongs to `stable` and its other user
  ([[005-stable-branch-for-other-users]]), so saving must be switched on for Vercel's **Preview**
  only; Production stays off. Added a test of the real save route against the fake sheet.
