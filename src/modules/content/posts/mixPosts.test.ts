import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mixPosts } from './mixPosts.ts';
import type { Level, Post } from './types.ts';

const post = (id: string, level: Level): Post => ({ id, level, kind: 'written', author: '', emoji: '', text: '' });

test('sources take turns within each level, keeping their own order', () => {
  const written = [post('w1', 'A1'), post('w2', 'A1'), post('w3', 'A2'), post('w4', 'A2')];
  const story = [post('s1', 'A2'), post('s2', 'A2'), post('s3', 'A2')];
  assert.equal(mixPosts([written, story, []]).map((p) => p.id).join(' '), 'w1 w2 w3 s1 w4 s2 s3');
});

test('no sources, no posts', () => assert.deepEqual(mixPosts([]), []));
