import type { HomeTariff } from '../format/home-tariff';
import type { MinorUnits } from '../money/minor-units';

/**
 * The units of a month a home's bill pays for, by its power company's own steps: the
 * duty and the fixed charge are taken off, and what is left buys units step by step. Nothing is left
 * of a bill no higher than its fixed charge.
 */
export function unitsOfHomeBill(
  bill: MinorUnits,
  tariff: HomeTariff,
  phase: 'single' | 'three',
): number {
  const beforeDuty = bill / (1 + tariff.duty / 10_000);
  const { singlePhase, threePhase } = tariff.fixedPerMonth;
  let left = Math.max(0, beforeDuty - (phase === 'three' ? threePhase : singlePhase));
  let units = 0;
  for (const { upToKwh, perKwh } of tariff.steps) {
    const room = upToKwh === null ? Number.POSITIVE_INFINITY : upToKwh - units;
    const bought = Math.min(room, left / perKwh);
    units += bought;
    left -= bought * perKwh;
    if (left <= 0) break;
  }
  return units;
}
