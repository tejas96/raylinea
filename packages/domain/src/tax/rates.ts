import type { BasisPoints } from '../money/basis-points';
import type { TaxMix, TaxPack } from './pack';

interface InForce {
  readonly id: string;
  readonly from: string;
  readonly until: string | null;
}

/** The line of that id which is in force on a day, `YYYY-MM-DD`. An old paper keeps the rate of its day. */
function inForceOn<Line extends InForce>(
  lines: readonly Line[],
  id: string,
  day: string,
): Line | null {
  const found = lines.find(
    (line) => line.id === id && line.from <= day && (line.until === null || day <= line.until),
  );
  return found ?? null;
}

export function taxRateOn(pack: TaxPack, id: string, day: string): BasisPoints | null {
  return inForceOn(pack.rates, id, day)?.rate ?? null;
}

export function taxMixOn(pack: TaxPack, id: string, day: string): TaxMix | null {
  return inForceOn(pack.mixes, id, day);
}
