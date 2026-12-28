'use client';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { createI18nRuntime, type I18nRuntime } from '@raylinea/i18n';
import { RaylineaI18nProvider } from '@raylinea/i18n/react';
import { MarketProvider, useFormat } from '@raylinea/ui';
import { type ReactNode, useRef } from 'react';

/** A paper reads in the papers' one language whatever the app is in, and the page round it keeps its own. */
export function PaperLanguage({ children }: { children: ReactNode }) {
  const { pack } = useFormat();
  /* One runtime per mount, built once and never at module scope (`packages/i18n/CLAUDE.md`). */
  const mount = useRef<I18nRuntime | null>(null);
  mount.current ??= createI18nRuntime(PAPER_LANGUAGE);
  return (
    <RaylineaI18nProvider runtime={mount.current}>
      <MarketProvider pack={pack} language={PAPER_LANGUAGE}>
        <div lang={PAPER_LANGUAGE}>{children}</div>
      </MarketProvider>
    </RaylineaI18nProvider>
  );
}
