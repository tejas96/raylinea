'use client';
import type { MeasurementSystem } from '@raylinea/domain';
import { type WiringFigures, wiringFiguresOf } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { useMarketNames } from './use-market-names';

/** The figures the Wiring step's words place, in the reader's own format and system. */
export function useWiringFigures(units: MeasurementSystem): WiringFigures {
  const format = useFormat();
  const names = useMarketNames();
  return useMemo(() => wiringFiguresOf(format, units, names), [format, units, names]);
}
