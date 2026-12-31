import type { Plane } from './roof-cuts';
import type { LineSlides, PartId, SteelBolt, SteelFoot, SteelFrameId, SteelSize } from './steel';
import type { BoltFit, SteelBoltMade, SteelPlateMm } from './steel-bolt-fit';
import {
  type BoltSpot,
  FOOT_SPOTS,
  type FootSpot,
  PLATE_SPOTS,
  type PlateSpot,
  SIZE_SPOTS,
  type SizeSpot,
  type SteelSpotKind,
} from './steel-maker-kinds';
import type { SteelBarKind } from './steel-parts';
import type { SteelNote } from './steel-said';

export type { SteelClash, SteelNote } from './steel-said';

/**
 * What the steel maker gives: every bar and every small part of the rows, as typed
 * arrays the page draws with one instanced mesh a shape and a worker hands over without a copy. Each
 * maker of a frame — the tilted frame, the weights frame, the sloped roofs' frames — writes through
 * the one set of emitters here, so a new kind of part never changes this shape.
 *
 * A world point is east, north and up, in metres from the pin, as everywhere in the studio.
 */

/** A point or a way in the world. */
export type V3 = readonly [number, number, number];

export const plus3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const cross3 = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit3 = (a: V3): V3 => times3(a, 1 / (length3(a) || 1));
export const raised3 = (a: V3, up: number): V3 => [a[0], a[1], a[2] + up];
/** A way laid flat: its east and north, made one long. */
export const flat3 = (a: V3): V3 => unit3([a[0], a[1], 0]);

/** Straight up. */
export const UP: V3 = [0, 0, 1];

export { legEndCode, legEndOf, NO_LINE } from './steel-leg-code';
// The small parts' kinds, and the codes and sets bars and small parts are read by, kept apart: one
// list, read from here. The bars' own list is on the index (`steel-parts.ts`), and is read from there
// alone.
export {
  barCodeOf,
  barKindOf,
  FOOT_SPOT_KINDS,
  LYING_RAILS,
  OPENING_BARS,
  OVERHEAD_BARS,
  PLATE_SPOT_KINDS,
  placeKeyOf,
  ROOF_RAIL_BARS,
  SPOT_HALF_M,
  SPOT_LENGTHS,
  SPOT_MARKS,
  STEEL_SPOT_KINDS,
  type SteelSpotKind,
  spotCodeOf,
  spotKindOf,
} from './steel-maker-kinds';

/** No key: the part has no section, foot or bolt of its own. */
export const NO_KEY = 0xffff;

declare const SIZE_KEY: unique symbol;
declare const FOOT_KEY: unique symbol;
declare const BOLT_KEY: unique symbol;
declare const PLATE_KEY: unique symbol;
/** A section's place in `made.sizes`: only the emitters give one, or a part's own list reads it back. */
export type SizeKey = number & { readonly [SIZE_KEY]: true };
/** A foot's place in `made.feet`. */
export type FootKey = number & { readonly [FOOT_KEY]: true };
/** A bolt's place in `made.bolts`. */
export type BoltKey = number & { readonly [BOLT_KEY]: true };
/** A flat plate's place in `made.plates`. */
export type PlateKey = number & { readonly [PLATE_KEY]: true };
export type { SteelPlateMm } from './steel-bolt-fit';
/** A hole in a flat plate, mm: from its first edge along its length, across from its middle line, and wide. */
export interface SteelPlateHole {
  readonly atMm: number;
  readonly acrossMm: number;
  readonly mm: number;
}
/** A flat plate as the maker cut it: its sides and its holes. */
export interface SteelPlateMade {
  readonly mm: SteelPlateMm;
  readonly holes: readonly SteelPlateHole[];
}

/** A bar's section, as its list holds it; `NO_KEY` for a bar with none. */
export const barSizeKey = (bars: SteelBars, i: number): SizeKey => bars.size[i] as SizeKey;
/** A small part's own bolt, as its list holds it; `NO_KEY` for a part with none. */
export const spotBoltKey = (spots: SteelSpots, i: number): BoltKey => spots.bolt[i] as BoltKey;
/** A plate's, a block's, a cap's or a mat's foot; `null` for any other part. */
export const spotFootKey = (spots: SteelSpots, i: number): FootKey | null =>
  FOOT_SPOTS.has(spots.kind[i] as number) ? (spots.key[i] as FootKey) : null;
/** A joint plate's or a cleat's section; `null` for any other part. */
export const spotSizeKey = (spots: SteelSpots, i: number): SizeKey | null =>
  SIZE_SPOTS.has(spots.kind[i] as number) ? (spots.key[i] as SizeKey) : null;
/** A leg cleat's plate; `null` for any other part. */
export const spotPlateKey = (spots: SteelSpots, i: number): PlateKey | null =>
  PLATE_SPOTS.has(spots.kind[i] as number) ? (spots.key[i] as PlateKey) : null;

