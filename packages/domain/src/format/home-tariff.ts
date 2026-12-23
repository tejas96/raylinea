import { type BasisPoints, basisPoints } from '../money/basis-points';
import { type MinorUnits, minorUnits } from '../money/minor-units';
import type { CalendarDate } from './holidays';

/**
 * What a power company charges a home: a price for each step of a month's units, a
 * fixed charge, and the duty on both. A home's bill is read back into units with it, so a design
 * opens at the panels that cover that bill. A company with none here is read at the market's usual
 * tariff, and the screen says so.
 */
export interface HomeTariff {
  /** The company, as the utility directory spells it. */
  readonly operator: string;
  /** The day these prices began. */
  readonly from: CalendarDate;
  /** Each step's price holds for the units inside it alone; the last step has no end. */
  readonly steps: readonly HomeTariffStep[];
  readonly fixedPerMonth: { readonly singlePhase: MinorUnits; readonly threePhase: MinorUnits };
  /** Charged on the units, their delivery and the fixed charge together. */
  readonly duty: BasisPoints;
}

export interface HomeTariffStep {
  /** The month's last unit at this price; `null` on the last step. */
  readonly upToKwh: number | null;
  /** The unit and its delivery together. */
  readonly perKwh: MinorUnits;
}

/** A company's home prices; `null` where the market holds none. */
export function homeTariffOf(
  tariffs: readonly HomeTariff[],
  operator: string | null,
): HomeTariff | null {
  return tariffs.find((tariff) => tariff.operator === operator) ?? null;
}

/**
 * India: MSEDCL, the first company. The Maharashtra Electricity Regulatory Commission's order in Case
 * 75 of 2025 (25 March 2026), LT I(B) Residential from 1 April 2026: 3.96, 10.80, 15.03 and 17.53 a
 * unit, each with 1.60 for delivery; 130 a month on one phase and 435 on three. The duty is 16 % of
 * the consumption charges (Maharashtra Electricity Duty Act 2016; the notification of 21 October
 * 2016). The fuel charge, which changes every month, and the day-time rebate are left out.
 */
export const IN_HOME_TARIFFS: readonly HomeTariff[] = [
  {
    operator: 'MSEDCL',
    from: '2026-04-01',
    steps: [
      { upToKwh: 100, perKwh: minorUnits(556) },
      { upToKwh: 300, perKwh: minorUnits(1240) },
      { upToKwh: 500, perKwh: minorUnits(1663) },
      { upToKwh: null, perKwh: minorUnits(1913) },
    ],
    fixedPerMonth: { singlePhase: minorUnits(13_000), threePhase: minorUnits(43_500) },
    duty: basisPoints(1600),
  },
];
