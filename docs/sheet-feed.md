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
| `Answer` | the app | What you chose, or the word and your grade, like `kissa: good` |

| `Item` says | Card | Done when you |
|---|---|---|
| the `ID` of a row in `Content` | a short text | tap Done |
| the `ID` of a row in `Quiz` | a question | choose an answer |
| `anki` | a flashcard with one of your words that is due | grade it |

For example:

| Item | Done | Answer |
|---|---|---|
| story-05-1 | 2026-12-31 | |
| q-05-1 | 2026-12-31 | Pieni ja pimeä |
| story-05-2 | | |
| story-05-3 | | |
| anki | | |

- What isn't done stays in the feed, on every device.
- To see something again, empty its `Done` cell or list it in a new row. To skip a row, write anything in `Done`.
- `anki` never says which word. The app picks one when it's shown, since which ones are due changes daily. With no word due, there is no card.
- A row that refers to nothing is skipped.
- The app writes nothing but `Done` and `Answer`. It ignores other columns, in every tab.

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

## Instructions for an AI

> Add the next 5 short texts of my story to my sheet. Never change existing rows.
>
> First read the `Content` tab for the story so far, the `Feed` tab for my answers, and the tab with my words. Words with a short `Review Interval` are weak. Words not in the tab may be new to me.
>
> 1. Add the texts at the end of `Content`, each with a new `ID`. At most 50 words each, short sentences, and English notes in brackets for what would be too hard. Over the 5 texts, use 3–5 of my weak words, in different forms, and at most 5 new words. Add `=` lines for words whose meaning depends on the sentence.
> 2. Add 2–3 questions about them at the end of `Quiz`, each with one right answer that the text makes clear.
> 3. Add rows at the end of `Feed` in the order I should see them. Put a question after the text it is about, and `anki` after every second text. Leave `Done` and `Answer` empty.
>
> Format: https://github.com/MaheeGamage/finnish-learner/blob/main/docs/sheet-feed.md

Retellings of published books belong in your private sheet only, never in this public repository.
