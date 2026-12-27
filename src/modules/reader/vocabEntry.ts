import type { RichTranslation } from '@/modules/translation';

/** The one-line meaning of a lookup, or null when no source knew the word. */
export const meaningOf = (t: RichTranslation): string | null =>
    t.definitions[0]?.text || t.fallbackTranslation || null;

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * The meaning to save with a base form. "menimme" is "we went", so its own translation would be
 * wrong next to "mennä" and the base form is looked up separately. That is skipped when the word is
 * its own base form, or the dictionary already answered for the base form.
 */
export async function baseFormMeaning(
    baseForm: string,
    found: RichTranslation,
    lookup: (word: string) => Promise<RichTranslation>,
): Promise<string | null> {
    const alreadyAnswered =
        same(baseForm, found.word) || (found.definitions.length > 0 && !!found.lemma && same(baseForm, found.lemma));
    return meaningOf(alreadyAnswered ? found : await lookup(baseForm));
}
