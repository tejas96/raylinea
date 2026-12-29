import {
  type HouseSunFacts,
  SHADE_SOURCES,
  type ShadeSource,
  type SunDayEnd,
  type SunDayMonth,
  type SunHour,
} from '../studio/house-sun-facts';
import { SUN_RAMP_FROM } from '../studio/sun-ramp';
import { SUN_DAYS_READ, type SunPicture } from './house-pictures';

/** The sun on the house's panels as a page and a card say it: in whole percent, and never two figures that do not add up. */

const PERCENT = 100;

/** What shade takes of the year's sun: a whole percent, less than one, or nothing at all. */
export type ShadeTaken =
  | { readonly is: 'percent'; readonly percent: number }
  | { readonly is: 'little' }
  | { readonly is: 'nothing' };

export interface SunHourShown {
  readonly hour: SunHour;
  readonly clock: number;
  readonly shaded: number;
  readonly picture: SunPicture;
}

export interface HouseSunShown {
  /** The year's sun that reaches the panels, in whole percent; `taken` is the rest of it. */
  readonly percent: number;
  readonly taken: ShadeTaken;
  /** What the panel with the least sun keeps, in whole percent; `null` where every panel keeps the same. */
  readonly leastPercent: number | null;
  readonly from: readonly ShadeSource[];
  /** What the dark end of the colours stands for, in whole percent. */
  readonly darkPercent: number;
  /** What stands near the house is in it. */
  readonly scanned: boolean;
  readonly days: readonly {
    readonly end: SunDayEnd;
    readonly month: SunDayMonth;
    readonly hours: readonly SunHourShown[];
  }[];
}

/** The numbers as a document sends them: a later release may name a source of shade that this one does not know. */
export type HouseSunRead = Omit<HouseSunFacts, 'from'> & { readonly from: readonly string[] };

const known = (source: string): source is ShadeSource =>
  (SHADE_SOURCES as readonly string[]).includes(source);

function takenOf(share: number, percent: number): ShadeTaken {
  if (percent < PERCENT) return { is: 'percent', percent: PERCENT - percent };
  return share < 1 ? { is: 'little' } : { is: 'nothing' };
}

export function houseSunShown(facts: HouseSunRead): HouseSunShown {
  const percent = Math.round(facts.share * PERCENT);
  const least = Math.round(facts.least * PERCENT);
  const taken = takenOf(facts.share, percent);
  return {
    ...{ percent, taken, scanned: facts.scanned },
    leastPercent: least < percent ? least : null,
    from: taken.is === 'nothing' ? [] : facts.from.filter(known),
    darkPercent: Math.round(SUN_RAMP_FROM * PERCENT),
    days: SUN_DAYS_READ.map(({ end, hours }) => ({
      ...{ end, month: facts.days[end].month },
      hours: hours.map(({ hour, picture }) => ({ hour, picture, ...facts.days[end].hours[hour] })),
    })),
  };
}
