// Relative .ts paths, not the `@/` barrels: Node's test runner can't resolve the alias, and the
// content barrel pulls in `fs`.
import type { Post, PostQuestion } from '../../content/posts/types.ts';
import type { Check } from '../types.ts';

export const GAP = '_____';
const OPTION_COUNT = 3;
const MIN_WORD_LENGTH = 4;

// Common function words: guessing them tests grammar, not whether the text was understood.
const SKIPPED = new Set(
  ('että mutta koska joka jotka josta sitten myös kanssa kun kuin niin vain vielä sekä tämä nämä siellä ' +
    'täällä minä sinä hänen heidän minun sinun minulla sinulla hänellä heillä heistä jonka joskus aina ' +
    'ovat olla ollut olisi olivat mitä missä milloin entä kuinka').split(' '),
);

// FNV-1a. Seeds every "random" choice, so a post gives the same check on every render and visit.
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const shuffled = (items: string[], seed: string): string[] =>
  [...items].sort((a, b) => hash(seed + a) - hash(seed + b));

const wordsOf = (text: string): string[] => text.match(/\p{L}+/gu) ?? [];

/** Lower-case words worth asking about. Capitalised ones are skipped: names and sentence starts. */
const askable = (text: string): string[] => [
  ...new Set(wordsOf(text).filter((w) => w.length >= MIN_WORD_LENGTH && w === w.toLowerCase() && !SKIPPED.has(w))),
];

function gapCheck(post: Post, pool: Post[]): Check | null {
  const [answer] = shuffled(askable(post.text), post.id);
  if (!answer) return null;

  // Wrong options come from other posts and never appear in this one, so "which word was in the
  // text?" has exactly one right answer. Same ending first: same grammar makes a fairer choice.
  const inPost = new Set(wordsOf(post.text).map((w) => w.toLowerCase()));
  const others = shuffled(
    [...new Set(pool.filter((p) => p.id !== post.id).flatMap((p) => askable(p.text)))].filter((w) => !inPost.has(w)),
    post.id,
  );
  const sameEnding = others.filter((w) => w.slice(-2) === answer.slice(-2));
  const wrong = [...new Set([...sameEnding, ...others])].slice(0, OPTION_COUNT - 1);
  if (wrong.length < OPTION_COUNT - 1) return null;

  const word = new RegExp(`(?<!\\p{L})${answer}(?!\\p{L})`, 'u');
  const sentence = post.text.split(/(?<=[.!?][”"]?)\s+|\n/).find((s) => word.test(s)) ?? post.text;
  return {
    prompt: 'Which word was in the text?',
    promptLang: 'en',
    sentence: sentence.replace(word, GAP),
    options: shuffled([answer, ...wrong], post.id),
    answer,
  };
}

/** A written question, with its options in an order that is the same on every render and visit. */
export const checkFrom = ({ prompt, lang, options }: PostQuestion, seed: string): Check => ({
  prompt,
  promptLang: lang,
  options: shuffled(options, seed),
  answer: options[0],
});

/** The post's own question if it has one, otherwise a fill-the-gap check. Null if neither works. */
export const buildCheck = (post: Post, pool: Post[]): Check | null =>
  post.question ? checkFrom(post.question, post.id) : gapCheck(post, pool);
