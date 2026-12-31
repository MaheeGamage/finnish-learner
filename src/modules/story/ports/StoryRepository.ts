import type { PartRef, StoryPart } from '../types';

/** The story the learner is reading, and what they have read. Who writes it is not the app's concern. */
export interface StoryRepository {
  /** Every part, in reading order. Empty when there is no story. */
  list(): Promise<StoryPart[]>;
  /** Marks a part as read. Returns false when it is no longer there. */
  markDone(part: PartRef): Promise<boolean>;
}
