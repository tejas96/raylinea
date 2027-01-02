import type { UiLanguage } from '@raylinea/contracts';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

const nothing = () => () => null;

/** Written out one by one: only so does Next know which file each of them is. */
const FILES: Readonly<Record<UiLanguage, ComponentType>> = {
  en: dynamic(() => import('@raylinea/i18n/words/en').then(nothing)),
  'en-US': dynamic(() => import('@raylinea/i18n/words/en-US').then(nothing)),
  hi: dynamic(() => import('@raylinea/i18n/words/hi').then(nothing)),
  mr: dynamic(() => import('@raylinea/i18n/words/mr').then(nothing)),
  de: dynamic(() => import('@raylinea/i18n/words/de').then(nothing)),
};

/**
 * Draws nothing. The page cannot answer before its words are there, and the server names their file in the
 * page with this: so the file comes beside the code, and not after it.
 */
export function WordsAhead({ language }: { language: UiLanguage }) {
  const File = FILES[language];
  return <File />;
}
