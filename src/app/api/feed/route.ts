import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsFeedRepository } from '@/modules/sheet-feed/adapters/GoogleSheetsFeedRepository';
import { nextItems } from '@/modules/sheet-feed/nextItems';
import type { SheetFeedResponse } from '@/modules/sheet-feed/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

const DEFAULT_COUNT = 5;
const MAX_COUNT = 50;

// GET /api/feed?count= — the next items of the feed in the user's sheet, with up to `count` texts.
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
    const rows = await createGoogleSheetsFeedRepository(sheetId).list();
    const undone = rows.filter(({ done }) => !done).map(({ item }) => item);
    return NextResponse.json({
      upNext: nextItems(undone, count),
      caughtUp: rows.length > 0 && undone.length === 0,
    } satisfies SheetFeedResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
