// How the reader wants the feed. This module owns the shape, the defaults and the validation; the
// config facade (entry `FEED_PREFERENCES`) owns where it is stored. To add a preference: add it
// here, use it in `useFeed`, and give it a control in `FeedSettingsPanel`.
import { POST_KINDS, type PostKind } from '../content/posts/types.ts';

/** How cards are laid out: one long scroll, or one card at a time. */
export const LAYOUTS = ['scroll', 'steps'] as const;
export type Layout = (typeof LAYOUTS)[number];

/** "After every nth post": 1 = each, 2 = every second, 0 = never. */
export const FREQUENCIES = [1, 2, 0] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const SET_SIZES = [3, 5, 10] as const;
export type SetSize = (typeof SET_SIZES)[number];

export interface FeedPreferences {
  layout: Layout;
  /** Posts in one set, before the finish line. */
  setSize: SetSize;
  /** How often a post is followed by a check. */
  checks: Frequency;
  /** How often a saved word that is due comes up. */
  savedWords: Frequency;
  /** Let results move the level up or down between sets. */
  autoLevel: boolean;
  /** Which kinds of post to show. Never empty. */
  kinds: PostKind[];
}

export const DEFAULT_PREFERENCES: FeedPreferences = {
  layout: 'scroll',
  setSize: 5,
  checks: 1,
  savedWords: 2,
  autoLevel: true,
  kinds: [...POST_KINDS],
};

/**
 * An untrusted stored value → preferences. Each bad or missing field takes its own default, so a
 * preference added later doesn't reset the ones already saved.
 */
export function parsePreferences(raw: unknown): FeedPreferences | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<Record<keyof FeedPreferences, unknown>>;
  const d = DEFAULT_PREFERENCES;
  const { kinds } = data;
  const known = Array.isArray(kinds) ? POST_KINDS.filter((kind) => kinds.includes(kind)) : [];
  return {
    layout: LAYOUTS.find((v) => v === data.layout) ?? d.layout,
    setSize: SET_SIZES.find((v) => v === data.setSize) ?? d.setSize,
    checks: FREQUENCIES.find((v) => v === data.checks) ?? d.checks,
    savedWords: FREQUENCIES.find((v) => v === data.savedWords) ?? d.savedWords,
    autoLevel: typeof data.autoLevel === 'boolean' ? data.autoLevel : d.autoLevel,
    kinds: known.length > 0 ? known : d.kinds,
  };
}
