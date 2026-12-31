import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { pickCards } from '@/modules/vocab-test/pickCards';
import { getQuizService } from '@/modules/vocab-test/service';
import { parseTuningJson, DEFAULT_TUNING } from '@/modules/vocab-test/settings';
import type { QuizCardsResponse } from '@/modules/vocab-test/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';
const TUNING_HEADER = 'x-srs-tuning';
const MAX_CARDS = 100;

// GET /api/quiz/cards?word=lahja&word=kaula&due=3 — flashcards for the words named, and for others
// that are due. Reads only; grades are saved through /api/quiz/result.
export async function GET(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No vocabulary sheet configured' }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const words = searchParams.getAll('word');
  const due = Number(searchParams.get('due') ?? 0);
  if (!Number.isInteger(due) || due < 0 || due > MAX_CARDS || words.length > MAX_CARDS) {
    return NextResponse.json({ error: `At most ${MAX_CARDS} words, and due as a whole number` }, { status: 400 });
  }
  const tuning = parseTuningJson(request.headers.get(TUNING_HEADER)) ?? DEFAULT_TUNING;

  try {
    const { repo, mechanism, selector } = getQuizService(sheetId, tuning);
    const options = { now: new Date(), dueAt: mechanism.dueAt };
    return NextResponse.json(pickCards(await repo.getAll(), words, due, selector, options) satisfies QuizCardsResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
