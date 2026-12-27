import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseFormMeaning } from './vocabEntry.ts';

type Found = Parameters<typeof baseFormMeaning>[1];
const found = (over: Partial<Found>): Found => ({
    word: 'menimme', language: 'fi', lemma: null, grammaticalForm: null, partOfSpeech: null,
    definitions: [], pronunciation: null, fallbackTranslation: null, source: 'fallback', fetchedAt: '', ...over,
});
const unexpected = async () => assert.fail('should not look the base form up');

test('an inflected word gets the meaning of its base form', async () => {
    const lookup = async (word: string) => found({ word, fallbackTranslation: 'go' });
    assert.equal(await baseFormMeaning('mennä', found({ fallbackTranslation: 'we went' }), lookup), 'go');
});

test('a word that is its own base form is not looked up again', async () => {
    assert.equal(await baseFormMeaning('talo', found({ word: 'Talo', fallbackTranslation: 'house' }), unexpected), 'house');
});

test('a dictionary answer for the base form is reused', async () => {
    const entry = found({ lemma: 'mennä', definitions: [{ text: 'to go', examples: [] }] });
    assert.equal(await baseFormMeaning('mennä', entry, unexpected), 'to go');
});

test('no meaning is given when the base form cannot be translated', async () => {
    assert.equal(await baseFormMeaning('mennä', found({ fallbackTranslation: 'we went' }), async () => found({})), null);
});
