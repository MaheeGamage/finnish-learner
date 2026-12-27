import { findBaseForm } from '@/modules/morphology';
import { fetchRichTranslation, type RichTranslation } from '@/modules/translation';
import { getSaveBlocker, isKnownSaved, notifySaveFailed, saveVocab, type SaveStatus } from '@/modules/vocab-store';
import { baseFormMeaning } from './vocabEntry';

export interface WordSave {
    /** The word as it stands in the sheet, i.e. its base form when that is known. */
    word: string;
    status: SaveStatus;
}

/** Saves a looked-up word as its base form, with that form's own meaning. Never throws. */
export async function saveWord(
    found: RichTranslation,
    sourceLang: 'en' | 'fi',
    targetLang: 'en' | 'fi',
    sentence?: string,
): Promise<WordSave> {
    // Checked first, so reading without a sheet costs no extra translation requests.
    const blocker = getSaveBlocker();
    if (blocker) return { word: found.word, status: blocker };

    let word: string;
    try {
        word = (await findBaseForm(found.word, sourceLang)) ?? found.lemma ?? found.word;
    } catch {
        // Better no row than an inflected form that would sit next to its base form later.
        notifySaveFailed(found.word);
        return { word: found.word, status: 'failed' };
    }
    if (isKnownSaved(word)) return { word, status: 'exists' };

    const meaning = await baseFormMeaning(word, found, (w) => fetchRichTranslation(w, sourceLang));
    if (!meaning) {
        notifySaveFailed(word);
        return { word, status: 'failed' };
    }
    return { word, status: await saveVocab(word, meaning, sourceLang, targetLang, sentence) };
}
