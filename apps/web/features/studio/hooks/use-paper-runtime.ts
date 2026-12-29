'use client';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { createI18nRuntime, type I18nRuntime } from '@raylinea/i18n';
import { useRef } from 'react';

/** The words of the papers, which read in one language whatever the app is in. */
export function usePaperRuntime(): I18nRuntime {
  /* One runtime per mount, built once and never at module scope (`packages/i18n/CLAUDE.md`). */
  const mount = useRef<I18nRuntime | null>(null);
  mount.current ??= createI18nRuntime(PAPER_LANGUAGE);
  return mount.current;
}
