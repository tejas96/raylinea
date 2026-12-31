import type { SteelMarketFacts } from '../format/steel-facts';
import type { PlaceTold } from './drawing-place';
import type { PlanAsk } from './drawing-plan';
import type { DrawingAsk } from './drawing-set';
import type { FactTold } from './weather-shown';
import type { WiringAir } from './wiring';
import type { WiringRules } from './wiring-lengths';
import type { DesignLosses } from './year-loss';

/** What the design basis report of a design is made of. */

/** The year of a design, and what it was worked out on. */
export interface YearTold {
  readonly kwh: number;
  /** `null`: only the year of the place is known. */
  readonly months: readonly number[] | null;
  readonly yearlyFallPercent?: number | undefined;
  readonly losses?: DesignLosses | undefined;
}

export interface BasisAsk extends DrawingAsk {
  readonly weather: PlaceTold;
  /** Who printed those that name no source of their own; `null`: it is not read. */
  readonly sources: Readonly<Record<Exclude<keyof PlaceTold, 'heat'>, string | null>>;
  /** The air that the weather gives the site, before a person types it; `null`: no station is in reach, or none is read. */
  readonly airOurs: WiringAir | null;
  readonly year: FactTold<YearTold>;
  readonly market: SteelMarketFacts;
  readonly rules: WiringRules;
}

/** The same with the design as its papers read it. */
export type DrawingBasis = BasisAsk & PlanAsk;
