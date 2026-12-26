'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import { fetchQuizSession, submitQuizResult, type Grade, type QuizCard } from '@/modules/vocab-test';
import { notify } from '@/modules/notifications';
import { buildCheck } from '../services/checks';
import { setUserOverride, useClientConfig } from '@/config/config.client';
import { adaptLevel } from '../services/adaptLevel';
import { buildCards, countAt, pickPosts, repickAfter, shiftLevel } from '../services/batch';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout } from '../preferences';
import type { LookedUpWord } from '../types';

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook.
 */
export function useFeed(allPosts: Post[]) {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const { setSize, checks, savedWords, kinds } = preferences;
  const posts = useMemo(() => allPosts.filter((post) => kinds.includes(post.kind)), [allPosts, kinds]);

  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), setSize));
  const [batchNumber, setBatchNumber] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviews, setReviews] = useState<QuizCard[]>([]);
  const [grades, setGrades] = useState<Record<string, Grade>>({});
  // Set when the reader picks a level during the set: their choice then beats the automatic one.
  const [levelPicked, setLevelPicked] = useState(false);
  const [lookedUp, setLookedUp] = useState<LookedUpWord[]>([]);

  useEffect(() => saveProgress(progress), [progress]);

  // Saved words that are due. Without a sheet or a sign-in there are none, and the feed simply has
  // no review cards. The ref stops Strict Mode's second run from fetching twice.
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    void fetchQuizSession().then((result) => result.ok && setReviews(result.cards));
  }, []);

  const cards = useMemo(() => {
    const from = batchNumber * countAt(savedWords, setSize);
    return buildCards(batch, (post) => buildCheck(post, allPosts), reviews.slice(from), { checks, savedWords });
  }, [batch, batchNumber, allPosts, reviews, checks, savedWords, setSize]);

  const answer = (cardId: string, postId: string, option: string) => {
    setAnswers((prev) => (cardId in prev ? prev : { ...prev, [cardId]: option }));
    setProgress((prev) => ({ ...prev, done: [...new Set([...prev.done, postId])] }));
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

  const gradeReview = async (cardId: string, { item }: QuizCard, grade: Grade) => {
    setGrades((prev) => ({ ...prev, [cardId]: grade }));
    const { ok } = await submitQuizResult(item.rowNumber, item.lastTested, item.intervalSeconds, grade);
    if (!ok) notify({ variant: 'error', message: `Couldn't save your answer for “${item.finnish}”` });
  };

  const startBatch = (level: Level, done: string[]) => {
    setProgress({ level, done });
    setBatch(pickPosts(posts, level, new Set(done), setSize));
    setBatchNumber((n) => n + 1);
    setAnswers({});
    setLookedUp([]);
    setLevelPicked(false);
  };

  const addLookedUp = useCallback((word: string, meaning: string) => {
    setLookedUp((prev) => (prev.some((w) => w.word === word) ? prev : [...prev, { word, meaning }]));
  }, []);

  const answered = cards.filter((card) => card.kind === 'check').filter((card) => card.id in answers);
  const right = answered.filter((card) => answers[card.id] === card.check.answer).length;
  const nextLevel =
    preferences.autoLevel && !levelPicked
      ? adaptLevel(progress.level, { right, answered: answered.length, posts: batch.length, lookups: lookedUp.length })
      : progress.level;

  return {
    cards,
    level: progress.level,
    /** Where the next set will be, judged from this one so far. */
    nextLevel,
    layout: preferences.layout,
    answers,
    grades,
    lookedUp,
    /** Identifies the batch, so a layout can start over when it changes. */
    batchNumber,
    isEmpty: batch.length === 0,
    score: { right, total: answered.length },
    answer,
    changeLevel,
    ratePost,
    gradeReview,
    addLookedUp,
    setLayout: (layout: Layout) => setUserOverride({ FEED_PREFERENCES: { ...preferences, layout } }),
    nextBatch: () => startBatch(nextLevel, [...new Set([...progress.done, ...batch.map((post) => post.id)])]),
    startOver: () => startBatch(progress.level, []),
  };
}

export type Feed = ReturnType<typeof useFeed>;
