# Your story in the feed

The feed shows short texts from your own Google Sheet, one card per text, each followed by one of
your own words to practise. It doesn't matter who writes the texts: you, or any AI that can edit the
sheet.

Two tabs work together. `Content` holds the texts. `Feed` says which ones to show, and in what order.
They go in the same sheet as the tab with your words.

## The `Content` tab

One row is one short text, at most about 50 words.

| Column | Content |
|---|---|
| `ID` | Any short name that no other row has, like `story-05-1`. Don't change it later |
| `Story` | Name of the book or story. Optional |
| `Title` | Name of this text. Optional |
| `Text` | The text itself, in one cell |

## The `Feed` tab

One row is one item in the feed, in reading order.

| Column | Who writes it | Content |
|---|---|---|
| `Item` | writer | The `ID` of a row in `Content` |
| `Done` | the app | Empty until you tap Done, then the date |

- The app writes nothing but `Done`. Until you tap it, a text stays in the feed, on every device.
- To read a text again, empty its `Done` cell or add its ID in a new row. To skip one, write anything in `Done`.
- A row with an ID that isn't in `Content` is skipped.
- Other columns are fine in both tabs. The app ignores them.

Your words don't go in the `Feed` tab. The app picks them itself, since which ones are due changes daily.

## Writing a text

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

## Instructions for an AI

> Write the next 5 short texts of my story. Add each as a new row at the end of the `Content` tab with a new `ID`, then add those IDs in the same order at the end of the `Feed` tab. Leave `Done` empty, and never change existing rows.
>
> First read the `Content` tab for the story so far, and the tab with my words. Words with a short `Review Interval` are weak. Words not in the tab may be new to me.
>
> Each text: at most 50 words, short sentences, and English notes in brackets for what would be too hard. Over the 5 texts, use 3–5 of my weak words, in different forms, and at most 5 new words. Add `=` lines for words whose meaning depends on the sentence.
>
> Format: https://github.com/MaheeGamage/finnish-learner/blob/main/docs/story-feed.md

Retellings of published books belong in your private sheet only, never in this public repository.
