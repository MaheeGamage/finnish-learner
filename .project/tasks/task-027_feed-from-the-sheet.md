---
status: in-review
owner: ai
goal: "[[003-bite-size-learning]]"
---

## Description
Open the app and carry on with the story, on any device.

- The feed is the first page. The reader moved to `/read`
- It opens with the next texts from the sheet that aren't done yet
- The sheet decides the order of texts, questions and flashcards
- Looked-up words can be added to the sheet at the end of a set

## Done when
Mahee has read a text on one device and carried on from there on another.

## Outputs
- [learning-log module](../../src/modules/learning-log/), the history of lookups and answers
- [sheet-feed module](../../src/modules/sheet-feed/), reading the feed and marking items done
- [docs/sheet-feed.md](../../docs/sheet-feed.md), how to write the feed, with instructions for an AI
- [[007-feed-in-the-sheet]]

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
- 2026-12-31: Mahee tried it: expected one item per row, was moved on by a refresh, and wants the
  original flashcards first, then the rest step by step. Later: texts in a `Content` tab with an ID,
  and `Feed` refers to them [human].
- 2026-12-31: Step 1 replaces the choices above [ai].
  - One short text per card, done only when tapping Done. Scrolling and refreshing change nothing.
  - One flashcard after each text, graded as on the Test page. The four kinds of question are off by
    default, in Settings.
  - Questions about a text are not shown for now. They become items of their own in step 3.
- 2026-12-31: Next, each after Mahee has tried the one before: step 2, a `Log` tab with what was
  answered. Step 3, questions as items in `Feed`. Then an AI that adds texts on a schedule [ai].
- 2026-12-31: Mahee: the order of cards is set in `Feed`, by them or an AI: content, quiz, content,
  content, quiz [human].
- 2026-12-31: So step 3 came before step 2 [ai].
  - Questions live in a `Quiz` tab. `anki` in `Feed` is a flashcard. The app adds none by itself any
    more, except between short posts.
  - The answer is saved in the row's `Answer` column. The `Log` tab is still open: also for words
    looked up, which are lost on a refresh now.
- 2026-12-31: Mahee tried the order: okay. Asked for the log, and that grades of Anki cards reach the
  words tab [human].
- 2026-12-31: Step 2 [ai].
  - `Log` gets lookups, translations, answers and grades from the feed. The reader and the Test page
    don't write to it.
  - The end of a set lists all words looked up today, so a refresh or another device loses nothing.
  - Grades already updated `Last Tested` and `Review Interval`. Checked again.
- 2026-12-31: Next: an AI that adds texts on a schedule, using the log [ai].
- 2026-12-31: Mahee: the log works. An `anki` row should hold more than one word, and be able to name
  them, to fit the text before it. Unsure if one mixed `Log` tab is best: it can grow, and entries
  could go to the tab of each text or question. No change to it for now [human].
- 2026-12-31: `anki 3` and `anki: lahja, kaula` [ai].
  - A named word that isn't in the sheet can be added from the card, and is then practised at once.
  - A grade given before a word is due counts only the time since the last one. The Test page shows
    only due words, so nothing changes there.
  - The feed always has flashcards. The other question kinds are left for short posts.
