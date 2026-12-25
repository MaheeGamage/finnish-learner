---
status: in-review    # to-do | in-progress | in-review | done
owner: both
goal: "[[002-build-v2-mvp]]"
---

## Description

- **Status:** parked by human. Voikko ([[task-021_improve-base-form-accuracy]]) is good enough for now; this needs more effort.
- **Problem:** Voikko sees one word at a time, so it can't tell `voi` (can) from `voi` (butter), and misses names, slang and dialect.
- **Approach:** self-host Stanza to pick base forms from the whole sentence; keep Voikko for the breakdowns.

```
open text ─→ Stanza service (once per text) ─→ base form per word, cached ─┐
                 └─ off / slow → current Voikko ranking ───────────────────┴→ tooltip
                                                     Voikko → step-by-step breakdown
```

**Tools compared** (strict base-form accuracy, same test words for all):

| Tool | TDT | FTB | Self-hosting | Licence |
|---|---|---|---|---|
| **Stanza, full** (`combined_charlm`) | **96.4%** | **93.7%** | CPU, up to 2.3 GB RAM, 30–43 sentences/s | Apache-2.0 |
| Stanza, light (`combined_nocharlm`) | 95.1% | 92.5% | CPU, ~1 GB RAM, 136–222 sentences/s | Apache-2.0 |
| UDPipe 2 (TDT model) | 95.0% | 93.6% | Authors advise a GPU | Models CC BY-NC-SA (to confirm) |
| simplemma | 90.1% | 91.3% | Python library | not checked |
| UDPipe 1 (TDT model) | 90.0% | 86.6% | Light | Models CC BY-NC-SA |
| Current (Voikko + ranking) | 88.9% | 90.3% | None, runs in browser | see README |
| spaCy `fi_core_news_lg` | 85.6% | 81.5% | Python server | not checked |

- With our agreed rules (`nopeasti` → `nopea`, `me` stays `me`) the current one scores 91.1% / 91.9%; the others barely change.
- **99.9% isn't realistic:** any one-word-at-a-time tool tops out at 99.4% / 99.1% on these texts, and annotators themselves differ on some base forms (`löytäminen` or `löytää`).

**Steps when picked up:**

- [ ] Human: decide where it runs (own computer with Docker, a ~4 GB rented server, or free hosting that sleeps). Too big for Vercel functions, as far as we know.
- [ ] Pre-process the built-in library texts and save the results with the app (needs no server)
- [ ] Small Stanza service for pasted texts
- [ ] Use its base form in the reader, with the Voikko fallback
- [ ] Apply our agreed rules on top (participles, `-sti` adverbs, plural pronouns)

## Done when

Base forms in the reader are chosen from sentence context, accuracy beats the current numbers on both test sets, and the reader still works with the service switched off.

## Log
- 2026-12-25: Research done, task parked [human + ai]. Human asked for better tools, ideally 99.9%,
  and for self-hosting instead of the public UDPipe service; non-commercial use is fine.
- 2026-12-25: How it was measured [ai]. Test splits of UD_Finnish-TDT and UD_Finnish-FTB (17,361 and
  13,821 words after skipping punctuation, symbols and non-letter tokens), words pre-split, compared
  case-insensitively. Same rules as `npm run eval:morphology`. Versions: Stanza 1.15.1 (PyTorch
  2.15.0, 2 CPU threads), UDPipe models 2.17-251125 and 2.5-191206 via the public API, spaCy 3.8.21
  with model 3.8.0, simplemma 2.0.0. Stanza RAM is the peak while processing a whole test set at
  once, so single texts should need less.
- 2026-12-25: Caveats [ai]. UDPipe's own FTB model gets 95.2% on FTB but 92.9% on TDT. simplemma's
  word list and Stanza's "combined" training data were not checked for overlap with the test
  sentences. Stanza's BERT variant and Trankit were not tested.
- 2026-12-25: What the current version still gets wrong [ai], as a share of all words (TDT / FTB):
  names with no result 2.3% / 1.0%; other unknown words, mostly slang and dialect 1.9% / 2.3%;
  right reading available but wrong one chosen 1.2% / 1.7%; fixed-word conventions 1.0% / 1.9%;
  other 2.5% / 1.3%. Context mainly helps the third group.
- 2026-12-25: Links [ai]. Models: https://huggingface.co/stanfordnlp/stanza-fi (needs `pos`, `lemma`,
  `pretrain`, `forward_charlm`, `backward_charlm`, plus `tokenize` and `mwt` for raw text).
  UDPipe: https://github.com/ufal/udpipe/tree/udpipe-2
- 2026-12-25: Marked `in-review` at the human's request, after PR #28 merged. Research is complete;
  the build steps above are not started. [ai]
