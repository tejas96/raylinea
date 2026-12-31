import { MM_PER_M } from '../format/measurement';
import type { JointBar, JointView } from './drawing-joints-near';
import { wordsWide } from './drawing-letters';
import type { DrawingInk, DrawingMark, Spot } from './drawing-marks';
import { type Room, roundDrawn, shapesDrawn, wordsDrawn } from './drawing-pen';
import { cutTo } from './drawing-room';
import { leadersDrawn, lengthWays } from './drawing-sizes';
import type { SteelSize } from './steel';
import {
  cross3,
  dot3,
  minus3,
  plus3,
  pointOf,
  type SteelMade,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import { sectionOutlineOf } from './steel-outline';

/** Where the picture of a joint is drawn: a room of its box, as large as its parts let it be. */
export interface Bench {
  readonly room: Room;
  /** The middle of the joint on the paper, and millimetres of the paper for one of the steel. */
  readonly at: Spot;
  readonly k: number;
}

/** A place in millimetres of the steel from the middle of a joint: right, and down. */
export type SteelSpot = readonly [right: number, down: number];

/** How far a picture reaches from the middle of its joint, in millimetres of the steel. */
export interface Reach {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly low: number;
}

/** Of a joint that is as wide and as high to each side of its middle. */
export const reachOf = (halfWide: number, halfHigh: number): Reach => ({
  ...{ left: halfWide, right: halfWide, top: halfHigh, low: halfHigh },
});

export function benchIn({ left, right, top, low }: Reach, { x, y, w, h }: Room): Bench {
  const k = Math.min(w / (left + right), h / (top + low));
  const at: Spot = [x + w / 2 + ((left - right) / 2) * k, y + h / 2 + ((top - low) / 2) * k];
  return {
    ...{ at, k },
    room: {
      ...{ x: at[0] - left * k, y: at[1] - top * k },
      ...{ w: (left + right) * k, h: (top + low) * k },
    },
  };
}

export const onBench = ({ at, k }: Bench, [right, down]: SteelSpot): Spot => [
  at[0] + right * k,
  at[1] + down * k,
];

/** A place of the steel as a person sees it from where the joint is looked at. */
export const seenAt = ({ at, right, up }: JointView, place: V3): SteelSpot => {
  const off = minus3(place, at);
  return [dot3(off, right) * MM_PER_M, -dot3(off, up) * MM_PER_M];
};

const LINE = 0.3;

/** How a part of a joint is drawn. */
export interface PartLook {
  readonly ink: DrawingInk;
  readonly fill: DrawingInk;
}

/** Closed shapes of one part, cut where the picture ends. */
export const partDrawn = (
  bench: Bench,
  { ink, fill }: PartLook,
  rings: readonly (readonly SteelSpot[])[],
): readonly DrawingMark[] => {
  const cut = rings.flatMap((ring) => {
    const left = cutTo(
      ring.map((spot) => onBench(bench, spot)),
      bench.room,
    );
    return left.length === 0 ? [] : [left];
  });
  return cut.length === 0 ? [] : [shapesDrawn({ ink, fill, wide: LINE }, cut)];
};

export const boxOf = (
  [left, top]: SteelSpot,
  [right, low]: SteelSpot,
): readonly [SteelSpot, SteelSpot, SteelSpot, SteelSpot] => [
  [left, top],
  [right, top],
  [right, low],
  [left, low],
];

/** What a bar is drawn as: its side, or its section where it runs at the reader. */
export interface BarSeen {
  readonly rings: readonly (readonly SteelSpot[])[];
  /** The insides of a tube. */
  readonly holes: readonly (readonly SteelSpot[])[];
}

/** A bar this near to the way that a person looks is seen as its section. */
const END_ON = 0.8;

/** A bar with no section of its own is drawn as thin as a rod. */
const ROD: Pick<SteelSize, 'shape' | 'h' | 'b' | 't'> = { shape: 'box', h: 12, b: 12, t: 6 };

export function barSeen(
  made: SteelMade,
  view: JointView,
  { bar, size = undefined }: JointBar,
): BarSeen {
  const { bars } = made;
  const [from, to] = [pointOf(bars.from, bar), pointOf(bars.to, bar)];
  const way = unit3(minus3(to, from));
  const up = unit3(pointOf(bars.up, bar));
  const across = unit3(cross3(way, up));
  const out = cross3(view.right, view.up);
  const section = size ?? ROD;
  if (Math.abs(dot3(way, out)) > END_ON) {
    const near = plus3(from, times3(way, dot3(minus3(view.at, from), way)));
    const place = ([x, y]: readonly [number, number]) =>
      seenAt(view, plus3(near, plus3(times3(across, x / MM_PER_M), times3(up, y / MM_PER_M))));
    const { outer, holes } = sectionOutlineOf(section);
    return { rings: [outer.map(place)], holes: holes.map((hole) => hole.map(place)) };
  }
  const [a, b] = [seenAt(view, from), seenAt(view, to)];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const side: SteelSpot = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  const sideOf = (of: V3) => Math.abs(dot3(of, view.right) * side[0] - dot3(of, view.up) * side[1]);
  const half = (sideOf(up) * section.h + sideOf(across) * section.b) / 2;
  const off = ([x, y]: SteelSpot, by: number): SteelSpot => [x + side[0] * by, y + side[1] * by];
  return { rings: [[off(a, half), off(b, half), off(b, -half), off(a, -half)]], holes: [] };
}

/** A bar, with the paper in its hollow. */
export const barDrawn = (
  bench: Bench,
  look: PartLook,
  { rings, holes }: BarSeen,
): readonly DrawingMark[] => [
  ...partDrawn(bench, look, rings),
  ...(holes.length === 0 ? [] : partDrawn(bench, { ...look, fill: 'paper' }, holes)),
];

/** The least a hole is drawn as, so it is seen on paper. */
const HOLE_R = 0.7;

export const holeDrawn = (bench: Bench, at: SteelSpot, mm: number): DrawingMark =>
  roundDrawn(
    { ink: 'ink', fill: 'paper', wide: LINE },
    onBench(bench, at),
    Math.max(HOLE_R, (mm * bench.k) / 2),
  );

/** A bolt from its end: its hole with the bolt in it. */
export const boltEndDrawn = (bench: Bench, at: SteelSpot, d: number): readonly DrawingMark[] => {
  const [spot, r] = [onBench(bench, at), Math.max(HOLE_R, (d * bench.k) / 2)];
  return [
    roundDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, spot, r * 1.7),
    roundDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, spot, r),
  ];
};

