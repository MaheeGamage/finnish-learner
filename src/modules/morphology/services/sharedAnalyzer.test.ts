import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyseNow, findBaseForm } from './sharedAnalyzer.ts';

test('findBaseForm waits for the analyser to load', async () => {
  assert.equal(analyseNow('talossa'), null);
  assert.equal(await findBaseForm('talossa', 'fi'), 'talo');
  assert.equal(analyseNow('talossa')?.baseForm, 'talo');
});

test('findBaseForm handles verbs, capitals and names', async () => {
  assert.equal(await findBaseForm('Menimme', 'fi'), 'mennä');
  assert.equal(await findBaseForm('Helsingissä', 'fi'), 'Helsinki');
});

test('findBaseForm gives null for unknown words and other languages', async () => {
  assert.equal(await findBaseForm('xqzwv', 'fi'), null);
  assert.equal(await findBaseForm('houses', 'en'), null);
});
