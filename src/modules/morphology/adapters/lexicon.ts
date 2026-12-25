import type { FixedClass, Lexicon } from './selectReading';
import { LEMMAS, PREFERRED, FIXED } from './lexicon.data.ts';

/** Unpacks the generated data (see scripts/build-morphology-lexicon.ts). */
export function loadLexicon(): Lexicon {
  return {
    rank: new Map(LEMMAS.split(' ').map((lemma, i) => [lemma, i])),
    preferred: new Map(PREFERRED.split(' ').map((p) => p.split(':') as [string, string])),
    fixed: new Map(
      (Object.entries(FIXED) as [FixedClass, string][]).flatMap(([cls, words]) =>
        words.split(' ').map((w) => [w, cls] as [string, FixedClass]),
      ),
    ),
  };
}
