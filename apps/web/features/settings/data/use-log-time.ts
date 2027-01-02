'use client';
import { useMarketRules } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';

/** How long the law of the country wants the changes of money and papers kept. */
export function useLogTime(): string {
  const { marketWords } = useReader();
  const rules = useMarketRules();
  if (rules.kind !== 'ready') return '';
  const { market, company } = rules.value.pack;
  return marketWords(company.logTime.said, `market.${market}.logTime`);
}
