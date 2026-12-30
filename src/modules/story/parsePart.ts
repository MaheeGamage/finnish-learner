// How a story part is written. Plain text is enough. Two kinds of line are special:
//
//   ? Kuka tuo teetä? | rouva | herra | kissa      a question about the text above, right answer first
//   = tuo: brings                                  what a word or phrase means in the text above
//
// A paragraph in (brackets) is a note in English, for what would be too hard in Finnish.
import type { PostQuestion } from '../content/posts/types.ts';

export interface Meaning {
  /** A word or phrase, as it stands in the text. */
  phrase: string;
  meaning: string;
}

/** Some text, with the questions asked after it. */
export interface Section {
  text: string;
  meanings: Meaning[];
  questions: PostQuestion[];
}

const ENGLISH = /\b(what|who|where|when|why|which|how|the|is|does|did)\b/i;

function parseQuestion(line: string): PostQuestion | null {
  const [prompt, ...options] = line.split('|').map((part) => part.trim()).filter(Boolean);
  // The options are shown by their text, so two the same would both look right.
  if (!prompt || options.length < 2 || new Set(options).size < options.length) return null;
  return { lang: ENGLISH.test(prompt) ? 'en' : 'fi', prompt, options };
}

function parseMeaning(line: string): Meaning | null {
  const at = line.indexOf(':');
  const phrase = line.slice(0, at).trim();
  const meaning = line.slice(at + 1).trim();
  return at > 0 && phrase && meaning ? { phrase, meaning } : null;
}

/** Reads a part. A badly written question or meaning is left out, and the story still shows. */
export function parsePart(raw: string): Section[] {
  const sections: Section[] = [];
  let lines: string[] = [];
  let current: Section = { text: '', meanings: [], questions: [] };
  const close = () => {
    const text = lines.join('\n').trim();
    if (text || current.questions.length > 0) sections.push({ ...current, text });
    lines = [];
    current = { text: '', meanings: [], questions: [] };
  };

  for (const line of raw.split(/\r?\n/)) {
    const mark = line.trim()[0];
    const rest = line.trim().slice(1);
    if (mark === '?') {
      const question = parseQuestion(rest);
      if (question) current.questions.push(question);
    } else if (mark === '=') {
      const meaning = parseMeaning(rest);
      if (meaning) current.meanings.push(meaning);
    } else {
      if (line.trim() && current.questions.length > 0) close();
      lines.push(line);
    }
  }
  close();
  return sections;
}

/** True for a paragraph that is a note in English. */
export const isNote = (paragraph: string): boolean => /^\(.*\)$/.test(paragraph.trim());

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** What `word` means in this `sentence`, if the writer said so. Prefers the longest phrase. */
export function meaningIn(meanings: Meaning[], word: string, sentence: string): Meaning | null {
  const [target] = wordsOf(word);
  const context = ` ${wordsOf(sentence).join(' ')} `;
  return (
    meanings
      .filter(({ phrase }) => wordsOf(phrase).includes(target) && context.includes(` ${wordsOf(phrase).join(' ')} `))
      .sort((a, b) => b.phrase.length - a.phrase.length)[0] ?? null
  );
}
