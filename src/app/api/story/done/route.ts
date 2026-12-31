import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsStoryRepository } from '@/modules/story/adapters/GoogleSheetsStoryRepository';
import type { PartRef } from '@/modules/story/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

// POST /api/story/done — marks a part as read, in the `Done` column of its row.
export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });

  const { rowNumber, id } = ((await request.json().catch(() => null)) ?? {}) as Partial<PartRef>;
  if (!Number.isInteger(rowNumber) || typeof id !== 'string' || !id) {
    return NextResponse.json({ error: 'rowNumber and id are required' }, { status: 400 });
  }

  try {
    const found = await createGoogleSheetsStoryRepository(sheetId).markDone({ rowNumber: rowNumber as number, id });
    return found
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'This part is no longer in the sheet' }, { status: 409 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
