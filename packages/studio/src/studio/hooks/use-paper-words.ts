'use client';
import { type DrawingWords, type FormatPack, PAPER_LANGUAGE } from '@raylinea/domain';
import { type DrawingFigures, drawingFiguresOf, drawingWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { usePaperRuntime } from './use-paper-runtime';

/** What a sheet is written with: the papers' own language, and the market's units. */
export function usePaperWords(): {
  readonly t: ReturnType<typeof usePaperRuntime>['t'];
  readonly pack: FormatPack;
  readonly figures: DrawingFigures;
  readonly words: DrawingWords;
} {
  const { pack } = useFormat();
  const { t } = usePaperRuntime();
  return useMemo(() => {
    const figures = drawingFiguresOf(pack, PAPER_LANGUAGE, pack.measurementSystem);
    return { t, pack, figures, words: drawingWords(t, figures) };
  }, [pack, t]);
}
