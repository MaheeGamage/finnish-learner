'use client';

import { cleanToken } from '../textUtils';
import type { WordLookup } from '../hooks/useWordLookup';
import { meaningOf } from '../lookupWord';
import WordDetails from './WordDetails';

interface TappableTextProps {
    /** Unique on the page: pairs this text with the shared lookup. */
    id: string;
    text: string;
    /** From `useWordLookup`, held by the parent so only one word is open across all its texts. */
    lookup: WordLookup | null;
    onWordTap: (textId: string, tokenIndex: number, word: string) => void;
    className?: string;
}

/**
 * Text whose words explain themselves when tapped, in a panel below the text. Unlike
 * `TranslatableText` it ignores hover, so scrolling a page of these never triggers lookups (or
 * saves words the user didn't ask about), and it works the same with a finger and a mouse.
 */
export default function TappableText({ id, text, lookup, onWordTap, className }: TappableTextProps) {
    const active = lookup?.textId === id ? lookup : null;

    return (
        <div>
            <p className={`whitespace-pre-wrap ${className ?? ''}`} lang="fi">
                {text.split(/(\s+)/g).map((token, i) => {
                    const word = cleanToken(token);
                    if (!word) return <span key={i}>{token}</span>;
                    const open = active?.tokenIndex === i;
                    return (
                        <button
                            key={i}
                            type="button"
                            onClick={() => onWordTap(id, i, word)}
                            aria-expanded={open}
                            className={`inline rounded text-left transition-colors ${
                                open ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-indigo-50'
                            }`}
                        >
                            {token}
                        </button>
                    );
                })}
            </p>

            {active && (
                <div className="mt-3 rounded-lg bg-gray-800 px-3 py-2 text-sm text-white" role="status">
                    {active.status === 'loading' && <span className="text-gray-300">Looking up “{active.word}”…</span>}
                    {active.status === 'ready' && active.translation && (
                        <>
                            <WordDetails
                                word={active.word}
                                translation={active.translation}
                                morphology={active.morphology}
                            />
                            {!meaningOf(active.translation) && (
                                <span className="ml-2 text-gray-300">No translation found.</span>
                            )}
                        </>
                    )}
                    {active.status === 'error' && (
                        <span className="text-gray-300">Couldn’t look up “{active.word}”. Tap it to try again.</span>
                    )}
                </div>
            )}
        </div>
    );
}
