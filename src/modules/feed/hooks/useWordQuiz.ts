'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import {
  fetchQuizCards,
  fetchWordQuestions,
  submitQuizResult,
  type Grade,
  type KnowledgeItem,
  type LoadFailure,
  type NamedCard,
  type QuestionKind,
  type ReviewState,
} from '@/modules/vocab-test';
import type { Practice } from '../preferences';
import type { Exercise, WordQuiz } from '../types';

/** The words a set of cards asks for. */
export interface WordRequest {
  /** How many that are due. */
  due: number;
  /** These too, due or not. */
  words: string[];
  practice: Practice;
  /** For questions. */
  kinds: readonly QuestionKind[];
}

// Constants, so cards built from them aren't rebuilt on every render.
const OFF: WordQuiz = { status: 'off' };
const LOADING: WordQuiz = { status: 'loading' };

type Fetched = { ok: true; exercises: Exercise[]; named: NamedCard[] } | { ok: false; reason: LoadFailure };

async function fetchWords({ due, words, practice, kinds }: WordRequest): Promise<Fetched> {
  if (practice === 'questions') {
    const result = await fetchWordQuestions(due, kinds);
    if (!result.ok) return result;
    return { ok: true, exercises: result.questions.map((question) => ({ kind: 'question', question })), named: [] };
  }
  const result = await fetchQuizCards(words, due);
  if (!result.ok) return result;
  return { ok: true, exercises: result.due.map((quizCard) => ({ kind: 'flashcard', quizCard })), named: result.named };
}

/** The reader's own words for each set of cards. A new `setId` gets new ones; null means it isn't known yet. */
export function useWordQuiz(setId: string | null, wanted: WordRequest) {
  const [loaded, setLoaded] = useState<{ setId: string; quiz: WordQuiz } | null>(null);
  const isWanted = wanted.due > 0 || wanted.words.length > 0;
  const quiz = !isWanted ? OFF : loaded?.setId === setId ? loaded.quiz : LOADING;

  // Grades are saved one by one. New words wait for them, so one just answered isn't still due.
  const lastSave = useRef<Promise<unknown>>(Promise.resolve());
  // A word can come up twice in a set. The second grade then builds on what the first one saved.
  const saved = useRef(new Map<number, ReviewState>());
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    if (setId === null) return;
    const request = ++latestRequest.current;
    setLoaded(null);
    await lastSave.current;
    const result = await fetchWords(wanted);
    if (request !== latestRequest.current) return; // the reader has moved on to another set
    saved.current.clear();
    if (!result.ok) return setLoaded({ setId, quiz: { status: 'none', reason: result.reason } });
    const { exercises, named } = result;
    const isEmpty = exercises.length === 0 && named.length === 0;
    setLoaded({ setId, quiz: isEmpty ? { status: 'none', reason: 'empty' } : { status: 'ready', exercises, named } });
  }, [setId, wanted]);

  // One request per set. The ref also stops Strict Mode's second run from asking twice.
  const requestedFor = useRef<string | null>(null);
  useEffect(() => {
    if (setId === null || !isWanted || requestedFor.current === setId) return;
    requestedFor.current = setId;
    void load();
  }, [setId, isWanted, load]);

  /** Fetches a word that was missing, once it's in the sheet. */
  const loadAdded = async (word: string) => {
    const result = await fetchQuizCards([word], 0);
    if (!result.ok) return;
    setLoaded((prev) => {
      if (prev?.setId !== setId || prev.quiz.status !== 'ready') return prev;
      const named = prev.quiz.named.map((entry) => (entry.word === word ? result.named[0] : entry));
      return { ...prev, quiz: { ...prev.quiz, named } };
    });
  };

  /** Saves the grade to the sheet, as the Test page does. */
  const saveGrade = ({ rowNumber, lastTested, intervalSeconds, finnish }: KnowledgeItem, grade: Grade) => {
    lastSave.current = lastSave.current.then(async () => {
      const now = saved.current.get(rowNumber) ?? { lastTested, intervalSeconds };
      const { ok, state } = await submitQuizResult(rowNumber, now.lastTested, now.intervalSeconds, grade);
      if (state) saved.current.set(rowNumber, state);
      if (!ok) notify({ variant: 'error', message: `Couldn't save your answer for “${finnish}”` });
    });
  };

  return { quiz, saveGrade, loadAdded, reload: load };
}
