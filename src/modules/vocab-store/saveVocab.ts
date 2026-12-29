import { getVocabSheetId } from './sheetSettings';
import { getClientConfig } from '@/config/config.client';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

/** What became of a save. All but the first two mean the word is not in the sheet. */
export type SaveStatus = 'saved' | 'exists' | 'disabled' | 'no-sheet' | 'signed-out' | 'failed';

/** Why the sheet can't be used right now, or null when it can. */
function getBlocker(): 'disabled' | 'no-sheet' | null {
  // Safe as a sync read: `ConfigGate` resolves the kill-switch before any reader UI can call this.
  if (!getClientConfig().VOCAB_SAVING_ENABLED) return 'disabled';
  return getVocabSheetId() ? null : 'no-sheet';
}

// Saves run one at a time: the server reads the sheet to find the next free row, so two at once
// could pick the same row, or add the same word twice.
let queue: Promise<unknown> = Promise.resolve();

/** Adds a word to the user's sheet. Never throws: the caller shows the returned status. */
export function saveVocab(
  word: string,
  translation: string,
  sourceLang: string,
  targetLang: string,
  example?: string,
): Promise<SaveStatus> {
  const result = queue.then(() => post({ word, translation, sourceLang, targetLang, example }));
  queue = result;
  return result;
}

async function post(body: Record<string, string | undefined>): Promise<SaveStatus> {
  const blocker = getBlocker();
  if (blocker) return blocker;
  try {
    const res = await fetch('/api/vocab', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [SHEET_ID_HEADER]: getVocabSheetId() ?? '' },
      body: JSON.stringify(body),
    });
    if (res.status === 401) return 'signed-out';
    if (!res.ok) return 'failed';
    const data = (await res.json()) as { status?: SaveStatus };
    return data.status ?? 'failed';
  } catch {
    return 'failed';
  }
}

/** Lowercase words already in the user's sheet. Empty when the sheet can't be read. */
export async function fetchSavedWords(): Promise<Set<string>> {
  if (getBlocker()) return new Set();
  try {
    const res = await fetch('/api/vocab', { headers: { [SHEET_ID_HEADER]: getVocabSheetId() ?? '' } });
    if (!res.ok) return new Set();
    const { items } = (await res.json()) as { items: { word: string }[] };
    return new Set(items.map(({ word }) => word.trim().toLowerCase()));
  } catch {
    return new Set();
  }
}
