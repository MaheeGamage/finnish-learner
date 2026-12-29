'use client';

import { TappableText, type WordLookup } from '@/modules/reader';
import { WordQuestionView } from '@/modules/vocab-test';
import type { Feed } from '../hooks/useFeed';
import type { FeedCard } from '../types';
import PostCardView from './PostCardView';
import CheckCardView from './CheckCardView';
import FinishCardView from './FinishCardView';
import NoticeCardView from './NoticeCardView';
import Card from './Card';

interface Props {
  card: FeedCard;
  feed: Feed;
  lookup: WordLookup | null;
  onWordTap: (textId: string, tokenIndex: number, word: string) => void;
}

/** Connects each kind of card to its view. The views themselves know nothing about the feed. */
export default function FeedCardView({ card, feed, lookup, onWordTap }: Props) {
  switch (card.kind) {
    case 'post':
      return (
        <PostCardView
          post={card.post}
          level={feed.level}
          lookup={lookup}
          onWordTap={onWordTap}
          onRate={(by) => feed.ratePost(card.post, by)}
        />
      );
    case 'check':
      return (
        <CheckCardView
          id={card.id}
          about={card.post.author}
          check={card.check}
          chosen={feed.answers[card.id]}
          onAnswer={(option) => feed.answer(card.id, card.post.id, option)}
          lookup={lookup}
          onWordTap={onWordTap}
        />
      );
    case 'question': {
      const { id, postId, question } = card;
      return (
        <Card>
          {question ? (
            <WordQuestionView
              question={question}
              given={feed.answers[id]}
              onAnswer={(given) => feed.answerQuestion(id, postId, question, given)}
              renderSentence={(sentence) => (
                <TappableText id={id} text={sentence} lookup={lookup} onWordTap={onWordTap} />
              )}
            />
          ) : (
            <p className="flex h-64 animate-pulse items-center justify-center text-gray-600" role="status">
              Getting your words…
            </p>
          )}
        </Card>
      );
    }
    case 'notice':
      return <NoticeCardView reason={card.reason} onRetry={feed.reloadQuestions} />;
    case 'finish':
      return (
        <FinishCardView
          score={feed.score}
          missed={feed.missed}
          lookedUp={feed.lookedUp}
          level={feed.level}
          nextLevel={feed.nextLevel}
          onMore={feed.nextBatch}
        />
      );
  }
}