/** The section a key names; `undefined` for none (`NO_KEY`) or no key. */
export const sizeAt = (made: Pick<SteelMade, 'sizes'>, key: SizeKey | null) =>
  key === null ? undefined : made.sizes[key];
/** The foot a key names. */
export const footAt = (made: Pick<SteelMade, 'feet'>, key: FootKey | null) =>
  key === null ? undefined : made.feet[key];
/** The bolt a key names. */
export const boltAt = (made: Pick<SteelMade, 'bolts'>, key: BoltKey | null) =>
  key === null ? undefined : made.bolts[key];
/** The plate a key names. */
export const plateAt = (made: Pick<SteelMade, 'plates'>, key: PlateKey | null) =>
  key === null ? undefined : made.plates[key];

/** Two figures of a stretch: at the end counted from, and at the other. */
export type AtEnds = readonly [first: number, last: number];

/** One table's lines and what a screen reads of it. */
export interface SteelRowMade {
  /** The panel rows of this table, the one that leads first (a table of two ways holds two). */
  readonly rows: readonly string[];
  /** Its place in the rows of the answer: the `row` of each of its parts. */
  readonly index: number;
  /** The frame it is made on, by id. */
  readonly frame: SteelFrameId;
  readonly bars: readonly [number, number];
  readonly spots: readonly [number, number];
  /** Each leg line, metres along the row from its first panel edge, in order; a tent's two sides share them. */
  readonly lines: readonly number[];
  /** The hand's id of each line, where a hand wrote them down. */
  readonly ids: readonly (PartId | null)[];
  /**
   * What the maker slid each line's feet onto a column stub, on both sides of a tent; `null` where it
   * slid none. A hand that places the line writes it down, so its feet stay where they stand.
   */
  readonly stubbed: readonly (LineSlides | null)[];
  /** Distances between neighbouring lines of one run. */
  readonly spans: readonly number[];
  /** How far its long bars pass its first and its last panel; `null` for a table with none. */
  readonly past: AtEnds | null;
  readonly legs: number;
  /**
   * The row whose posts it stands on: a pergola's rows stand on the posts of the first of them (its id);
   * none for a row with its own.
   */
  readonly postsOf?: string;
  /** Whether a hand's leg lines place its legs: a tilted frame's; a pergola's or a weights frame's never. */
  readonly handLines: boolean;
  /** The lowest steel over the floor under it, m; `null` with no steel. */
  readonly lowestM: number | null;
  readonly notes: readonly SteelNote[];
}

/** Every bar, one place in each list (the points are three numbers each). */
export interface SteelBars {
  readonly count: number;
  readonly kind: Uint8Array;
  /** Into `sizes`; `NO_KEY`: no section (a shield strip, a sag rod). */
  readonly size: Uint16Array;
  readonly from: Float32Array;
  readonly to: Float32Array;
  /**
   * The way the section's height stands. A section with an open side (a C's lips, a U, a Z, a hat, an
   * angle) opens toward `(to − from) × up`: a purlin's toward the top of the slope, so water runs out.
   */
  readonly up: Float32Array;
  /** Its length, worked out before the points were cut to 32 bits: the saw reads this. */
  readonly long: Float32Array;
  /** The table, by its place in the answer: a site has no size ceiling, so 32 bits. */
  readonly row: Uint32Array;
  readonly line: Uint16Array;
  readonly end: Uint8Array;
  /** The side of a tent it stands on: 1 for the second side; 0 for the first and for any other table. */
  readonly tentSide: Uint8Array;
}

/** Every small part. */
export interface SteelSpots {
  readonly count: number;
  readonly kind: Uint8Array;
  /**
   * Into `feet` for a plate, a block, a cap or a mat (`spotFootKey`); into `sizes` for a joint plate
   * (the section it joins) and a cleat (the angle it is cut from: `spotSizeKey`); into `plates` for a
   * leg's cleat (`spotPlateKey`); for an end clamp, the height of the panel's frame it holds, mm
   * (`NO_KEY`: not known); else `NO_KEY`. A bolt lives only in `bolt`.
   */
  readonly key: Uint16Array;
  readonly at: Float32Array;
  /** The way its top looks, and the way its long side runs. */
  readonly up: Float32Array;
  readonly along: Float32Array;
  /** How long it is along `along`, m: a block that joined its neighbour is longer; 0 for none. */
  readonly long: Float32Array;
  /** An end clamp: −1 or 1, the side its panel lies on along `along`; else 0. */
  readonly side: Int8Array;
  /**
   * Into `bolts`: the bolt the part's joint is fastened with — a person's, where they set one for its
   * place; `NO_KEY` for a part no bolt holds (a mat, a plate, an earth point).
   */
  readonly bolt: Uint16Array;
  readonly row: Uint32Array;
  readonly line: Uint16Array;
  readonly end: Uint8Array;
  /** The side of a tent it stands on, as a bar's. */
  readonly tentSide: Uint8Array;
}

