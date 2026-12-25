import { useState, useEffect, useRef, useCallback, Fragment } from 'react';
import { fetchRichTranslation, RichTranslation } from '@/modules/translation';
import { hasTextSelection } from '../textUtils';
import { saveVocab } from '@/modules/vocab-store';
import { TRANSLATION_DELAY_MS, TEXT_COLORS, BACKGROUND_COLORS, TRANSLATION_MODES, TranslationMode } from '../config/readerConfig';
import { TRANSLATION_CONFIG } from '../config/selectionConfig';
import type { MorphologyResult } from '@/modules/morphology';

interface TranslatableWordProps {
    word: string;
    tokenIndex: number;
    sourceLang: 'en' | 'fi';
    targetLang: 'en' | 'fi';
    onHover: () => void;
    onTranslated: (tokenIndex: number) => void;
    onWordTranslated?: (word: string, translation: string, type: 'hover') => void;
    isActive: boolean;
    isLastTranslated: boolean;
    translationMode: TranslationMode;
    /** Morphology analyser — absent when sourceLang has no adapter yet. */
    analyse?: (word: string) => MorphologyResult | null;
}

export default function TranslatableWord({
    word,
    tokenIndex,
    sourceLang,
    targetLang,
    onHover,
    onTranslated,
    onWordTranslated,
    isActive,
    isLastTranslated,
    translationMode,
    analyse,
}: TranslatableWordProps) {
    // Strip leading/trailing punctuation for translation and morphology lookups.
    // The raw `word` (with punctuation) is still rendered in the reading text.
    const cleanWord = word.replace(/^[^a-zA-ZäöåÄÖÅ]+|[^a-zA-ZäöåÄÖÅ]+$/g, '') || word;

    const [translation, setTranslation] = useState<RichTranslation | null>(null);
    const [morphology, setMorphology] = useState<MorphologyResult | null>(null);
    const [isHighlighted, setIsHighlighted] = useState(false);
    const [tooltipPosition, setTooltipPosition] = useState<'top' | 'bottom'>('top');
    const [tooltipCoords, setTooltipCoords] = useState({ top: 0, left: 0 });
    const [isTooltipReady, setIsTooltipReady] = useState(false);
    const wordRef = useRef<HTMLSpanElement>(null);
    const tooltipRef = useRef<HTMLSpanElement>(null);
    const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const touchStartTimeRef = useRef<number | null>(null);
    const touchMovedRef = useRef(false);
    const LONG_PRESS_THRESHOLD_MS = 350;

    /**
     * Build the tooltip content for position calculation
     */
    const getTooltipContent = useCallback((trans: RichTranslation | null): string => {
        if (!trans) return '';
        
        const parts: string[] = [];
        
        // Lemma with grammatical form if available
        if (trans.lemma && trans.lemma !== trans.word) {
            parts.push(trans.lemma);
            if (trans.grammaticalForm) {
                parts.push(`(${trans.grammaticalForm})`);
            }
        } else {
            parts.push(trans.word);
        }
        
        // Part of speech badge
        if (trans.partOfSpeech) {
            parts.push(`[${trans.partOfSpeech}]`);
        }
        
        // Pronunciation
        if (trans.pronunciation) {
            parts.push(`📢 ${trans.pronunciation}`);
        }
        
        // Definition or fallback
        const definition = trans.definitions[0]?.text || trans.fallbackTranslation;
        if (definition) {
            parts.push(definition);
        }
        
        return parts.join(' ');
    }, []);

    const updateTooltipPosition = useCallback(() => {
        if (!wordRef.current || !isHighlighted) return;

        try {
            const wordRect = wordRef.current.getBoundingClientRect();
            const viewportHeight = window.innerHeight;
            const viewportWidth = window.innerWidth;

            if (wordRect.width === 0) return;

            const minMargin = 8;

            // Measure the tooltip's real rendered size (it's already in the DOM, just invisible).
            // offsetWidth/Height ignore the scale() transform, so we get the true footprint. Fall
            // back to a rough estimate only before the element first mounts.
            let tooltipWidth: number;
            let tooltipHeight: number;
            if (tooltipRef.current) {
                tooltipWidth = tooltipRef.current.offsetWidth;
                tooltipHeight = tooltipRef.current.offsetHeight;
            } else {
                const fontSize = 14; // text-sm in pixels
                const horizontalPadding = 16; // px-2 in pixels
                const tooltipContent = getTooltipContent(translation);
                tooltipWidth = Math.min(
                    tooltipContent.length * (fontSize * 0.5) + horizontalPadding,
                    viewportWidth - minMargin * 2
                );
                tooltipHeight = fontSize * 1.5 + 8; // Line height + vertical padding
            }

            const spaceAbove = wordRect.top - minMargin;
            const spaceBelow = viewportHeight - wordRect.bottom - minMargin;

            const position = spaceAbove > spaceBelow ? 'top' : 'bottom';
            setTooltipPosition(position);

            // Centre on the word, then clamp so neither edge leaves the viewport. The max-width on
            // the tooltip guarantees tooltipWidth <= viewport - 2*margin, so maxLeft >= minMargin.
            let left = Math.round(wordRect.left + (wordRect.width / 2) - (tooltipWidth / 2));
            const maxLeft = viewportWidth - tooltipWidth - minMargin;
            left = Math.max(minMargin, Math.min(left, maxLeft));

            const verticalOffset = 6;
            const top = Math.round(position === 'top'
                ? wordRect.top - tooltipHeight - verticalOffset
                : wordRect.bottom + verticalOffset);

            // Only update if position has changed significantly
            setTooltipCoords(prev => {
                const hasChanged = 
                    Math.abs(prev.top - top) > 1 || 
                    Math.abs(prev.left - left) > 1;
                return hasChanged ? { top, left } : prev;
            });

            if (!isTooltipReady) {
                requestAnimationFrame(() => setIsTooltipReady(true));
            }
        } catch (error) {
            console.error('Error updating tooltip position:', error);
        }
    }, [isHighlighted, translation, isTooltipReady, getTooltipContent]);

    const handleTranslation = async (text: string) => {
        try {
            setIsTooltipReady(false);
            const result = await fetchRichTranslation(text, sourceLang);
            if (!result) return;

            setTranslation(result);
            setMorphology(analyse?.(text) ?? null);
            // Save to vocabulary (fire-and-forget — does not block reading)
            const displayText = result.definitions[0]?.text || result.fallbackTranslation;
            if (displayText) {
                saveVocab(text, displayText, sourceLang, targetLang);
            }
            onTranslated(tokenIndex);
            const translationText = result.fallbackTranslation || result.definitions.map(d => d.text).join(', ') || '';
            if (translationText && translationText !== TRANSLATION_CONFIG.ERRORS.TRANSLATION_ERROR) {
                onWordTranslated?.(text, translationText, 'hover');
            }
            // Calculate position while tooltip is invisible
            requestAnimationFrame(() => {
                updateTooltipPosition();
                // Double-check position after a frame
                requestAnimationFrame(updateTooltipPosition);
            });
        } catch (error) {
            console.error('Error translating:', error);
        }
    };

    const handleMouseEnter = () => {
        if (translationMode === TRANSLATION_MODES.OFF) return;
        if (translationMode !== TRANSLATION_MODES.HOVER && translationMode !== TRANSLATION_MODES.BOTH) return;

        // Don't show hover popup if user has text selected
        if (hasTextSelection()) {
            return;
        }

        onHover();
        setIsHighlighted(true);
        
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        
        if (!translation) {
            setIsTooltipReady(false);
            timerRef.current = setTimeout(() => {
                handleTranslation(cleanWord);
            }, TRANSLATION_DELAY_MS);
        } else {
            onTranslated(tokenIndex);
            // Voikko may have finished loading since last hover — retry if no result yet.
            if (!morphology && analyse) setMorphology(analyse(cleanWord));
            requestAnimationFrame(updateTooltipPosition);
        }
    };

    const showTouchTooltip = () => {
        if (translationMode === TRANSLATION_MODES.OFF) return;
        if (translationMode !== TRANSLATION_MODES.HOVER && translationMode !== TRANSLATION_MODES.BOTH) return;

        // Don't show touch popup if user has text selected
        if (hasTextSelection()) {
            return;
        }

        onHover();
        setIsHighlighted(true);
        updateTooltipPosition();

        // Immediate translation for touch
        if (!translation) {
            handleTranslation(cleanWord);
        } else {
            onTranslated(tokenIndex);
            if (!morphology && analyse) setMorphology(analyse(cleanWord));
        }
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        e.preventDefault(); // Prevent double-tap zoom
        if (translationMode === TRANSLATION_MODES.OFF) return;
        if (translationMode !== TRANSLATION_MODES.HOVER && translationMode !== TRANSLATION_MODES.BOTH) return;

        touchStartTimeRef.current = Date.now();
        touchMovedRef.current = false;
    };

    const handleTouchMove = () => {
        touchMovedRef.current = true;
        if (hasTextSelection()) {
            setIsHighlighted(false);
        }
    };

    const handleTouchEnd = () => {
        const startTime = touchStartTimeRef.current;
        touchStartTimeRef.current = null;
        if (!touchMovedRef.current && !hasTextSelection()) {
            const duration = startTime ? Date.now() - startTime : 0;
            if (duration < LONG_PRESS_THRESHOLD_MS) {
                showTouchTooltip();
            }
        }
    };

    const handleTouchCancel = () => {
        touchStartTimeRef.current = null;
    };

    const handleMouseLeave = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        setIsHighlighted(false);
    };

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!isActive) {
            setIsHighlighted(false);
            setIsTooltipReady(false);
        }
    }, [isActive]);

    useEffect(() => {
        const handleSelectionChange = () => {
            if (hasTextSelection()) {
                setIsHighlighted(false);
                setIsTooltipReady(false);
            }
        };

        document.addEventListener('selectionchange', handleSelectionChange);
        return () => {
            document.removeEventListener('selectionchange', handleSelectionChange);
        };
    }, []);

    // Listen for scroll and resize events to update tooltip position
    useEffect(() => {
        let frameId: number;
        
        const update = () => {
            if (isHighlighted && translation) {
                updateTooltipPosition();
            }
        };

        const handleScroll = () => {
            if (frameId) cancelAnimationFrame(frameId);
            frameId = requestAnimationFrame(update);
        };

        const handleResize = handleScroll;

        if (isHighlighted && translation) {
            frameId = requestAnimationFrame(update);
        }

        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleResize, { passive: true });
        
        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleResize);
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [isHighlighted, translation, updateTooltipPosition]);

    useEffect(() => {
        if (!isHighlighted || !translation) return;

        const rafId = requestAnimationFrame(updateTooltipPosition);
        return () => cancelAnimationFrame(rafId);
    }, [isHighlighted, translation, updateTooltipPosition]);

    const lastTranslatedClass = !isHighlighted && isLastTranslated ? BACKGROUND_COLORS.LAST_TRANSLATED : '';
    const highlightClass = isHighlighted
        ? `${TEXT_COLORS.HIGHLIGHTED} ${BACKGROUND_COLORS.HIGHLIGHTED}`
        : TEXT_COLORS.DEFAULT;

    // Fallback line for words without a step-by-step derivation (irregular, fixed or spoken forms).
    const showBaseFormLine = !!morphology && !morphology.derivation && (
        !!morphology.formSummary || morphology.baseForm.toLowerCase() !== cleanWord.toLowerCase()
    );

    return (
        <span
            ref={wordRef}
            data-token-index={tokenIndex}
            className={`relative inline-block ${highlightClass} ${lastTranslatedClass}`}
            style={{ whiteSpace: 'pre-wrap' }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
        >
            {word}
            {isHighlighted && translation && 
             (translationMode === TRANSLATION_MODES.HOVER || translationMode === TRANSLATION_MODES.BOTH) && (
                <span 
                    ref={tooltipRef}
                    style={{
                        position: 'fixed',
                        top: `${tooltipCoords.top}px`,
                        left: `${tooltipCoords.left}px`,
                        opacity: isTooltipReady ? 1 : 0,
                        transform: `scale(${isTooltipReady ? 1 : 0.98})`,
                        transformOrigin: tooltipPosition === 'top' ? 'bottom center' : 'top center',
                        transition: isTooltipReady
                            ? 'opacity 0.12s ease-out, transform 0.12s ease-out'
                            : 'none',
                        visibility: isHighlighted && translation ? 'visible' : 'hidden',
                        willChange: 'transform, opacity',
                        maxWidth: 'calc(100vw - 16px)',
                    }}
                    className="px-2 py-1 text-sm text-white bg-gray-800/90 rounded shadow-lg z-[9999]
                        pointer-events-none select-none backdrop-blur-[2px]"
                >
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
                </span>
            )}
        </span>
    );
}
