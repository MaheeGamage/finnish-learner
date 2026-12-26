import { LEVELS, type Level, type Post } from '../../content/posts/types.ts';
import type { QuizCard } from '../../vocab-test/types.ts';
import type { FeedPreferences, Frequency } from '../preferences.ts';
import type { Check, FeedCard } from '../types.ts';

/** How often checks and saved words come up. */
export type Rhythm = Pick<FeedPreferences, 'checks' | 'savedWords'>;

/** How many of the first `posts` posts are followed by something at this frequency. */
export const countAt = (every: Frequency, posts: number): number => (every ? Math.floor(posts / every) : 0);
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

/** Lays a batch out as cards: posts, with checks and saved words in the chosen rhythm, and a finish line. */
export function buildCards(
  batch: Post[],
  checkFor: (post: Post) => Check | null,
  reviews: QuizCard[],
  rhythm: Rhythm,
): FeedCard[] {
  const cards: FeedCard[] = [];
  batch.forEach((post, i) => {
    const posts = i + 1;
    cards.push({ kind: 'post', id: post.id, post });
    const check = isTurn(rhythm.checks, posts) ? checkFor(post) : null;
    if (check) cards.push({ kind: 'check', id: `check:${post.id}`, post, check });

    const quizCard = isTurn(rhythm.savedWords, posts) ? reviews[countAt(rhythm.savedWords, posts) - 1] : undefined;
    if (quizCard) cards.push({ kind: 'review', id: `review:${quizCard.item.rowNumber}`, quizCard });
  });
  cards.push({ kind: 'finish', id: 'finish' });
  return cards;
}
