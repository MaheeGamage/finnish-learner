'use client';

import { useCallback, useEffect } from 'react';
import { analyseNow, loadAnalyzer } from '../services/sharedAnalyzer';
import type { MorphologyResult } from '../ports/MorphologyAnalyzer';

/**
 * Starts loading the analyser for the source language in the background and returns a stable,
 * synchronous `analyse` function. It returns null until loading finishes, so the tooltip degrades
 * to translation-only.
 */
export function useMorphology(sourceLang: 'fi' | 'en') {
  useEffect(() => {
    if (sourceLang !== 'fi') return;
    loadAnalyzer().catch(() => {
      // Silently ignore — tooltip degrades to translation-only.
    });
  }, [sourceLang]);

  return useCallback(
    (word: string): MorphologyResult | null => (sourceLang === 'fi' ? analyseNow(word) : null),
    [sourceLang],
  );
}
