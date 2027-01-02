'use client';
import type { Market } from '@raylinea/contracts';
import { areaWords } from '@raylinea/i18n/react';
import { useCallback } from 'react';

const { useReader } = areaWords('market');

/** A country's name in the reader's language, or as the country's own pack writes it. */
export function useMarketName(): (market: Market) => string {
  const { marketWords } = useReader();
  return useCallback(
    ({ marketCode, name }: Market) => marketWords({ en: name }, `market.${marketCode}.name`),
    [marketWords],
  );
}
