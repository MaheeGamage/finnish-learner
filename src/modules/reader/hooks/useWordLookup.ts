'use client';

import { useCallback, useRef, useState } from 'react';
import { useMorphology, type MorphologyResult } from '@/modules/morphology';
import type { RichTranslation } from '@/modules/translation';
import { lookupWord, meaningOf } from '../lookupWord';

export interface WordLookup {
    /** Which text the word is in, so several texts can share one lookup. */
    textId: string;
    tokenIndex: number;
    word: string;
    /** Null while loading, and when the lookup failed. */
    translation: RichTranslation | null;
    morphology: MorphologyResult | null;
    status: 'loading' | 'ready' | 'error';
}

/**
 * One open word at a time, shared by any number of texts on the page. Tapping the open word again
 * closes it.
 */
export function useWordLookup(
    sourceLang: 'en' | 'fi',
    targetLang: 'en' | 'fi',
    /** Called with each word that was found, e.g. to list them later. */
    onFound?: (word: string, meaning: string) => void,
) {
    const [lookup, setLookup] = useState<WordLookup | null>(null);
    const analyse = useMorphology(sourceLang);
    // Only the latest tap may write its result, so a slow answer can't replace a newer word.
    const latest = useRef(0);

    const close = useCallback(() => {
        latest.current += 1;
        setLookup(null);
    }, []);

    const toggle = useCallback(
        async (textId: string, tokenIndex: number, word: string) => {
            if (lookup?.textId === textId && lookup.tokenIndex === tokenIndex) return close();

            const request = ++latest.current;
            const base = { textId, tokenIndex, word, translation: null, morphology: null };
            setLookup({ ...base, status: 'loading' });
            try {
                const translation = await lookupWord(word, sourceLang, targetLang);
                if (request !== latest.current) return;
                setLookup({ ...base, translation, morphology: analyse(word), status: 'ready' });
                const meaning = meaningOf(translation);
                if (meaning) onFound?.(word, meaning);
            } catch {
                if (request === latest.current) setLookup({ ...base, status: 'error' });
            }
        },
        [lookup, close, analyse, sourceLang, targetLang, onFound],
    );

    return { lookup, toggle, close };
}
