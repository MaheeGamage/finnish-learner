'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Level, Post } from '@/modules/content';
import { GAP, judgeAnswer, OUTCOME_GRADE, type Grade, type KnowledgeItem, type QuizCard, type WordQuestion } from '@/modules/vocab-test';
import { setUserOverride, useClientConfig } from '@/config/config.client';
import { buildCheck } from '../services/checks';
import { mergeWords } from '../services/mergeWords';
import { adaptLevel } from '../services/adaptLevel';
import { buildCards, buildSheetCards, cardIdOf, pickPosts, repickAfter, shiftLevel, sourceOf } from '../services/batch';
import { loadProgress, saveProgress, type FeedProgress } from '../storage';
import type { Layout } from '../preferences';
import type { Check, FeedCard, FlashcardsCard, TextCard, WordMeaning } from '../types';
import { useLog } from './useLog';
import { useSheetFeed } from './useSheetFeed';
import { useWordQuiz, type WordRequest } from './useWordQuiz';

/** What the finish card says and offers. The first action is the main one. */
export interface Finish {
  title: string;
  notes: string[];
  actions: { label: string; run: () => void }[];
}

/** A word has one grade per card it comes up in. */
const gradeKey = (cardId: string, { item }: QuizCard): string => `${cardId}:${item.rowNumber}`;

/**
 * All feed state and actions, with no opinion on how it looks. A new design is a new component on
 * top of this hook. It shows one set of cards at a time: what comes next in the feed of the reader's
 * sheet, or short posts when there is none. What isn't done comes back.
 */
