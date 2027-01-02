'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useMarketRules } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';

interface LogTime {
  /** How long the changes of money and papers stay. */
  readonly time: TranslatedText | '';
  /** Whether a law of the country says it, and not we. */
  readonly isLaw: boolean;
}

/** How long the log of money and papers is kept, whatever a company chooses. */
export function useLogTime(): LogTime {
  const { marketWords } = useReader();
  const rules = useMarketRules();
  if (rules.kind !== 'ready') return { time: '', isLaw: true };
  const { market, company, formats } = rules.value.pack;
  const time = marketWords(company.logTime.said, `market.${market}.logTime`);
  return { time, isLaw: !formats.isGeneral };
}
