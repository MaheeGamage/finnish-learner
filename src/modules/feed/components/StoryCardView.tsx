'use client';

import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { isNote, meaningIn } from '@/modules/story';
import type { StoryPiece } from '../types';
import Card, { CardHeader } from './Card';
import TranslateFooter from './TranslateFooter';

interface Props {
  piece: StoryPiece;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
}

/** A piece of the reader's story. Notes in English are set apart, and can't be tapped. */
export default function StoryCardView({ piece, lookup, onWordTap }: Props) {
  const { id, author, badge, text, meanings } = piece;
  const paragraphs = text.split('\n').filter((line) => line.trim());
  const finnish = paragraphs.filter((paragraph) => !isNote(paragraph)).join('\n');
  return (
    <Card>
      <CardHeader emoji="📖" author={author} badge={badge} />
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
      {finnish && <TranslateFooter text={finnish} />}
    </Card>
  );
}
