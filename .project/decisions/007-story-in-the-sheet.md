---
status: accepted
date: 2026-12-30
superseded-by:
---

> Extends [[001-storage-google-sheet]]: the sheet now also holds reading content and the place in it.

## Context
- Mahee reads a long story in parts and wants to carry on from the same place on phone or computer.
- Text and place were saved in one browser. Only the words were in the sheet.
- An AI writes the parts to fit what Mahee knows. They were passed on as long links.

Alternatives considered:
- **Database**: rejected for now. One more thing to maintain, and no gain for one reader.
- **AI calls inside the app**: rejected. They cost money per use and tie the app to one AI.
- **Files in the repository**: rejected. The code is public and the retellings are private.

## Decision
- A `Feed` tab in the user's sheet, one row per part. The first unfinished row is where the feed opens.
- The app doesn't know who writes the rows. The format is in [docs/story-feed.md](../../docs/story-feed.md).
- The app writes only the `Read` column. It never adds, moves or removes parts.

## Consequences
- Easier: the same place on every device, and any AI or person can write the next part.
- Harder: reading the story needs sign-in, and the sheet link once per device.
- The tab with the words is "Vocabulary", or else the first tab not named `Feed`.
- Storage sits behind `StoryRepository`. Reconsider a database if many people share content or the sheet gets slow.
