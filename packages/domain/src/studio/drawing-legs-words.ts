import type { LegEnd } from './steel';

/** What the foundation layout says: where each leg of a table stands, or the rails of a sloped roof. */

/** What a table meets its roof with: its legs, or what holds its rails. */
export const STOOD_ON = ['legs', 'holders'] as const;
export type StoodOn = (typeof STOOD_ON)[number];

export type LegsHead =
  | 'table'
  | 'leg'
  | 'from'
  | 'along'
  | 'square'
  | 'each'
  | 'deep'
  | LegEnd
  | 'high';

export interface LegsWords {
  readonly title: (on: StoodOn) => string;
  /** How a person reads the lists: from the red corner, along the wall, then square from it. */
  readonly under: string;
  /** A line of legs of a table: `1F`, `1B`. */
  readonly row: (table: number, end: LegEnd | null) => string;
  readonly heads: Readonly<Record<LegsHead, string>>;
  readonly each: (on: StoodOn) => string;
  /** The list of each foot of the tables whose feet are not alike. */
  readonly one: string;
  readonly varies: string;
  readonly facts: {
    readonly concrete: string;
    readonly many: (on: StoodOn) => string;
    /** The kilos on one of them. */
    readonly load: (on: StoodOn) => string;
    /** The blocks of one size, and so many of them with the kilos of each. */
    readonly block: (longMm: number, wideMm: number, highMm: number) => string;
    readonly blocks: (many: number, kg: number) => string;
  };
  readonly legend: Readonly<
    Record<'leg' | 'holder' | 'purlin' | 'rail' | 'start' | 'edge', string>
  >;
  readonly notes: Readonly<Record<'walls' | 'slope' | 'level' | 'next' | 'noBars', string>> & {
    readonly places: (on: StoodOn) => string;
    readonly each: (on: StoodOn) => string;
    readonly varies: (on: StoodOn) => string;
    /** Which lines of legs a letter names, and what their heights are of: only those the sheet has. */
    readonly ends: (ends: readonly LegEnd[]) => string;
    readonly heights: (ends: readonly LegEnd[]) => string;
    readonly past: (tables: string) => string;
    /** Tables that stand on the legs of the one beside them. */
    readonly carried: (tables: string) => string;
  };
}
