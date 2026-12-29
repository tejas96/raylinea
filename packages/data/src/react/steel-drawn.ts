import type { ModelPoint, SteelSize } from '@raylinea/domain';
import { NO_WALKS_DRAWN, type WalksDrawn } from './steel-walks-view';
import { NO_WEATHER_DRAWN, type WeatherDrawn } from './weather-view';

/**
 * What the scene draws of the steel: every bar and small part the maker made, as
 * its typed lists, each part keeping its table, line, end and kind, so a pick and a size mark read the
 * same part the eye sees. Only the lists the page reads are named here: the maker's own answer is one
 * of these, and the page never reaches the kernel that makes it.
 */

/** A list of whole numbers, as the maker packs it: codes, places in another list, counts. */
export type WholeList = Uint8Array | Uint16Array | Uint32Array;
/** A list of points or lengths, three numbers a point. */
export type FloatList = Float32Array | Float64Array;

/** The bars: one place in each list, the points three numbers each (east, north, up from the pin). */
export interface SteelBarsDrawn {
  readonly count: number;
  /** The maker's kind of each bar, by its code. */
  readonly kind: WholeList;
  /** Into `sizes`; past its end: no section of its own (a shield strip). */
  readonly size: WholeList;
  readonly from: FloatList;
  readonly to: FloatList;
  /** The way the section's height stands. */
  readonly up: FloatList;
  /** The table each bar belongs to, its line and its end. */
  readonly row: WholeList;
  readonly line: WholeList;
  readonly end: WholeList;
  /** The side of a tent it stands on: a tent's two sides share their lines' numbers and ends. */
  readonly tentSide: WholeList;
}

/** The small parts. */
export interface SteelSpotsDrawn {
  readonly count: number;
  readonly kind: WholeList;
  /** Into `feet` for a block, a plate or a cap; else the maker's own key. */
  readonly key: WholeList;
  readonly at: FloatList;
  readonly up: FloatList;
  readonly along: FloatList;
  /** How long it is along `along`, m; 0 for its own size. */
  readonly long: FloatList;
  readonly row: WholeList;
  readonly line: WholeList;
  readonly end: WholeList;
  readonly tentSide: WholeList;
}

export interface SteelPartsDrawn {
  readonly sizes: readonly Pick<SteelSize, 'shape' | 'h' | 'b' | 't' | 'lip'>[];
  readonly feet: readonly {
    readonly sizeMm: readonly [number, number, number];
    readonly plateMm: readonly [number, number, number];
  }[];
  /** The flat plates a small part's `key` names (a leg's cleat): width, length and thickness, mm. */
  readonly plates: readonly { readonly mm: readonly [number, number, number] }[];
  readonly bars: SteelBarsDrawn;
  readonly spots: SteelSpotsDrawn;
  /** Each table's range of bars and of small parts, and whether a hand's lines place its legs. */
  readonly rows: readonly {
    readonly bars: readonly [number, number];
    readonly spots: readonly [number, number];
    readonly handLines: boolean;
  }[];
}

/** Parts of the drawn steel by their place in the maker's lists. */
export interface SteelMarkedDrawn {
  readonly bars: readonly number[];
  readonly spots: readonly number[];
  /** Where each leg marked by itself stands on the floor: a ring round it. */
  readonly feet: readonly ModelPoint[];
}

/**
 * How the page draws a small part: a block, a foot's plate on its base, a flat plate about its middle
 * (its sides in `plates`), a cleat cut from its angle (its section in `sizes`), a bolt, a clamp, or any
 * other small piece.
 */
export type SpotFamily = 'block' | 'plate' | 'flat' | 'angle' | 'bolt' | 'clamp' | 'small';
/** How each kind of small part is drawn, by its code; `null`: it only marks a place, and is no part. */
export type SpotFamilies = readonly (SpotFamily | null)[];

