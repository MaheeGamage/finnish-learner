import type { TranslationEvent } from './types';

export interface LookedUpWord {
  /** Base form when known, otherwise the word as it was met. This is what gets saved. */
  word: string;
  /** Forms met in the text that differ from `word`, e.g. "menimme" for "mennä". */
  seenAs: string[];
  /** Translation of the form met first. */
  translation: string;
  /** Sentence the word was met in first, when known. */
  sentence?: string;
  count: number;
}

/** One entry per base form, most looked-up first, so "menimme" and "menen" become one "mennä". */
export function groupByBaseForm(
  events: readonly TranslationEvent[],
  baseForms: ReadonlyMap<string, string>,
): LookedUpWord[] {
  const groups = new Map<string, LookedUpWord>();
  for (const event of events) {
    const word = baseForms.get(event.word) ?? event.word;
    const key = word.toLowerCase();
    const group = groups.get(key) ?? { word, seenAs: [], translation: event.translation, count: 0 };
    groups.set(key, group);
    group.count += 1;
    group.sentence ??= event.sentence;
    const seen = event.word.toLowerCase();
    if (seen !== key && !group.seenAs.includes(seen)) group.seenAs.push(seen);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}
