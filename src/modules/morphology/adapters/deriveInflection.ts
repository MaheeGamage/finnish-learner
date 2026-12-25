import type { Derivation, DerivationStep } from '../ports/MorphologyAnalyzer';

/**
 * Pure derivation engine: explains how a Finnish base form became the surface word.
 *
 * Works from the outside in. The grammatical features already say which endings must be
 * there, so each is stripped off the surface word in turn (clitic → possessive → person or
 * case → plural/tense/mood/participle marker). What remains is the stem, whose difference
 * from the base form is reported as consonant gradation or a stem change.
 *
 * If an expected ending isn't found, the result is null and the tooltip falls back to its
 * one-line summary: no story is better than a wrong one.
 *
 * Runtime-import free, so it is unit-testable without WASM or a dictionary.
 */

export interface DerivationInput {
  /** Dictionary base form, lowercased, e.g. "nukkua". For participles, the verb. */
  baseForm: string;
  /** Cleaned, lowercased surface word as it appears in the text, e.g. "nukun". */
  surfaceWord: string;
  isVerb: boolean;
  /** Resolved case, or null for nominative / no case. */
  case: { label: string; meaning: string } | null;
  /** "1st" | "2nd" | "3rd" | "passive", or null. */
  person: string | null;
  /** "present" | "past", or null. */
  tense: string | null;
  /** Non-indicative mood or infinitive label, or null. */
  mood: string | null;
  plural: boolean;
  participle: string | null;
  comparison: string | null;
  /** Resolved possessive label, e.g. "my", or null. */
  possessive: string | null;
  /** Literal clitic, e.g. "kin", or null. */
  clitic: string | null;
  /** True for -sti adverbs. */
  adverb: boolean;
}

/** KPT consonant gradation, strong↔weak. Empty string = the consonant disappears (k→∅). */
const GRADATION_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['kk', 'k'], ['pp', 'p'], ['tt', 't'],
  ['nk', 'ng'], ['mp', 'mm'], ['nt', 'nn'], ['lt', 'll'], ['rt', 'rr'],
  ['k', ''], ['p', 'v'], ['t', 'd'],
];

const V = '[aeiouyäö]';

function commonPrefixLen(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}
const trailingConsonants = (s: string) => s.match(/[^aeiouyäöå]*$/)![0];
const leadingConsonants = (s: string) => s.match(/^[^aeiouyäöå]*/)![0];

/**
 * Classify the consonant change between dictionary stem and surface stem:
 * 'none', a recognised gradation pair, or 'unknown' (some other stem change).
 */
export function detectGradation(
  base: string,
  stem: string,
): 'none' | 'unknown' | { from: string; to: string } {
  if (!base || !stem) return 'none';
  const n = commonPrefixLen(base, stem);
  const shared = trailingConsonants(base.slice(0, n));
  const from = shared + leadingConsonants(base.slice(n));
  const to = shared + leadingConsonants(stem.slice(n));
  if (from === to) return 'none';
  const known = GRADATION_PAIRS.some(
    ([strong, weak]) => (from === strong && to === weak) || (from === weak && to === strong),
  );
  return known ? { from, to } : 'unknown';
}

interface Split { rest: string; ending: string }

/** Remove a trailing regex match; null when absent or when nothing would be left. */
function strip(word: string, ending: RegExp): Split | null {
  const m = word.match(ending);
  if (!m || !m[0] || m.index === undefined || m.index < 1) return null;
  return { rest: word.slice(0, m.index), ending: m[0] };
}

const SIMPLE_CASES: Record<string, RegExp> = {
  inessive: /ss[aä]$/,
  elative: /st[aä]$/,
  adessive: /ll[aä]$/,
  ablative: /lt[aä]$/,
  allative: /lle$/,
  essive: /n[aä]$/,
  translative: /ks[ie]$/,
  abessive: /tt[aä]$/,
  comitative: /ne$/,
  instructive: /n$/,
  accusative: /[nt]$/,
};

