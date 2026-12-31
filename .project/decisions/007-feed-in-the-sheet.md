---
status: accepted
date: 2026-12-30
superseded-by:
---

> Extends [[001-storage-google-sheet]]: the sheet now also holds reading content and the place in it.

## Context
- Mahee reads a long story in short texts and wants to carry on from the same place on phone or computer.
- Text and place were saved in one browser. Only the words were in the sheet.
- An AI writes the texts to fit what Mahee knows. They were passed on as long links.

Alternatives considered:
- **Database**: rejected for now. One more thing to maintain, and no gain for one reader.
- **AI calls inside the app**: rejected. They cost money per use and tie the app to one AI.
- **Texts written directly in the `Feed` tab**: tried first, then replaced. Order and content were one thing, so
  nothing could be shown twice, and other kinds of item had no place.
- **Files in the repository**: rejected. The code is public and the retellings are private.

## Decision
- A `Feed` tab is the order of cards, set by Mahee or an AI. It refers to blocks in other tabs by `ID`: texts in
  `Content`, questions in `Quiz` (Mahee's idea). The app adds nothing in between.
- One `Feed` row is one card. It is done only by tapping Done, answering or grading, never by scrolling or refreshing.
- `anki` in `Feed` is a place for flashcards. The app picks words that are due, or the row names them, to fit the text
  before it. A named word that isn't due is shown too, but an early grade can't push it far ahead.
- The app doesn't know who writes the rows. The format is in [docs/sheet-feed.md](../../docs/sheet-feed.md).
- The app writes only the `Done` and `Answer` columns of `Feed`. It never adds, moves or removes rows.
- A `Log` tab, when there is one, gets a row for each lookup, translation, answer and grade. The app never makes the
  tab, so other sheets stay as they are. The schedule of a word stays with the word.

## Consequences
- Easier: the same place on every device, and any AI or person can write the next text. New kinds of item can
  get a tab of their own and be listed in `Feed` too.
- Harder: a new text or question needs a row in its own tab and in `Feed`.
- Harder: reading the story needs sign-in, and the sheet link once per device.
- The tab with the words is "Vocabulary", or else the first tab not named `Content`, `Quiz`, `Feed`
  or `Log`.
- Storage sits behind `SheetFeedRepository`. Reconsider a database if many people share content or the sheet gets slow.
