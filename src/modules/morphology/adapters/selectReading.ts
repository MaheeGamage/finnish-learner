import type { Analysis } from '@yongsk0066/voikko';

/**
 * Chooses which of Voikko's readings of a word to show. Voikko returns every
 * grammatically possible reading in no useful order ("uusi" → "uusia, to renew" first),
 * so readings are ranked by how common they are in real text.
 *
 * Pure: no WASM, no data imports. The frequency data is passed in (see lexicon.ts).
 */

export type FixedClass = 'adverb' | 'postposition' | 'conjunction';

export interface Lexicon {
  /** Lemma → frequency rank, 0 = most common. */
  rank: ReadonlyMap<string, number>;
  /** Form → its usual lemma, where the general ranking would get it wrong. */
  preferred: ReadonlyMap<string, string>;
  /** Frozen words that are their own base form, e.g. "takaisin", "jälkeen". */
  fixed: ReadonlyMap<string, FixedClass>;
}

export interface Reading {
  /** Base form as displayed, e.g. "Helsinki". For participles, the underlying verb. */
  lemma: string;
  analysis: Analysis;
}

const NAME_CLASSES = new Set(['etunimi', 'sukunimi', 'paikannimi', 'nimi']);

/** An alternative is only worth showing if learners could plausibly meet it. */
const ALTERNATIVE_MAX_RANK = 4000;
const MAX_ALTERNATIVES = 2;

/**
 * Voikko reports participles as adjectives ("syönyt"); find the verb behind them ("syödä").
 * Null when the word isn't used as a participle: further derivation (tyytyväinen), adverbs
 * and comparison (tietysti) are adjective behaviour. Compounds ([Bc]) also keep Voikko's own
 * base form, because the verb alone would lose the first part.
 */
function verbBehindParticiple(a: Analysis): string | null {
  const fst = a.FSTOUTPUT ?? '';
  if (!a.PARTICIPLE || fst.includes('[Bc]') || a.SIJAMUOTO === 'kerrontosti') return null;
  if (a.COMPARISON && a.COMPARISON !== 'positive') return null;
  if (a.BASEFORM?.endsWith('nen')) return null;
  const verb = fst.match(/^\[Lt\](?:\[[^\]]*\])*\[Xp\]([^[]+)\[X\]/)?.[1];
  return verb?.replace(/=/g, '') ?? null;
}

/** How unusual a grammatical form is; separates readings that share a lemma. */
function rarity(a: Analysis): number {
  let score = 0;
  if (a.NEGATIVE === 'true') score += 4;                          // "(ei) syödä"
  if (a.POSSESSIVE === '2s') score += 4;                          // "kuusi" = your moon
  if (a.MOOD && ['imperative', 'potential', 'conditional'].includes(a.MOOD)) score += 2;
  if (a.SIJAMUOTO === 'keinonto' || a.SIJAMUOTO === 'vajanto') score += 2;
  if (a.TENSE === 'past_imperfective') score += 1;                // "voi": can, before could
  if (a.PARTICIPLE === 'past_passive' && a.NUMBER === 'plural') score += 1; // "ollut" ≠ oltu + t
  if (a.SIJAMUOTO === 'nimento' && /h[aä]n\[Ef\]$/.test(a.FSTOUTPUT ?? '')) score += 1; // "maahan": into, not maa + han
  return score;
}

/** All readings, most likely first. */
export function rankReadings(word: string, analyses: Analysis[], lexicon: Lexicon): Reading[] {
  const surface = word.toLowerCase();
  const isLowercase = word === surface;
  const preferred = lexicon.preferred.get(surface);

  const candidates = analyses.flatMap((analysis): Reading[] => {
    const own = { lemma: analysis.BASEFORM ?? surface, analysis };
    const verb = verbBehindParticiple(analysis);
    if (!verb) return [own];
    // Offer the participle itself only where it is an established word (merkittävä).
    const established = lexicon.rank.has(own.lemma.toLowerCase());
    return established ? [{ lemma: verb, analysis }, own] : [{ lemma: verb, analysis }];
  });

  const scored = candidates.map(({ lemma, analysis }, order) => {
    const key = lemma.toLowerCase();
    return {
      reading: { lemma, analysis },
      key: [
        key === preferred ? 0 : 1,
        // A name written in lowercase is almost never a name ("oman" ≠ Oman).
        isLowercase && NAME_CLASSES.has(analysis.CLASS ?? '') ? 1 : 0,
        lexicon.rank.get(key) ?? Infinity,
        rarity(analysis),
        order,
      ],
    };
  });

  scored.sort((x, y) => {
    for (let i = 0; i < x.key.length; i++) {
      if (x.key[i] !== y.key[i]) return x.key[i] < y.key[i] ? -1 : 1;
    }
    return 0;
  });
  return scored.map((s) => s.reading);
}

/** Other plausible base forms, for genuinely ambiguous words like "tuli" (came / fire). */
export function pickAlternatives(readings: Reading[], shownLemma: string, lexicon: Lexicon): Reading[] {
  const seen = new Set([shownLemma.toLowerCase()]);
  const out: Reading[] = [];
  const shownIsPronoun = readings[0]?.analysis.CLASS === 'asemosana';
  for (const r of readings) {
    const key = r.lemma.toLowerCase();
    if (seen.has(key) || out.length === MAX_ALTERNATIVES) continue;
    if ((lexicon.rank.get(key) ?? Infinity) > ALTERNATIVE_MAX_RANK) continue;
    if (NAME_CLASSES.has(r.analysis.CLASS ?? '') || rarity(r.analysis) > 1) continue;
    // Pronoun forms overlap a lot ("minä" is also a form of "mikä"); that's only noise.
    if (shownIsPronoun && r.analysis.CLASS === 'asemosana') continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}
