/**
 * vocab-store — public API
 * Persists the words the user is learning.
 * saveVocab: client-side entry point → POSTs to /api/vocab → GoogleSheetsVocabRepository
 * recordLookup / getLookups / clearLookups: legacy localStorage helpers (kept for compatibility)
 */

export { saveVocab, getSaveBlocker, isKnownSaved, notifySaveFailed } from './saveVocab';
export type { SaveStatus } from './saveVocab';
export {
  getVocabSheetId,
  saveVocabSheetId,
  clearVocabSheetId,
  parseSpreadsheetId,
} from './sheetSettings';
export { requestSheetValidation } from './validateSheet';
export type { SheetValidationResult } from './validateSheet';
export { default as VocabSheetPill } from './components/VocabSheetPill';
export { recordLookup, getLookups, clearLookups } from './vocabStorage';
export type { VocabLookup } from './vocabStorage';
export type { VocabRepository, RecordResult } from './ports/VocabRepository';
