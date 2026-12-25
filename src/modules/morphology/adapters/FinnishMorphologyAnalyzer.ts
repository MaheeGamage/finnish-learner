import type { Analysis, Voikko } from '@yongsk0066/voikko';
import type { MorphologyAnalyzer, MorphologyResult } from '../ports/MorphologyAnalyzer';
import {
  SIJAMUOTO_INFO,
  CLASS_LABEL,
  TENSE_LABEL,
  MOOD_LABEL,
  PERSON_LABEL,
  COMPARISON_LABEL,
  PARTICIPLE_LABEL,
  POSSESSIVE_LABEL,
} from './finnishKnowledge.ts';
import { buildDerivation } from './deriveInflection.ts';
import { pickAlternatives, rankReadings, type Lexicon, type Reading } from './selectReading.ts';
import { SPOKEN_FORMS } from './spokenForms.ts';

const label = (table: Record<string, string>, key: string | undefined): string | null =>
  key ? table[key] ?? null : null;

/** Participles are listed under their verb, so they are verbs here too. */
const wordClassOf = ({ analysis: a, lemma }: Reading): string | null =>
  a.PARTICIPLE && lemma !== a.BASEFORM ? 'verb' : label(CLASS_LABEL, a.CLASS);

export class FinnishMorphologyAnalyzer implements MorphologyAnalyzer {
  private voikko: Voikko | null = null;
  private lexicon: Lexicon | null = null;

  async init(): Promise<void> {
    // Both are loaded on demand to stay out of the page's initial bundle.
    const [{ Voikko }, { loadLexicon }] = await Promise.all([
      import('@yongsk0066/voikko'),
      import('./lexicon.ts'),
    ]);
    this.lexicon = loadLexicon();
    this.voikko = await Voikko.init();
  }

  analyse(word: string): MorphologyResult | null {
    if (!this.voikko || !this.lexicon) return null;

    // Strip leading/trailing punctuation and whitespace before analysis.
    // Hyphens inside compound words are kept by only stripping from the edges.
    const clean = word.replace(/^[^a-zA-ZäöåÄÖÅ]+|[^a-zA-ZäöåÄÖÅ]+$/g, '');
    if (!clean) return null;
    const surface = clean.toLowerCase();

    const readings = rankReadings(clean, this.voikko.analyze(surface), this.lexicon);

    const fixed = this.lexicon.fixed.get(surface);
    if (fixed) {
      return bareResult(surface, fixed, null, this.alternatives(readings, surface));
    }
    if (!readings.length) {
      const spoken = Object.hasOwn(SPOKEN_FORMS, surface) ? SPOKEN_FORMS[surface] : null;
      return spoken && bareResult(spoken[1], spoken[2], `spoken form of ${spoken[0]}`, []);
    }

    const [best] = readings;
    return { ...describe(best, surface), alternatives: this.alternatives(readings, best.lemma) };
  }

  terminate(): void {
    this.voikko?.terminate();
    this.voikko = null;
  }

  private alternatives(readings: Reading[], shownLemma: string): MorphologyResult['alternatives'] {
    return pickAlternatives(readings, shownLemma, this.lexicon!).map((r) => ({
      baseForm: r.lemma,
      wordClass: wordClassOf(r),
    }));
  }
}

function bareResult(
  baseForm: string,
  wordClass: string,
  formSummary: string | null,
  alternatives: MorphologyResult['alternatives'],
): MorphologyResult {
  return { baseForm, wordClass, formSummary, suffix: null, meaning: null, derivation: null, alternatives };
}

/**
 * The clitic as written. Voikko tags some ("…ssa[Fkin][Ef]kin") and leaves others
 * attached to the ending ("…[Ef]lihan[Ef]" for olihan).
 */
const cliticOf = (a: Analysis): string | null =>
  a.FSTOUTPUT?.match(/\[F[a-z]+\](?:\[E[a-z]\])?([a-zäö]+)$/)?.[1] ??
  a.FSTOUTPUT?.match(/(h[aä]n|p[aä])\[Ef\]$/)?.[1] ??
  null;

function describe(reading: Reading, surface: string): Omit<MorphologyResult, 'alternatives'> {
  const { analysis: a, lemma: baseForm } = reading;
  const wordClass = wordClassOf(reading);

  const isAdverb = a.SIJAMUOTO === 'kerrontosti';
  // Nominative is the base form's own case, so it isn't worth mentioning.
  const caseInfo =
    a.SIJAMUOTO && a.SIJAMUOTO !== 'nimento' && !isAdverb ? SIJAMUOTO_INFO[a.SIJAMUOTO] ?? null : null;
  const tense = label(TENSE_LABEL, a.TENSE);
  const mood = a.MOOD === 'indicative' ? null : label(MOOD_LABEL, a.MOOD);
  const person = label(PERSON_LABEL, a.PERSON);
  const participle = label(PARTICIPLE_LABEL, a.PARTICIPLE);
  const comparison = label(COMPARISON_LABEL, a.COMPARISON); // "positive" has no label
  const possessive = label(POSSESSIVE_LABEL, a.POSSESSIVE);
  const plural = a.NUMBER === 'plural';

  const isPlainInfinitive = a.MOOD === 'A-infinitive' && !a.POSSESSIVE;
  const parts = [
    isAdverb && 'adverb (-ly)',
    participle,
    caseInfo?.label,
    tense,
    !isPlainInfinitive && mood,
    person,
    plural && 'pl',
    comparison,
    possessive && `possessive (${possessive})`,
  ].filter(Boolean);

  return {
    baseForm,
    wordClass,
    formSummary: parts.length ? parts.join(' · ') : null,
    suffix: caseInfo?.suffix ?? null,
    meaning: caseInfo?.meaning ?? null,
    derivation: buildDerivation({
      baseForm: baseForm.toLowerCase(),
      surfaceWord: surface,
      isVerb: a.CLASS === 'teonsana' || wordClass === 'verb',
      case: caseInfo && { label: caseInfo.label, meaning: caseInfo.meaning },
      person,
      tense,
      mood,
      plural,
      participle: wordClass === 'verb' ? participle : null,
      comparison,
      possessive,
      clitic: cliticOf(a),
      adverb: isAdverb,
    }),
  };
}
