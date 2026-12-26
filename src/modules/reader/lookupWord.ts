import { fetchRichTranslation, type RichTranslation } from '@/modules/translation';
import { saveVocab } from '@/modules/vocab-store';

/** The one-line meaning of a lookup, or null when no source knew the word. */
export const meaningOf = (t: RichTranslation): string | null =>
    t.definitions[0]?.text || t.fallbackTranslation || null;

/**
 * Looks a word up and saves it to the user's vocabulary. The save is fire-and-forget, so it never
 * delays showing the meaning.
 */
export async function lookupWord(
    word: string,
    sourceLang: 'en' | 'fi',
    targetLang: 'en' | 'fi',
): Promise<RichTranslation> {
    const result = await fetchRichTranslation(word, sourceLang);
    const meaning = meaningOf(result);
    if (meaning) void saveVocab(word, meaning, sourceLang, targetLang);
    return result;
}
