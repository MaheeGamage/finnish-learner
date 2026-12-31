import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createGoogleSheetsLogRepository } from '@/modules/learning-log/adapters/GoogleSheetsLogRepository';
import { isTimestamp, parseEntries } from '@/modules/learning-log/parseEntries';
import type { LogResponse, LookupsResponse } from '@/modules/learning-log/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';

/** The log to use, or the response that says why there is none. */
async function openLog(request: Request) {
  const session = await auth();
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No sheet configured' }, { status: 400 });
  return createGoogleSheetsLogRepository(sheetId);
}

// GET /api/log?since= — the words looked up since a moment, from the user's sheet.
export async function GET(request: Request) {
  const log = await openLog(request);
  if (log instanceof Response) return log;

  const since = new URL(request.url).searchParams.get('since');
  if (!isTimestamp(since)) return NextResponse.json({ error: 'since must be a timestamp' }, { status: 400 });

  try {
    return NextResponse.json({ lookups: await log.lookupsSince(since) } satisfies LookupsResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}

// POST /api/log — adds rows to the `Log` tab, if the user has one.
export async function POST(request: Request) {
  const log = await openLog(request);
  if (log instanceof Response) return log;

  const entries = parseEntries(await request.json().catch(() => null));
  if (!entries) return NextResponse.json({ error: 'Not a list of log entries' }, { status: 400 });

  try {
    return NextResponse.json({ logged: await log.add(entries) } satisfies LogResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
