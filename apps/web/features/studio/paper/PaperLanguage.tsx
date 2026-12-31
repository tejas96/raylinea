'use client';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { RaylineaI18nProvider } from '@raylinea/i18n/react';
import { MarketProvider, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { usePaperRuntime } from '../hooks/use-paper-runtime';

/** A paper reads in the papers' one language whatever the app is in, and the page round it keeps its own. */
export function PaperLanguage({ children }: { children: ReactNode }) {
  const { pack } = useFormat();
  const runtime = usePaperRuntime();
  return (
    <RaylineaI18nProvider runtime={runtime}>
      <MarketProvider pack={pack} language={PAPER_LANGUAGE}>
        <div lang={PAPER_LANGUAGE}>{children}</div>
      </MarketProvider>
    </RaylineaI18nProvider>
  );
}
