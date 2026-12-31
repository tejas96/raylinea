import { sidesAlong, THIN_M } from './drawing-steel-boxes';
import { besideOf } from './steel-holes-beside';
import {
  barKindOf,
  barSizeKey,
  cross3,
  dot3,
  length3,
  minus3,
  plus3,
  pointOf,
  type SteelMade,
  sizeAt,
  sizeB,
  sizeH,
  times3,
  type V3,
} from './steel-maker';
import { BEAM_DRAWN_M } from './steel-maker-pergola';
import type { SteelBarKind } from './steel-parts';

/** Finds where the bars of a table touch: they lie on each other, stand side by side, or meet end to end. */

/** Two bars with no more air between them than this are held together: a plate or a washer is as thick. */
const HELD_M = 0.015;
/** Joints on one bar nearer than this are one. */
export const ONE_M = 0.08;
/** Two pieces of one bar meet end to end at a joint plate or a sleeve as near as this. */
const SPLICE_M = 0.15;
/** Two pieces that touch are one bar that was cut, though no sleeve fits in it: the 30 mm for its heat stay open. */
const CUT_M = 0.001;
/** Two bars that run alike to this much lie along each other. */
const ALONG = 0.02;

/** Strips and covers that carry nothing. */
const NO_FRAME: ReadonlySet<SteelBarKind> = new Set(['shield']);
export const BRACES: ReadonlySet<SteelBarKind> = new Set([
  'brace',
  'cross',
  'knee',
  'rod',
  'cable',
]);

export interface Bar {
  readonly i: number;
  readonly kind: SteelBarKind;
  readonly from: V3;
  readonly to: V3;
  readonly long: number;
  readonly way: V3;
  readonly up: V3;
  readonly across: V3;
  readonly halfHigh: number;
  readonly halfWide: number;
}

/** A place on a bar, so far along it. */
export interface OnBar {
  readonly bar: number;
  readonly along: number;
}

export function barsOf(made: SteelMade, places: readonly number[]): readonly Bar[] {
  const { bars } = made;
  return places.flatMap((i): Bar[] => {
    const kind = barKindOf(bars.kind[i] as number);
    const [from, to] = [pointOf(bars.from, i), pointOf(bars.to, i)];
    const long = length3(minus3(to, from));
    if (kind === null || NO_FRAME.has(kind) || long === 0) return [];
    const size = sizeAt(made, barSizeKey(bars, i));
    // A bar with no section is as thick as a rod, but for a beam that an engineer picks.
    const none = kind === 'beam' ? BEAM_DRAWN_M : THIN_M;
    const [way, across, up] = sidesAlong(minus3(to, from), pointOf(bars.up, i));
    return [
      {
        ...{ i, kind, from, to, long, way, up, across },
        halfHigh: (size === undefined ? none : sizeH(size)) / 2,
        halfWide: (size === undefined ? none : sizeB(size)) / 2,
      },
    ];
  });
}

export const spotOn = ({ from, way }: Bar, along: number): V3 => plus3(from, times3(way, along));
export const within = (value: number, most: number): number => Math.min(most, Math.max(0, value));

/** Where two bars are nearest to each other, along each. */
function nearest(a: Bar, b: Bar): readonly [number, number] {
  const off = minus3(a.from, b.from);
  const alike = dot3(a.way, b.way);
  const [d, e] = [dot3(a.way, off), dot3(b.way, off)];
  const square = 1 - alike * alike;
  const first = square < ALONG ** 2 ? 0 : within((alike * e - d) / square, a.long);
  const second = within(first * alike + e, b.long);
  return [within(second * alike - d, a.long), second];
}

/** How far a bar reaches from its middle line, one way. */
const reachOf = ({ up, across, halfHigh, halfWide }: Bar, way: V3): number =>
  Math.abs(dot3(way, up)) * halfHigh + Math.abs(dot3(way, across)) * halfWide;

/** The air between two bars at two places on them; less than nothing where they lie in each other. */
function airBetween(a: Bar, b: Bar, [on, over]: readonly [number, number]): number {
  const gap = minus3(spotOn(b, over), spotOn(a, on));
  const apart = length3(gap);
  if (apart < 1e-6) return 0;
  const way = times3(gap, 1 / apart);
  return apart - reachOf(a, way) - reachOf(b, way);
}

export type Meets = readonly OnBar[];

/** Every place where two bars of a frame are held together. */
export function meetsOf(bars: readonly Bar[], joins: readonly V3[]): readonly Meets[] {
  const byPlace = new Map(bars.map((bar) => [bar.i, bar]));
  const near = besideOf(bars.map(({ i, from, to }) => ({ i, ends: [from, to] })));
  return bars.flatMap((a) =>
    near([a.from, a.to]).flatMap((other): Meets[] => {
      const b = byPlace.get(other);
      if (b === undefined || b.i <= a.i) return [];
      const at = nearest(a, b);
      if (length3(cross3(a.way, b.way)) < ALONG) return endToEnd(a, b, joins);
      const isEnd = (bar: Bar, along: number) => along < ONE_M || along > bar.long - ONE_M;
      // Two braces that cross pass each other.
      if (BRACES.has(a.kind) && BRACES.has(b.kind) && !isEnd(a, at[0]) && !isEnd(b, at[1]))
        return [];
      if (airBetween(a, b, at) > HELD_M) return [];
      return [
        [
          { bar: a.i, along: at[0] },
          { bar: b.i, along: at[1] },
        ],
      ];
    }),
  );
}

/** Two bars that run alike are held where a joint plate or a sleeve joins them, or where one bar was cut in two. */
function endToEnd(a: Bar, b: Bar, joins: readonly V3[]): Meets[] {
  const ends = [0, a.long].flatMap((on) => [0, b.long].map((over) => [on, over] as const));
  const [on, over] = ends.reduce((best, each) =>
    length3(minus3(spotOn(a, each[0]), spotOn(b, each[1]))) <
    length3(minus3(spotOn(a, best[0]), spotOn(b, best[1])))
      ? each
      : best,
  );
  const near = (at: V3) => joins.some((join) => length3(minus3(join, at)) < SPLICE_M);
  const [one, two] = [spotOn(a, on), spotOn(b, over)];
  const apart = length3(minus3(one, two));
  const isCut = apart < CUT_M && a.kind === b.kind;
  if (!isCut && (apart > SPLICE_M || !near(one) || !near(two))) return [];
  return [
    [
      { bar: a.i, along: on },
      { bar: b.i, along: over },
    ],
  ];
}
