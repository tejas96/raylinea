import { DirectionProvider } from '@base-ui/react/direction-provider';
import { documentLanguageOf } from '@raylinea/i18n';
import { useReader, WordsProvider, type WordsProviderProps } from '@raylinea/i18n/react';
import { type ReactNode, useLayoutEffect, useMemo } from 'react';
import { createFormat } from '../../utils/format';
import { FormatContext } from './use-format';

/**
 * The reader's language and the company's market, for every part. Wrap the app once, inside a `Suspense`.
 * A word is `useT()`, a figure or a date is `useFormat()`.
 */
export function LanguageProvider({ children, ...reader }: WordsProviderProps) {
  return (
    <WordsProvider {...reader}>
      <Reading>{children}</Reading>
    </WordsProvider>
  );
}

/** What the page itself takes from the language: its `<html>`, its direction, its dates. */
function Reading({ children }: { children: ReactNode }) {
  const { language, dir, market } = useReader();
  useLayoutEffect(() => {
    for (const [name, value] of Object.entries(documentLanguageOf(language))) {
      document.documentElement.setAttribute(name, value);
    }
  }, [language]);
  const format = useMemo(
    () => (market === null ? null : createFormat(market, language)),
    [market, language],
  );
  return (
    <DirectionProvider direction={dir}>
      <FormatContext.Provider value={format}>{children}</FormatContext.Provider>
    </DirectionProvider>
  );
}
