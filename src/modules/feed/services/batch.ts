import { LEVELS, type Level, type Post } from '../../content/posts/types.ts';
import type { FeedPreferences, Frequency } from '../preferences.ts';
import type { AnkiItem, FeedItem, ItemRef } from '../../sheet-feed/types.ts';
import type { NamedCard, QuizCard } from '../../vocab-test/types.ts';
import type { Check, Exercise, FeedCard, WordQuiz } from '../types.ts';
import { checkFrom } from './checks.ts';

/** What follows a short post, and how often. */
export interface Rhythm extends Pick<FeedPreferences, 'postChecks'> {
  wordsPerPost: number;
}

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

/**
 * The card in the `place`th place for words, from 0. `build` makes it once the words are there. Null
 * when there's nothing to show.
 */
function wordCard(
  quiz: WordQuiz,
  place: number,
  id: string,
  build: (words: WordQuiz & { status: 'ready' }) => FeedCard | null,
): FeedCard | null {
  switch (quiz.status) {
    case 'off':
      return null;
    // While loading, every place is held open, so the cards below don't move when the words arrive.
    case 'loading':
      return { kind: 'loading', id };
    // Said once, not in every place.
    case 'none':
      return place === 0 ? { kind: 'notice', id: 'notice', reason: quiz.reason } : null;
    case 'ready':
      return build(quiz);
  }
}

/** The card for one word that is due, as a flashcard or a question. */
function exerciseCard(id: string, exercise: Exercise | undefined): FeedCard | null {
  if (!exercise) return null;
  return exercise.kind === 'question'
    ? { id, ...exercise }
    : { kind: 'flashcards', id, quizCards: [exercise.quizCard], missing: [] };
}

/** The flashcards of one row: the words it names, or its share of `due`. Null when there are none. */
function flashcards(item: AnkiItem, due: QuizCard[], named: NamedCard[]): FeedCard | null {
  const asked = item.words.map((word) => ({ word, card: named.find((entry) => entry.word === word)?.card }));
  const quizCards = [...asked.flatMap(({ card }) => card ?? []), ...due];
  const missing = asked.filter(({ card }) => !card).map(({ word }) => word);
  return quizCards.length + missing.length > 0 ? { kind: 'flashcards', id: cardIdOf(item), quizCards, missing } : null;
}

const FINISH: FeedCard = { kind: 'finish', id: 'finish' };

/** Lays out short posts: each with its questions in the chosen rhythm, and a finish line. */
export function buildCards(
  posts: Post[],
  checkFor: (post: Post) => Check | null,
  quiz: WordQuiz,
  { postChecks, wordsPerPost }: Rhythm,
): FeedCard[] {
  const cards = posts.flatMap((post, i): (FeedCard | null)[] => {
    const check = isTurn(postChecks, i + 1) ? checkFor(post) : null;
    const slots = Array.from({ length: wordsPerPost }, (_, n) => i * wordsPerPost + n);
    return [
      { kind: 'post', id: post.id, post },
      check && { kind: 'check', id: `check:${post.id}`, source: post.id, about: post.author, check },
      ...slots.map((slot) => wordCard(quiz, slot, `word:${slot}`, ({ exercises }) => exerciseCard(`word:${slot}`, exercises[slot]))),
    ];
  });
  return [...cards.filter((card) => card !== null), FINISH];
}

/** The id of the card that shows a row of the sheet's feed. */
export const cardIdOf = ({ rowNumber }: ItemRef): string => `row:${rowNumber}`;

/** The id, in the sheet or of the post, of what a word was tapped in. `textId` starts with the id of its card. */
export function sourceOf(textId: string, cards: FeedCard[]): string {
  const card = cards.find(({ id }) => textId === id || textId.startsWith(`${id}:`));
  switch (card?.kind) {
    case 'post':
      return card.id;
    case 'text':
      return card.item.id;
    case 'check':
      return card.source;
    default:
      return '';
  }
}

/** Lays out the sheet's feed exactly in its own order, and a finish line. */
export function buildSheetCards(items: FeedItem[], quiz: WordQuiz): FeedCard[] {
  let place = 0;
  let dueBefore = 0;
  const cards = items.map((item): FeedCard | null => {
    const id = cardIdOf(item);
    switch (item.kind) {
      case 'text':
        return { kind: 'text', id, item };
      case 'quiz':
        return { kind: 'check', id, source: item.id, check: checkFrom(item, item.id) };
      case 'anki': {
        const from = dueBefore;
        dueBefore += item.due;
        return wordCard(quiz, place++, id, ({ exercises, named }) => {
          const due = exercises.slice(from, dueBefore).flatMap((e) => (e.kind === 'flashcard' ? [e.quizCard] : []));
          return flashcards(item, due, named);
        });
      }
    }
  });
  return [...cards.filter((card) => card !== null), FINISH];
}
