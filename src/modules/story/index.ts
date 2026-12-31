/**
 * story — public API
 * The longer story the learner is reading, one short text at a time, kept in their own sheet together
 * with what they have read. That makes it the same on every device. Anyone, or any AI, can write the
 * texts: the format is in docs/story-feed.md.
 */

export { fetchStory, saveStoryDone } from './client';
export { parseText, isNote, meaningIn } from './parseText';
export type { Meaning } from './parseText';
export type { StoryPart, StoryResponse } from './types';
