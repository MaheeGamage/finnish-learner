import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsStoryRepository } from '@/modules/story/adapters/GoogleSheetsStoryRepository';
import type { StoryResponse } from '@/modules/story/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

const DEFAULT_COUNT = 5;
const MAX_COUNT = 50;

// GET /api/story?count= — the next parts of the story in the user's sheet.
export async function GET(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });

  const count = Number(new URL(request.url).searchParams.get('count') ?? DEFAULT_COUNT);
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    return NextResponse.json({ error: `count must be between 1 and ${MAX_COUNT}` }, { status: 400 });
  }

  try {
    const parts = await createGoogleSheetsStoryRepository(sheetId).list();
    const unread = parts.filter((part) => !part.done);
    return NextResponse.json({
      upNext: unread.slice(0, count),
      caughtUp: parts.length > 0 && unread.length === 0,
    } satisfies StoryResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
