'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import {
  fetchWordQuestions,
  judgeAnswer,
  OUTCOME_GRADE,
  submitQuizResult,
  type WordQuestion,
} from '@/modules/vocab-test';
import { notify } from '@/modules/notifications';
import { buildCheck } from '../services/checks';
import { setUserOverride, useClientConfig } from '@/config/config.client';
import { adaptLevel } from '../services/adaptLevel';
import { buildCards, pickPosts, repickAfter, shiftLevel } from '../services/batch';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout } from '../preferences';
import type { WordMeaning, WordQuiz } from '../types';

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook.
 */
export function useFeed(allPosts: Post[]) {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const { setSize, wordsPerPost, questionKinds, postChecks, kinds } = preferences;
  const posts = useMemo(() => allPosts.filter((post) => kinds.includes(post.kind)), [allPosts, kinds]);

  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), setSize));
  const [batchNumber, setBatchNumber] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quiz, setQuiz] = useState<WordQuiz>({ status: wordsPerPost > 0 ? 'loading' : 'off' });
  // Set when the reader picks a level during the set: their choice then beats the automatic one.
  const [levelPicked, setLevelPicked] = useState(false);
  const [lookedUp, setLookedUp] = useState<WordMeaning[]>([]);

  useEffect(() => saveProgress(progress), [progress]);

  // Answers still being saved. New questions wait for them, so a word just answered isn't still due.
  const saving = useRef(new Set<Promise<unknown>>());
  const latestRequest = useRef(0);
  const loadQuestions = useCallback(async () => {
    const request = ++latestRequest.current;
    setQuiz({ status: 'loading' });
    await Promise.all(saving.current);
    const result = await fetchWordQuestions(batch.length * wordsPerPost, questionKinds);
    if (request !== latestRequest.current) return; // the reader has moved on to another set
    if (!result.ok) setQuiz({ status: 'none', reason: result.reason });
    else if (result.questions.length === 0) setQuiz({ status: 'none', reason: 'empty' });
    else setQuiz({ status: 'ready', questions: result.questions });
  }, [batch.length, wordsPerPost, questionKinds]);

  // One request per set. The ref also stops Strict Mode's second run from asking twice.
  const requestedFor = useRef(-1);
  useEffect(() => {
    if (requestedFor.current === batchNumber || batch.length === 0 || wordsPerPost === 0) return;
    requestedFor.current = batchNumber;
    void loadQuestions();
  }, [batchNumber, batch.length, wordsPerPost, loadQuestions]);

  const cards = useMemo(
    () => buildCards(batch, (post) => buildCheck(post, allPosts), quiz, { postChecks, wordsPerPost }),
    [batch, allPosts, quiz, postChecks, wordsPerPost],
  );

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

  /** Answers a question about a saved word, and saves the result to the sheet as the Test page does. */
  const answerQuestion = async (cardId: string, postId: string, question: WordQuestion, given: string) => {
    if (cardId in answers) return;
    answer(cardId, postId, given);
    const { rowNumber, lastTested, intervalSeconds, finnish } = question.item;
    const save = submitQuizResult(rowNumber, lastTested, intervalSeconds, OUTCOME_GRADE[judgeAnswer(question, given)]);
    saving.current.add(save);
    const { ok } = await save;
    saving.current.delete(save);
    if (!ok) notify({ variant: 'error', message: `Couldn't save your answer for “${finnish}”` });
  };

  const startBatch = (level: Level, done: string[]) => {
    setProgress({ level, done });
    setBatch(pickPosts(posts, level, new Set(done), setSize));
    setBatchNumber((n) => n + 1);
    setAnswers({});
    setQuiz({ status: wordsPerPost > 0 ? 'loading' : 'off' });
    setLookedUp([]);
    setLevelPicked(false);
  };

  const addLookedUp = useCallback((word: string, meaning: string) => {
    setLookedUp((prev) => (prev.some((w) => w.word === word) ? prev : [...prev, { word, meaning }]));
  }, []);

  // What was answered in this set: questions about the posts, and about the reader's own words.
  const postAnswers = cards.flatMap((card) =>
    card.kind === 'check' && card.id in answers ? [answers[card.id] === card.check.answer] : [],
  );
  const wordAnswers = cards.flatMap((card) =>
    card.kind === 'question' && card.question && card.id in answers
      ? [{ item: card.question.item, right: judgeAnswer(card.question, answers[card.id]) !== 'wrong' }]
      : [],
  );
  const postsRight = postAnswers.filter(Boolean).length;
  const missed = wordAnswers
    .filter(({ right }) => !right)
    .map(({ item }): WordMeaning => ({ word: item.finnish, meaning: item.translation }));

  // Only questions about the posts say anything about the reading level.
  const nextLevel =
    preferences.autoLevel && !levelPicked
      ? adaptLevel(progress.level, {
          right: postsRight,
          answered: postAnswers.length,
          posts: batch.length,
          lookups: lookedUp.length,
        })
      : progress.level;

  return {
    cards,
    level: progress.level,
    /** Where the next set will be, judged from this one so far. */
    nextLevel,
    layout: preferences.layout,
    answers,
    lookedUp,
    /** The reader's own words answered wrong in this set. */
    missed,
    /** Identifies the batch, so a layout can start over when it changes. */
    batchNumber,
    isEmpty: batch.length === 0,
    score: {
      right: postsRight + wordAnswers.length - missed.length,
      total: postAnswers.length + wordAnswers.length,
    },
    answer,
    answerQuestion,
    reloadQuestions: loadQuestions,
    changeLevel,
    ratePost,
    addLookedUp,
    setLayout: (layout: Layout) => setUserOverride({ FEED_PREFERENCES: { ...preferences, layout } }),
    nextBatch: () => startBatch(nextLevel, [...new Set([...progress.done, ...batch.map((post) => post.id)])]),
    startOver: () => startBatch(progress.level, []),
  };
}

export type Feed = ReturnType<typeof useFeed>;
