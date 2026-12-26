import { LEVELS, type Level, type Post } from '../../content/posts/types.ts';
import type { QuizCard } from '../../vocab-test/types.ts';
import type { Check, FeedCard } from '../types.ts';

/** Posts per batch. Small on purpose: a batch should feel finishable in a few minutes. */
export const BATCH_SIZE = 5;
/** One saved word to review after every this many posts. */
export const POSTS_PER_REVIEW = 2;
export const REVIEWS_PER_BATCH = Math.floor(BATCH_SIZE / POSTS_PER_REVIEW);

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

/** Lays a batch out as cards: each post, its check, a word review now and then, and a finish line. */
export function buildCards(
  batch: Post[],
  checkFor: (post: Post) => Check | null,
  reviews: QuizCard[],
): FeedCard[] {
  const cards: FeedCard[] = [];
  batch.forEach((post, i) => {
    cards.push({ kind: 'post', id: post.id, post });
    const check = checkFor(post);
    if (check) cards.push({ kind: 'check', id: `check:${post.id}`, post, check });

    const quizCard = (i + 1) % POSTS_PER_REVIEW === 0 ? reviews[(i + 1) / POSTS_PER_REVIEW - 1] : undefined;
    if (quizCard) cards.push({ kind: 'review', id: `review:${quizCard.item.rowNumber}`, quizCard });
  });
  cards.push({ kind: 'finish', id: 'finish' });
  return cards;
}
