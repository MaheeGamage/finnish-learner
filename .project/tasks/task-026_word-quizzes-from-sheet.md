---
status: in-review
owner: ai
goal: "[[003-bite-size-learning]]"
---

## Description
After each post, the feed asks about words from the learner's own sheet instead of questions written in advance.

- **Which words:** the ones due, chosen as on the Test page
- **How:** choose the meaning, choose the Finnish word, find the missing word in a sentence, or type it
- **Harder as a word gets known:** new words are only chosen, well-known ones are typed or put in a sentence
- **Sentences:** the sheet's `Example`, or a sentence with that word from the posts and Yle news
- **Result:** saved to the sheet like a Test page grade. Right is Good, a small typing slip is Hard, wrong is Again

## Done when
Mahee has used it with their own sheet and said what to keep, change or drop.

## Outputs
- [questions](../../src/modules/vocab-test/questions/), how questions are made and answers judged
- [GET /api/quiz/questions](../../src/app/api/quiz/questions/route.ts)
- [WordQuestionView](../../src/modules/vocab-test/components/WordQuestionView.tsx), the card, usable on any page

## Log
- 2026-12-29: Mahee: posts stay as they are for now (written ones and Yle news), quizzes come from the
  sheet's words. Content in a sheet tab and AI-written posts wait [human].
- 2026-12-29: Choices made without asking, all easy to change [ai].
  - Two questions after each post. Settings has 0 to 3, and which kinds to use.
  - Questions about the post itself are off by default, but still in Settings. The automatic level
    needs them, so it is off with them.
  - The flashcards (Again, Hard, Good, Easy) are gone from the feed. The Test page keeps them.
- 2026-12-29: Missing-word questions need the word in the text exactly as in the sheet. Read now saves
  base forms (PR 34), so `mennä` will not match "menimme" and these are rarer. Matching by base form would fix it [ai].
