import { fetchRichTranslation, type RichTranslation } from '@/modules/translation';

/** The one-line meaning of a lookup, or null when no source knew the word. */
export const meaningOf = (t: RichTranslation): string | null =>
    t.definitions[0]?.text || t.fallbackTranslation || null;

/**
 * Looks a word up. This never saves it: the reader picks the words worth keeping in the Overview
 * (decision 006). Meanings are always English for now, so `_targetLang` has no effect yet.
 */
export const lookupWord = (
    word: string,
    sourceLang: 'en' | 'fi',
    _targetLang: 'en' | 'fi',
): Promise<RichTranslation> => fetchRichTranslation(word, sourceLang);
