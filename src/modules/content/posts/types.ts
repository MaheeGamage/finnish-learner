/** Easiest first. The feed moves the reader up and down this list. */
export const LEVELS = ['A1', 'A2', 'B1'] as const;
export type Level = (typeof LEVELS)[number];

/** Where a post comes from: written for the feed, cut from the library, or cut from the news. */
export const POST_KINDS = ['written', 'story', 'news'] as const;
export type PostKind = (typeof POST_KINDS)[number];

export interface PostQuestion {
  lang: 'fi' | 'en';
  prompt: string;
  /** The first option is the right one; whoever shows them must shuffle. */
  options: string[];
}

/** A text short enough to read in one go (at most MAX_POST_WORDS words). */
export interface Post {
  id: string;
  kind: PostKind;
  author: string;
  emoji: string;
  level: Level;
  text: string;
  /** Written for this post. Posts cut from longer texts have none. */
  question?: PostQuestion;
}

export const MAX_POST_WORDS = 50;
