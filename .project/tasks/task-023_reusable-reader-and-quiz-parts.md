---
status: in-review
owner: ai
goal: "[[003-bite-size-learning]]"
---

## Description
- **Problem:** the word explanation and the quiz card were locked inside the Reader and Test pages, so no other screen could show them.
- **Approach:** move them into their own components, with nothing visible changing.
- [x] Word explanation → `WordDetails`; "look up and save" → `lookupWord`
- [x] Quiz card and grade buttons → `QuizCardView`
- [x] Selection popup only reacts to its own text
- [x] Fix problems found on the way (see Log)

## Done when
Read and Test behave exactly as before, and other modules can use the parts.

## Log
- 2026-12-26: Code check [ai]. The module split is sound: clear folders, public APIs, swappable
  sources and quiz rules, strict types. Weak spots, not fixed here:
  - `src/app/page.tsx` holds all reading state (391 lines, 12 `useState`); move into a reader hook.
  - API routes and pages import module internals instead of the public API (12 places).
  - `AGENTS.md` still describes version 1 (no database, no sign-in, old folders).
  - Read saves words in the form they appear (`puistossa`), not the base form (`puisto`).
- 2026-12-26: Fixed on the way [ai].
  - `/api/content?id=` could read `.md` files outside the content folder, and could make the server
    fetch any address, not only yle.fi.
  - Yle news in Read ended with hundreds of words of page styling code.
  - With several texts on a page, one selection was translated and saved once per text.
  - Four config tests failed because `server-only` was not installed.
- 2026-12-26: Verified [ai] by recording the page markup and API calls of Read, Test and Settings
  before and after: identical, apart from the value of one internal attribute.