export interface SteelDrawn {
  /** The Structure step is in hand: the panels go to glass and the house under the roof fades. */
  readonly here: boolean;
  /** The steel to draw; `null` with none. */
  readonly made: SteelPartsDrawn | null;
  /**
   * On a big site, the rows in sight of the steel being made, until its every row is in: drawn in the
   * place of their tables in `made` (`over`, by place in its rows). For the eye alone: nothing is
   * picked, marked or counted on it.
   */
  readonly near: { readonly made: SteelPartsDrawn; readonly over: ReadonlySet<number> } | null;
  /** How each kind of small part is drawn, by the maker's code. */
  readonly families: SpotFamilies;
  /** An offer before its yes, in blue glass; or the design's own steel, in zinc. */
  readonly look: 'offer' | 'steel';
  /** A new offer rises from the floor once (450 ms, less motion: a fade); the same one never again. */
  readonly rise: string | null;
  /** The panel rows the steel stands under: their plain legs step aside. */
  readonly rows: ReadonlySet<string>;
  /** The weather view's play on the roofs, while it is open. */
  readonly weather: WeatherDrawn;
  /** The walkways, the paths offered, and the one being shaped or drawn. */
  readonly walks: WalksDrawn;
  /**
   * Where a picked purlin may hold its panels: on each panel of its row, metres up from the
   * panel's own low edge; `null` with no purlin picked.
   */
  readonly zones: {
    readonly row: string;
    readonly zones: readonly (readonly [number, number])[];
  } | null;
  /** The rows *Show* lit after the panels changed while the step was away; `null` with none. */
  readonly lit: SteelPartsDrawn | null;
  /** The panel rows an engineer draws the frame for (plan edge 214): no steel, their panels lit. */
  readonly byEngineer: readonly string[];
  /**
   * The parts drawn orange on the design's own steel (`E02`, `E25`): the checker's marks while the
   * engineer's list is open, the legs with no free place and their feet while their note shows, or the
   * points with no rib while their sheet stands.
   */
  readonly marked: SteelMarkedDrawn;
  /** What the floor keeps of the kind being tapped, on the 3D; `null` while no taps run. */
  readonly taps: SteelTapsDrawn | null;
  /** The lightning rods on their own feet, with their earth strips; the one open at the foot picked. */
  readonly rods: readonly SteelRodDrawn[];
  /** Where the floor falls: small arrows toward the drains or the way a person turned. */
  readonly fall: readonly SteelFallDrawn[];
}

/** A rod as a drag reads it: its roof, its foot on the roof's floor (east, north, up) and its height. */
export interface RodFoot {
  readonly id: string;
  readonly on: string;
  readonly foot: readonly [number, number, number];
  readonly heightM: number;
}

/**
 * A lightning rod as the Structure step draws it: on its own foot on the roof's floor, never
 * on the frame, with its earth strips across the roof to the edges of two sides and down the walls.
 */
export interface SteelRodDrawn extends RodFoot {
  /** Its number among all of the design; `null` for the only one. */
  readonly n: number | null;
  /** Its earth strips, the nearest first: the foot, an edge of the roof on its floor, the ground under it. */
  readonly strips: readonly (readonly (readonly [number, number, number])[])[];
  readonly picked: boolean;
}

/**
 * A fall arrow's length: seen from the whole house it still reads as an arrow, and on its 3 m grid it
 * never meets the next one.
 */
export const STEEL_FALL_ARROW_M = 1.8;

/** One fall arrow on a roof's floor (`E03`): where it stands and the compass way it points. */
export interface SteelFallDrawn {
  readonly roof: string;
  readonly at: readonly [number, number, number];
  /** Clockwise from north. */
  readonly deg: number;
  /** It follows the arrow a person turned (the sheet turns it live), or points to the nearest drain. */
  readonly toward: 'arrow' | 'drains';
}

/**
 * The marks of a floor while taps run, or while the sheet that starts them stands: points, lines of
 * two, and the first of a line that waits; the purlins, ribs or laps a tap gives across its roof, the
 * one the finger gave marked `tapped`; where "You tapped here" stands; and the spacing to the next line.
 */
export interface SteelTapsDrawn {
  readonly points: readonly ModelPoint[];
  readonly lines: readonly (readonly [ModelPoint, ModelPoint])[];
  readonly waits: ModelPoint | null;
  readonly grid: readonly {
    readonly a: ModelPoint;
    readonly b: ModelPoint;
    readonly tapped: boolean;
  }[];
  readonly tapped: ModelPoint | null;
  readonly apart: {
    readonly a: ModelPoint;
    readonly b: ModelPoint;
    readonly metres: number;
  } | null;
  /** Where a slab joint a split asks about is named (`E04`); `null` with none asked. */
  readonly joint: ModelPoint | null;
}

export const NO_STEEL_DRAWN: SteelDrawn = {
  here: false,
  made: null,
  near: null,
  families: [],
  look: 'steel',
  rise: null,
  rows: new Set(),
  weather: NO_WEATHER_DRAWN,
  walks: NO_WALKS_DRAWN,
  zones: null,
  lit: null,
  byEngineer: [],
  marked: { bars: [], spots: [], feet: [] },
  taps: null,
  rods: [],
  fall: [],
};
