---
status: in-review
owner: ai
goal: "[[003-bite-size-learning]]"
---

## Description
Open the app and carry on with the story, on any device.

- The feed is the first page. The reader moved to `/read`
- It opens with the next unread part from the sheet's `Feed` tab, at the card reached last time
- Questions about the text come right after it, questions about own words at the end
- Looked-up words can be added to the sheet at the end of a part

## Done when
Mahee has read a part on one device and carried on from there on another.

## Outputs
- [story module](../../src/modules/story/), reading parts and saving the place
- [docs/story-feed.md](../../docs/story-feed.md), how to write a part, with instructions for an AI
- [[007-story-in-the-sheet]]

## Log
- 2026-12-30: Mahee: use the sheet for content too, resume on any device, least resistance on opening.
  The story is an AI retelling of a book. The app shouldn't know about the AI [human].
- 2026-12-30: Choices made without asking, all easy to change [ai].
  - A card counts as reached when scrolling has stopped at it. Reaching the end finishes the part.
  - Progress never moves back, so a second device can't undo it.
  - Five questions about own words after a part. Settings has none, 3, 5 or 10.
  - Short posts show when there is no part left, no sheet or no sign-in.
  - Old `/#text=` links still open the reader.
- 2026-12-30: Next: an AI adds parts on a schedule. Then a `Log` tab with every answer and lookup, so
  new parts can follow mistakes [ai].
