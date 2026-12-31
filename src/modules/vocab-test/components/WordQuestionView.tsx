'use client';

import type { ReactNode } from 'react';
import { judgeAnswer, type Outcome } from '../questions/judgeAnswer';
import type { QuestionKind, WordQuestion } from '../questions/types';
import AnswerOptions from './AnswerOptions';
import TypedAnswer from './TypedAnswer';

interface WordQuestionViewProps {
  question: WordQuestion;
  /** The answer given, once there is one. */
  given?: string;
  onAnswer: (answer: string) => void;
  /** Lets the host make a gap sentence's words tappable. Plain text by default. */
  renderSentence?: (sentence: string) => ReactNode;
}

const INSTRUCTION: Record<QuestionKind, string> = {
  meaning: 'What does this mean?',
  word: 'Which one is this in Finnish?',
  gap: 'Which word is missing?',
  type: 'Write this in Finnish',
};

const FEEDBACK: Record<Outcome, string> = {
  right: '✅ Oikein!',
  close: 'Almost! Check the spelling:',
  wrong: 'Not quite:',
};

/** One question about one word. Keeps no answer itself, so any screen can host it. */
export default function WordQuestionView({ question, given, onAnswer, renderSentence }: WordQuestionViewProps) {
  const { kind, cue, options, answer, item } = question;
  return (
    <>
      <p className="text-sm text-gray-600">{INSTRUCTION[kind]}</p>
      {kind === 'gap' ? (
        <div className="mt-2 text-lg leading-relaxed text-gray-800">
          {renderSentence ? renderSentence(cue) : <p lang="fi">{cue}</p>}
          <p className="mt-1 text-base text-gray-600">Missing: “{item.translation}”</p>
        </div>
      ) : (
        <p lang={kind === 'meaning' ? 'fi' : 'en'} className="mt-1 text-2xl font-semibold text-gray-900">
          {cue}
        </p>
      )}

      <div className="mt-4">
        {kind === 'type' ? (
          <TypedAnswer answer={answer} given={given} onAnswer={onAnswer} />
        ) : (
          <AnswerOptions
            options={options}
            answer={answer}
            chosen={given}
            onChoose={onAnswer}
            lang={kind === 'meaning' ? 'en' : 'fi'}
          />
        )}
      </div>

      <p className="mt-3 min-h-6 text-gray-700" role="status">
        {given !== undefined && (
          <>
            {FEEDBACK[judgeAnswer(question, given)]} <strong lang="fi">{item.finnish}</strong> – {item.translation}
          </>
        )}
      </p>
    </>
  );
}
