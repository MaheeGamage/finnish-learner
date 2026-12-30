'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import { GAP, judgeAnswer, type WordQuestion } from '@/modules/vocab-test';
import { setUserOverride, useClientConfig } from '@/config/config.client';
import { buildCheck } from '../services/checks';
import { adaptLevel } from '../services/adaptLevel';
import { buildCards, pickPosts, repickAfter, shiftLevel } from '../services/batch';
import { buildPartCards, resumeAt } from '../services/partCards';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout } from '../preferences';
import type { WordMeaning } from '../types';
import { useStory } from './useStory';
import { useWordQuiz } from './useWordQuiz';

/** What the finish card says and offers. The first action is the main one. */
export interface Finish {
  title: string;
  note?: string;
  actions: { label: string; run: () => void }[];
}

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook. It shows one set of cards at a time: the next part of the reader's story, or a
 * few short posts when there is none.
 */
export function useFeed(allPosts: Post[]) {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const { setSize, wordsPerPost, wordsPerPart, questionKinds, postChecks, kinds } = preferences;
  const posts = useMemo(() => allPosts.filter((post) => kinds.includes(post.kind)), [allPosts, kinds]);

  // The reader asked for short posts, though there is story left.
  const [postsInstead, setPostsInstead] = useState(false);
  const story = useStory(preferences.story);
  const part = postsInstead ? null : story.part;

  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), setSize));
  const [batchNumber, setBatchNumber] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Set when the reader picks a level during the set: their choice then beats the automatic one.
  const [levelPicked, setLevelPicked] = useState(false);
  const [lookedUp, setLookedUp] = useState<WordMeaning[]>([]);

  useEffect(() => saveProgress(progress), [progress]);

  const setId = story.loading ? null : part ? `part:${part.rowNumber}` : `posts:${batchNumber}`;
  const wordCount = part ? wordsPerPart : batch.length * wordsPerPost;
  const { quiz, saveAnswer, reload: reloadQuestions } = useWordQuiz(setId, wordCount, questionKinds);

  const cards = useMemo(
    () =>
      part
        ? buildPartCards(part, quiz, wordsPerPart)
        : buildCards(batch, (post) => buildCheck(post, allPosts), quiz, { postChecks, wordsPerPost }),
    [part, batch, allPosts, quiz, postChecks, wordsPerPost, wordsPerPart],
  );

  const answer = (cardId: string, option: string, postId?: string) => {
    setAnswers((prev) => (cardId in prev ? prev : { ...prev, [cardId]: option }));
    if (postId) setProgress((prev) => ({ ...prev, done: [...new Set([...prev.done, postId])] }));
  };

  const answerQuestion = (cardId: string, question: WordQuestion, given: string, postId?: string) => {
    if (cardId in answers) return;
    answer(cardId, given, postId);
    void saveAnswer(question, given);
  };

  /** Called by the layout with the card the reader has got to. Only the story keeps track of it. */
  const reach = (cardId: string) => {
    if (!part) return;
    const at = cards.findIndex((card) => card.id === cardId);
    if (cards[at]?.kind === 'finish') return story.save(part, 'done');
    const card = cards.slice(0, at + 1).filter(({ kind }) => kind === 'story').length;
    if (card > 0) story.save(part, { card, of: cards.filter(({ kind }) => kind === 'story').length });
  };

  /** Moves to `level` now. Posts already read, and those up to `afterId`, stay in place. */
  const changeLevel = (level: Level, afterId?: string) => {
    const done = afterId ? [...new Set([...progress.done, afterId])] : progress.done;
    setBatch(repickAfter(batch, afterId ?? '', posts, level, new Set(done)));
    setProgress({ ...progress, level, done });
    setLevelPicked(true);
  };

  const ratePost = (post: Post, by: -1 | 1) => {
    const level = shiftLevel(post.level, by);
    if (level) changeLevel(level, post.id);
  };

  const clearSet = () => {
    setAnswers({});
    setLookedUp([]);
    setLevelPicked(false);
  };

  const startBatch = (level: Level, done: string[]) => {
    setProgress({ level, done });
    setBatch(pickPosts(posts, level, new Set(done), setSize));
    setBatchNumber((n) => n + 1);
    clearSet();
  };

  /** Loads the story afresh, so a part that was just written, or read on another device, counts. */
  const openStory = () => {
    setPostsInstead(false);
    clearSet();
    void story.reload();
  };

  const openPosts = () => {
    if (part) story.save(part, 'done');
    setPostsInstead(true);
    clearSet();
  };

  const addLookedUp = useCallback((word: string, meaning: string, sentence: string) => {
    const example = sentence.includes(GAP) ? undefined : sentence || undefined;
    setLookedUp((prev) => (prev.some((w) => w.word === word) ? prev : [...prev, { word, meaning, sentence: example }]));
  }, []);

  // What was answered in this set: questions about the texts, and about the reader's own words.
  const checkAnswers = cards.flatMap((card) =>
    card.kind === 'check' && card.id in answers ? [answers[card.id] === card.check.answer] : [],
  );
  const wordAnswers = cards.flatMap((card) =>
    card.kind === 'question' && card.question && card.id in answers
      ? [{ item: card.question.item, right: judgeAnswer(card.question, answers[card.id]) !== 'wrong' }]
      : [],
  );
  const checksRight = checkAnswers.filter(Boolean).length;
  const missed = wordAnswers
    .filter(({ right }) => !right)
    .map(({ item }): WordMeaning => ({ word: item.finnish, meaning: item.translation }));

  // Only questions about the posts say anything about the reading level.
  const nextLevel =
    preferences.autoLevel && !levelPicked && !part
      ? adaptLevel(progress.level, {
          right: checksRight,
          answered: checkAnswers.length,
          posts: batch.length,
          lookups: lookedUp.length,
        })
      : progress.level;

  const morePosts = () => startBatch(nextLevel, [...new Set([...progress.done, ...batch.map((post) => post.id)])]);
  const finishPart = (current: NonNullable<typeof part>): Finish => {
    const title = `Hyvä! You’ve read ${current.title ? `“${current.title}”` : 'this part'}.`;
    const readPosts = { label: 'Read short posts', run: openPosts };
    if (!story.next) return { title, note: 'That’s the last part for now.', actions: [readPosts] };
    return {
      title,
      note: story.next.title && `Next: ${story.next.title}`,
      actions: [{ label: 'Read the next part', run: () => { story.save(current, 'done'); openStory(); } }, readPosts],
    };
  };
  const levelNote = nextLevel > progress.level ? 'That looked easy' : 'That looked hard';
  const finishPosts: Finish = {
    title: 'Hyvä! That’s a full set.',
    note: nextLevel === progress.level ? undefined : `${levelNote}, so the next set is ${nextLevel}.`,
    actions: [
      { label: 'More posts', run: morePosts },
      ...(postsInstead && story.next ? [{ label: 'Back to my story', run: openStory }] : []),
    ],
  };

  return {
    /** Null until it's known what to show. */
    setId,
    cards,
    /** The story part being read, if the set is one. */
    part,
    startAt: part ? resumeAt(part, cards) : undefined,
    caughtUp: story.caughtUp,
    level: progress.level,
    layout: preferences.layout,
    answers,
    lookedUp,
    /** The reader's own words answered wrong in this set. */
    missed,
    isEmpty: !part && batch.length === 0,
    score: {
      right: checksRight + wordAnswers.length - missed.length,
      total: checkAnswers.length + wordAnswers.length,
    },
    finish: part ? finishPart(part) : finishPosts,
    reach,
    answer,
    answerQuestion,
    /** After signing in or connecting a sheet: the story may be there now too. */
    retry: () => {
      if (!part && preferences.story) void story.reload();
      void reloadQuestions();
    },
    changeLevel,
    ratePost,
    addLookedUp,
    setLayout: (layout: Layout) => setUserOverride({ FEED_PREFERENCES: { ...preferences, layout } }),
    startOver: () => startBatch(progress.level, []),
  };
}

export type Feed = ReturnType<typeof useFeed>;
