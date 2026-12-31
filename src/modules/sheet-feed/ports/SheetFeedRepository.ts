import type { FeedItem, ProgressRequest } from '../types';

/** The feed the learner (or whoever writes for them) has laid out, and what is done in it. */
export interface SheetFeedRepository {
  /** Every item, in order. Empty when there is no feed. */
  list(): Promise<{ item: FeedItem; done: boolean }[]>;
  /** Saves what was answered, and whether that finishes the item. False when it is no longer there. */
  saveProgress(progress: ProgressRequest): Promise<boolean>;
}
