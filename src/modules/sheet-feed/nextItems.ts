import type { FeedItem } from './types';

/** Items in one set at most, however few texts are among them. */
const MAX_ITEMS = 30;

/**
 * The items to show next, from those not done yet: up to `count` texts, with whatever stands between
 * them and after the last one. So a question is never cut off from the text before it.
 */
export function nextItems(undone: FeedItem[], count: number): FeedItem[] {
  let texts = 0;
  const end = undone.findIndex((item) => item.kind === 'text' && ++texts > count);
  return undone.slice(0, end < 0 ? undefined : end).slice(0, MAX_ITEMS);
}
