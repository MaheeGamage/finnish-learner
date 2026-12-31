'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import {
  fetchQuizSession,
  fetchWordQuestions,
  submitQuizResult,
  type Grade,
  type KnowledgeItem,
  type LoadFailure,
  type QuestionKind,
} from '@/modules/vocab-test';
import type { Practice } from '../preferences';
import type { Exercise, WordQuiz } from '../types';

// Constants, so cards built from them aren't rebuilt on every render.
const OFF: WordQuiz = { status: 'off' };
const LOADING: WordQuiz = { status: 'loading' };

async function fetchExercises(
  practice: Practice,
  count: number,
  kinds: readonly QuestionKind[],
): Promise<{ ok: true; exercises: Exercise[] } | { ok: false; reason: LoadFailure }> {
  if (practice === 'cards') {
    const result = await fetchQuizSession(count);
    if (!result.ok) return result;
    return { ok: true, exercises: result.cards.map((quizCard) => ({ kind: 'flashcard', quizCard })) };
  }
  const result = await fetchWordQuestions(count, kinds);
  if (!result.ok) return result;
  return { ok: true, exercises: result.questions.map((question) => ({ kind: 'question', question })) };
}

/**
 * The reader's own words that are due, `count` of them for each set of cards. A new `setId` gets new
 * ones; null means the set isn't known yet.
 */
export function useWordQuiz(
  setId: string | null,
  count: number,
  practice: Practice,
  kinds: readonly QuestionKind[],
) {
  const [loaded, setLoaded] = useState<{ setId: string; quiz: WordQuiz } | null>(null);
  const quiz = count === 0 ? OFF : loaded?.setId === setId ? loaded.quiz : LOADING;

  // Results still being saved. New words wait for them, so one just answered isn't still due.
  const saving = useRef(new Set<Promise<unknown>>());
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    if (setId === null) return;
    const request = ++latestRequest.current;
    setLoaded(null);
    await Promise.all(saving.current);
    const result = await fetchExercises(practice, count, kinds);
    if (request !== latestRequest.current) return; // the reader has moved on to another set
    const none = result.ok ? 'empty' : result.reason;
    setLoaded({
      setId,
      quiz:
        result.ok && result.exercises.length > 0
          ? { status: 'ready', exercises: result.exercises }
          : { status: 'none', reason: none },
    });
  }, [setId, count, practice, kinds]);

  // One request per set. The ref also stops Strict Mode's second run from asking twice.
  const requestedFor = useRef<string | null>(null);
  useEffect(() => {
    if (setId === null || count === 0 || requestedFor.current === setId) return;
    requestedFor.current = setId;
    void load();
  }, [setId, count, load]);

  /** Saves the grade to the sheet, as the Test page does. */
  const saveGrade = async ({ rowNumber, lastTested, intervalSeconds, finnish }: KnowledgeItem, grade: Grade) => {
    const save = submitQuizResult(rowNumber, lastTested, intervalSeconds, grade);
    saving.current.add(save);
    const { ok } = await save;
    saving.current.delete(save);
    if (!ok) notify({ variant: 'error', message: `Couldn't save your answer for “${finnish}”` });
  };

  return { quiz, saveGrade, reload: load };
}
