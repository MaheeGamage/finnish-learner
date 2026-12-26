'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import { fetchQuizSession, submitQuizResult, type Grade, type QuizCard } from '@/modules/vocab-test';
import { notify } from '@/modules/notifications';
import { buildCheck } from '../services/checks';
import { BATCH_SIZE, REVIEWS_PER_BATCH, buildCards, pickPosts, repickAfter, shiftLevel } from '../services/batch';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout, LookedUpWord } from '../types';

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook.
 */
export function useFeed(posts: Post[]) {
  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), BATCH_SIZE));
  const [batchNumber, setBatchNumber] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviews, setReviews] = useState<QuizCard[]>([]);
  const [grades, setGrades] = useState<Record<string, Grade>>({});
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
    const from = batchNumber * REVIEWS_PER_BATCH;
    return buildCards(batch, (post) => buildCheck(post, posts), reviews.slice(from, from + REVIEWS_PER_BATCH));
  }, [batch, batchNumber, posts, reviews]);

  const answer = (cardId: string, postId: string, option: string) => {
    setAnswers((prev) => (cardId in prev ? prev : { ...prev, [cardId]: option }));
    setProgress((prev) => ({ ...prev, done: [...new Set([...prev.done, postId])] }));
  };

  /** Moves to `level` now. Posts already read, and those up to `afterId`, stay in place. */
  const changeLevel = (level: Level, afterId?: string) => {
    const done = afterId ? [...new Set([...progress.done, afterId])] : progress.done;
    setBatch(repickAfter(batch, afterId ?? '', posts, level, new Set(done)));
    setProgress({ ...progress, level, done });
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

  const startBatch = (done: string[]) => {
    setProgress({ ...progress, done });
    setBatch(pickPosts(posts, progress.level, new Set(done), BATCH_SIZE));
    setBatchNumber((n) => n + 1);
    setAnswers({});
    setLookedUp([]);
  };

  const addLookedUp = useCallback((word: string, meaning: string) => {
    setLookedUp((prev) => (prev.some((w) => w.word === word) ? prev : [...prev, { word, meaning }]));
  }, []);

  const answered = cards.filter((card) => card.kind === 'check').filter((card) => card.id in answers);
  return {
    cards,
    level: progress.level,
    layout: progress.layout,
    answers,
    grades,
    lookedUp,
    /** Identifies the batch, so a layout can start over when it changes. */
    batchNumber,
    isEmpty: batch.length === 0,
    score: {
      right: answered.filter((card) => answers[card.id] === card.check.answer).length,
      total: answered.length,
    },
    answer,
    changeLevel,
    ratePost,
    gradeReview,
    addLookedUp,
    setLayout: (layout: Layout) => setProgress((prev) => ({ ...prev, layout })),
    nextBatch: () => startBatch([...new Set([...progress.done, ...batch.map((post) => post.id)])]),
    startOver: () => startBatch([]),
  };
}

export type Feed = ReturnType<typeof useFeed>;
