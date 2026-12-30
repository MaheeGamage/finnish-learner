import type { PartRef, Progress, StoryPart } from '../types';

/** The story the learner is reading, and how far they got. Who writes it is not the app's concern. */
export interface StoryRepository {
  /** Every part, in reading order. Empty when there is no story. */
  list(): Promise<StoryPart[]>;
  /** Saves how far a part was read. Returns false when the part is no longer there. */
  saveProgress(part: PartRef, progress: Progress): Promise<boolean>;
}
