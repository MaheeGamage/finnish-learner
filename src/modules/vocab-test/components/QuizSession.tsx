'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchQuizSession, submitQuizResult } from '../client';
import QuizCardView, { GRADES } from './QuizCardView';
import type { Grade, QuizCard } from '../types';

type Phase = 'loading' | 'no-sheet' | 'unauthenticated' | 'error' | 'empty' | 'active' | 'done';

export default function QuizSession() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [cards, setCards] = useState<QuizCard[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const load = useCallback(async () => {
    setPhase('loading');
    setCards([]);
    setIndex(0);
    setRevealed(false);
    setReviewed(0);
    const result = await fetchQuizSession();
    if (!result.ok) {
      setPhase(result.reason === 'no-sheet' ? 'no-sheet' : result.reason === 'unauthenticated' ? 'unauthenticated' : 'error');
      return;
    }
    if (result.cards.length === 0) {
      setPhase('empty');
      return;
    }
    setCards(result.cards);
    setPhase('active');
  }, []);

  // Load once on mount. The ref guard stops React Strict Mode's double-invoke (dev only) from
  // firing two /api/quiz/session requests; the "New session" / "Try again" buttons call load()
  // directly, so refetching still works.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    load();
  }, [load]);

  const grade = useCallback(
    (g: Grade) => {
      const card = cards[index];
      if (!card) return;
      // Fire-and-forget write; advancing shouldn't wait on the network.
      void submitQuizResult(card.item.rowNumber, card.item.lastTested, card.item.intervalSeconds, g);
      setReviewed((n) => n + 1);
      const next = index + 1;
      if (next >= cards.length) {
        setPhase('done');
      } else {
        setIndex(next);
        setRevealed(false);
      }
    },
    [cards, index],
  );

  // Keyboard: space/enter reveals; 1–4 grade once revealed.
  useEffect(() => {
    if (phase !== 'active') return;
    const onKey = (e: KeyboardEvent) => {
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed) {
        const match = GRADES.find((g) => g.key === e.key);
        if (match) grade(match.grade);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, revealed, grade]);

  if (phase === 'loading') {
    return (
      <Centered>
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-indigo-600"
          role="status"
          aria-label="Loading"
        />
        <p className="mt-3 text-sm text-gray-500">Loading your quiz…</p>
      </Centered>
    );
  }

  if (phase === 'no-sheet') {
    return (
      <Centered>
        <p className="text-gray-700">Connect a vocabulary sheet to start a quiz.</p>
        <p className="mt-1 text-sm text-gray-500">Use the “No sheet” button in the top bar.</p>
      </Centered>
    );
  }

  if (phase === 'unauthenticated') {
    return (
      <Centered>
        <p className="text-gray-700">Sign in to start a quiz.</p>
        <p className="mt-1 text-sm text-gray-500">Use “Sign in” in the top bar.</p>
      </Centered>
    );
  }

  if (phase === 'error') {
    return (
      <Centered>
        <p className="text-gray-700">Couldn’t load your quiz.</p>
        <button onClick={load} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Try again
        </button>
      </Centered>
    );
  }

  if (phase === 'empty') {
    return (
      <Centered>
        <p className="text-2xl">🎉</p>
        <p className="mt-2 text-gray-700">Nothing to review right now.</p>
        <p className="mt-1 text-sm text-gray-500">Save more words while reading, or check back later.</p>
        <Link href="/read" className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Back to reading
        </Link>
      </Centered>
    );
  }

  if (phase === 'done') {
    return (
      <Centered>
        <p className="text-2xl">✅</p>
        <p className="mt-2 text-gray-800">Session complete — {reviewed} {reviewed === 1 ? 'card' : 'cards'} reviewed.</p>
        <div className="mt-4 flex gap-3">
          <button onClick={load} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            New session
          </button>
          <Link href="/read" className="rounded-xl px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
            Back to reading
          </Link>
        </div>
      </Centered>
    );
  }

  // active
  const card = cards[index];
  const progress = ((index + (revealed ? 0.5 : 0)) / cards.length) * 100;

  return (
    <div className="mx-auto w-full max-w-xl">
      {/* progress */}
      <div className="mb-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <span className="shrink-0 text-sm text-gray-500">
          {index + 1} / {cards.length}
        </span>
      </div>

      <QuizCardView card={card} revealed={revealed} onReveal={() => setRevealed(true)} onGrade={grade} showShortcuts />
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center">{children}</div>;
}
