// How the reader wants the feed. This module owns the shape, the defaults and the validation; the
// config facade (entry `FEED_PREFERENCES`) owns where it is stored. To add a preference: add it
// here, use it in `useFeed`, and give it a control in `FeedSettingsPanel`.
import { POST_KINDS, type PostKind } from '../content/posts/types.ts';
import { QUESTION_KINDS, type QuestionKind } from '../vocab-test/questions/types.ts';

/** How cards are laid out: one long scroll, or one card at a time. */
export const LAYOUTS = ['scroll', 'steps'] as const;
export type Layout = (typeof LAYOUTS)[number];

/** "After every nth post": 1 = each, 2 = every second, 0 = never. */
export const FREQUENCIES = [1, 2, 0] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const SET_SIZES = [3, 5, 10] as const;
export type SetSize = (typeof SET_SIZES)[number];

/** Questions about the reader's own words after each post. */
export const WORDS_PER_POST = [0, 1, 2, 3] as const;
export type WordsPerPost = (typeof WORDS_PER_POST)[number];

/** Questions about the reader's own words at the end of a story part. */
export const WORDS_PER_PART = [0, 3, 5, 10] as const;
export type WordsPerPart = (typeof WORDS_PER_PART)[number];

export interface FeedPreferences {
  /** Open with the story from the reader's sheet, when there is a part to read. */
  story: boolean;
  wordsPerPart: WordsPerPart;
  layout: Layout;
  /** Posts in one set, before the finish line. */
  setSize: SetSize;
  /** How many questions about the reader's words follow each post. */
  wordsPerPost: WordsPerPost;
  /** Which ways of asking about a word to use. Never empty. */
  questionKinds: QuestionKind[];
  /** How often a post is also followed by a question about the post itself. */
  postChecks: Frequency;
  /** Let results move the level up or down between sets. */
  autoLevel: boolean;
  /** Which kinds of post to show. Never empty. */
  kinds: PostKind[];
}

export const DEFAULT_PREFERENCES: FeedPreferences = {
  story: true,
  wordsPerPart: 5,
  layout: 'scroll',
  setSize: 5,
  wordsPerPost: 2,
  questionKinds: [...QUESTION_KINDS],
  postChecks: 0,
  autoLevel: true,
  kinds: [...POST_KINDS],
};

/** The known values in a stored list, or all of them when it has none. */
function someOf<T>(known: readonly T[], stored: unknown): T[] {
  const chosen = Array.isArray(stored) ? known.filter((value) => stored.includes(value)) : [];
  return chosen.length > 0 ? chosen : [...known];
}

/**
 * An untrusted stored value → preferences. Each bad or missing field takes its own default, so a
 * preference added later doesn't reset the ones already saved.
 */
export function parsePreferences(raw: unknown): FeedPreferences | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<Record<keyof FeedPreferences, unknown>>;
  const d = DEFAULT_PREFERENCES;
  return {
    story: typeof data.story === 'boolean' ? data.story : d.story,
    wordsPerPart: WORDS_PER_PART.find((v) => v === data.wordsPerPart) ?? d.wordsPerPart,
    layout: LAYOUTS.find((v) => v === data.layout) ?? d.layout,
    setSize: SET_SIZES.find((v) => v === data.setSize) ?? d.setSize,
    wordsPerPost: WORDS_PER_POST.find((v) => v === data.wordsPerPost) ?? d.wordsPerPost,
    questionKinds: someOf(QUESTION_KINDS, data.questionKinds),
    postChecks: FREQUENCIES.find((v) => v === data.postChecks) ?? d.postChecks,
    autoLevel: typeof data.autoLevel === 'boolean' ? data.autoLevel : d.autoLevel,
    kinds: someOf(POST_KINDS, data.kinds),
  };
}
