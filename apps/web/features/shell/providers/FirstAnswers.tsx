'use client';
import { useFirstAnswers } from '@raylinea/data/react';
import { useServerInsertedHTML } from 'next/navigation';

/** Sends what the server read for this page along with the page, so the browser does not ask for it again. */
export function FirstAnswers() {
  const fresh = useFirstAnswers();
  useServerInsertedHTML(() => {
    const script = fresh();
    if (script === null) return null;
    // biome-ignore lint/security/noDangerouslySetInnerHtml: `useFirstAnswers` leaves no sign in it that could end the script
    return <script dangerouslySetInnerHTML={{ __html: script }} />;
  });
  return null;
}
