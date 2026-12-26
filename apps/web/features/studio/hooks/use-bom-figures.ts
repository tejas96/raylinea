'use client';
import { type BomFigures, bomFiguresOf } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';

/** The figures the BOM's words place, in the reader's own format, with the market's own names. */
export function useBomFigures(): BomFigures {
  const { pack } = useFormat();
  const { locale } = useI18n();
  return useMemo(() => bomFiguresOf(pack, locale), [pack, locale]);
}
