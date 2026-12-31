import type { FeedItem, ItemRef } from '../types';

/** The feed the learner (or whoever writes for them) has laid out, and what is done in it. */
export interface SheetFeedRepository {
  /** Every item, in order. Empty when there is no feed. */
  list(): Promise<{ item: FeedItem; done: boolean }[]>;
  /** Marks an item as done, with what was answered. Returns false when it is no longer there. */
  markDone(item: ItemRef, answer?: string): Promise<boolean>;
}
