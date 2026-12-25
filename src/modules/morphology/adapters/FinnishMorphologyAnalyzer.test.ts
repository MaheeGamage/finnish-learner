import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { FinnishMorphologyAnalyzer } from './FinnishMorphologyAnalyzer.ts';

// Runs the real adapter against the real Voikko dictionary (bundled, no network).
// Cases marked `todo` are known failures: they are reported but don't fail the run.
// Remove the marker when a fix makes one pass.
// For overall accuracy on annotated text, see scripts/eval-morphology.ts.

const analyzer = new FinnishMorphologyAnalyzer();
before(() => analyzer.init());
after(() => analyzer.terminate());

const lemma = (word: string) => analyzer.analyse(word)?.baseForm.toLowerCase() ?? null;
const steps = (word: string) =>
  analyzer.analyse(word)?.derivation?.steps.map((s) => s.marker).filter(Boolean) ?? null;

type Cases = Record<string, string>;

const LEMMA_OK: Record<string, Cases> = {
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
  'adjectives and pronouns': {
    punaisella: 'punainen', kauniimpi: 'kaunis', parempi: 'hyvä', uuden: 'uusi',
    minun: 'minä', hänellä: 'hän', tämän: 'tämä',
  },
  'compounds, clitics, possessives, punctuation': {
    rautatieasemalla: 'rautatieasema', talossakin: 'talo', taloissamme: 'talo', 'ruoka,': 'ruoka',
  },
};

/** The right reading exists in Voikko's output, but the adapter picks another one. */
const LEMMA_WRONG_READING: Cases = {
  uusi: 'uusi',         // uusia (to renew)
  vuotta: 'vuosi',      // vuo (stream)
  sinä: 'sinä',         // se
  niitä: 'ne',          // niittää (to mow)
  tuli: 'tulla',        // tuli (fire): ambiguous, but "came" is far more common
  voi: 'voida',         // voi (butter): ambiguous, but "can" is far more common
  luin: 'lukea',        // luu (bone)
  kertaa: 'kerta',      // kerrata (to revise)
  lukemaan: 'lukea',    // lukema (a reading)
  jälkeen: 'jälkeen',   // jälki (trace)
  ollut: 'ollut',       // oltu
};

/** Voikko has no usable reading: needs an exception list or another source. */
const LEMMA_MISSING: Cases = {
  takaisin: 'takaisin', // taata (to guarantee)
  mä: 'minä',
  sä: 'sinä',
  mut: 'mutta',
};

for (const [group, cases] of Object.entries(LEMMA_OK)) {
  for (const [word, expected] of Object.entries(cases)) {
    test(`base form (${group}): ${word} → ${expected}`, () => assert.equal(lemma(word), expected));
  }
}
for (const [reason, cases] of Object.entries({
  'picks the wrong reading': LEMMA_WRONG_READING,
  'not covered by Voikko': LEMMA_MISSING,
})) {
  for (const [word, expected] of Object.entries(cases)) {
    test(`base form: ${word} → ${expected}`, { todo: reason }, () =>
      assert.equal(lemma(word), expected));
  }
}

const STEPS_OK: Record<string, string[]> = {
  nukun: ['kk→k', '-n'],
  kadulla: ['t→d', '-lla'],
  kaupungissa: ['nk→ng', '-ssa'],
  saunaan: ['-aan'],
};
for (const [word, expected] of Object.entries(STEPS_OK)) {
  test(`steps: ${word} = ${expected.join(' ')}`, () => assert.deepEqual(steps(word), expected));
}

test('steps: none for a word already in base form (ruoka)', { todo: 'shows a bogus "-a" ending' }, () =>
  assert.equal(steps('ruoka'), null));
test('steps: compounds get a breakdown (rautatieasemalla)', { todo: 'compounds never reconstruct' }, () =>
  assert.deepEqual(steps('rautatieasemalla'), ['-lla']));
test('steps: hampaat explains mm→mp and the -t plural', () =>
  assert.deepEqual(steps('hampaat'), ['mm→mp', '-t']));

test('syödä is an infinitive, not a passive', { todo: 'picks the passive reading' }, () =>
  assert.doesNotMatch(analyzer.analyse('syödä')?.formSummary ?? '', /passive/));
test('word class: suomalainen has one', { todo: 'nimisana_laatusana missing from CLASS_LABEL' }, () =>
  assert.ok(analyzer.analyse('suomalainen')?.wordClass));