/** All the steel of the rows asked. */
export interface SteelMade {
  readonly sizes: readonly SteelSize[];
  readonly feet: readonly SteelFoot[];
  readonly bolts: readonly SteelBoltMade[];
  readonly plates: readonly SteelPlateMade[];
  readonly bars: SteelBars;
  readonly spots: SteelSpots;
  readonly rows: readonly SteelRowMade[];
}

/** The lists a worker hands over with its answer, never copied. */
export const steelMovedOf = ({ bars, spots }: SteelMade): ArrayBuffer[] =>
  [bars, spots].flatMap((list) =>
    Object.values(list).flatMap((value) =>
      ArrayBuffer.isView(value) ? [value.buffer as ArrayBuffer] : [],
    ),
  );

/**
 * A small part as an emitter takes it. Its `key` is of the list its kind names — a foot for a plate,
 * a block, a cap or a mat; a section for a joint plate or a cleat; none for the rest — and a part a
 * bolt fastens always carries that bolt, so a person's bolt is never dropped on its way to the list.
 */
export type SpotMore<Kind extends SteelSpotKind = SteelSpotKind> = {
  readonly long?: number;
  readonly side?: number;
  readonly key?: Kind extends FootSpot
    ? FootKey
    : Kind extends SizeSpot
      ? SizeKey
      : Kind extends PlateSpot
        ? PlateKey
        : Kind extends 'end'
          ? number
          : never;
  readonly line?: number;
  readonly end?: number;
} & ([Kind] extends [BoltSpot] ? { readonly bolt: BoltKey } : { readonly bolt?: never });

/** What a small part of a kind takes beside its place: a part a bolt fastens takes its bolt. */
type SpotMoreOf<Kind extends SteelSpotKind> = [Kind] extends [BoltSpot]
  ? [more: SpotMore<Kind>]
  : [more?: SpotMore<Kind>];

/**
 * The emitters every maker writes through. `row` names the table the next parts belong to; each
 * emitter gives the part's place in its list.
 */
export interface SteelPieces {
  row(index: number): void;
  /** The side of a tent the next parts stand on (`tentSide`); a new table starts on side 0. */
  tentSide(side: number): void;
  bar(
    kind: SteelBarKind,
    size: SteelSize | null,
    from: V3,
    to: V3,
    up: V3,
    line?: number,
    end?: number,
  ): number;
  spot<Kind extends SteelSpotKind>(
    kind: Kind,
    at: V3,
    up: V3,
    along: V3,
    ...more: SpotMoreOf<Kind>
  ): number;
  footKey(foot: SteelFoot): FootKey;
  /** A bolt as made: one with no fit of its own (an anchor, a clamp on a rail) takes no sleeve and no washer. */
  boltKey(bolt: SteelBolt & Partial<BoltFit>): BoltKey;
  plateKey(plate: SteelPlateMade): PlateKey;
  sizeKey(size: SteelSize): SizeKey;
  /**
   * What `make` gives, worked out the first time and kept for the maker's run: a site's thousands of
   * legs have a few joints. `reads` is the sum's name and everything it reads — sizes and bolts by the
   * object, which a frame or a hand gives again and again, numbers by value.
   */
  once<Made>(reads: readonly [string, ...unknown[]], make: () => Made): Made;
  /** How many bars and spots stand so far: a table's range starts here. */
  counts(): { readonly bars: number; readonly spots: number };
  /** Drops every part made since `counts` gave `to`: a table its maker failed on leaves none behind. */
  backTo(to: { readonly bars: number; readonly spots: number }): void;
  made(rows: readonly SteelRowMade[]): SteelMade;
}

/** A point of a list of points, three numbers each. */
export const pointOf = (list: ArrayLike<number>, i: number): V3 => [
  list[3 * i] as number,
  list[3 * i + 1] as number,
  list[3 * i + 2] as number,
];

/** Every place of a stretch of a list, such as a row's `bars` or `spots`: from one to another, the last left out. */
export const placesIn = ([from, to]: readonly [number, number]): readonly number[] =>
  Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/**
 * One side of a table, as every maker reads it: its low-left corner on the panels' back (the low
 * edge, at the row's first panel edge), the ways along the row, up the tilt and out of the glass, and
 * the surface under it.
 */
export interface SteelTable {
  readonly corner: V3;
  readonly a: V3;
  readonly u: V3;
  readonly n: V3;
  readonly deck: Plane;
}

/** A place of a table: `x` along from its first panel edge, `s` up from its low edge, `h` out of the back. */
export const placeOn = (table: SteelTable, x: number, s: number, h = 0): V3 =>
  plus3(table.corner, plus3(times3(table.a, x), plus3(times3(table.u, s), times3(table.n, h))));

/** A section's height and width, in metres. */
export const sizeH = (size: SteelSize): number => size.h / 1000;
export const sizeB = (size: SteelSize): number => size.b / 1000;
