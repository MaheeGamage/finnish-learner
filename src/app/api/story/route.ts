import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsStoryRepository } from '@/modules/story/adapters/GoogleSheetsStoryRepository';
import type { StoryResponse } from '@/modules/story/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

// GET /api/story — the part to read now and the one after it, from the user's sheet.
export async function GET(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });

  try {
    const parts = await createGoogleSheetsStoryRepository(sheetId).list();
    const unread = parts.filter((part) => !part.done);
    return NextResponse.json({
      upNext: unread.slice(0, 2),
      caughtUp: parts.length > 0 && unread.length === 0,
    } satisfies StoryResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
