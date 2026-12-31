import { LEVELS, type Level, type Post } from '../../content/posts/types.ts';
import type { FeedPreferences, Frequency } from '../preferences.ts';
import type { Check, FeedCard, TextCard, WordQuiz } from '../types.ts';

/** What follows a text, and how often. */
export type Rhythm = Pick<FeedPreferences, 'postChecks' | 'wordsPerText'>;

const isTurn = (every: Frequency, posts: number): boolean => every !== 0 && posts % every === 0;

/** One level easier (-1) or harder (+1); null when there is no such level. */
export const shiftLevel = (level: Level, by: -1 | 1): Level | null => LEVELS[LEVELS.indexOf(level) + by] ?? null;

/** The next unread posts at `level`; when those run out, from the closest levels (harder first). */
export function pickPosts(posts: Post[], level: Level, skip: ReadonlySet<string>, count: number): Post[] {
  const at = LEVELS.indexOf(level);
  const distance = (post: Post) => {
    const d = LEVELS.indexOf(post.level) - at;
    return d < 0 ? -d + 0.5 : d;
  };
  // sort() is stable, so posts of one level keep the order they were given in.
  return posts
    .filter((post) => !skip.has(post.id))
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, count);
}

/** Swaps the posts after `afterId` for ones at the new level. Answered posts stay where they are. */
export function repickAfter(
  batch: Post[],
  afterId: string,
  posts: Post[],
  level: Level,
  done: ReadonlySet<string>,
): Post[] {
  const from = batch.findIndex((post) => post.id === afterId);
  const kept = batch.filter((post, i) => i <= from || done.has(post.id));
  const skip = new Set([...done, ...kept.map((post) => post.id)]);
  return [...kept, ...pickPosts(posts, level, skip, batch.length - kept.length)];
}

/** The reader's words that follow the `index`th text. */
function wordCards(quiz: WordQuiz, index: number, perText: number): FeedCard[] {
  if (quiz.status === 'none') return index === 0 ? [{ kind: 'notice', id: 'notice', reason: quiz.reason }] : [];
  if (quiz.status === 'off') return [];
  return Array.from({ length: perText }, (_, i) => index * perText + i).flatMap((slot): FeedCard[] => {
    const id = `word:${slot}`;
    // While loading, every slot is held open, so the cards below don't move when the words arrive.
    if (quiz.status === 'loading') return [{ kind: 'loading', id }];
    const exercise = quiz.exercises[slot];
    return exercise ? [{ id, ...exercise }] : [];
  });
}

/** Lays a set out as cards: texts, each with its questions in the chosen rhythm, and a finish line. */
export function buildCards(
  texts: TextCard[],
  checkFor: (post: Post) => Check | null,
  quiz: WordQuiz,
  rhythm: Rhythm,
): FeedCard[] {
  const cards = texts.flatMap((text, i): FeedCard[] => {
    const check = text.kind === 'post' && isTurn(rhythm.postChecks, i + 1) ? checkFor(text.post) : null;
    return [
      text,
      ...(check && text.kind === 'post'
        ? [{ kind: 'check' as const, id: `check:${text.id}`, about: text.post.author, check }]
        : []),
      ...wordCards(quiz, i, rhythm.wordsPerText),
    ];
  });
  return [...cards, { kind: 'finish', id: 'finish' }];
}
