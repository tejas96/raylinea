'use client';
import type { BomFigures } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { useMarketNames } from './use-market-names';

/** A power, a voltage and a current on a datasheet are written to a tenth. */
const DIGITS = 1;
/** A side of a panel is written to the millimetre, a person's own count as typed. */
const COUNT_DIGITS = 3;

/** The figures the BOM's words place, in the reader's own format, with the market's own names. */
export function useBomFigures(): BomFigures {
  const format = useFormat();
  const names = useMarketNames();
  return useMemo(
    () => ({
      number: (value) => format.number(value, { maximumFractionDigits: COUNT_DIGITS }),
      of: (value, unit, digits = DIGITS) =>
        format.withUnit(value, unit, { maximumFractionDigits: digits }),
      names,
    }),
    [format, names],
  );
}
