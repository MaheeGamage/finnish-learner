import { fetchRichTranslation, type RichTranslation } from '@/modules/translation';
import { saveWord, type WordSave } from './saveWord';
import { meaningOf } from './vocabEntry';

export { meaningOf };

interface LookupOptions {
    /** Sentence the word was met in, saved as its example. */
    sentence?: string;
    /** Told what became of the save, once known. */
    onSaved?: (save: WordSave) => void;
}

/**
 * Looks a word up and saves its base form to the user's vocabulary. The save runs in the
 * background, so it never delays showing the meaning.
 */
export async function lookupWord(
    word: string,
    sourceLang: 'en' | 'fi',
    targetLang: 'en' | 'fi',
    { sentence, onSaved }: LookupOptions = {},
): Promise<RichTranslation> {
    const result = await fetchRichTranslation(word, sourceLang);
    if (meaningOf(result)) void saveWord(result, sourceLang, targetLang, sentence).then(onSaved);
    return result;
}
