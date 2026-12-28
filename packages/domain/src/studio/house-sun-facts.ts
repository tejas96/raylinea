import { OBJECT_KINDS } from './site-objects';

/**
 * What a customer reads of the sun on the panels of their house: the share of the year's sun that reaches them, what
 * takes the rest, and on how many of them shade lies at three hours of the longest and the shortest day.
 */

/** The hours of a day that are shown, on the site's own clock. */
export const SUN_HOURS = ['morning', 'noon', 'afternoon'] as const;
export type SunHour = (typeof SUN_HOURS)[number];
export const SUN_HOUR_CLOCK = { morning: 9, noon: 12, afternoon: 15 } as const satisfies Record<
  SunHour,
  number
>;

export const SUN_DAY_ENDS = ['longest', 'shortest'] as const;
export type SunDayEnd = (typeof SUN_DAY_ENDS)[number];

/** The month whose 21st is the longest or the shortest day of a place: north of the equator June is the longest. */
export const SUN_DAY_MONTHS = [6, 12] as const;
export type SunDayMonth = (typeof SUN_DAY_MONTHS)[number];
export const SUN_DAY_OF_MONTH = 21;

/**
 * What makes shade: a thing on or round the roof by its kind, a wall at a roof's edge, a higher part of the roof,
 * what the scan sees that nobody named, the other rows of panels, or the far hills.
 */
export const SHADE_SOURCES = [
  'parapet',
  'roof',
  'around',
  'panels',
  'hills',
  ...OBJECT_KINDS,
] as const;
export type ShadeSource = (typeof SHADE_SOURCES)[number];
/** So many are named: the largest first. */
export const SHADE_SOURCES_SHOWN = 2;

export interface SunHourFacts {
  /** The hour of the site's own clock. An hour with no sun moved to the first or the last one that has it. */
  readonly clock: number;
  /** The panels that shade lies on. */
  readonly shaded: number;
}

export interface SunDayFacts {
  readonly month: SunDayMonth;
  readonly hours: Readonly<Record<SunHour, SunHourFacts>>;
}

export interface HouseSunFacts {
  readonly panels: number;
  /** The share of the year's sun that reaches the panels, 0 to 1. */
  readonly share: number;
  /** The share that the panel with the least sun keeps. */
  readonly least: number;
  /** The scan of the place was read: the buildings and the trees near the house are in all of this. */
  readonly scanned: boolean;
  readonly from: readonly ShadeSource[];
  readonly days: Readonly<Record<SunDayEnd, SunDayFacts>>;
}
