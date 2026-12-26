'use client';

import { setUserOverride, useClientConfig } from '@/config/config.client';
import type { PostKind } from '@/modules/content';
import { FREQUENCIES, LAYOUTS, SET_SIZES, type FeedPreferences, type Frequency } from '../preferences';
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

/** Every feed preference. Each change is saved at once. */
export default function FeedSettingsPanel() {
  const preferences = useClientConfig((c) => c.FEED_PREFERENCES);
  const save = (change: Partial<FeedPreferences>) =>
    setUserOverride({ FEED_PREFERENCES: { ...preferences, ...change } });

  const toggleKind = (kind: PostKind) =>
    save({ kinds: POST_KINDS.filter((k) => (k === kind) !== preferences.kinds.includes(k)) });

  return (
    <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white px-5 shadow-sm sm:px-6">
      <Row title="Posts in a set">
        <Choice label="Posts in a set" options={SET_SIZES} value={preferences.setSize} onChange={(setSize) => save({ setSize })} />
      </Row>
      <Row title="Quick checks" hint="A question about the post you just read.">
        <Choice
          label="Quick checks"
          options={FREQUENCIES}
          value={preferences.checks}
          onChange={(checks) => save({ checks })}
          labelOf={(v) => FREQUENCY_LABEL[v]}
        />
      </Row>
      <Row title="Saved words" hint="Words due for review from your sheet. Needs sign-in.">
        <Choice
          label="Saved words"
          options={FREQUENCIES}
          value={preferences.savedWords}
          onChange={(savedWords) => save({ savedWords })}
          labelOf={(v) => FREQUENCY_LABEL[v]}
        />
      </Row>
      <Row title="Adjust my level" hint="Moves up when a set was easy and down when it was hard. Uses your quick checks.">
        <Choice
          label="Adjust my level"
          options={['auto', 'manual'] as const}
          value={preferences.autoLevel ? 'auto' : 'manual'}
          onChange={(v) => save({ autoLevel: v === 'auto' })}
          labelOf={(v) => (v === 'auto' ? 'For me' : 'I’ll do it')}
        />
      </Row>
      <Row title="Layout">
        <Choice
          label="Layout"
          options={LAYOUTS}
          value={preferences.layout}
          onChange={(layout) => save({ layout })}
          labelOf={(v) => LAYOUT_VIEWS[v].label}
        />
      </Row>
      <Row title="What to read" hint="Keep at least one.">
        <div className="space-y-1">
          {POST_KINDS.map((kind) => {
            const on = preferences.kinds.includes(kind);
            return (
              <label key={kind} className="flex items-center gap-2 py-1 text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={on}
                  disabled={on && preferences.kinds.length === 1}
                  onChange={() => toggleKind(kind)}
                  className="h-4 w-4 accent-indigo-600"
                />
                {KIND_LABEL[kind]}
              </label>
            );
          })}
        </div>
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
