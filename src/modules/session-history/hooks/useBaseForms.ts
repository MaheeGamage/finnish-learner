'use client';

import { useEffect, useState } from 'react';
import { findBaseForm } from '@/modules/morphology';

interface BaseForms {
  status: 'loading' | 'ready' | 'unavailable';
  /** Word as met → base form. Words without a known base form, and phrases, are left out. */
  map: ReadonlyMap<string, string>;
}

/** Finds the base forms of the given words. */
export function useBaseForms(words: readonly string[], lang: string): BaseForms {
  const [result, setResult] = useState<BaseForms>({ status: 'loading', map: new Map() });

  useEffect(() => {
    let current = true;
    const single = words.filter((word) => !/\s/.test(word));
    Promise.all(single.map(async (word) => [word, await findBaseForm(word, lang)] as const))
      .then((pairs) => {
        const known = pairs.filter((pair): pair is readonly [string, string] => pair[1] !== null);
        if (current) setResult({ status: 'ready', map: new Map(known) });
      })
      .catch(() => {
        if (current) setResult({ status: 'unavailable', map: new Map() });
      });
    return () => {
      current = false;
    };
  }, [words, lang]);

  return result;
}
