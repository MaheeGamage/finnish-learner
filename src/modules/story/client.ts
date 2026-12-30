import { getVocabSheetId } from '@/modules/vocab-store';
import type { PartRef, Progress, StoryProgressRequest, StoryResponse } from './types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';
const MAX_KEEPALIVE_LENGTH = 20_000;

/** The next parts of the learner's story, or null when the sheet can't be read. */
export async function fetchStory(): Promise<StoryResponse | null> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return null;
  try {
    const res = await fetch('/api/story', { headers: { [SHEET_ID_HEADER]: sheetId } });
    return res.ok ? ((await res.json()) as StoryResponse) : null;
  } catch {
    return null;
  }
}

/** Saves how far a part was read. False when it couldn't be saved. */
export async function saveStoryProgress({ rowNumber, text }: PartRef, progress: Progress): Promise<boolean> {
  try {
    const res = await fetch('/api/story/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: getVocabSheetId() ?? '' },
      body: JSON.stringify({ rowNumber, text, progress } satisfies StoryProgressRequest),
      // Leaving right after the last card must not lose it. Browsers refuse this above 64 kB.
      keepalive: text.length < MAX_KEEPALIVE_LENGTH,
    });
    return res.ok;
  } catch {
    return false;
  }
}
