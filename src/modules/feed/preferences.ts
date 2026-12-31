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

/** The reader's own words practised after each short post. */
export const WORDS_PER_TEXT = [0, 1, 2, 3] as const;
export type WordsPerText = (typeof WORDS_PER_TEXT)[number];

/** How to practise them: the flashcards of the Test page, or questions with a right answer. */
export const PRACTICES = ['cards', 'questions'] as const;
export type Practice = (typeof PRACTICES)[number];

export interface FeedPreferences {
  /** Open with the feed from the reader's sheet, when there is something left in it. */
  story: boolean;
  layout: Layout;
  /** Texts in one set, before the finish line. */
  setSize: SetSize;
  /** How many of the reader's words follow each short post. The sheet's feed has its own order. */
  wordsPerText: WordsPerText;
  practice: Practice;
  /** Which ways of asking about a word to use, when practising with questions. Never empty. */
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
  layout: 'scroll',
  setSize: 5,
  wordsPerText: 1,
  practice: 'cards',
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
    layout: LAYOUTS.find((v) => v === data.layout) ?? d.layout,
    setSize: SET_SIZES.find((v) => v === data.setSize) ?? d.setSize,
    wordsPerText: WORDS_PER_TEXT.find((v) => v === data.wordsPerText) ?? d.wordsPerText,
    practice: PRACTICES.find((v) => v === data.practice) ?? d.practice,
    questionKinds: someOf(QUESTION_KINDS, data.questionKinds),
    postChecks: FREQUENCIES.find((v) => v === data.postChecks) ?? d.postChecks,
    autoLevel: typeof data.autoLevel === 'boolean' ? data.autoLevel : d.autoLevel,
    kinds: someOf(POST_KINDS, data.kinds),
  };
}
