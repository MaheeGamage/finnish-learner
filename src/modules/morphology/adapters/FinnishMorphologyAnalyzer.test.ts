import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { FinnishMorphologyAnalyzer } from './FinnishMorphologyAnalyzer.ts';

// Runs the real adapter against the real Voikko dictionary (bundled, no network).
// For overall accuracy on annotated text, see scripts/eval-morphology.ts.
// Mark a newly found, not yet fixed failure with { todo: 'why' } to record it.

const analyzer = new FinnishMorphologyAnalyzer();
before(() => analyzer.init());
after(() => analyzer.terminate());

const lemma = (word: string) => analyzer.analyse(word)?.baseForm.toLowerCase() ?? null;
/** "kk→k -n": the changes from base form to word, or null when there's no breakdown. */
const steps = (word: string) =>
  analyzer.analyse(word)?.derivation?.steps.slice(1).map((s) => s.marker).join(' ') ?? null;

const LEMMAS: Record<string, Record<string, string>> = {
  'noun cases': {
    talossa: 'talo', kirjan: 'kirja', saunaan: 'sauna', matkalla: 'matka', kissat: 'kissa',
    naisen: 'nainen', opiskelijat: 'opiskelija', Helsingissä: 'helsinki', vettä: 'vesi',
  },
  'consonant gradation': {
    kadulla: 'katu', mökillä: 'mökki', pöydällä: 'pöytä', leivän: 'leipä', illalla: 'ilta',
    hampaat: 'hammas', käden: 'käsi', lämpimässä: 'lämmin',
  },
  verbs: {
    olen: 'olla', on: 'olla', nukun: 'nukkua', juoksen: 'juosta', söin: 'syödä',
    puhutaan: 'puhua', mennään: 'mennä', juostessa: 'juosta', menemättä: 'mennä',
  },
  'participles → verb': {
    syönyt: 'syödä', ollut: 'olla', tehty: 'tehdä', kirjoittanut: 'kirjoittaa', tekevä: 'tehdä',
  },
  'but not established adjectives': { tyytyväinen: 'tyytyväinen', merkittävä: 'merkittävä' },
  'adjectives and pronouns': {
    punaisella: 'punainen', kauniimpi: 'kaunis', parempi: 'hyvä', uuden: 'uusi', nopeasti: 'nopea',
    minun: 'minä', hänellä: 'hän', tämän: 'tämä', niistä: 'ne',
  },
  'compounds, clitics, possessives, punctuation': {
    rautatieasemalla: 'rautatieasema', talossakin: 'talo', taloissamme: 'talo', 'ruoka,': 'ruoka',
  },
  'most common reading wins': {
    uusi: 'uusi', vuotta: 'vuosi', sinä: 'sinä', niitä: 'ne', tuli: 'tulla', voi: 'voida',
    luin: 'lukea', kertaa: 'kerta', lukemaan: 'lukea', oman: 'oma',
  },
  'fixed words are their own base form': { takaisin: 'takaisin', jälkeen: 'jälkeen', miksi: 'miksi' },
  'spoken Finnish': { mä: 'minä', sä: 'sinä', mut: 'mutta', oon: 'olla' },
};
for (const [group, cases] of Object.entries(LEMMAS)) {
  for (const [word, expected] of Object.entries(cases)) {
    test(`base form (${group}): ${word} → ${expected}`, () => assert.equal(lemma(word), expected));
  }
}

const STEPS: Record<string, string | null> = {
  // consonant gradation
  nukun: 'kk→k -n', kadulla: 't→d -lla', kaupungissa: 'nk→ng -ssa', hampaat: 'mm→mp -t',
  // other stem changes
  käden: 'si→de -n', naisen: 'nen→se -n', juoksen: 's→kse -n', kissoja: 'a→o -j- -a',
  // illatives
  saunaan: '-an', maahan: '-han', huoneeseen: '∅→e -seen', taloihin: '-i- -hin', naisiin: 'nen→s -i- -in',
  // verbs
  puhuu: '-u', puhuisin: '-isi- -n', puhutaan: '-taan', puhuttiin: '-ttiin', lukemaan: '-ma- -an',
  // stacked endings
  talossakin: '-ssa- -kin', taloni: '-ni', taloonsa: '-o- -nsa', olihan: '-i- -han', puhuvissa: '-v- -i- -ssa',
  rautatieasemalla: '-lla', nopeasti: '-sti',
  // already the base form
  ruoka: null, syödä: null,
};
for (const [word, expected] of Object.entries(STEPS)) {
  test(`steps: ${word} = ${expected ?? 'none'}`, () => assert.equal(steps(word), expected));
}

test('participles are labelled as such, under the verb', () => {
  const r = analyzer.analyse('syönyt');
  assert.equal(r?.wordClass, 'verb');
  assert.equal(r?.formSummary, 'past active participle');
});
test('ambiguous words list the other reading', () => {
  assert.deepEqual(analyzer.analyse('tuli')?.alternatives, [{ baseForm: 'tuli', wordClass: 'noun' }]);
});
test('unambiguous words, and implausible readings, list nothing', () => {
  assert.deepEqual(analyzer.analyse('talossa')?.alternatives, []);
  assert.deepEqual(analyzer.analyse('takaisin')?.alternatives, []);
});
test('spoken forms name the standard form', () => {
  assert.equal(analyzer.analyse('mun')?.formSummary, 'spoken form of minun');
});
test('syödä is an infinitive, not a passive', () => {
  assert.equal(analyzer.analyse('syödä')?.formSummary, null);
});
test('suomalainen has a word class', () => {
  assert.equal(analyzer.analyse('suomalainen')?.wordClass, 'adjective');
});
test('unknown words give null', () => assert.equal(analyzer.analyse('xyzzyq'), null));
