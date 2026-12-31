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
- A `Content` tab holds the texts, each with an `ID`. A `Feed` tab lists those IDs in reading order (Mahee's idea).
- One `Feed` row is one card. It is done only when the reader taps Done, never by scrolling or refreshing.
- Words to practise aren't listed in `Feed`. The app picks the due ones, as that changes daily.
- The app doesn't know who writes the rows. The format is in [docs/story-feed.md](../../docs/story-feed.md).
- The app writes only the `Done` column of `Feed`. It never adds, moves or removes rows.

## Consequences
- Easier: the same place on every device, and any AI or person can write the next text. New kinds of item can
  get a tab of their own and be listed in `Feed` too.
- Harder: a new text needs a row in both tabs.
- Harder: reading the story needs sign-in, and the sheet link once per device.
- The tab with the words is "Vocabulary", or else the first tab not named `Content` or `Feed`.
- Storage sits behind `StoryRepository`. Reconsider a database if many people share content or the sheet gets slow.
