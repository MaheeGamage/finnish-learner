---
status: proposed
date: 2026-12-27
superseded-by:
---

> Extends [[003-vocab-sheet-design]]: the app may now also fill the user's `Example` column, on new rows only.

## Context
- Words were saved as they appear in the text (`menimme` – we went), so one word could fill many rows.
- The quiz already shows an optional `Example` column, but 003 said the app never writes to it.
- Alternatives: save only when a button is pressed (cleaner sheet, but an extra tap for every word);
  keep the original form in its own column (the example sentence already shows it).

## Decision
- Every word looked up while reading is saved automatically as its **base form**, with that form's own meaning.
- The sentence it was met in goes into `Example`, if the sheet has that column. The app never creates
  the column and never changes a row that is already there.
- If the base form can't be checked, nothing is saved and the tooltip says so.

## Consequences
- Easier: one row per word, and quiz cards come with a real sentence.
- Harder: about 1 in 10 base forms is wrong ([[task-021_improve-base-form-accuracy]]), and accidental
  touches are saved too.
- New rows have an empty `Status` when that column uses one formula per row; fill the formula down.
