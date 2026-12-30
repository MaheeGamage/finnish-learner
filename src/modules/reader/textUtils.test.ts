import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sentenceAt } from './textUtils.ts';

const sentenceOf = (text: string, word: string) => {
    const tokens = text.split(/(\s+)/g);
    return sentenceAt(tokens, tokens.findIndex((t) => t.includes(word)));
};

test('sentenceAt picks only the sentence around the word', () => {
    const text = 'Laura herää aikaisin. Hän istuu terassilla ja lukee. Aurinko nousee!';
    assert.equal(sentenceOf(text, 'Laura'), 'Laura herää aikaisin.');
    assert.equal(sentenceOf(text, 'terassilla'), 'Hän istuu terassilla ja lukee.');
    assert.equal(sentenceOf(text, 'lukee'), 'Hän istuu terassilla ja lukee.');
    assert.equal(sentenceOf(text, 'nousee'), 'Aurinko nousee!');
});

test('sentenceAt stops at line breaks, so titles stay out', () => {
    assert.equal(sentenceOf('Kesä mökillä\n\nJoka kesä Laura matkustaa.', 'Joka'), 'Joka kesä Laura matkustaa.');
    assert.equal(sentenceOf('Kesä mökillä\n\nJoka kesä Laura matkustaa.', 'mökillä'), 'Kesä mökillä');
});

test('sentenceAt reads through abbreviations and dates', () => {
    const text = 'Juhlimme 6. joulukuuta kotona. Syömme esim. pullaa.';
    assert.equal(sentenceOf(text, 'kotona'), 'Juhlimme 6. joulukuuta kotona.');
    assert.equal(sentenceOf(text, 'pullaa'), 'Syömme esim. pullaa.');
});

test('sentenceAt ends after closing quotes', () => {
    assert.equal(sentenceOf('Hän sanoi: ”Tule tänne!” Sitten hän lähti.', 'lähti'), 'Sitten hän lähti.');
});

test('sentenceAt gives nothing for a very long run of text', () => {
    assert.equal(sentenceOf('sana '.repeat(100), 'sana'), '');
});
