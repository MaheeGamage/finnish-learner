import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsStoryRepository } from '@/modules/story/adapters/GoogleSheetsStoryRepository';
import type { Progress, StoryProgressRequest } from '@/modules/story/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

const isPositiveInt = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

function parseProgress(raw: unknown): Progress | null {
  if (raw === 'done') return raw;
  const { card, of } = (raw ?? {}) as { card?: unknown; of?: unknown };
  return isPositiveInt(card) && isPositiveInt(of) && card <= of ? { card, of } : null;
}

// POST /api/story/progress — saves how far a part was read, in the `Read` column of its row.
export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });

  const body = (await request.json().catch(() => null)) as Partial<StoryProgressRequest> | null;
  const progress = parseProgress(body?.progress);
  if (!isPositiveInt(body?.rowNumber) || typeof body?.text !== 'string' || !progress) {
    return NextResponse.json({ error: 'rowNumber, text and progress are required' }, { status: 400 });
  }

  try {
    const { rowNumber, text } = body;
    const found = await createGoogleSheetsStoryRepository(sheetId).saveProgress({ rowNumber, text }, progress);
    return found
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'This part is no longer in the sheet' }, { status: 409 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
