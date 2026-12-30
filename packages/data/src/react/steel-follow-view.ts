import type {
  CodeWindRange,
  EngineerList,
  SteelAwayNumbers,
  SteelFrameId,
  SteelListedFault,
  SteelMarkedGroup,
  SteelTiedWhy,
  SteelUse,
  SteelWalk,
  WalkwayRule,
} from '@raylinea/domain';
import type { WalkCounted } from './steel-walks-view';
import type { PlaceFact } from './weather-view';

export type { PlaceFact } from './weather-view';

/**
 * What the Structure step shows round its own work: the note of what changed while it was
 * away, and the engineer's list.
 */

export interface SteelFollowMoves {
  /** *Show*: the rows light on the 3D, and the note is seen. */
  readonly show: () => void;
  /** ×: the note is seen. */
  readonly seen: () => void;
}

export interface SteelFollowScreen {
  /** The note's rows by number; `null` with nothing to say, or while something else holds the step. */
  readonly note: SteelAwayNumbers | null;
  /** The rows the note names: the amber dot's number. */
  readonly count: number;
  readonly moves: SteelFollowMoves;
}

export interface EngineerPlace {
  /** The code's wind, and its code by name and year. */
  readonly codeWind: PlaceFact<CodeWindRange & { readonly code: string }>;
  /** Cyclones within 100 km, the nearest first. */
  readonly cyclones: PlaceFact<{
    readonly count: number;
    readonly nearest: {
      readonly name: string | null;
      readonly km: number;
      readonly day: string;
    } | null;
  }>;
  /** How far the sea is; `far`: only that it is farther than `km`. */
  readonly sea: PlaceFact<{ readonly km: number; readonly far: boolean }>;
  /**
   * The code's zones in the site's district, each with its share of it in per cent: which one the house
   * stands in, the table does not say.
   */
  readonly quake: PlaceFact<{
    readonly zones: readonly { readonly zone: string; readonly share: number }[];
    readonly code: string;
  }>;
  /** What a person said of a factory within 1 km; `null`: not said. */
  readonly factory: boolean | null;
  /**
   * The land round the house as the market's code sorts it, and a hill, each `null` while not said;
   * `null` where the market's pack names no classes.
   */
  readonly land: {
    readonly code: string;
    readonly terrain: string | null;
    readonly hill: boolean | null;
  } | null;
  /**
   * Why SELCO's guide asks for low frames here: cyclones passed near, or the code's wind is past the
   * pack's tied-feet wind; `null` where neither is so, or neither is known.
   */
  readonly storms: SteelTiedWhy | null;
}

/** Where a line of the engineer's list flies to: a frame's rows, a walkway, or the roofs. */
export type EngineerLookAt =
  | { readonly kind: 'frame'; readonly id: SteelFrameId }
  | { readonly kind: 'walk'; readonly number: number }
  /** Panel rows by id: a mark of the checker's row. */
  | { readonly kind: 'rows'; readonly rows: readonly string[] }
  | { readonly kind: 'roofs' };

/**
 * A line of the checker's marks: those that read alike, and the panel rows a tap flies to.
 */
export interface EngineerFault {
  readonly marks: SteelMarkedGroup<SteelListedFault>;
  readonly rows: readonly string[];
}

/** The place a line flew to, each tap its own ask: its rows, its walkway, or every roof (both `null`). */
export interface EngineerLooked {
  readonly ask: object;
  readonly rows: readonly string[] | null;
  readonly walk: SteelWalk | null;
}

export interface EngineerScreen {
  readonly list: EngineerList;
  /** Each note of the list by its own key, in the list's order. */
  readonly noteKeys: readonly string[];
  /**
   * The checker's marks, row by row, drawn orange on the steel while the list is open; a row's low
   * edge is named on its note instead (`low_edge`).
   */
  readonly faults: readonly EngineerFault[];
  /** The panel rows of each row of steel, in the order it is numbered; empty before the steel is made. */
  readonly tables: readonly (readonly string[])[];
  /** A bay past this takes a sag rod (the pack's rule), m. */
  readonly sagRodM: number;
  readonly place: EngineerPlace;
  /** The zinc on the frames, µm; `null` where none is named. */
  readonly zincUm: number | null;
  /** A frame stands on weights: in an earthquake zone they can slide. */
  readonly weights: boolean;
  /** The most on one foot, and the most on a square metre, panels and steel, no wind counted. */
  readonly weight: {
    readonly footKg: number;
    readonly feet: number;
    readonly kgM2: number;
    /** Every panel's weight is on its sheet. */
    readonly panelKg: boolean;
    /** The blocks and caps under the feet, all together, and the most under one foot; `null` with none. */
    readonly blocks: { readonly kg: number; readonly mostKg: number } | null;
  } | null;
  /** The maker answered for every row: without it the weight and the caps wait ("steel not made"). */
  readonly made: boolean;
  /** Each walkway's count by its number: its kilos, the legs that carry it and the kilos on each. */
  readonly walks: readonly WalkCounted[];
  /**
   * What the list gives each walkway beside its count (plan §7.6): the market's rule and the loads it
   * names (`null`: no rule in the pack), the grating's depth, what a lifeline anchor holds, and how often
   * people come (`null`: not said).
   */
  readonly walkFacts: {
    readonly rule: Pick<WalkwayRule, 'topRailKg' | 'loads' | 'source'> | null;
    readonly gratingMm: number;
    readonly anchor: { readonly kn: number; readonly source: string };
    readonly use: SteelUse | null;
  };
  /**
   * The weather route could not be reached — the first ask, or an ask again: the facts read before
   * stay, the rest read as coming, never as not known, and this asks again. `null` while it answers or
   * is asking.
   */
  readonly weatherRetry: (() => void) | null;
  /** The market code's edge strip: the panels in it, of all; `null` where the code names none. */
  readonly strip: {
    readonly inStrip: number;
    readonly panels: number;
    readonly source: string;
  } | null;
  /** The place the last line tapped flies to; `null` before any. */
  readonly looked: EngineerLooked | null;
  /** A line tapped: the camera flies to its place, and the list stays open. */
  readonly look: (at: EngineerLookAt) => void;
  readonly close: () => void;
}
