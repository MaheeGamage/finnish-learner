'use client';

import { useCallback, useRef, useState } from 'react';
import { useMorphology, type MorphologyResult } from '@/modules/morphology';
import type { RichTranslation } from '@/modules/translation';
import { lookupWord, meaningOf } from '../lookupWord';

/** A meaning that came with the text, written for how the word is used there. */
export interface KnownMeaning {
    /** The word, or the phrase it is part of. */
    phrase: string;
    meaning: string;
}

export interface WordTap {
    /** Which text the word is in, so several texts can share one lookup. */
    textId: string;
    tokenIndex: number;
    word: string;
    /** The sentence around it. */
    sentence: string;
    /** Shown as it is, instead of looking the word up. */
    known?: KnownMeaning;
}

export interface WordLookup extends WordTap {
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
    onFound?: (found: { word: string; meaning: string; sentence: string; textId: string }) => void,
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
        async (tap: WordTap) => {
            const { textId, tokenIndex, word, sentence, known } = tap;
            if (lookup?.textId === textId && lookup.tokenIndex === tokenIndex) return close();

            const request = ++latest.current;
            const base = { ...tap, translation: null, morphology: null };
            if (known) {
                setLookup({ ...base, status: 'ready' });
                onFound?.({ word, meaning: known.meaning, sentence, textId });
                return;
            }
            setLookup({ ...base, status: 'loading' });
            try {
                const translation = await lookupWord(word, sourceLang, targetLang);
                if (request !== latest.current) return;
                setLookup({ ...base, translation, morphology: analyse(word), status: 'ready' });
                const meaning = meaningOf(translation);
                if (meaning) onFound?.({ word, meaning, sentence, textId });
            } catch {
                if (request === latest.current) setLookup({ ...base, status: 'error' });
            }
        },
        [lookup, close, analyse, sourceLang, targetLang, onFound],
    );

    return { lookup, toggle, close };
}
