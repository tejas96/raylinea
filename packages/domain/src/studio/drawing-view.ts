import { MM_PER_M } from '../format/measurement';
import type { DrawingMark, DrawingView, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  type Room,
  roundDrawn,
  shapesDrawn,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { hullOf } from './roof-zones';

/** A part of a sheet drawn to scale: how the ground lies on the paper. */

const RADIANS = Math.PI / 180;
const QUARTER = 90;

/** The scales a person has a ruler for. */
const SCALES = [
  ...[10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1_000, 1_250, 1_500],
  ...[2_000, 2_500, 3_000, 4_000, 5_000, 7_500, 10_000, 15_000, 20_000, 50_000],
] as const;

/** Right and up on the sheet, in metres of the ground. */
export interface Across {
  readonly right: number;
  readonly up: number;
}

/** The ground as it lies with `upDeg` looking up the sheet. */
export function acrossOf(upDeg: number): (point: GroundPoint) => Across {
  const [sin, cos] = [Math.sin(upDeg * RADIANS), Math.cos(upDeg * RADIANS)];
  return ({ east, north }) => ({
    right: east * cos - north * sin,
    up: east * sin + north * cos,
  });
}

/** Between a way of the compass and the nearest of north, east, south and west: −45 to 45. */
export function offSquare(deg: number): number {
  const turned = ((deg % QUARTER) + QUARTER) % QUARTER;
  return turned > QUARTER / 2 ? turned - QUARTER : turned;
}

/** The outline round some points of a view. */
export const outlineOf = (points: readonly Across[]): readonly Across[] =>
  hullOf(points.map(({ right, up }) => [right, up])).map(([right, up]) => ({ right, up }));

export interface Extent {
  readonly right: readonly [number, number];
  readonly up: readonly [number, number];
}

export function extentOf(points: readonly Across[]): Extent {
  let [left, right] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const at of points) {
    left = Math.min(left, at.right);
    right = Math.max(right, at.right);
    low = Math.min(low, at.up);
    high = Math.max(high, at.up);
  }
  return { right: [left, right], up: [low, high] };
}

/** Corners are held to the centimetre, so two sides that are one length may differ by this. */
const HAIR_M = 0.01;
/** A side turned by less than half a degree from the sheet runs along it. */
const ALONG = Math.tan(0.5 * RADIANS);

/**
 * How long roofs are, right and up. A roof is never quite square to its sheet, so from its
 * outermost corner to the opposite one is a centimetre more than a tape along its side reads: a side
 * that runs the whole way says its own length.
 */
export function longOf(rings: readonly (readonly Across[])[]): Across {
  const { right, up } = extentOf(rings.flat());
  const whole: Across = { right: right[1] - right[0], up: up[1] - up[0] };
  const sideLong = (way: keyof Across, off: keyof Across): number => {
    const sides = rings.flatMap((ring) =>
      ring.map((from, i) => {
        const to = ring[(i + 1) % ring.length] as Across;
        const [run, aside] = [Math.abs(to[way] - from[way]), Math.abs(to[off] - from[off])];
        const least = whole[way] - HAIR_M - (aside / run) * whole[off];
        return aside <= run * ALONG && run >= least ? Math.hypot(run, aside) : 0;
      }),
    );
    return Math.max(...sides) || whole[way];
  };
  return { right: sideLong('right', 'up'), up: sideLong('up', 'right') };
}

/** The largest scale at which so many metres stand in a room; the smallest there is where none does. */
export function scaleFor({ right, up }: Extent, room: Pick<Room, 'w' | 'h'>): number {
  const needs = Math.max(
    ((right[1] - right[0]) * MM_PER_M) / room.w,
    ((up[1] - up[0]) * MM_PER_M) / room.h,
  );
  return SCALES.find((scale) => scale >= needs) ?? (SCALES.at(-1) as number);
}

export interface ViewPlace {
  readonly scale: number;
  readonly upDeg: number;
  /** Millimetres of the paper for one metre. */
  readonly k: number;
  readonly across: (point: GroundPoint) => Across;
  readonly put: (point: GroundPoint) => Spot;
  /** A place in metres right and up, on the paper. */
  readonly spot: (at: Across) => Spot;
  readonly view: (marks: readonly SheetMark[]) => DrawingView;
}