function stripPartitive(word: string, baseForm: string): Split | null {
  // An -a ending always follows a vowel or plural -j-, so a final "ta" means the ending is -ta or -tta.
  if (!/t[aä]$/.test(word)) return strip(word, /(?<=[aeiouyäöj])[aä]$/);
  const long = strip(word, /tt[aä]$/);
  return long && long.rest === baseForm && baseForm.endsWith('e') ? long : strip(word, /t[aä]$/);
}

function stripIllative(word: string, baseForm: string, plural: boolean, possessive: boolean): Split | null {
  // Before a possessive the final -n is lost: taloon + nsa → taloonsa.
  const n = possessive ? '' : 'n';
  // naiseen = naise+en, but huoneeseen = huonee+seen.
  const sIsStem = /(nen|si)$/.test(baseForm);
  // (Inside a lookbehind JS matches right to left, so \\1 is written before its group.)
  if (plural) {
    return (
      strip(word, new RegExp(`(?<=i)hi${n}$`)) ??
      (sIsStem ? null : strip(word, new RegExp(`(?<=${V}i)sii${n}$`))) ??
      strip(word, new RegExp(`(?<=i)i${n}$`))
    );
  }
  return (
    (sIsStem ? null : strip(word, new RegExp(`(?<=\\1(${V}))see${n}$`))) ??
    strip(word, new RegExp(`(?<=(${V}))h\\1${n}$`)) ??
    strip(word, new RegExp(`(?<=(${V}))\\1${n}$`))
  );
}

/** What a verb's dictionary form looks like without its infinitive ending. */
function verbStem(infinitive: string): string {
  return infinitive.replace(/(?:d[aä]|(?<=l)l[aä]|(?<=n)n[aä]|(?<=r)r[aä]|(?<=[^t])t[aä]|[aä])$/, '');
}

const INFINITIVE_MARKERS: Record<string, [RegExp, string]> = {
  'MA-infinitive': [/m[aä]$/, '3rd infinitive (doing)'],
  'E-infinitive': [/[dt]?e$/, '2nd infinitive (while doing)'],
  'MINEN-infinitive': [/mi(nen|se|s)$/, 'verbal noun (the doing)'],
};

const PARTICIPLE_MARKERS: Record<string, RegExp> = {
  'past active participle': /(?:[nlrs][uy]t|[nlrs]ee?)$/,
  'past passive participle': /(?:tt|(?<!t)t|d|(?<=l)l|(?<=n)n|(?<=r)r)[uy]$/,
  // The final vowel is optional: plural -i- swallows it (puhuva → puhuvissa).
  'pres. active participle': /v[aä]?$/,
  'pres. passive participle': /tt?[aä]v[aä]?$/,
  'agent participle': /m[aä]?$/,
  'negative participle': /m(?:[aä]t[oö]n|[aä]tt[oö]m[aä]?)$/,
};

/** Feature words for the last visible change, when it carries no ending of its own. */
function plainMeaning(input: DerivationInput): string {
  const bits: string[] = [];
  if (input.participle) bits.push(input.participle);
  if (input.comparison) bits.push(input.comparison);
  if (input.person) bits.push(personLabel(input));
  if (input.tense === 'past') bits.push('past');
  if (input.mood) bits.push(input.mood);
  if (input.case) bits.push(`${input.case.label} (${input.case.meaning})`);
  if (input.plural && !input.person) bits.push('plural');
  return bits.join(' · ');
}

const personLabel = (input: DerivationInput): string =>
  input.person === 'passive' ? 'passive' : `${input.person} person${input.plural ? ' plural' : ''}`;

type Ending = { marker: string; detail: string };