export function useFeed(allPosts: Post[]) {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const { setSize, wordsPerText, practice, questionKinds, postChecks, kinds } = preferences;
  const posts = useMemo(() => allPosts.filter((post) => kinds.includes(post.kind)), [allPosts, kinds]);

  // The reader asked for short posts, though there is something left in the sheet.
  const [postsInstead, setPostsInstead] = useState(false);
  const sheet = useSheetFeed(preferences.story, setSize);
  const isFromSheet = !postsInstead && sheet.items.length > 0;

  const [progress, setProgress] = useState<FeedProgress>(loadProgress);
  const [batch, setBatch] = useState(() => pickPosts(posts, progress.level, new Set(progress.done), setSize));
  const [batchNumber, setBatchNumber] = useState(0);
  // Ids of the sheet's cards marked as done by hand in this set. Done posts are in `progress`.
  const [doneCards, setDoneCards] = useState<ReadonlySet<string>>(new Set());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<Record<string, Grade>>({});
  // Set when the reader picks a level during the set: their choice then beats the automatic one.
  const [levelPicked, setLevelPicked] = useState(false);
  const [lookedUp, setLookedUp] = useState<WordMeaning[]>([]);
  // From the sets before this one.
  const [lookedUpBefore, setLookedUpBefore] = useState<WordMeaning[]>([]);
  const { log, lookupsToday } = useLog();

  useEffect(() => saveProgress(progress), [progress]);

  const setId = sheet.loading ? null : isFromSheet ? `sheet:${sheet.loadNumber}` : `posts:${batchNumber}`;
  const wanted = useMemo((): WordRequest => {
    if (!isFromSheet) return { due: batch.length * wordsPerText, words: [], practice, kinds: questionKinds };
    const rows = sheet.items.flatMap((item) => (item.kind === 'anki' ? [item] : []));
    return {
      due: rows.reduce((sum, { due }) => sum + due, 0),
      words: [...new Set(rows.flatMap(({ words }) => words))],
      practice: 'cards',
      kinds: [],
    };
  }, [isFromSheet, sheet.items, batch.length, wordsPerText, practice, questionKinds]);
  const { quiz, saveGrade, loadAdded, reload: reloadWords } = useWordQuiz(setId, wanted);

  const cards = useMemo(
    () =>
      isFromSheet
        ? buildSheetCards(sheet.items, quiz)
        : buildCards(batch, (post) => buildCheck(post, allPosts), quiz, { postChecks, wordsPerPost: wordsPerText }),
    [isFromSheet, sheet.items, batch, allPosts, quiz, postChecks, wordsPerText],
  );

  const areGraded = ({ id, quizCards, missing }: FlashcardsCard, given: Record<string, Grade>): boolean =>
    missing.length === 0 && quizCards.every((quizCard) => gradeKey(id, quizCard) in given);

  /** Cards with nothing to do count as done. */
  const isDone = (card: FeedCard): boolean => {
    switch (card.kind) {
      case 'post':
        return progress.done.includes(card.id);
      case 'text':
        return doneCards.has(card.id);
      case 'flashcards':
        return doneCards.has(card.id) || areGraded(card, grades);
      case 'check':
      case 'question':
        return card.id in answers;
      default:
        return true;
    }
  };

  /** The row of the sheet's feed that a card shows, if that is where it comes from. */
  const rowOf = (cardId: string) => (isFromSheet ? sheet.items.find((item) => cardIdOf(item) === cardId) : undefined);

  /** For a text that was read, or flashcards with words to leave out. */
  const markDone = async (card: TextCard | FlashcardsCard) => {
    if (isDone(card)) return;
    if (card.kind === 'post') {
      setProgress((prev) => ({ ...prev, done: [...prev.done, card.id] }));
      return;
    }
    const row = rowOf(card.id);
    if (!row) return;
    // Shown at once, and taken back if it couldn't be saved.
    setDoneCards((prev) => new Set([...prev, card.id]));
    if (await sheet.save(row, true)) return;
    setDoneCards((prev) => new Set([...prev].filter((id) => id !== card.id)));
  };

  /** Saves how well a word was known: with the word, as the Test page does, and in the log. */
  const saveWord = (item: KnowledgeItem, grade: Grade, given = '') => {
    saveGrade(item, grade);
    log({ type: 'anki', item: '', about: item.finnish, answer: given, result: grade, sentence: '' });
  };

  const answerCheck = ({ id, source, check }: { id: string; source: string; check: Check }, option: string) => {
    if (id in answers) return;
    setAnswers((prev) => ({ ...prev, [id]: option }));
    const row = rowOf(id);
    if (row) void sheet.save(row, true, option);
    const result = option === check.answer ? 'right' : 'wrong';
    log({ type: 'quiz', item: source, about: check.prompt, answer: option, result, sentence: check.sentence ?? '' });
  };

  const answerQuestion = (cardId: string, question: WordQuestion, given: string) => {
    if (cardId in answers) return;
    setAnswers((prev) => ({ ...prev, [cardId]: given }));
    saveWord(question.item, OUTCOME_GRADE[judgeAnswer(question, given)], given);
  };

  /** True when that was the last word of the card. */
  const gradeWord = (card: FlashcardsCard, quizCard: QuizCard, grade: Grade): boolean => {
    const key = gradeKey(card.id, quizCard);
    if (key in grades) return false;
    const given = { ...grades, [key]: grade };
    setGrades(given);
    saveWord(quizCard.item, grade);

    const isLast = areGraded(card, given);
    const row = rowOf(card.id);
    if (row?.kind === 'anki') {
      const answers = card.quizCards.flatMap((other) => {
        const its = given[gradeKey(card.id, other)];
        return its ? [`${other.item.finnish}: ${its}`] : [];
      });
      void sheet.save(row, isLast, [row.answer, ...answers].filter(Boolean).join(', '));
    }
    return isLast;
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
    setDoneCards(new Set());
    setAnswers({});
    setGrades({});
    setLookedUpBefore(mergeWords(lookedUp, lookedUpBefore));
    setLookedUp([]);
    setLevelPicked(false);
  };

  const startBatch = (level: Level, done: string[]) => {
    setProgress({ level, done });
    setBatch(pickPosts(posts, level, new Set(done), setSize));
    setBatchNumber((n) => n + 1);
    clearSet();
  };

  /** Loads the sheet's feed afresh, so what was just written, or done on another device, counts. */
  const openSheet = () => {
    setPostsInstead(false);
    clearSet();
    void sheet.reload();
  };

  const openPosts = () => {
    setPostsInstead(true);
    startBatch(progress.level, progress.done);
  };

  const addLookedUp = useCallback(
    ({ word, meaning, sentence, textId }: { word: string; meaning: string; sentence: string; textId: string }) => {
      if (lookedUp.some((w) => w.word === word)) return;
      const example = sentence.includes(GAP) ? '' : sentence;
      setLookedUp((prev) => mergeWords(prev, [{ word, meaning, sentence: example || undefined }]));
      log({ type: 'lookup', item: sourceOf(textId, cards), about: word, answer: meaning, result: '', sentence: example });
    },
    [lookedUp, cards, log],
  );

  const logTranslation = ({ id }: TextCard) =>
    log({ type: 'translate', item: sourceOf(id, cards), about: '', answer: '', result: '', sentence: '' });

  // This set's first, then the rest of today, also from other devices and before a refresh.
  const allLookedUp = useMemo(() => {
    const fromLog = lookupsToday.map(({ about, answer, sentence }) => ({
      word: about,
      meaning: answer,
      sentence: sentence || undefined,
    }));
    return mergeWords(lookedUp, lookedUpBefore, fromLog);
  }, [lookedUp, lookedUpBefore, lookupsToday]);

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
    ...cards.flatMap((card) => 
      card.kind === 'flashcards'
        ? card.quizCards.filter((quizCard) => grades[gradeKey(card.id, quizCard)] === 'again').map(({ item }) => item)
        : [],
    ),
  ].map((item): WordMeaning => ({ word: item.finnish, meaning: item.translation }));

  // Only questions about the posts say anything about the reading level.
  const nextLevel =
    preferences.autoLevel && !levelPicked && !isFromSheet
      ? adaptLevel(progress.level, {
          right: checksRight,
          answered: checkAnswers.length,
          posts: batch.length,
          lookups: lookedUp.length,
        })
      : progress.level;

  // Everything in the sheet's feed waits to be done. Between short posts, only the posts do.
  const left = cards.filter((card) => (isFromSheet || card.kind === 'post') && !isDone(card)).length;
  const notes: string[] = [];
  if (left > 0) notes.push(`${left} of these ${left === 1 ? 'isn’t done yet, so it' : 'aren’t done yet, so they'} will come back.`);
  if (nextLevel !== progress.level) {
    notes.push(`That looked ${nextLevel > progress.level ? 'easy' : 'hard'}, so the next posts are ${nextLevel}.`);
  }

  const showMore = { label: 'Show more', run: isFromSheet ? openSheet : () => startBatch(nextLevel, progress.done) };
  const finish: Finish = {
    title: left === 0 ? 'Hyvä! You’ve done all of these.' : 'That’s the end of this set.',
    notes,
    actions: [
      showMore,
      ...(isFromSheet ? [{ label: 'Read short posts', run: openPosts }] : []),
      ...(postsInstead ? [{ label: 'Back to my feed', run: openSheet }] : []),
    ],
  };

  return {
    /** Null until it's known what to show. */
    setId,
    cards,
    isFromSheet,
    caughtUp: sheet.caughtUp,
    level: progress.level,
    layout: preferences.layout,
    answers,
    gradeOf: (card: FlashcardsCard, quizCard: QuizCard): Grade | undefined => grades[gradeKey(card.id, quizCard)],
    /** Words looked up today, this set's first. */
    lookedUp: allLookedUp,
    /** The reader's own words they didn't know in this set. */
    missed,
    isEmpty: !isFromSheet && batch.length === 0,
    score: {
      right: checksRight + wordAnswers.filter(({ right }) => right).length,
      total: checkAnswers.length + wordAnswers.length,
    },
    finish,
    isDone,
    markDone,
    answerCheck,
    answerQuestion,
    gradeWord,
    /** Call when a word that was missing has been added to the sheet. */
    loadAdded,
    /** After signing in or connecting a sheet: its feed may be there now too. */
    retry: () => {
      if (!isFromSheet && preferences.story) void sheet.reload();
      void reloadWords();
    },
    changeLevel,
    ratePost,
    addLookedUp,
    logTranslation,
    setLayout: (layout: Layout) => setUserOverride({ FEED_PREFERENCES: { ...preferences, layout } }),
    startOver: () => startBatch(progress.level, []),
  };
}

export type Feed = ReturnType<typeof useFeed>;
