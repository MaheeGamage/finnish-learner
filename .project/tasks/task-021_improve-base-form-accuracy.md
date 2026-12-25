---
status: done    # to-do | in-progress | in-review | done
owner: both
goal: "[[002-build-v2-mvp]]"
---

## Description

- **Problem:** the tooltip's base form was wrong or missing for ~20% of words (`uusi` → `uusia`), because the first Voikko reading was used.
- **Approach:** rank Voikko's readings by real-text frequency; explain words by stripping known endings.
- **Agreed rules:**
  - Participles show their verb: `syönyt` → `syödä`
  - `-sti` adverbs show the adjective: `nopeasti` → `nopea`
  - Fixed words are their own base form: `takaisin`
  - Ambiguous words add "also: …": `tuli`
  - Common spoken forms are covered: `mä` → `minä`

## Done when

- [x] Accuracy measured on annotated text, before and after
- [x] Everyday words covered by tests
- [ ] Human has checked the tooltip while reading

## Outputs

- [selectReading.ts](../../src/modules/morphology/adapters/selectReading.ts) — chooses the reading
- [deriveInflection.ts](../../src/modules/morphology/adapters/deriveInflection.ts) — step-by-step breakdown (rewritten)
- [spokenForms.ts](../../src/modules/morphology/adapters/spokenForms.ts) — hand-kept list, extend freely
- [build-morphology-lexicon.ts](../../scripts/build-morphology-lexicon.ts), [eval-morphology.ts](../../scripts/eval-morphology.ts) — generate data / measure accuracy

## Log
- 2026-12-25: Built [ai]. Rules above approved by human. Strict accuracy on unseen text:
  TDT 79.4% → 88.9%, FTB 81.1% → 90.3% (91.1% / 91.9% counting our agreed differences
  from the treebank). Frequency data comes from the TDT train split only (CC BY-SA 4.0,
  credited in README). Breakdown now splits each ending into its own step.
- 2026-12-25: Marked `done` by human, after PR #28 merged. [ai]