/** Strip every ending the features call for. `endings` comes back innermost first. */
function stripEndings(input: DerivationInput): { stem: string; endings: Ending[]; stemMeaning?: string } | null {
  let rest = input.surfaceWord;
  const endings: Ending[] = [];
  const take = (s: Split | null, detail: string): boolean => {
    if (!s) return false;
    rest = s.rest;
    endings.unshift({ marker: s.ending, detail });
    return true;
  };

  if (input.clitic && !take(strip(rest, new RegExp(`${input.clitic}$`)), 'particle')) return null;

  if (input.possessive) {
    const suffix = /(?:ni|si|mme|nne|ns[aä])$/;
    const vowelN = new RegExp(`(?<=(${V}))\\1n$|(?<=e)en$`);
    if (!take(strip(rest, suffix) ?? strip(rest, vowelN), `possessive (${input.possessive})`)) return null;
  }

  if (input.adverb) return take(strip(rest, /sti$/), 'adverb (-ly)') ? { stem: rest, endings } : null;

  if (input.person) return stripFiniteVerb(input, () => rest, take) ? { stem: rest, endings } : null;

  // --- nominal inflection (nouns, adjectives, pronouns, participles, infinitives) ---
  const c = input.case;
  const infinitive = input.mood ? INFINITIVE_MARKERS[input.mood] : undefined;
  if (input.mood === 'E-infinitive' && !c) {
    // Voikko gives no case here: juostessa (inessive) / juosten (instructive).
    if (!take(strip(rest, /(?<=e)ss[aä]$/), 'inessive (while)') && !take(strip(rest, /(?<=e)n$/), 'instructive (by)')) {
      return null;
    }
  } else if (c) {
    const detail = `${c.label} (${c.meaning})`;
    let ok: boolean;
    if (c.label === 'genitive' && input.possessive) {
      // Singular is hidden (talon + ni → taloni); plural loses its -n (ystävien + ni → ystävieni).
      ok = !input.plural || take(strip(rest, /(?:i(?:de|tte)|(?<=[^aeiouyäö])te|je|ie|e)$/), `genitive plural (${c.meaning})`);
    } else if (c.label === 'genitive' && input.plural) {
      ok = take(strip(rest, /(?:i(?:den|tten)|(?<=[^aeiouyäö])ten|jen|ien|en)$/), `genitive plural (${c.meaning})`);
    } else if (c.label === 'genitive') {
      ok = take(strip(rest, /n$/), detail);
    } else if (c.label === 'partitive') {
      ok = take(stripPartitive(rest, input.baseForm), detail);
    } else if (c.label === 'illative') {
      ok = take(stripIllative(rest, input.baseForm, input.plural, !!input.possessive), detail);
    } else {
      ok = !!SIMPLE_CASES[c.label] && take(strip(rest, SIMPLE_CASES[c.label]), detail);
    }
    if (!ok) return null;
    if (input.plural && c.label !== 'genitive' && c.label !== 'accusative') {
      if (!take(strip(rest, /[ij]$/), 'plural')) return null;
    }
  } else if (input.plural && !input.possessive) {
    if (!take(strip(rest, /t$/), 'plural')) return null;
  }

  if (input.mood === 'infinitive' && input.possessive) {
    // syödäkseen: "in order for him/her to eat"
    if (!take(strip(rest, /[dtlnr]?[aä]kse$/), 'infinitive + -kse (in order to)')) return null;
  }
  if (infinitive && !take(strip(rest, infinitive[0]), infinitive[1])) return null;
  if (input.participle) {
    const marker = PARTICIPLE_MARKERS[input.participle];
    if (!marker || !take(strip(rest, marker), input.participle)) return null;
  }
  if (input.comparison) {
    const marker = input.comparison === 'comparative' ? /(?:mpi|m[mp][aä]?)$/ : /(?:im[mp][aä]?|in)$/;
    if (!take(strip(rest, marker), input.comparison)) {
      // parhaat: the irregular stem itself is the superlative.
      return { stem: rest, endings, stemMeaning: input.comparison };
    }
  }
  return { stem: rest, endings };
}

