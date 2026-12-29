import type { HouseSunFacts, SunDayEnd, SunDayMonth, SunHour } from './house-sun-facts';

/**
 * The sun on a house as the studio's kernel worked it out (`house-sun.ts`): shapes alone, so that what shows it need
 * not reach the kernel.
 */

export interface SunHourAt {
  readonly end: SunDayEnd;
  readonly month: SunDayMonth;
  readonly hour: SunHour;
  readonly clock: number;
  readonly azimuthDeg: number;
  readonly elevationDeg: number;
}

/** By the row's id: each place's share, 0 to 1. */
export type RowShares = ReadonlyMap<string, Float32Array>;

/** What the scan sees that can throw a shadow on a panel. */
export interface ScanCasters {
  /** For each cell its middle's east and north, its top and its side, on the ground of the drawn picture. */
  readonly cells: Float32Array;
}
export const SCAN_CELL_NUMBERS = 4;

export interface HouseSun {
  readonly facts: HouseSunFacts;
  readonly year: RowShares;
  readonly hours: readonly (SunHourAt & { readonly shares: RowShares })[];
  /** What the scan sees that can shade a panel; `null` where nothing does. */
  readonly scan: ScanCasters | null;
}
