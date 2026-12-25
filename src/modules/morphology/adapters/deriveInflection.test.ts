import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectGradation, buildDerivation, type DerivationInput } from './deriveInflection.ts';

// Hand-written feature inputs; the end-to-end path through Voikko is covered by
// FinnishMorphologyAnalyzer.test.ts.

const base = (over: Partial<DerivationInput>): DerivationInput => ({
  baseForm: '',
  surfaceWord: '',
  isVerb: false,
  case: null,
  person: null,
  tense: null,
  mood: null,
  plural: false,
  participle: null,
  comparison: null,
  possessive: null,
  clitic: null,
  adverb: false,
  ...over,
});
const inessive = { label: 'inessive', meaning: 'in/inside' };

test('detectGradation recognises common KPT changes', () => {
  assert.deepEqual(detectGradation('nukku', 'nuku'), { from: 'kk', to: 'k' });
  assert.deepEqual(detectGradation('kaupunki', 'kaupungi'), { from: 'nk', to: 'ng' });
  assert.deepEqual(detectGradation('luke', 'lue'), { from: 'k', to: '' });
});

test('detectGradation separates vowel-only and other stem changes', () => {
  assert.equal(detectGradation('koira', 'koir'), 'none');
  assert.equal(detectGradation('käsi', 'käde'), 'unknown');
});

test('verb with gradation: nukkua → nukun', () => {
  const d = buildDerivation(
    base({ baseForm: 'nukkua', surfaceWord: 'nukun', isVerb: true, person: '1st', tense: 'present' }),
  );
  assert.deepEqual(d?.steps, [
    { kind: 'base', marker: '', detail: 'base form', result: 'nukkua' },
    { kind: 'gradation', marker: 'kk→k', detail: 'consonant gradation', result: 'nuku-' },
    { kind: 'suffix', marker: '-n', detail: '1st person', result: 'nukun' },
  ]);
  assert.equal(d?.summary, 'nukkua · kk→k + -n');
});

test('each ending is its own step: talo → taloissamme', () => {
  const d = buildDerivation(
    base({ baseForm: 'talo', surfaceWord: 'taloissamme', case: inessive, plural: true, possessive: 'our' }),
  );
  assert.deepEqual(d?.steps.slice(1), [
    { kind: 'suffix', marker: '-i-', detail: 'plural', result: 'taloi-' },
    { kind: 'suffix', marker: '-ssa-', detail: 'inessive (in/inside)', result: 'taloissa-' },
    { kind: 'suffix', marker: '-mme', detail: 'possessive (our)', result: 'taloissamme' },
  ]);
});

test('non-gradation stem change is shown as such: käsi → käden', () => {
  const d = buildDerivation(
    base({ baseForm: 'käsi', surfaceWord: 'käden', case: { label: 'genitive', meaning: 'of/possession' } }),
  );
  assert.deepEqual(d?.steps[1], { kind: 'stem', marker: 'si→de', detail: 'stem change', result: 'käde-' });
});

test('null when an expected ending is missing', () => {
  assert.equal(buildDerivation(base({ baseForm: 'talo', surfaceWord: 'talolla', case: inessive })), null);
});

test('null for the base form itself', () => {
  assert.equal(buildDerivation(base({ baseForm: 'talo', surfaceWord: 'talo' })), null);
});
