'use client';

import { setUserOverride, useClientConfig } from '@/config/config.client';
import type { PostKind } from '@/modules/content';
import { QUESTION_KINDS, type QuestionKind } from '@/modules/vocab-test';
import {
  FREQUENCIES,
  LAYOUTS,
  PRACTICES,
  SET_SIZES,
  WORDS_PER_TEXT,
  type FeedPreferences,
  type Frequency,
  type Practice,
} from '../preferences';
// Not the content barrel: it also exports file readers, which can't be bundled for the browser.
import { POST_KINDS } from '../../content/posts/types';
import Choice from './Choice';
import { LAYOUT_VIEWS } from './layouts';

const FREQUENCY_LABEL: Record<Frequency, string> = { 1: 'Every post', 2: 'Every 2nd', 0: 'Never' };

const KIND_LABEL: Record<PostKind, string> = {
  written: 'Short posts (all levels)',
  story: 'Library stories (A2)',
  news: 'Yle easy news (B1)',
};

const PRACTICE_LABEL: Record<Practice, string> = { cards: 'Flashcards', questions: 'Questions' };

const QUESTION_LABEL: Record<QuestionKind, string> = {
  meaning: 'Choose the meaning',
  word: 'Choose the Finnish word',
  gap: 'Missing word in a sentence',
  type: 'Type the word',
};

/** Every feed preference. Each change is saved at once. */
export default function FeedSettingsPanel() {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const save = (change: Partial<FeedPreferences>) =>
    setUserOverride({ FEED_PREFERENCES: { ...preferences, ...change } });
  const practisesWords = preferences.story || preferences.wordsPerText > 0;

  return (
    <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white px-5 shadow-sm sm:px-6">
      <Row title="My feed" hint="Opens with what comes next in your sheet’s “Feed” tab, in the order you gave it.">
        <Choice
          label="My feed"
          options={['first', 'off'] as const}
          value={preferences.story ? 'first' : 'off'}
          onChange={(v) => save({ story: v === 'first' })}
          labelOf={(v) => (v === 'first' ? 'First' : 'Off')}
        />
      </Row>
      <Row title="Texts in a set" hint="How many to show before a break.">
        <Choice label="Texts in a set" options={SET_SIZES} value={preferences.setSize} onChange={(setSize) => save({ setSize })} />
      </Row>
      <Row title="My words after each post" hint="Only for the short posts. In your own feed, put “anki” where you want one.">
        <Choice
          label="My words after each post"
          options={WORDS_PER_TEXT}
          value={preferences.wordsPerText}
          onChange={(wordsPerText) => save({ wordsPerText })}
          labelOf={(v) => (v === 0 ? 'None' : String(v))}
        />
      </Row>
      {practisesWords && (
        <Row title="Practise my words with" hint="Flashcards are the ones from the Test page.">
          <Choice
            label="Practise my words with"
            options={PRACTICES}
            value={preferences.practice}
            onChange={(practice) => save({ practice })}
            labelOf={(v) => PRACTICE_LABEL[v]}
          />
        </Row>
      )}
      {practisesWords && preferences.practice === 'questions' && (
        <Row title="Kinds of question" hint="New words get easier ones, words you know well harder ones. Keep at least one.">
          <Checklist
            options={QUESTION_KINDS}
            value={preferences.questionKinds}
            onChange={(questionKinds) => save({ questionKinds })}
            labelOf={(kind) => QUESTION_LABEL[kind]}
          />
        </Row>
      )}
      <Row title="Questions about the post" hint="Checks that you understood it. These are written in advance.">
        <Choice
          label="Questions about the post"
          options={FREQUENCIES}
          value={preferences.postChecks}
          onChange={(postChecks) => save({ postChecks })}
          labelOf={(v) => FREQUENCY_LABEL[v]}
        />
      </Row>
      {/* Only questions about the posts show whether the level fits. */}
      {preferences.postChecks !== 0 && (
        <Row title="Adjust my level" hint="Moves up when a set was easy and down when it was hard.">
          <Choice
            label="Adjust my level"
            options={['auto', 'manual'] as const}
            value={preferences.autoLevel ? 'auto' : 'manual'}
            onChange={(v) => save({ autoLevel: v === 'auto' })}
            labelOf={(v) => (v === 'auto' ? 'For me' : 'I’ll do it')}
          />
        </Row>
      )}
      <Row title="Layout">
        <Choice
          label="Layout"
          options={LAYOUTS}
          value={preferences.layout}
          onChange={(layout) => save({ layout })}
          labelOf={(v) => LAYOUT_VIEWS[v].label}
        />
      </Row>
      <Row title="Which posts" hint="Keep at least one.">
        <Checklist
          options={POST_KINDS}
          value={preferences.kinds}
          onChange={(kinds) => save({ kinds })}
          labelOf={(kind) => KIND_LABEL[kind]}
        />
      </Row>
    </div>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0 max-w-xs">
        <p className="text-sm font-medium text-gray-900">{title}</p>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

interface ChecklistProps<T extends string> {
  options: readonly T[];
  value: T[];
  onChange: (value: T[]) => void;
  labelOf: (option: T) => string;
}

/** Pick any number, but at least one: the last one left can't be turned off. */
function Checklist<T extends string>({ options, value, onChange, labelOf }: ChecklistProps<T>) {
  return (
    <div className="space-y-1">
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <label key={option} className="flex items-center gap-2 py-1 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={on}
              disabled={on && value.length === 1}
              onChange={() => onChange(options.filter((o) => (o === option) !== value.includes(o)))}
              className="h-4 w-4 accent-indigo-600"
            />
            {labelOf(option)}
          </label>
        );
      })}
    </div>
  );
}
