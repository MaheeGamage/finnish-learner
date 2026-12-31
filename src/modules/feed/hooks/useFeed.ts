'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import { GAP, judgeAnswer, OUTCOME_GRADE, type Grade, type QuizCard, type WordQuestion } from '@/modules/vocab-test';
import { setUserOverride, useClientConfig } from '@/config/config.client';
import { buildCheck } from '../services/checks';
import { adaptLevel } from '../services/adaptLevel';
import { buildCards, pickPosts, repickAfter, shiftLevel } from '../services/batch';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout } from '../preferences';
import type { TextCard, WordMeaning } from '../types';
import { useStory } from './useStory';
import { useWordQuiz } from './useWordQuiz';

/** What the finish card says and offers. The first action is the main one. */
export interface Finish {
  title: string;
  notes: string[];
  actions: { label: string; run: () => void }[];
}

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook. It shows one set of cards at a time: the next texts of the reader's story, or
 * short posts when there is none. A text comes back until the reader marks it as done.
 */
export function useFeed(allPosts: Post[]) {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const { setSize, wordsPerText, practice, questionKinds, postChecks, kinds } = preferences;
  const posts = useMemo(() => allPosts.filter((post) => kinds.includes(post.kind)), [allPosts, kinds]);

  // The reader asked for short posts, though there is story left.
  const [postsInstead, setPostsInstead] = useState(false);
  const story = useStory(preferences.story, setSize);
  const isStory = !postsInstead && story.parts.length > 0;

  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), setSize));
  const [batchNumber, setBatchNumber] = useState(0);
  // Ids of story cards marked as done in this set. Posts are in `progress`, the story is in the sheet.
  const [doneParts, setDoneParts] = useState<ReadonlySet<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<Record<string, Grade>>({});
  // Set when the reader picks a level during the set: their choice then beats the automatic one.
  const [levelPicked, setLevelPicked] = useState(false);
  const [lookedUp, setLookedUp] = useState<WordMeaning[]>([]);

  useEffect(() => saveProgress(progress), [progress]);

  const texts = useMemo(
    (): TextCard[] =>
      isStory
        ? story.parts.map((part) => ({ kind: 'story', id: `story:${part.rowNumber}`, part }))
        : batch.map((post) => ({ kind: 'post', id: post.id, post })),
    [isStory, story.parts, batch],
  );

  const setId = story.loading ? null : isStory ? `story:${story.loadNumber}` : `posts:${batchNumber}`;
  const wordCount = texts.length * wordsPerText;
  const { quiz, saveGrade, reload: reloadWords } = useWordQuiz(setId, wordCount, practice, questionKinds);

  const cards = useMemo(
    () => buildCards(texts, (post) => buildCheck(post, allPosts), quiz, { postChecks, wordsPerText }),
    [texts, allPosts, quiz, postChecks, wordsPerText],
  );

  const isDone = (card: TextCard) =>
    card.kind === 'story' ? doneParts.has(card.id) : progress.done.includes(card.id);

  const markDone = async (card: TextCard) => {
    if (isDone(card)) return;
    if (card.kind === 'post') {
      setProgress((prev) => ({ ...prev, done: [...prev.done, card.id] }));
      return;
    }
    // Shown at once, and taken back if it couldn't be saved.
    setDoneParts((prev) => new Set([...prev, card.id]));
    if (await story.saveDone(card.part)) return;
    setDoneParts((prev) => new Set([...prev].filter((id) => id !== card.id)));
  };

  const answer = (cardId: string, option: string) =>
    setAnswers((prev) => (cardId in prev ? prev : { ...prev, [cardId]: option }));

  const answerQuestion = (cardId: string, question: WordQuestion, given: string) => {
    if (cardId in answers) return;
    answer(cardId, given);
    void saveGrade(question.item, OUTCOME_GRADE[judgeAnswer(question, given)]);
  };

  const gradeCard = (cardId: string, { item }: QuizCard, grade: Grade) => {
    if (cardId in grades) return;
    setGrades((prev) => ({ ...prev, [cardId]: grade }));
    void saveGrade(item, grade);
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
    setDoneParts(new Set());
    setAnswers({});
    setGrades({});
    setLookedUp([]);
    setLevelPicked(false);
  };

  const startBatch = (level: Level, done: string[]) => {
    setProgress({ level, done });
    setBatch(pickPosts(posts, level, new Set(done), setSize));
    setBatchNumber((n) => n + 1);
    clearSet();
  };

  /** Loads the story afresh, so what was just written, or read on another device, counts. */
  const openStory = () => {
    setPostsInstead(false);
    clearSet();
    void story.reload();
  };

  const openPosts = () => {
    setPostsInstead(true);
    startBatch(progress.level, progress.done);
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
    card.kind === 'question' && card.id in answers
      ? [{ item: card.question.item, right: judgeAnswer(card.question, answers[card.id]) !== 'wrong' }]
      : [],
  );
  const checksRight = checkAnswers.filter(Boolean).length;
  const missed = [
    ...wordAnswers.filter(({ right }) => !right).map(({ item }) => item),
    ...cards.flatMap((card) => (card.kind === 'flashcard' && grades[card.id] === 'again' ? [card.quizCard.item] : [])),
  ].map((item): WordMeaning => ({ word: item.finnish, meaning: item.translation }));

  // Only questions about the posts say anything about the reading level.
  const nextLevel =
    preferences.autoLevel && !levelPicked && !isStory
      ? adaptLevel(progress.level, {
          right: checksRight,
          answered: checkAnswers.length,
          posts: batch.length,
          lookups: lookedUp.length,
        })
      : progress.level;

  const left = texts.filter((text) => !isDone(text)).length;
  const notes: string[] = [];
  if (left > 0) notes.push(`You haven’t tapped Done on ${left} of these texts, so ${left === 1 ? 'it' : 'they'} will come back.`);
  if (nextLevel !== progress.level) {
    notes.push(`That looked ${nextLevel > progress.level ? 'easy' : 'hard'}, so the next posts are ${nextLevel}.`);
  }

  const showMore = { label: 'Show more', run: isStory ? openStory : () => startBatch(nextLevel, progress.done) };
  const finish: Finish = {
    title: left === 0 ? 'Hyvä! You’ve read all of these.' : 'That’s the end of this set.',
    notes,
    actions: [
      showMore,
      ...(isStory ? [{ label: 'Read short posts', run: openPosts }] : []),
      ...(postsInstead ? [{ label: 'Back to my story', run: openStory }] : []),
    ],
  };

  return {
    /** Null until it's known what to show. */
    setId,
    cards,
    isStory,
    caughtUp: story.caughtUp,
    level: progress.level,
    layout: preferences.layout,
    answers,
    grades,
    lookedUp,
    /** The reader's own words they didn't know in this set. */
    missed,
    isEmpty: texts.length === 0,
    score: {
      right: checksRight + wordAnswers.filter(({ right }) => right).length,
      total: checkAnswers.length + wordAnswers.length,
    },
    finish,
    isDone,
    markDone,
    answer,
    answerQuestion,
    gradeCard,
    /** After signing in or connecting a sheet: the story may be there now too. */
    retry: () => {
      if (!isStory && preferences.story) void story.reload();
      void reloadWords();
    },
    changeLevel,
    ratePost,
    addLookedUp,
    setLayout: (layout: Layout) => setUserOverride({ FEED_PREFERENCES: { ...preferences, layout } }),
    startOver: () => startBatch(progress.level, []),
  };
}

export type Feed = ReturnType<typeof useFeed>;
