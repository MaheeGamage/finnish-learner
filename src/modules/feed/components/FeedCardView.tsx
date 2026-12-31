'use client';

import { TappableText, type WordLookup, type WordTap } from '@/modules/reader';
import { WordQuestionView } from '@/modules/vocab-test';
import type { Feed } from '../hooks/useFeed';
import type { FeedCard, TextCard } from '../types';
import PostCardView from './PostCardView';
import TextCardView from './TextCardView';
import FlashcardView from './FlashcardView';
import CheckCardView from './CheckCardView';
import FinishCardView from './FinishCardView';
import NoticeCardView from './NoticeCardView';
import Card from './Card';

interface Props {
  card: FeedCard;
  feed: Feed;
  lookup: WordLookup | null;
  onWordTap: (tap: WordTap) => void;
  /** Moves on to the next card. */
  onNext: () => void;
}

/** Connects each kind of card to its view. The views themselves know nothing about the feed. */
export default function FeedCardView({ card, feed, lookup, onWordTap, onNext }: Props) {
  const finishText = (text: TextCard) => {
    void feed.markDone(text);
    onNext();
  };
  switch (card.kind) {
    case 'post':
      return (
        <PostCardView
          post={card.post}
          level={feed.level}
          lookup={lookup}
          onWordTap={onWordTap}
          onRate={(by) => feed.ratePost(card.post, by)}
          done={feed.isDone(card)}
          onDone={() => finishText(card)}
          onTranslate={() => feed.logTranslation(card)}
        />
      );
    case 'text':
      return (
        <TextCardView
          id={card.id}
          item={card.item}
          lookup={lookup}
          onWordTap={onWordTap}
          done={feed.isDone(card)}
          onDone={() => finishText(card)}
          onTranslate={() => feed.logTranslation(card)}
        />
      );
    case 'check':
      return (
        <CheckCardView
          id={card.id}
          about={card.about}
          check={card.check}
          chosen={feed.answers[card.id]}
          onAnswer={(option) => feed.answerCheck(card, option)}
          lookup={lookup}
          onWordTap={onWordTap}
        />
      );
    case 'loading':
      return (
        <Card>
          <p className="flex h-40 animate-pulse items-center justify-center text-gray-600" role="status">
            Getting your words…
          </p>
        </Card>
      );
    case 'flashcard':
      return (
        <FlashcardView
          quizCard={card.quizCard}
          grade={feed.grades[card.id]}
          onGrade={(grade) => {
            feed.gradeWord(card.id, card.quizCard, grade);
            onNext();
          }}
        />
      );
    case 'question': {
      const { id, question } = card;
      return (
        <Card>
          <WordQuestionView
            question={question}
            given={feed.answers[id]}
            onAnswer={(given) => feed.answerQuestion(id, question, given)}
            renderSentence={(sentence) => (
              <TappableText id={id} text={sentence} lookup={lookup} onWordTap={onWordTap} />
            )}
          />
        </Card>
      );
    }
    case 'notice':
      return <NoticeCardView reason={card.reason} onRetry={feed.retry} />;
    case 'finish':
      return (
        <FinishCardView finish={feed.finish} score={feed.score} missed={feed.missed} lookedUp={feed.lookedUp} />
      );
  }
}
