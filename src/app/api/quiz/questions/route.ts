import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { loadPosts, splitSentences } from '@/modules/content';
import { getQuizService } from '@/modules/vocab-test/service';
import { parseTuningJson, DEFAULT_TUNING } from '@/modules/vocab-test/settings';
import { buildQuestions } from '@/modules/vocab-test/questions/buildQuestions';
import { QUESTION_KINDS, type WordQuestionsResponse } from '@/modules/vocab-test/questions/types';

const SHEET_ID_HEADER = 'x-vocab-sheet-id';
const TUNING_HEADER = 'x-srs-tuning';
const DEFAULT_COUNT = 10;
const MAX_COUNT = 50;

// GET /api/quiz/questions?count=10&kinds=meaning,gap — questions about the words due in the user's
// sheet. Reads only; answers are saved through /api/quiz/result, like the Test page's.
export async function GET(request: Request) {
  const session = await auth();
  // An expired sign-in that couldn't be renewed still has a session, but can't read the sheet.
  if (!session || session.error) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const sheetId = request.headers.get(SHEET_ID_HEADER);
  if (!sheetId) return NextResponse.json({ error: 'No vocabulary sheet configured' }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const asked = Number(searchParams.get('count'));
  const count = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_COUNT) : DEFAULT_COUNT;
  const wanted = searchParams.get('kinds')?.split(',') ?? [];
  const chosen = QUESTION_KINDS.filter((kind) => wanted.includes(kind));
  const tuning = parseTuningJson(request.headers.get(TUNING_HEADER)) ?? DEFAULT_TUNING;

  try {
    const { repo, mechanism, selector } = getQuizService(sheetId, tuning);
    const [pool, posts] = await Promise.all([repo.getAll(), loadPosts()]);
    const select = (size: number) =>
      selector.select(pool, { size, now: new Date(), dueAt: mechanism.dueAt }).map(({ item }) => item);

    // The usual selection first. The other due words stand by, for any that can't be asked about.
    const questions = buildQuestions([...select(count), ...select(pool.length)], count, {
      pool,
      sentences: posts.flatMap((post) => splitSentences(post.text)),
      kinds: chosen.length > 0 ? chosen : QUESTION_KINDS,
      knownThresholdSeconds: tuning.knownThresholdSeconds,
    });
    return NextResponse.json({ questions } satisfies WordQuestionsResponse);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }
}
