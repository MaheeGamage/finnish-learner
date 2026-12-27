import { FinnishMorphologyAnalyzer } from '../adapters/FinnishMorphologyAnalyzer.ts';
import type { MorphologyAnalyzer, MorphologyResult } from '../ports/MorphologyAnalyzer.ts';

// One analyser for the whole page. It's a large WASM download, so every text shares it, and saving
// a word can wait for the same load the tooltip is waiting for.
let loading: Promise<MorphologyAnalyzer> | null = null;
let ready: MorphologyAnalyzer | null = null;
const cache = new Map<string, MorphologyResult | null>();

export function loadAnalyzer(): Promise<MorphologyAnalyzer> {
  loading ??= (async () => {
    const analyzer = new FinnishMorphologyAnalyzer();
    await analyzer.init();
    ready = analyzer;
    return analyzer;
  })().catch((error) => {
    loading = null; // let the next word try again
    throw error;
  });
  return loading;
}

/** Null when the word is unknown, or while the analyser is still loading. */
export function analyseNow(word: string): MorphologyResult | null {
  if (!ready) return null;
  // Match the stripping the adapter applies, so punctuated and clean forms share an entry.
  const key = word.replace(/^[^a-zA-ZäöåÄÖÅ]+|[^a-zA-ZäöåÄÖÅ]+$/g, '').toLowerCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const result = ready.analyse(word);
  cache.set(key, result);
  return result;
}

/**
 * The word's base form ("menimme" → "mennä"), waiting for the analyser if needed. Null when the
 * word is unknown or the language has no analyser. Throws when the analyser can't be loaded, so
 * callers can tell "this word has no known base form" from "couldn't check".
 */
export async function findBaseForm(word: string, lang: string): Promise<string | null> {
  if (lang !== 'fi') return null;
  await loadAnalyzer();
  return analyseNow(word)?.baseForm ?? null;
}
