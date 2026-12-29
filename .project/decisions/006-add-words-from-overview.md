---
status: proposed
date: 2026-12-29
superseded-by:
---

> Extends [[003-vocab-sheet-design]]: the app may now also fill the user's `Example` column, on new rows only.

## Context
- Reading used to save every word it translated, as written in the text (`menimme` – we went).
  Accidental touches ended up in the sheet too.
- The quiz already shows an optional `Example` column, but 003 said the app never writes to it.
- Alternatives considered:
  - **Automatic saving**: tried and rejected by Mahee, because of the accidental words.
  - **Add button in the tooltip**: the tooltip closes when the pointer leaves the word, and it interrupts reading.

## Decision
- Looking a word up never saves it. The **Overview** table lists the words looked up, with their
  **base form** in its own column, and only the user's **Add** saves one: the base form with its own meaning.
- The sentence it was met in goes into `Example`, if the sheet has that column. The app never creates
  the column and never changes a row that is already there.

## Consequences
- Easier: a clean sheet, one row per word, and quiz cards with a real sentence.
- Harder: words not added are gone from the table when the text is cleared or changed.
- About 1 in 10 base forms is wrong ([[task-021_improve-base-form-accuracy]]), but is now seen before saving.
- New rows have an empty `Status` when that column uses one formula per row; fill the formula down.
