'use client';
import { type MarketNames, marketNamesOf } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';

/** What the market calls its two boxes and its power company, in the reader's language. */
export function useMarketNames(): MarketNames {
  const { pack } = useFormat();
  const { locale } = useI18n();
  return useMemo(() => marketNamesOf(pack, locale), [pack, locale]);
}