const STEEL: PartLook = { ink: 'ink', fill: 'soft' };

/** A bolt from its side, from one end of it to the other: its head at the first, its nut `nutAt` from there. */
export function boltDrawn(
  bench: Bench,
  from: SteelSpot,
  to: SteelSpot,
  { d, nutAt }: { readonly d: number; readonly nutAt: number },
): readonly DrawingMark[] {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const way: SteelSpot = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const across = (start: number, end: number, half: number): readonly SteelSpot[] => {
    const at = (along: number, by: number): SteelSpot => [
      from[0] + way[0] * along - way[1] * by,
      from[1] + way[1] * along + way[0] * by,
    ];
    return [at(start, half), at(end, half), at(end, -half), at(start, -half)];
  };
  const thick = d * 0.7;
  return partDrawn(bench, STEEL, [
    across(0, long, d / 2),
    across(-thick, 0, d * 0.95),
    across(nutAt, nutAt + thick, d * 0.95),
  ]);
}

/** A flat plate from its face. */
export const plateDrawn = (bench: Bench, [wide, high]: SteelSpot): readonly DrawingMark[] =>
  partDrawn(bench, { ink: 'ink', fill: 'head' }, [
    boxOf([-wide / 2, -high / 2], [wide / 2, high / 2]),
  ]);

/** So far from what it measures a size stands, and the next one from it. */
const SIZE_OFF = 5;
const SIZE_STEP = 6;

/**
 * A size beside a part, square to the paper: under it, over it or to its right, `lane` lines away, with the thin
 * lines that lead to it.
 */
export function sizeDrawn(
  bench: Bench,
  [from, to]: readonly [SteelSpot, SteelSpot],
  side: 'under' | 'over' | 'right',
  { lane = 0, edge }: { readonly lane?: number; readonly edge?: number } = {},
): readonly DrawingMark[] {
  const [a, b] = [onBench(bench, from), onBench(bench, to)];
  const off = SIZE_OFF + SIZE_STEP * lane;
  const lies = side !== 'right';
  const mm = lies ? Math.abs(to[0] - from[0]) : Math.abs(to[1] - from[1]);
  const edgeAt =
    edge === undefined
      ? { under: Math.max(a[1], b[1]), over: Math.min(a[1], b[1]), right: Math.max(a[0], b[0]) }[
          side
        ]
      : onBench(bench, lies ? [0, edge] : [edge, 0])[lies ? 1 : 0];
  const line = side === 'over' ? edgeAt - off : edgeAt + off;
  const [start, end]: readonly [Spot, Spot] = lies
    ? [
        [a[0], line],
        [b[0], line],
      ]
    : [
        [line, a[1]],
        [line, b[1]],
      ];
  const says = `${Math.round(mm * 10) / 10}`;
  return [
    leadersDrawn([
      [a, start],
      [b, end],
    ]),
    ...(lengthWays({ from: start, to: end, says })[0] ?? []),
  ];
}

const NAME = 3.1;

/** The name of a view or a part of the picture, amid a place. */
export const namedOn = (says: string, [x, y]: Spot, w: number): DrawingMark =>
  wordsDrawn(says, [x, y], Math.min(NAME, (NAME * w) / wordsWide(says, NAME)), {
    ...{ ink: 'soft', from: 'middle' },
  });

/** The number of a place from an end of a plate, at its side. */
export const placeSaid = (says: string, at: Spot, from: 'start' | 'end'): DrawingMark =>
  wordsDrawn(says, [at[0], at[1] + 1.1], NAME, { from });
