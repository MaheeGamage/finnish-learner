import { Fragment } from 'react';
import type { RichTranslation } from '@/modules/translation';
import type { MorphologyResult } from '@/modules/morphology';

interface WordDetailsProps {
    /** The looked-up word, without surrounding punctuation. */
    word: string;
    translation: RichTranslation;
    morphology: MorphologyResult | null;
}

/**
 * What we know about one word: base form, meaning and how the form is built. Markup only, styled
 * for a dark surface. The caller decides where it goes (the Reader's tooltip, a panel in the feed).
 */
export default function WordDetails({ word, translation, morphology }: WordDetailsProps) {
    // Fallback line for words without a step-by-step derivation (irregular, fixed or spoken forms).
    const showBaseFormLine = !!morphology && !morphology.derivation && (
        !!morphology.formSummary || morphology.baseForm.toLowerCase() !== word.toLowerCase()
    );

    return (
        <>
            {/* Lemma line: word (form) [pos] */}
            <span className="font-medium">
                {translation.lemma && translation.lemma !== translation.word ? (
                    <>
                        {translation.lemma}
                        {translation.grammaticalForm && (
                            <span className="text-gray-400 ml-1">({translation.grammaticalForm})</span>
                        )}
                    </>
                ) : (
                    translation.word
                )}
                {translation.partOfSpeech && (
                    <span className="text-blue-300 ml-1">[{translation.partOfSpeech}]</span>
                )}
            </span>

            {/* Pronunciation */}
            {translation.pronunciation && (
                <span className="text-gray-400 ml-2">📢 {translation.pronunciation}</span>
            )}

            {/* Definition or fallback */}
            {(translation.definitions[0]?.text || translation.fallbackTranslation) && (
                <span className="text-gray-200 ml-2">
                    {translation.definitions[0]?.text || translation.fallbackTranslation}
                </span>
            )}

            {/* Morphology — from Voikko; only when the word is inflected.
                Preferred: step-by-step derivation (base → surface). Falls back to the
                one-line summary when the analyser can't build a confident chain. */}
            {morphology?.derivation ? (
                <span className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5
                    mt-1 pt-1 border-t border-white/10 text-xs leading-snug">
                    {morphology.derivation.steps.map((step, i) => (
                        <Fragment key={i}>
                            <span
                                className={`font-mono ${
                                    step.kind === 'base'
                                        ? 'text-indigo-200'
                                        : step.kind === 'gradation' || step.kind === 'stem'
                                        ? 'text-indigo-300'
                                        : 'text-white font-semibold'
                                }`}
                            >
                                {step.result}
                            </span>
                            <span className="text-gray-400">
                                {step.marker && (
                                    <span
                                        className={`font-mono font-semibold ${
                                            step.kind === 'gradation' || step.kind === 'stem'
                                                ? 'text-amber-400'
                                                : 'text-indigo-300'
                                        }`}
                                    >
                                        {step.marker}{' '}
                                    </span>
                                )}
                                {step.detail}
                            </span>
                        </Fragment>
                    ))}
                </span>
            ) : morphology && showBaseFormLine ? (
                <span className="block text-xs text-indigo-300 mt-0.5 leading-snug">
                    <span className="text-indigo-200 font-medium">{morphology.baseForm}</span>
                    {morphology.suffix && (
                        <span className="text-indigo-400"> {morphology.suffix}</span>
                    )}
                    {morphology.formSummary && (
                        <span className="text-indigo-400"> · {morphology.formSummary}</span>
                    )}
                    {morphology.meaning && (
                        <span className="text-indigo-300"> — {morphology.meaning}</span>
                    )}
                </span>
            ) : null}

            {/* Genuinely ambiguous words: other base forms the reader may have met. */}
            {!!morphology?.alternatives.length && (
                <span className="block text-xs text-gray-400 mt-0.5 leading-snug">
                    also:{' '}
                    {morphology.alternatives
                        .map((a) => (a.wordClass ? `${a.baseForm} (${a.wordClass})` : a.baseForm))
                        .join(', ')}
                </span>
            )}
        </>
    );
}
