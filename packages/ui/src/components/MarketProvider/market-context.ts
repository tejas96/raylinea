import { createContext, useContext } from 'react';
import type { MarketFormat } from '../../utils/format';

export const FormatContext = createContext<MarketFormat | null>(null);

/**
 * How the company's market writes a number, money, a date. No market is a default: a figure in the
 * wrong currency looks right, so a page without a `MarketProvider` stops here.
 */
export function useFormat(): MarketFormat {
  const format = useContext(FormatContext);
  if (format === null) throw new Error('useFormat needs a MarketProvider around the app');
  return format;
}
