'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notify } from '@/modules/notifications';
import {
  fetchWordQuestions,
  judgeAnswer,
  OUTCOME_GRADE,
  submitQuizResult,
  type QuestionKind,
  type WordQuestion,
} from '@/modules/vocab-test';
import type { WordQuiz } from '../types';

// Constants, so cards built from them aren't rebuilt on every render.
const OFF: WordQuiz = { status: 'off' };
const LOADING: WordQuiz = { status: 'loading' };

/**
 * Questions about the reader's own words, `count` of them for each set of cards. A new `setId` gets
 * new ones; null means the set isn't known yet.
 */
export function useWordQuiz(setId: string | null, count: number, kinds: readonly QuestionKind[]) {
  const [loaded, setLoaded] = useState<{ setId: string; quiz: WordQuiz } | null>(null);
  const quiz = count === 0 ? OFF : loaded?.setId === setId ? loaded.quiz : LOADING;

  // Answers still being saved. New questions wait for them, so a word just answered isn't still due.
  const saving = useRef(new Set<Promise<unknown>>());
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    if (setId === null) return;
    const request = ++latestRequest.current;
    setLoaded(null);
    await Promise.all(saving.current);
    const result = await fetchWordQuestions(count, kinds);
    if (request !== latestRequest.current) return; // the reader has moved on to another set
    const none = result.ok ? 'empty' : result.reason;
    setLoaded({
      setId,
      quiz:
        result.ok && result.questions.length > 0
          ? { status: 'ready', questions: result.questions }
          : { status: 'none', reason: none },
    });
  }, [setId, count, kinds]);

  // One request per set. The ref also stops Strict Mode's second run from asking twice.
  const requestedFor = useRef<string | null>(null);
  useEffect(() => {
    if (setId === null || count === 0 || requestedFor.current === setId) return;
    requestedFor.current = setId;
    void load();
  }, [setId, count, load]);

  /** Saves the result to the sheet, as the Test page does. */
  const saveAnswer = async (question: WordQuestion, given: string) => {
    const { rowNumber, lastTested, intervalSeconds, finnish } = question.item;
    const save = submitQuizResult(rowNumber, lastTested, intervalSeconds, OUTCOME_GRADE[judgeAnswer(question, given)]);
    saving.current.add(save);
    const { ok } = await save;
    saving.current.delete(save);
    if (!ok) notify({ variant: 'error', message: `Couldn't save your answer for “${finnish}”` });
  };

  return { quiz, saveAnswer, reload: load };
}
