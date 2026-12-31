'use client';

import { useMemo } from 'react';
import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { isNote, meaningIn, parseText, type TextItem } from '@/modules/sheet-feed';
import Card, { CardHeader } from './Card';
import DoneButton from './DoneButton';
import TranslateFooter from './TranslateFooter';

interface Props {
  id: string;
  item: TextItem;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
  done: boolean;
  onDone: () => void;
  onTranslate: () => void;
}

/** A text from the reader's sheet. Notes in English are set apart, and can't be tapped. */
export default function TextCardView({ id, item, lookup, onWordTap, done, onDone, onTranslate }: Props) {
  const { text, meanings } = useMemo(() => parseText(item.text), [item.text]);
  const paragraphs = text.split('\n').filter((line) => line.trim());
  const finnish = paragraphs.filter((paragraph) => !isNote(paragraph)).join('\n');
  const title = item.title || item.story || 'My text';
  return (
    <Card>
      <CardHeader emoji="📖" title={title} subtitle={item.story === title ? undefined : item.story} />
      <div className="space-y-3">
        {paragraphs.map((paragraph, i) =>
          isNote(paragraph) ? (
            <p key={i} lang="en" className="border-l-2 border-gray-200 pl-3 text-base leading-relaxed text-gray-600">
              {paragraph.trim().slice(1, -1)}
            </p>
          ) : (
            <TappableText
              key={i}
              id={`${id}:${i}`}
              text={paragraph}
              lookup={lookup}
              onWordTap={onWordTap}
              knownMeaning={(word, sentence) => meaningIn(meanings, word, sentence)}
              className="text-lg leading-relaxed text-gray-800"
            />
          ),
        )}
      </div>
      <TranslateFooter text={finnish} onTranslate={onTranslate}>
        <DoneButton done={done} onDone={onDone} />
      </TranslateFooter>
    </Card>
  );
}
