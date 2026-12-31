# Finnish Learner

A personal Finnish learning app — read Finnish text with interactive word-by-word and phrase translations, without leaving the page.

---

## Features

- **Feed**: the first page. What you or an AI laid out in your Google Sheet, on any device: short texts, questions and flashcards with your own words. Without it, short posts at your level. What you look up and answer can be logged in the sheet too. See [docs/sheet-feed.md](docs/sheet-feed.md)
- **Reader** (`/read`): translate any text while you read it:
  - **Hover translation** — hover over any word to see its translation in a tooltip
  - **Selection translation** — select a word, phrase, or sentence to get a subtitle-style popup at the bottom of the screen
  - **Content library** — pick from a curated set of Finnish reading texts (beginner → advanced)
  - **Paste your own text** — or type anything directly into the input area
  - **Open text from a link** — `/#text=...` opens the reader with that text, no pasting
  - **Four translation modes** — Hover & Selection / Hover Only / Selection Only / Off
  - **Session persistence** — the app restores your text and mode on refresh

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install & Run

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

- `NEXT_PUBLIC_VOCAB_SAVING_ENABLED` (default: `true`) — build-time flag, both client and server; set `false`/`0`/`no`/`off` to read without writing new vocabulary rows (requires rebuilding when changed).

### Build for Production

```bash
npm run build
npm start
```

Other users get the `stable` branch, not `main`. See [docs/releasing.md](docs/releasing.md).

---

## How to Use the Reader

Open **Read** in the top bar.

1. **Input mode** — paste Finnish text into the textarea, or click **"Select Content"** to browse the library
2. Click **"Start Learning"** to enter learning mode
3. Hover over individual words or select a phrase to see translations
4. Use the **translation mode selector** to control how translations are triggered
5. Click **"Clear Text"** to return to input mode

---

## Opening Text from a Link

Put the text after `/#text=` in the address and the app opens it straight in the reader. There are two ways to write it:

**Option 1: plain Finnish letters.** Shorter, and easy to write by hand or with an AI.

```
https://<your-app>/#text=Hyvää+päivää!%0A%0AMinä+olen+Mikko.
```

Only these need replacing:

| In the text | In the link |
|---|---|
| space | `+` |
| line break | `%0A` |
| `&` | `%26` |
| `+` | `%2B` |
| `%` | `%25` |

**Option 2: fully encoded.** Longer, but safer to share: some chat apps cut a link off at `ä` or `ö`. In JavaScript, use `encodeURIComponent(text)`.

```
https://<your-app>/#text=Hyv%C3%A4%C3%A4%20p%C3%A4iv%C3%A4%C3%A4!%0A%0AMin%C3%A4%20olen%20Mikko.
```

### Getting a link from an AI

> Write a short Finnish story. Then give me a Markdown link to `https://<your-app>/#text=` followed by the story. Keep the Finnish letters as they are, but write each space as `+`, line break as `%0A`, `&` as `%26`, `+` as `%2B` and `%` as `%25`.

For option 2, end the prompt with "URL-encode the story with `encodeURIComponent`" instead.

### Good to know

- The text from the link replaces the one you were reading. The address is then cleaned, so a refresh keeps your place.
- `/?text=...` works too, but only for short texts: it is sent to the server, which limits its length and may log it.

---

## Adding Content

Content files live in `public/content/finnish/`. Create a new `.md` file with YAML frontmatter:

```markdown
---
title: Story Title
description: One line description
difficulty: beginner | intermediate | advanced
tags: [tag1, tag2]
---

Finnish text here...
```

The filename (without `.md`) becomes the content ID. No code changes needed — the app auto-discovers all files in the directory.

Feed posts live in `public/content/finnish-feed/`, at most 50 words each. The first option is the right answer; the app shuffles them. Write the question in English for A1 and in Finnish above that. `npm test` checks the files. These questions show only if turned on in Settings.

```markdown
---
author: Liisa
emoji: "☕"
level: A1 | A2 | B1
question: What is the cat doing?
options: [Sleeping, Eating, Looking outside]
---

Kissa nukkuu tuolilla.
```

---

## Project Structure

```
src/
  app/              - Next.js App Router (page, layout, API routes)
  components/       - React UI components
  config/           - App constants and configuration
  utils/            - Translation, storage, and content utilities
public/
  content/finnish/  - Finnish reading content (.md files)
```

---

## Third-party Libraries

### `@yongsk0066/voikko`

Finnish morphological analysis (base form + grammatical features shown in the hover tooltip) is powered by [`@yongsk0066/voikko`](https://github.com/yongsk0066/corevoikko) — a Rust rewrite of the authoritative [Voikko](https://voikko.puimula.org/) Finnish NLP library, compiled to WebAssembly. It runs entirely client-side with no server or native binary required, making it compatible with Vercel.

**License:** [MPL 1.1 / GPL 2+ / LGPL 2.1+](https://github.com/yongsk0066/corevoikko/blob/master/LICENSE) — the same tri-license as the upstream Voikko project.

### Turku Dependency Treebank (word-frequency data)

`src/modules/morphology/adapters/lexicon.data.ts` holds word lists derived from [UD_Finnish-TDT](https://github.com/UniversalDependencies/UD_Finnish-TDT) (© University of Turku BioNLP group and contributors), used to choose the most likely base form when a word is ambiguous. Regenerate it with `scripts/build-morphology-lexicon.ts`.

**License:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the derived file is under the same license.

---

> For agent/AI contributor documentation see [agent.md](agent.md) and [.agent/](.agent/).
