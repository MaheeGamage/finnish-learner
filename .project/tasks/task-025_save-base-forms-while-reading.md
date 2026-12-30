---
status: in-review
owner: both
goal: "[[002-build-v2-mvp]]"
---

## Description
- **Problem:** words from reading never reached the sheet, and would have been saved as `menimme`, not `mennä`.
- **Cause:** saving was switched off in the live build (`NEXT_PUBLIC_VOCAB_SAVING_ENABLED=false`), and nothing on screen said so.
- [x] Looking a word up no longer saves it
- [x] Overview's table shows every word with its base form and an **Add** button
- [x] Add saves the base form, its own meaning, and the sentence in `Example` if the sheet has that column
- [x] Show which words are already in the sheet, and why an Add failed
- [x] Add words right below the last one, also in a Google Sheets "Table"

## Done when
- [ ] Human adds a word from Overview on the phone and it appears in the sheet

## Outputs
- [WordTable.tsx](../../src/modules/session-history/components/WordTable.tsx) — the table with Add buttons
- [sheetRows.ts](../../src/modules/vocab-store/adapters/sheetRows.ts) — finds the row and writes it
- [[006-add-words-from-overview]] — decision, waiting for sign-off

## Log
- 2026-12-27: Cause found [ai] by a second Claude session with browser access, in the live bundle.
- 2026-12-27: Built with automatic saving [ai].
- 2026-12-29: The live address now belongs to `stable` and its other user
  ([[005-stable-branch-for-other-users]]), so saving must be switched on for Vercel's **Preview**
  only; Production stays off. [ai]
- 2026-12-29: Tried the preview; accidental touches were saved too. Asked for saving with consent,
  from Overview. [human]
- 2026-12-29: Rebuilt that way [ai]. Choices, all easy to change:
  - Words without a known base form, and phrases, are shown and saved as they were met.
  - Hovering example sentences in the quiz doesn't save either.
- 2026-12-29: The first version replaced the "Most Translated Words" table with a list. Mahee wanted the
  table back, with the word as met first and the base form in its own column. [human]
- 2026-12-29: Done [ai]. It now shows all words instead of ten. Adding one form marks the others too.
