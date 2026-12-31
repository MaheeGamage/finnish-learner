'use client';

import { useRef, useState } from 'react';
import { alternatives } from '../questions/words';

interface TypedAnswerProps {
  answer: string;
  /** What was typed, once answered. */
  given?: string;
  /** Called with an empty string when the learner gives up. */
  onAnswer: (typed: string) => void;
}

/** Type the Finnish word. Has its own ä and ö keys, since many keyboards don't. */
export default function TypedAnswer({ answer, given, onAnswer }: TypedAnswerProps) {
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const answered = given !== undefined;
  const [expected] = alternatives(answer);

  const insert = (letter: string) => {
    const field = input.current;
    const from = field?.selectionStart ?? typed.length;
    const to = field?.selectionEnd ?? typed.length;
    setTyped(typed.slice(0, from) + letter + typed.slice(to));
    // After React has put the new text in, or the cursor would jump to the end.
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(from + 1, from + 1);
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (typed.trim()) onAnswer(typed);
      }}
    >
      <p className="mb-2 text-sm text-gray-600">
        Starts with “{expected[0]}”, {expected.length} letters
      </p>
      <div className="flex gap-2">
        <input
          ref={input}
          lang="fi"
          aria-label="Your answer in Finnish"
          value={given ?? typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={answered}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-lg text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
        />
        {!answered &&
          ['ä', 'ö'].map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => insert(letter)}
              className="w-12 rounded-xl border border-gray-200 text-lg text-gray-800 hover:bg-gray-50"
            >
              {letter}
            </button>
          ))}
      </div>
      {!answered && (
        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={() => onAnswer('')} className="py-2 text-sm font-medium text-gray-600 hover:text-gray-900">
            I don’t know
          </button>
          <button
            type="submit"
            disabled={!typed.trim()}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Check
          </button>
        </div>
      )}
    </form>
  );
}
