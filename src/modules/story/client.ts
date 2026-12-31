import { getVocabSheetId } from '@/modules/vocab-store';
import type { PartRef, StoryResponse } from './types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

/** The next `count` parts of the learner's story, or null when the sheet can't be read. */
export async function fetchStory(count: number): Promise<StoryResponse | null> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return null;
  try {
    const res = await fetch(`/api/story?count=${count}`, { headers: { [SHEET_ID_HEADER]: sheetId } });
    return res.ok ? ((await res.json()) as StoryResponse) : null;
  } catch {
    return null;
  }
}

/** Marks a part as read. False when it couldn't be saved. */
export async function saveStoryDone({ rowNumber, id }: PartRef): Promise<boolean> {
  try {
    const res = await fetch('/api/story/done', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: getVocabSheetId() ?? '' },
      body: JSON.stringify({ rowNumber, id } satisfies PartRef),
      keepalive: true, // leaving right after tapping Done must not lose it
    });
    return res.ok;
  } catch {
    return false;
  }
}
