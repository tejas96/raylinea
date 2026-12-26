'use client';
import type { MeasurementSystem } from '@raylinea/domain';
import type { MarketNames, WiringFigures } from '@raylinea/i18n';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { useMarketNames } from './use-market-names';

const ONE_DIGIT = { maximumFractionDigits: 1 } as const;
/** A percent keeps its place while it moves: `1.0 %`, never `1 %` between `0.9 %` and `1.1 %`. */
const TO_A_TENTH = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
/** From here a cable's way is said in whole metres. */
const WHOLE_FROM_M = 10;

export const wiringFiguresOf = (
  format: MarketFormat,
  units: MeasurementSystem,
  names: MarketNames,
): WiringFigures => ({
  names,
  number: (value) => format.number(value, { maximumFractionDigits: value < WHOLE_FROM_M ? 2 : 0 }),
  kw: (value) => format.withUnit(value, 'kW', ONE_DIGIT),
  kwp: (value) => format.withUnit(value, 'kWp', ONE_DIGIT),
  kwh: (value) => format.withUnit(value, 'kWh', ONE_DIGIT),
  amps: (value) => format.withUnit(value, 'A', ONE_DIGIT),
  percent: (value) => format.withUnit(value, '%', TO_A_TENTH),
  about: (value) => format.withUnit(Math.max(1, Math.round(value)), '%'),
  celsius: (value) => format.withUnit(value, '°C', ONE_DIGIT),
  metres: (value) => format.length(value, units, value < WHOLE_FROM_M ? 1 : 0),
  km: (value) => format.withUnit(Math.round(value), 'km'),
  mm2: (value) => format.withUnit(value, 'mm²', ONE_DIGIT),
  ohm: (value) => format.withUnit(value, 'Ω', ONE_DIGIT),
});

/** The figures the Wiring step's words place, in the reader's own format and system. */
export function useWiringFigures(units: MeasurementSystem): WiringFigures {
  const format = useFormat();
  const names = useMarketNames();
  return useMemo(() => wiringFiguresOf(format, units, names), [format, units, names]);
}
