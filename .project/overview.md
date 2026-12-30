<!-- Overview — the entry point. Read this first to orient.
     A DERIVED view of goals/ + tasks/, which are the source of truth. Hand-kept
     for now; a script may generate it later, but it must stay hand-maintainable
     (no tool required). Only "## Project" is authored — everything else mirrors
     the goal/task files and is regenerable; never trust it over those files. -->

## Project

An application that helps you learn a language by reading text — surfacing inline
translation and linguistic context as you read.

## Goals

<!-- Each active or drafting goal as a heading; achieved/superseded goals are
     historical and omitted. Under each goal, its open tasks with status inline
     (`in-review` = waiting on a human). Done tasks are excluded.

     Example:

     ### [[001-knowledge-search]] — active
     - [[survey-existing-tools]] — in-progress
     - [[draft-architecture]] — in-review
     - [[compare-frameworks]] — to-do

     ### [[002-future-goal]] — drafting
-->

<!-- 001-plan-version-2 — achieved 2026-06-12 (omitted per convention) -->

### [002-build-v2-mvp](goals/002-build-v2-mvp.md) — active

- [[task-019_centralized-app-config]] — in-review
- [[task-022_context-aware-base-forms]] — to-do (parked)
- [[task-025_save-base-forms-while-reading]] — in-review

### [003-bite-size-learning](goals/003-bite-size-learning.md) — active

- [[task-023_reusable-reader-and-quiz-parts]] — in-review
- [[task-024_feed-first-version]] — in-review
- [[task-026_word-quizzes-from-sheet]] — in-review
- [[task-027_story-from-the-sheet]] — in-review

## Output locations

<!-- Authored (not derived): a high-level map of where each KIND of output is
     saved for this project — not a list of individual files. The agent reads this
     to know where to save new outputs, and asks the human only when a kind isn't
     covered yet (proposing a sensible default), then records the answer here so it
     never asks again. Paths are relative to the project root (the parent of
     .project/).

     Example:
     - Code → project root
     - System design / diagrams → /docs/diagram
     - Research findings → /docs/research

     Per-file links to what was actually produced live in each task's `Outputs`
     section, not here. -->

- Code → project root
- Docs → /docs
- Decisions → [.project/decisions/](.project/decisions/)

## Notes

- Tooltip word-class badge (`[verb]`/`[noun]`) comes from Wiktionary `partOfSpeech`, which is often null — could fall back to Voikko `wordClass` (already computed). Deferred from [[task-017_morphology-derivation-trace]].
- Need to check whether we can reduce the google oauth scope to single seet rather than having full `spreadsheets` scope.
- UI need to be improved
- There is TODO in here - src/app/api/sheets/verify/route.ts
- Remove AGENTS.md file or point it to readme file in this .project folder
