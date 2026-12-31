'use client';

import { useMemo } from 'react';
import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { isNote, meaningIn, parseText, type StoryPart } from '@/modules/story';
import Card, { CardHeader } from './Card';
import DoneButton from './DoneButton';
import TranslateFooter from './TranslateFooter';

interface Props {
  part: StoryPart;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
  done: boolean;
  onDone: () => void;
}

/** One text of the reader's story. Notes in English are set apart, and can't be tapped. */
export default function StoryCardView({ part, lookup, onWordTap, done, onDone }: Props) {
  const { text, meanings } = useMemo(() => parseText(part.text), [part.text]);
  const paragraphs = text.split('\n').filter((line) => line.trim());
  const finnish = paragraphs.filter((paragraph) => !isNote(paragraph)).join('\n');
  const title = part.title || part.story || 'My story';
  return (
    <Card>
      <CardHeader emoji="📖" title={title} subtitle={part.story === title ? undefined : part.story} />
      <div className="space-y-3">
        {paragraphs.map((paragraph, i) =>
          isNote(paragraph) ? (
            <p key={i} lang="en" className="border-l-2 border-gray-200 pl-3 text-base leading-relaxed text-gray-600">
              {paragraph.trim().slice(1, -1)}
            </p>
          ) : (
            <TappableText
              key={i}
              id={`${part.rowNumber}:${i}`}
              text={paragraph}
              lookup={lookup}
              onWordTap={onWordTap}
              knownMeaning={(word, sentence) => meaningIn(meanings, word, sentence)}
              className="text-lg leading-relaxed text-gray-800"
            />
          ),
        )}
      </div>
      <TranslateFooter text={finnish}>
        <DoneButton done={done} onDone={onDone} />
      </TranslateFooter>
    </Card>
  );
}
