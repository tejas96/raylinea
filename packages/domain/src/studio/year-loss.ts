import type { EnergyMarketFacts } from '../format/energy-facts';
import type { EnergyHand, EnergySet } from './hand-energy';
import type { BareYear } from './panel-energy';
import type { PanelKind, PanelRow } from './panels';
import type { YearCables, YearFeed } from './wiring-year';

/** One loss of a design's year, what the list of them is worked out from, and how a mean of them is taken. */

export const YEAR_LOSSES = [
  'angle',
  'heat_light',
  'shade',
  'string',
  'dust',
  'mismatch',
  'first_year',
  'dc_cable',
  'inverter',
  'limit',
  'ac_cable',
  'downtime',
] as const;
export type YearLossName = (typeof YEAR_LOSSES)[number];

/** Who says a figure of the panels or the inverters: every datasheet, some of them (the market's start for the rest), or none. */
export const SHEET_FROMS = ['datasheet', 'partly', 'start'] as const;
export type SheetFrom = (typeof SHEET_FROMS)[number];

/** One of a later release is read as the least sure of them. */
export const sheetFromOf = (said: string): SheetFrom =>
  SHEET_FROMS.find((from) => from === said) ?? 'start';

/** One that a person may set. */
export interface SetLoss {
  readonly name: EnergySet;
  readonly percent: number;
  readonly from: SheetFrom | 'person';
}

/** One that the source of the sun, the shade on the panels, the wiring or a datasheet tells. */
export interface TakenLoss {
  readonly name: Exclude<YearLossName, EnergySet>;
  readonly percent: number;
  /** `unknown`: an inverter does not say its power, so what it cannot pass on is not counted. */
  readonly from: 'sun' | 'shade' | 'wiring' | 'unknown' | SheetFrom;
}

export type YearLoss = SetLoss | TakenLoss;

export interface YearLosses {
  /**
   * What 1 kWp on the best plane gives in a year with no shade, every other loss of this design taken. Times
   * each panel's kW and its share of the sun, added up, it is the design's year.
   */
  readonly kwhPerKwp: number;
  /** In the order they are taken off. */
  readonly lines: readonly YearLoss[];
  /**
   * What the list starts at, in kWh a year for the whole design: the sun on the panels, or what they give with
   * no losses where the source says only that (`BareYear.parts`).
   */
  readonly startKwh: number;
}

/** The sun of one row, panel by panel (`PlacedRowSun`). */
export interface RowSunRead {
  readonly shares: ArrayLike<number>;
  readonly worths: ArrayLike<number>;
  readonly held: ArrayLike<number>;
}

export interface YearLossesAsk {
  readonly rows: readonly Pick<PanelRow, 'id' | 'kind' | 'form' | 'across' | 'up' | 'out'>[];
  readonly kinds: readonly Pick<PanelKind, 'id' | 'spec'>[];
  readonly sunOf: (row: string) => RowSunRead | undefined;
  readonly bare: BareYear;
  readonly facts: EnergyMarketFacts;
  readonly hand: EnergyHand | undefined;
  /** Empty before there is wiring. */
  readonly feeds: readonly YearFeed[];
  /** `null` before there is wiring, and while its cables are not worked out. */
  readonly cables: YearCables | null;
}

const PERCENT = 100;
/** What is left after a loss, as a share. */
export const leftAfter = (percent: number): number => 1 - percent / PERCENT;

/**
 * What the plane of a row, or of some of its panels, leaves of the best one's year. The lit ones tell it: with
 * all in the dark it counts as the best plane.
 */
export function planeOf(
  { shares, worths }: RowSunRead,
  of: (cell: number) => boolean = () => true,
): number {
  let [lit, sum] = [0, 0];
  for (let cell = 0; cell < shares.length; cell += 1) {
    const share = shares[cell] ?? 0;
    if (share <= 0 || !of(cell)) continue;
    lit += 1;
    sum += (worths[cell] ?? 0) / share;
  }
  return lit === 0 ? 1 : sum / lit;
}

/** What a datasheet says of some of the kW; `null`: it is silent. */
export interface Said {
  readonly kw: number;
  readonly percent: number | null;
}

/** The mean by the kW, `start` standing in for each silent datasheet. */
export function meanSaid(
  parts: readonly Said[],
  start: number,
): { readonly percent: number; readonly from: SheetFrom } {
  let [all, told, sum] = [0, 0, 0];
  for (const { kw, percent } of parts) {
    all += kw;
    sum += kw * (percent ?? start);
    if (percent !== null) told += kw;
  }
  if (told === 0) return { percent: start, from: 'start' };
  return { percent: sum / all, from: told === all ? 'datasheet' : 'partly' };
}