function stripFiniteVerb(
  input: DerivationInput,
  rest: () => string,
  take: (s: Split | null, detail: string) => boolean,
): boolean {
  const { person, plural, tense, mood } = input;
  const detail = personLabel(input);

  if (person === 'passive') {
    if (mood === 'conditional') return take(strip(rest(), /tt?[aä]isi(?:in)?$/), 'passive · conditional');
    if (mood) return false;
    return tense === 'past'
      ? take(strip(rest(), /tt?iin$/), 'passive · past')
      : take(strip(rest(), /(?:[td]|(?<=l)l|(?<=n)n|(?<=r)r)(?:aa|ää)n$/), 'passive') ||
          take(strip(rest(), /[tdlnr][aä]$/), 'passive, after ei');
  }
  if (mood === 'imperative') {
    if (person === '2nd' && !plural) return true; // The bare stem: puhu!
    return take(strip(rest(), /k(?:aa|ää|oon|öön|oot|ööt)$/), `${detail} · imperative`);
  }

  const ending =
    person === '1st' ? (plural ? /mme$/ : /n$/)
    : person === '2nd' ? (plural ? /tte$/ : /t$/)
    : plural ? /v[aä]t$/
    : null;
  if (ending && !take(strip(rest(), ending), detail)) return false;

  const third = ending ? '' : ` · ${detail}`;
  if (mood === 'conditional') return take(strip(rest(), /isi$/), `conditional (would)${third}`);
  if (mood === 'potential') return take(strip(rest(), /[nlrs]ee?$/), `potential (may)${third}`);
  if (mood) return false;
  if (tense === 'past') return take(strip(rest(), /i$/), `past${third}`);
  // 3rd person present lengthens the vowel (puhu → puhuu); one-syllable stems (saa) and
  // contracted verbs (haluaa) already end in a long vowel, so only strip a true addition.
  if (!ending && verbStem(input.baseForm) !== rest()) {
    take(strip(rest(), new RegExp(`(?<=(${V}))\\1$`)), detail);
  }
  return true;
}

function stemStep(from: string, to: string): Omit<DerivationStep, 'result'> {
  const g = detectGradation(from, to);
  if (g !== 'none' && g !== 'unknown') {
    return { kind: 'gradation', marker: `${g.from}→${g.to || '∅'}`, detail: 'consonant gradation' };
  }
  const n = commonPrefixLen(from, to);
  // Nothing in common (hyvä → pare-): an irregular stem, not a rule.
  if (n === 0) return { kind: 'stem', marker: '', detail: 'irregular stem' };
  return {
    kind: 'stem',
    marker: `${from.slice(n) || '∅'}→${to.slice(n) || '∅'}`,
    detail: 'stem change',
  };
}

/** Build the base-form → surface-word chain, or null to fall back to the summary line. */
export function buildDerivation(input: DerivationInput): Derivation | null {
  const { baseForm, surfaceWord } = input;
  if (!baseForm || !surfaceWord || baseForm === surfaceWord) return null;

  const stripped = stripEndings(input);
  if (!stripped) return null;
  const { stem, endings, stemMeaning = '' } = stripped;
  // Nothing visible and nothing to say about it: Voikko gave no usable features.
  const meaning = endings.length ? stemMeaning : plainMeaning(input);
  if (!endings.length && !meaning) return null;

  const steps: DerivationStep[] = [{ kind: 'base', marker: '', detail: 'base form', result: baseForm }];
  const dictionaryStem = input.isVerb ? verbStem(baseForm) : baseForm;

  if (stem !== dictionaryStem) {
    const step = stemStep(dictionaryStem, stem);
    // With no endings the stem change is the whole story, so it carries the meaning too.
    step.detail = [step.detail, meaning].filter(Boolean).join(' · ');
    steps.push({ ...step, result: endings.length ? `${stem}-` : surfaceWord });
  } else if (!endings.length) {
    steps.push({ kind: 'stem', marker: '', detail: `bare stem · ${meaning}`, result: surfaceWord });
  }

  let built = stem;
  endings.forEach(({ marker, detail }, i) => {
    built += marker;
    const last = i === endings.length - 1;
    steps.push({
      kind: 'suffix',
      marker: last ? `-${marker}` : `-${marker}-`,
      detail,
      result: last ? surfaceWord : `${built}-`,
    });
  });

  const summary = [baseForm, steps.slice(1).map((s) => s.marker).filter(Boolean).join(' + ')]
    .filter(Boolean)
    .join(' · ');
  return { summary, steps };
}
