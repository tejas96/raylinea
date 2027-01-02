'use client';
import { useCarriedWords } from '@raylinea/i18n/react';
import { useServerInsertedHTML } from 'next/navigation';

/** Sends the words of the page's own part along with it, so nothing is fetched before the page answers. */
export function CarriedWords() {
  const fresh = useCarriedWords();
  useServerInsertedHTML(() => {
    const script = fresh();
    if (script === null) return null;
    // biome-ignore lint/security/noDangerouslySetInnerHtml: `wordsScript` leaves no sign in it that could end the script
    return <script dangerouslySetInnerHTML={{ __html: script }} />;
  });
  return null;
}
