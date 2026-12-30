/**
 * story — public API
 * The longer story the learner is reading, a part at a time, kept in their own sheet together with
 * how far they got. That makes it the same on every device. Anyone, or any AI, can write the parts:
 * the format is in docs/story-feed.md.
 */

export { fetchStory, saveStoryProgress } from './client';
export { parsePart, isNote, meaningIn } from './parsePart';
export type { Meaning, Section } from './parsePart';
export type { PartRef, Progress, StoryPart, StoryResponse } from './types';
