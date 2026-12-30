/**
 * session-history — public API
 * Tracks a reading session: the words looked up and the session lifecycle. Its Overview is where
 * the user picks which of those words go into their vocabulary sheet.
 */

export { default as SessionSummary } from './components/SessionSummary';
export { default as AddButton } from './components/AddButton';
export { useAddWords } from './hooks/useAddWords';
export { aggregateTranslations, buildExport, SESSION_CONTENT_SNIPPET_LENGTH } from './sessionExport';
export {
    saveSessionTranslations,
    getSessionTranslations,
    clearSessionTranslations,
    saveSessionStart,
    getSessionStart,
    clearSessionStart,
} from './storage';
export type { TranslationEvent, AggregatedTranslation, SessionSummaryExport } from './types';
