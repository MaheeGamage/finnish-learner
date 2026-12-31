'use client';

import { useRef, useState } from 'react';
import { translateText } from '@/modules/translation';

type Translation = { status: 'hidden' | 'loading' | 'error' } | { status: 'shown'; text: string };

interface TranslateFooterProps {
  /** The Finnish text to translate. */
  text: string;
  /** Called the first time the translation is shown. */
  onTranslate: () => void;
  /** More actions, at the right. */
  children?: React.ReactNode;
}

/** The end of a text card: its translation on request. */
export default function TranslateFooter({ text, onTranslate, children }: TranslateFooterProps) {
  const [translation, setTranslation] = useState<Translation>({ status: 'hidden' });

  const shownBefore = useRef(false);

  const toggle = async () => {
    if (translation.status === 'shown') return setTranslation({ status: 'hidden' });
    setTranslation({ status: 'loading' });
    try {
      setTranslation({ status: 'shown', text: await translateText(text, 'fi', 'en') });
      if (!shownBefore.current) onTranslate();
      shownBefore.current = true;
    } catch {
      setTranslation({ status: 'error' });
    }
  };

  return (
    <>
      {translation.status === 'shown' && (
        <p className="mt-3 whitespace-pre-wrap border-l-2 border-indigo-200 pl-3 text-gray-600">{translation.text}</p>
      )}
      {translation.status === 'error' && (
        <p className="mt-3 text-sm text-red-700" role="alert">Couldn’t translate this. Try again.</p>
      )}
      <footer className="mt-4 flex flex-wrap items-center gap-x-4 border-t border-gray-100 pt-2 text-sm">
        <button
          type="button"
          onClick={toggle}
          disabled={translation.status === 'loading'}
          className="py-2 font-medium text-indigo-700 hover:underline disabled:opacity-60"
        >
          {translation.status === 'loading' ? 'Translating…' : translation.status === 'shown' ? 'Hide translation' : 'Translate'}
        </button>
        <span className="flex-1" />
        {children}
      </footer>
    </>
  );
}
