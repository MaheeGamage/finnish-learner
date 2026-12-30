'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { parseTextFromUrl } from '@/modules/reader';

const hasText = () => typeof window !== 'undefined' && parseTextFromUrl(window.location.href) !== null;

/**
 * Text links (`/#text=...`) were made for when the reader was the first page. They still work: this
 * passes them on to the reader, and shows its children when there is no text in the address.
 */
export default function TextLinkGate({ children }: { children: ReactNode }) {
  const [linked, setLinked] = useState(hasText);

  // A link opened in a tab that already shows this page changes the address without a reload.
  useEffect(() => {
    const check = () => setLinked(hasText());
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, []);

  useEffect(() => {
    if (linked) window.location.replace(`/read${window.location.search}${window.location.hash}`);
  }, [linked]);

  return linked ? null : <>{children}</>;
}
