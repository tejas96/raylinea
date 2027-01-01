import { useMemo } from 'react';
import { createFormat } from '../../utils/format';
import type { MarketProviderProps } from './MarketProvider.types';
import { FormatContext } from './market-context';

/**
 * The one place a market's number, money, clock and date rules come in. Wrap the app once: each
 * part that writes a figure or a date reads them with `useFormat`.
 */
export function MarketProvider({ pack, language, children }: MarketProviderProps) {
  const format = useMemo(() => createFormat(pack, language), [pack, language]);
  return <FormatContext.Provider value={format}>{children}</FormatContext.Provider>;
}