/** The way back from a sheet to the ground: the same turn, the other way round. */
export function groundAt(upDeg: number): (at: Across) => GroundPoint {
  const back = acrossOf(-upDeg);
  return ({ right, up }) => {
    const { right: east, up: north } = back({ east: right, north: up });
    return { east, north };
  };
}

/** An extent in the middle of a room, at a scale. */
export function viewIn(extent: Extent, upDeg: number, scale: number, room: Room): ViewPlace {
  const k = MM_PER_M / scale;
  const middle: Across = {
    right: (extent.right[0] + extent.right[1]) / 2,
    up: (extent.up[0] + extent.up[1]) / 2,
  };
  const at: Spot = [room.x + room.w / 2, room.y + room.h / 2];
  const across = acrossOf(upDeg);
  const spot = (on: Across): Spot => [
    at[0] + (on.right - middle.right) * k,
    at[1] - (on.up - middle.up) * k,
  ];
  return {
    ...{ scale, upDeg, k, across, spot },
    put: (point) => spot(across(point)),
    view: (marks) => ({ scale, upDeg, at, ground: groundAt(upDeg)(middle), marks }),
  };
}

/** Where north lies on a sheet: in a circle, the needle turned and never the house. */
export function northDrawn(upDeg: number, [right, down]: Spot, says: string): DrawingMark[] {
  const R = 8;
  const turn = -upDeg * RADIANS;
  const at = (alongMm: number, sideMm: number): Spot => [
    right + Math.sin(turn) * alongMm + Math.cos(turn) * sideMm,
    down - Math.cos(turn) * alongMm + Math.sin(turn) * sideMm,
  ];
  return [
    { is: 'round', ink: 'ink', wide: 0.3, at: [right, down], r: R },
    shapesDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, [
      [at(R + 1.6, 0), at(-R * 0.45, 2.7), at(-R * 0.2, 0), at(-R * 0.45, -2.7)],
    ]),
    wordsAmid(says, at(R + 5, 0), 4.4, { bold: true }),
  ];
}

/** The place that a list of places measures from. */
export const startMark = ([x, y]: Spot): readonly DrawingMark[] => [
  roundDrawn({ ink: 'size', fill: 'paper', wide: 0.3 }, [x, y], 1.6),
  linesDrawn('size', 0.3, [
    [
      [x - 2.8, y],
      [x + 2.8, y],
    ],
    [
      [x, y - 2.8],
      [x, y + 2.8],
    ],
  ]),
];

const BAR_MM = 42;
const BAR_STEPS = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1_000, 2_000] as const;

/** A bar of a round length, to check a print by. Its right end is at `x`. */
export function scaleBar(
  { scale, k }: Pick<ViewPlace, 'scale' | 'k'>,
  [x, y]: Spot,
  { ratio, lengthUnit, oneM }: Pick<DrawingWords, 'ratio' | 'lengthUnit' | 'oneM'>,
): DrawingMark[] {
  const steps = BAR_STEPS.map((each) => each * oneM);
  const metres = [...steps].reverse().find((each) => each * k <= BAR_MM) ?? oneM;
  const w = metres * k;
  const third = w / 3;
  const left = x - w;
  return [
    wordsDrawn(ratio(scale), [left, y - 3], 3.7, { bold: true }),
    ...[0, 1, 2].map((i) =>
      boxDrawn(
        { ink: 'ink', fill: i === 1 ? 'paper' : 'ink', wide: 0.3 },
        { x: left + i * third, y, w: third, h: 1.6 },
      ),
    ),
    wordsDrawn('0', [left, y + 5.6], 3.4, { from: 'middle' }),
    wordsDrawn(lengthUnit(metres), [x, y + 5.6], 3.4, { from: 'end' }),
  ];
}

/** A closed line on the paper. */
export const ringOn = (
  place: Pick<ViewPlace, 'put'>,
  ring: readonly GroundPoint[],
): readonly Spot[] => ring.map(place.put);

/** Open lines on the paper. */
export const waysOn = (
  place: Pick<ViewPlace, 'put'>,
  lines: readonly (readonly GroundPoint[])[],
): readonly (readonly Spot[])[] => lines.map((line) => ringOn(place, line));
