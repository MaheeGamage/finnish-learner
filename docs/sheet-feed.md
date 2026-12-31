# Your feed in the sheet

You, or any AI that can edit your Google Sheet, decide what the feed shows and in what order: a text,
a question, two texts, a flashcard, and so on. The app follows it.

The `Feed` tab is the order. It refers to blocks that are written in other tabs. All tabs go in the
same sheet as the tab with your words.

## The `Feed` tab

One row is one card, from top to bottom.

| Column | Who writes it | Content |
|---|---|---|
| `Item` | writer | What to show, see below |
| `Done` | the app | Empty until it's done, then the date |
| `Answer` | the app | What you chose, or your words with their grades, like `lahja: good, kaula: again` |

| `Item` says | Card | Done when you |
|---|---|---|
| the `ID` of a row in `Content` | a short text | tap Done |
| the `ID` of a row in `Quiz` | a question | choose an answer |
| `anki` | a flashcard with one of your words that is due | grade it |
| `anki 3` | the same with 3 words, one after the other | grade them all |
| `anki: lahja, kaula` | flashcards with these words, due or not | grade them all |

For example:

| Item | Done | Answer |
|---|---|---|
| story-05-1 | 2026-12-31 | |
| q-05-1 | 2026-12-31 | Pieni ja pimeä |
| story-05-2 | | |
| story-05-3 | | |
| anki: lahja, kaula | | |

- What isn't done stays in the feed, on every device.
- To see something again, empty its `Done` cell or list it in a new row. To skip a row, write anything in `Done`.
- `anki` and `anki 3` let the app pick, since which words are due changes daily. With no word due, there is no card.
- `anki: ...` names words as they are in the `Finnish` column of your words, so mostly in their base form. One that isn't there yet can be added from the card.
- Leaving in the middle of an `anki` card is fine: it goes on with the words that are left.
- Grading a word before it is due never makes it due sooner, except with Again. It comes back later only by as much as you had really remembered it.
- A row that refers to nothing is skipped.
- The app writes nothing in this tab but `Done` and `Answer`. It ignores other columns, in every tab.

## The `Content` tab

One row is one short text, at most about 50 words.

| Column | Content |
|---|---|
| `ID` | Any short name that no other row in `Content` or `Quiz` has, like `story-05-1`. Don't change it later |
| `Story` | Name of the book or story. Optional |
| `Title` | Name of this text. Optional |
| `Text` | The text itself, in one cell |

Plain text is enough. Two extras are optional:

```
Äiti tuo teetä. Matti ei näe karhua.

(Nobody has told him about the bear yet.)
= tuo: brings
= ei näe: doesn’t see
```

| Line | Meaning |
|---|---|
| `(...)` | A paragraph all in brackets is a note in English, for what is too hard in Finnish |
| `= word: meaning` | Shown when the word is tapped, instead of a dictionary. Can be a phrase |

## The `Quiz` tab

One row is one question with a right answer.

| Column | Content |
|---|---|
| `ID` | As in `Content`, like `q-05-1` |
| `Question` | In Finnish or English |
| `Right` | The right answer |
| `Wrong 1`, `Wrong 2`, ... | Wrong answers, at least one. The app shuffles them |

## The `Log` tab

A history that the app writes, one row each time you do something in the feed. Add an empty tab named
`Log` to turn it on, and delete the tab to turn it off. The app adds the headers.

| Column | Content |
|---|---|
| `Date` | When, in UTC |
| `Type` | `lookup`: a word you tapped. `translate`: a whole text. `quiz`: a question. `anki`: one of your words |
| `Item` | The `ID` of the text or question, or the id of a short post |
| `About` | The word, or the question |
| `Answer` | What the word means there, or what you answered |
| `Result` | `right` or `wrong`, or your grade |
| `Sentence` | Where you met the word |

- The end of a set lists the words looked up today, on every device, so you can add them to your words.
- The app only adds rows. You can delete any of them.
- When a word is due again is not kept here but with the word, in `Last Tested` and `Review Interval`. Grading an `anki` card updates those, as the Test page does.

## Instructions for an AI

> Add the next 5 short texts of my story to my sheet. Never change existing rows.
>
> First read the `Content` tab for the story so far, the `Log` tab for what I looked up and got wrong, and the tab with my words. Words I looked up lately, and words with a short `Review Interval`, are weak. Words not in the tab may be new to me.
>
> 1. Add the texts at the end of `Content`, each with a new `ID`. At most 50 words each, short sentences, and English notes in brackets for what would be too hard. Over the 5 texts, use 3–5 of my weak words, in different forms, and at most 5 new words. Add `=` lines for words whose meaning depends on the sentence.
> 2. Add 2–3 questions about them at the end of `Quiz`, each with one right answer that the text makes clear.
> 3. If a word you want in an `anki:` row isn't in the tab with my words, add it there: `Finnish` in its base form, `Translation`, and the sentence from the text as `Example`. Leave the other columns empty.
> 4. Add rows at the end of `Feed` in the order I should see them. Put a question after the text it is about, and after every second text an `anki:` row with 2–4 words from the texts just before it, in their base form. Leave `Done` and `Answer` empty.
>
> Format: https://github.com/MaheeGamage/finnish-learner/blob/main/docs/sheet-feed.md

Retellings of published books belong in your private sheet only, never in this public repository.
