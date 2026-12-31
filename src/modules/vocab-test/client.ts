import { getVocabSheetId } from '@/modules/vocab-store';
import { getClientConfig } from '@/config/config.client';
import type {
  Grade,
  QuizCard,
  QuizCardsResponse,
  QuizResultRequest,
  QuizResultResponse,
  QuizSessionResponse,
} from './types';
import type { QuestionKind, WordQuestion, WordQuestionsResponse } from './questions/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';
const TUNING_HEADER = 'x-srs-tuning';

// The user's saved SRS settings (task-011), sent to the API so grading/selection use them.
// A sync read is safe here: `ConfigGate` resolves config before any UI that could start a quiz.
const tuningHeader = (): string => JSON.stringify(getClientConfig().SRS_TUNING);

export type LoadFailure = 'no-sheet' | 'unauthenticated' | 'error';
type Failed = { ok: false; reason: LoadFailure };

export type QuizSessionResult = { ok: true; cards: QuizCard[] } | Failed;
export type QuizCardsResult = ({ ok: true } & QuizCardsResponse) | Failed;
export type WordQuestionsResult = { ok: true; questions: WordQuestion[] } | Failed;

/** GETs something built from the user's connected sheet. */
async function getFromSheet<T>(path: string): Promise<{ ok: true; data: T } | Failed> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return { ok: false, reason: 'no-sheet' };
  try {
    const res = await fetch(path, {
      headers: { [SHEET_ID_HEADER]: sheetId, [TUNING_HEADER]: tuningHeader() },
    });
    if (res.status === 401) return { ok: false, reason: 'unauthenticated' };
    if (!res.ok) return { ok: false, reason: 'error' };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

// Client → GET /api/quiz/session. Builds the session queue from the user's connected sheet.
export async function fetchQuizSession(): Promise<QuizSessionResult> {
  const result = await getFromSheet<QuizSessionResponse>('/api/quiz/session');
  return result.ok ? { ok: true, cards: result.data.cards } : result;
}

// Client → GET /api/quiz/cards. The words named, due or not, and `due` others that are due.
export async function fetchQuizCards(words: string[], due: number): Promise<QuizCardsResult> {
  const query = new URLSearchParams([...words.map((word) => ['word', word]), ['due', String(due)]]);
  const result = await getFromSheet<QuizCardsResponse>(`/api/quiz/cards?${query}`);
  return result.ok ? { ok: true, ...result.data } : result;
}

// Client → GET /api/quiz/questions. Questions about the words that are due.
export async function fetchWordQuestions(
  count: number,
  kinds: readonly QuestionKind[],
): Promise<WordQuestionsResult> {
  const query = new URLSearchParams({ count: String(count), kinds: kinds.join(',') });
  const result = await getFromSheet<WordQuestionsResponse>(`/api/quiz/questions?${query}`);
  return result.ok ? { ok: true, questions: result.data.questions } : result;
}

// Client → POST /api/quiz/result. Records one graded card.
export async function submitQuizResult(
  rowNumber: number,
  lastTested: string | null,
  intervalSeconds: number | null,
  grade: Grade,
): Promise<QuizResultResponse> {
  const sheetId = getVocabSheetId();
  if (!sheetId) return { ok: false };
  const payload: QuizResultRequest = { rowNumber, lastTested, intervalSeconds, grade };
  try {
    const res = await fetch('/api/quiz/result', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [SHEET_ID_HEADER]: sheetId,
        [TUNING_HEADER]: tuningHeader(),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as QuizResultResponse;
  } catch {
    return { ok: false };
  }
}
