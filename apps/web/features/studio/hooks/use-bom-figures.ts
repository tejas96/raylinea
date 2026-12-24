'use client';
import type { BomFigures } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { useMarketNames } from './use-market-names';

/** A length on a datasheet is written to the millimetre; a power, a voltage and a current to a tenth. */
const DIGITS = 1;

/** The figures the BOM's words place, in the reader's own format, with the market's own names. */
export function useBomFigures(): BomFigures {
  const format = useFormat();
  const names = useMarketNames();
  return useMemo(
    () => ({
      number: (value) => format.number(value),
      of: (value, unit, digits = DIGITS) =>
        format.withUnit(value, unit, { maximumFractionDigits: digits }),
      names,
    }),
    [format, names],
  );
}
