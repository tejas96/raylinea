import { DirectionProvider } from '@base-ui/react/direction-provider';
import type { FormatPack } from '@raylinea/domain';
import { documentLanguageOf } from '@raylinea/i18n';
import {
  useQuietWords,
  useReader,
  WordsProvider,
  type WordsProviderProps,
} from '@raylinea/i18n/react';
import { type ReactNode, useLayoutEffect, useMemo } from 'react';
import { whenSpare } from '../../primitives/quiet';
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
  useQuietWords(whenSpare);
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

/** A part of a page that writes as another market does: one that somebody only thinks of choosing. */
export function MarketSample({ market, children }: { market: FormatPack; children: ReactNode }) {
  const { language } = useReader();
  const format = useMemo(() => createFormat(market, language), [market, language]);
  return <FormatContext.Provider value={format}>{children}</FormatContext.Provider>;
}
