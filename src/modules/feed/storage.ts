import { LEVELS, type Level } from '../content/posts/types.ts';
import { LAYOUTS, type Layout } from './types.ts';

const STORAGE_KEY = 'finnish_feed_progress';

/** What the feed remembers on this device. */
export interface FeedProgress {
  level: Level;
  layout: Layout;
  /** Ids of posts already read. */
  done: string[];
}

export const DEFAULT_PROGRESS: FeedProgress = { level: 'A1', layout: 'scroll', done: [] };

/** Stored text → progress. Each bad or missing field falls back to its own default. */
export function parseProgress(raw: string | null): FeedProgress {
  let data: Partial<Record<keyof FeedProgress, unknown>> | null = null;
  try {
    data = JSON.parse(raw ?? 'null');
  } catch {
    // Not JSON: treated as nothing stored.
  }
  return {
    level: LEVELS.find((level) => level === data?.level) ?? DEFAULT_PROGRESS.level,
    layout: LAYOUTS.find((layout) => layout === data?.layout) ?? DEFAULT_PROGRESS.layout,
    done: Array.isArray(data?.done) ? data.done.filter((id): id is string => typeof id === 'string') : [],
  };
}

export function loadProgress(): FeedProgress {
  try {
    return parseProgress(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_PROGRESS; // on the server, or storage is blocked
  }
}

export function saveProgress(progress: FeedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error('Error saving feed progress:', error);
  }
}
