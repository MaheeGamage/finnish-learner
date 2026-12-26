'use client';

import type { WordLookup } from '@/modules/reader';
import type { Feed } from '../hooks/useFeed';
import type { FeedCard } from '../types';
import PostCardView from './PostCardView';
import CheckCardView from './CheckCardView';
import ReviewCardView from './ReviewCardView';
import FinishCardView from './FinishCardView';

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
    case 'review':
      return (
        <ReviewCardView
          quizCard={card.quizCard}
          grade={feed.grades[card.id]}
          onGrade={(grade) => void feed.gradeReview(card.id, card.quizCard, grade)}
        />
      );
    case 'finish':
      return (
        <FinishCardView
          score={feed.score}
          words={feed.lookedUp}
          level={feed.level}
          nextLevel={feed.nextLevel}
          onMore={feed.nextBatch}
        />
      );
  }
}
