import type { SteelCoat } from '../format/steel-facts';
import type { HoleSide, SteelBarKind } from './steel-parts';

/** What the sheets for a workshop say: how the bars are cut, and where the holes of each piece are. */

export type PieceHead = 'mark' | 'mm' | 'nos';

export interface CutsWords {
  /** Whole bars to cut, of one length. */
  readonly bars: (count: number, metres: number) => string;
  /** The parts that are cut from a section. */
  readonly section: (size: string, parts: readonly SteelBarKind[]) => string;
  /** How many bars are cut in one way. */
  readonly times: (count: number) => string;
  /** Over the list of the whole bars. */
  readonly whole: string;
  readonly pieces: {
    readonly title: string;
    readonly heads: Readonly<Record<PieceHead, string>>;
    /** Where the list has no room beside the bars: so many sheets behind them have it. */
    readonly next: (sheets: number) => string;
  };
  readonly notes: {
    readonly mm: string;
    readonly saw: (mm: string) => string;
    readonly rest: (mm: string) => string;
    /** Pieces that no whole bar is long enough for. */
    readonly over: string;
    /** A leg is cut a little longer, and its slot takes that up. */
    readonly legs: string;
    /** Two marks of one length. */
    readonly letters: (one: string, other: string) => string;
    readonly others: string;
    /** Beams that nobody here gave a section. */
    readonly beams: string;
  };
}

/** What a hole is for, where its size alone does not say it. */
export type HoleFor = 'bolt' | 'drain' | 'vent';

export interface HoleSaid {
  readonly for: HoleFor;
  /** The hole's width. */
  readonly mm: number;
  /** A slot's length. */
  readonly longMm: number | null;
  /** The bolt that goes through a round hole. */
  readonly bolt: number | null;
  readonly through: boolean;
}

export interface HolesWords {
  /** A cut length, so many of a section. */
  readonly long: (mm: string) => string;
  readonly many: (section: string, count: number) => string;
  readonly side: Readonly<Record<HoleSide, string>>;
  readonly tooNear: string;
  readonly legend: { readonly title: string; readonly hole: (hole: HoleSaid) => string };
  readonly count: {
    readonly title: string;
    readonly marks: string;
    readonly pieces: string;
    readonly holes: string;
  };
  readonly notes: {
    readonly left: string;
    readonly foot: string;
    readonly middle: string;
    readonly off: string;
    readonly punch: string;
    readonly plates: string;
    readonly near: (names: string) => string;
    readonly bare: (names: string) => string;
    readonly rails: (names: string) => string;
    readonly byMaker: (names: string) => string;
    readonly byEngineer: (names: string) => string;
    /** Many marks one behind the other. */
    readonly run: (first: string, last: string) => string;
    /** What is said of some pieces or sections alone. */
    readonly of: (names: string, says: string) => string;
    readonly coat: Readonly<Record<SteelCoat, string>>;
  };
}
