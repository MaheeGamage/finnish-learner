# Your story in the feed

The feed opens with the next part of a story kept in your own Google Sheet. The app only reads the
sheet. It doesn't matter who writes the parts: you, or any AI that can edit the sheet.

## The `Feed` tab

Add a tab named `Feed` to the sheet with your words. One row is one part, in reading order.

| Column | Who writes it | Content |
|---|---|---|
| `Story` | writer | Name of the book or story. Optional |
| `Title` | writer | Name of the part. Optional |
| `Text` | writer | The part itself, in one cell. The only column that must be there |
| `Read` | the app | Empty: not started. `3 of 6`: in the middle. A date: finished |

- The first row that isn't finished is what the feed opens with, on every device.
- To read a part again, empty its `Read` cell. To skip one, write anything in it.
- Other columns are fine. The app ignores them.

## Writing a part

Plain text is enough. The app cuts it into cards of up to 50 words. These extras are optional:

```
Äiti tuo teetä. Matti ei näe karhua.

(Nobody has told him about the bear yet.)
= tuo: brings
= ei näe: doesn’t see
? Mitä äiti tuo? | teetä | kahvia | leipää

Karhu nukkuu.
```

| Line | Meaning |
|---|---|
| `(...)` | A paragraph all in brackets is a note in English, for what is too hard in Finnish |
| `= word: meaning` | Shown when the word is tapped, instead of a dictionary. Can be a phrase |
| `? Question \| right \| wrong \| wrong` | Asked right after the text above it. The right answer comes first, and the app shuffles them |

`=` and `?` lines belong to the text above them, up to the previous question.

## Instructions for an AI

> Write the next 3 parts of my story as new rows at the end of the `Feed` tab. Never change existing rows, and leave `Read` empty.
>
> First read the `Feed` tab for the story so far, and the tab with my words. Words with a short `Review Interval` are weak. Words not in the tab may be new to me.
>
> Each part: 80–130 Finnish words, short sentences, and English notes in brackets for what would be too hard. Use 3–5 of my weak words, in different forms, and at most 5 new words. Add `=` lines for words whose meaning depends on the sentence. Add 2–3 `?` questions, each with one right answer that the text makes clear.
>
> Format: https://github.com/MaheeGamage/finnish-learner/blob/main/docs/story-feed.md

Retellings of published books belong in your private sheet only, never in this public repository.
