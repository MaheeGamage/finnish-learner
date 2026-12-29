import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByBaseForm } from './groupByBaseForm.ts';

const event = (word: string, translation: string, sentence?: string) => ({
  word, translation, sentence, sourceLang: 'fi', targetLang: 'en', type: 'hover' as const, timestamp: 0,
});

test('forms of one word become one entry with its first sentence', () => {
  const events = [event('talo', 'house'), event('Menimme', 'we went', 'Menimme kotiin.'), event('menen', 'I go', 'Menen nyt.')];
  assert.deepEqual(groupByBaseForm(events, new Map([['Menimme', 'mennä'], ['menen', 'mennä']])), [
    { word: 'mennä', seenAs: ['menimme', 'menen'], translation: 'we went', sentence: 'Menimme kotiin.', count: 2 },
    { word: 'talo', seenAs: [], translation: 'house', sentence: undefined, count: 1 },
  ]);
});

test('capitals alone are not another form', () => {
  const [entry, ...rest] = groupByBaseForm([event('Talo', 'house'), event('talo', 'house')], new Map([['Talo', 'talo']]));
  assert.deepEqual([entry.word, entry.seenAs, entry.count, rest.length], ['talo', [], 2, 0]);
});

test('unknown words and phrases stay as they were met', () => {
  assert.equal(groupByBaseForm([event('ennen kaikkea', 'above all')], new Map())[0].word, 'ennen kaikkea');
});
