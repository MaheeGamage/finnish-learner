import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsFeedRepository } from '@/modules/sheet-feed/adapters/GoogleSheetsFeedRepository';
import type { DoneRequest } from '@/modules/sheet-feed/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';
const MAX_ANSWER_LENGTH = 500;

// POST /api/feed/done — marks an item as done in its row of `Feed`, with what was answered.
export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });

  const { rowNumber, id, answer } = ((await request.json().catch(() => null)) ?? {}) as Partial<DoneRequest>;
  if (!Number.isInteger(rowNumber) || typeof id !== 'string' || !id) {
    return NextResponse.json({ error: 'rowNumber and id are required' }, { status: 400 });
  }
  if (answer !== undefined && (typeof answer !== 'string' || answer.length > MAX_ANSWER_LENGTH)) {
    return NextResponse.json({ error: 'answer must be a short text' }, { status: 400 });
  }

  try {
    const found = await createGoogleSheetsFeedRepository(sheetId).markDone({ rowNumber: rowNumber as number, id }, answer);
    return found
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'This item is no longer in the sheet' }, { status: 409 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
