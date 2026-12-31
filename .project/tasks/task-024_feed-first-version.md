---
status: in-review
owner: ai
goal: "[[003-bite-size-learning]]"
---

## Description
A new `/feed` page, with its own section in Settings. Read, Test and the quiz settings stay as they are.

- **Set:** a few posts with checks, then a finish line with "More posts"
- **Checks:** a written question, or a missing word for posts cut from longer texts
- **Due words:** from the sheet, graded as on the Test page (needs sign-in)
- **Level:** A1/A2/B1, or "Too easy" / "Too hard" on a post
- **Layouts:** Scroll and One at a time, same cards
- **Adjustable in Settings:** posts per set, how often checks and saved words come up, automatic level, layout, kinds of post

## Done when
Mahee has tried both layouts and said what to keep, change or drop.

## Outputs
- [feed module](../../src/modules/feed/index.ts), the page's logic, cards and layouts
- [preferences](../../src/modules/feed/preferences.ts), every setting with its default
- [adaptLevel](../../src/modules/feed/services/adaptLevel.ts), when a set counts as easy or hard
- [posts](../../public/content/finnish-feed/), 28 written posts, one file each
- [post loading](../../src/modules/content/posts/loadPosts.ts), where to add a source

## Log
- 2026-12-26: Choices made without asking, all easy to change [ai].
  - Tap instead of hover. With hover, scrolling under a resting mouse looked up and saved words.
  - A looked-up word is saved to the sheet, as in Read.
  - The level goes up after a set with 90% right and few look-ups, and down below 50%.
  - Progress is kept on the device, so the feed works signed out.
  - Home stays on Read, because someone else uses the app.
- 2026-12-26: The 28 posts were written by AI. Every word passes the Finnish spell-checker, but no
  Finnish speaker has checked them.
- 2026-12-26: Preferences and automatic level added after Mahee asked for the feed to adjust to
  each user [human + ai].
- 2026-12-29: Mahee didn't want questions written in advance. Quizzes now come from the sheet: [[task-026_word-quizzes-from-sheet]] [human].
- 2026-12-26: Next ideas [ai]: pick posts by which words are already known in the sheet, topics, sound, more posts, words you got wrong coming back in later sets,
  the feed as the home page. Posts written by AI on demand would cost money per use: ask first.
