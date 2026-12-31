import { memberKey, standsAt } from './drawing-ga-parts';
import type { TableKind } from './drawing-ga-seen';
import {
  FIRST,
  FLOOR_M,
  floorDrawn,
  lengthDrawn,
  NEXT,
  panelsReach,
  seenExtent,
} from './drawing-ga-views';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, roundDrawn, wordsAmid, wordsDrawn } from './drawing-pen';
import { waysOffEdges, wordsPlaced } from './drawing-room';
import { gapsDrawn, LINE_M, linesOf, spanSaid } from './drawing-size-lines';
import { leadersDrawn, lengthWays } from './drawing-sizes';
import { endsOf, type SteelBox } from './drawing-steel-boxes';
import { farthestFirst, type SteelSeen, seenFrom, steelDrawn } from './drawing-steel-looks';
import type { Across, Extent, ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { plus3, times3, type V3 } from './steel-maker';

/** A kind of table from its side, with every height, its legs as they are cut, and the numbers of its parts. */

/** A place of a table from its side as the paper has it, true up: a sloped floor slopes. */
function sideWay({ up }: Pick<TableKind, 'up'>): (deep: number, high: number) => Across {
  const [, rises, stands] = up;
  const long = Math.hypot(rises, stands) || 1;
  const [sin, cos] = [rises / long, stands / long];
  return (deep, high) => ({ right: deep * cos - high * sin, up: deep * sin + high * cos });
}

/** From the right end of the table, the nearest part last. */
function fromSideOf(kind: Pick<TableKind, 'boxes' | 'up'>): readonly SteelSeen[] {
  const way = sideWay(kind);
  return farthestFirst(
    seenFrom(kind.boxes, ([right, deep, high]) => ({ ...way(deep, high), farM: -right })),
  );
}

/** How far the side view reaches, with its floor. */
export function sideExtent(kind: Pick<TableKind, 'boxes' | 'up'>): Extent {
  const way = sideWay(kind);
  const { deep } = panelsReach(kind);
  return seenExtent(fromSideOf(kind), [way(deep[0] - FLOOR_M, 0), way(deep[1] + FLOOR_M, 0)]);
}

const amid = ([a, b, c, d]: readonly [V3, V3, V3, V3]): V3 =>
  times3(plus3(plus3(a, b), plus3(c, d)), 1 / 4);

interface LegLine {
  readonly foot: V3;
  readonly head: V3;
  readonly least: number;
  readonly most: number;
}

/** The legs one behind the other as one: the nearest of them, and the least and the most they are cut to. */
function legLines(boxes: readonly SteelBox[]): readonly LegLine[] {
  const lines: LegLine[] = [];
  for (const box of boxes) {
    if (box.of !== 'leg' && box.of !== 'post') continue;
    const [foot, head] = endsOf(box.corners).map(amid) as [V3, V3];
    const at = lines.findIndex((line) => Math.abs(line.foot[1] - foot[1]) < LINE_M);
    const same = lines[at];
    if (same === undefined) {
      lines.push({ foot, head, least: box.long, most: box.long });
      continue;
    }
    const nearer = foot[0] > same.foot[0] ? { foot, head } : { foot: same.foot, head: same.head };
    lines[at] = {
      ...nearer,
      least: Math.min(same.least, box.long),
      most: Math.max(same.most, box.long),
    };
  }
  return lines;
}

/** From the middle of a leg to the line of its length, the first with room. */
const BESIDE = [6, -6, 10, -10] as const;

type Put = (deep: number, high: number) => Spot;

/** Every height of the side view, what it stands on under it, and each leg as it is cut. */
function sideSizes(
  kind: Pick<TableKind, 'boxes' | 'tilts' | 'up'>,
  [put, k, edges]: readonly [put: Put, k: number, edges: readonly (readonly Spot[])[]],
  words: DrawingWords,
): readonly DrawingMark[] {
  const { boxes } = kind;
  const { deep, high, ridge } = panelsReach(kind);
  const { exact, span } = words.steel;
  const taken = wordsPlaced();
  const blocks = boxes.flatMap(({ of, corners }) =>
    of === 'block' || of === 'cap' ? [Math.max(...corners.map(([, , at]) => at))] : [],
  );
  const reach = boxes.flatMap(({ corners }) => corners);
  const [least, most] = [
    Math.min(...reach.map(([, at]) => at)),
    Math.max(...reach.map(([, at]) => at)),
  ];
  const lowest = Math.min(0, ...reach.map(([, , at]) => at));
  const blockM = Math.max(0, ...blocks);
  const heights = [
    ...(blockM > 0
      ? [
          {
            ...{ at: least - FIRST / k, from: least, metres: blockM },
            says: spanSaid(blocks, exact, span),
          },
        ]
      : []),
    {
      ...{ at: least - (blockM > 0 ? FIRST + NEXT : FIRST) / k, from: deep[0] },
      ...{ metres: high[0], says: exact(high[0]) },
    },
    { at: most + FIRST / k, from: ridge, metres: high[1], says: exact(high[1]) },
  ];
  const stands = linesOf(standsAt(boxes).map(({ up }) => up));
  const under = lowest - (FIRST + 1) / k;
  const [first, last] = [stands[0] ?? 0, stands.at(-1) ?? 0];
  const chain =
    stands.length < 2
      ? []
      : gapsDrawn(stands, {
          ...{ says: exact, span, at: (at) => put(at, under) },
          ...{ words: put(first, under + 1 / k), wide: (last - first) * k },
        });
  taken.keep(chain);
  const fixed = heights.flatMap(({ at, metres, says }) => {
    const marks = lengthDrawn(put(at, 0), put(at, metres), says);
    taken.keep(marks);
    return marks;
  });
  const legs = legLines(boxes).flatMap(({ foot, head, least: short, most: long }) => {
    const ways = BESIDE.flatMap((by) =>
      lengthWays({
        from: put(foot[1] + by / k, foot[2]),
        to: put(head[1] + by / k, head[2]),
        says: spanSaid([short, long], exact, span),
      }),
    );
    const clear = waysOffEdges(edges, ways);
    return clear.find((way) => taken.take(way)) ?? clear[0] ?? [];
  });
  return [
    leadersDrawn([
      ...heights.map(({ at, from, metres }): readonly [Spot, Spot] => [
        put(from, metres),
        put(at, metres),
      ]),
      ...(stands.length < 2
        ? []
        : stands.map((at): readonly [Spot, Spot] => [put(at, 0), put(at, under)])),
    ]),
    ...chain,
    ...fixed,
    ...legs,
    ...tiltDrawn(kind, put, words).flatMap((ways) => ways.find((way) => taken.take(way)) ?? []),
  ];
}

const DEGREES = 180 / Math.PI;
/** Two slopes this near are one. */
const SLOPE_DEG = 0.5;

/** The angle stands so far over its place, the first with room. */
const ABOVE = [2, 7, 12, 17, 22] as const;

/** How steep the panels stand, over their low edge; and the roof under them, where it slopes otherwise. */
function tiltDrawn(
  kind: Pick<TableKind, 'boxes' | 'tilts' | 'up'>,
  put: Put,
  { degrees, steel }: DrawingWords,
): readonly (readonly (readonly DrawingMark[])[])[] {
  const steepest = Math.max(...kind.tilts);
  const slopeDeg = Math.acos(Math.min(1, kind.up[2])) * DEGREES;
  const { deep, high } = panelsReach(kind);
  // Each at its first place with room.
  const says = (text: string, [right, down]: Spot) =>
    ABOVE.map((above) => [
      wordsDrawn(text, [right - 1.5, down - above], 3.8, {
        ...{ ink: 'size', from: 'end' },
      }),
    ]);
  const other =
    slopeDeg >= SLOPE_DEG && kind.tilts.some((tilt) => Math.abs(slopeDeg - tilt) >= SLOPE_DEG);
  return [
    ...(steepest < SLOPE_DEG
      ? []
      : [says(spanSaid(kind.tilts, degrees, steel.span), put(deep[0], high[0]))]),
    ...(other ? [says(degrees(slopeDeg), put(deep[0] - FLOOR_M, 0))] : []),
  ];
}

const BALL = 3;
const BALLS_APART = 8.4;

/** Two parts this near on the paper stand on one line. */
const NEAR = 2;

const middleOf = (spots: readonly Spot[]): Spot => [
  spots.reduce((sum, [right]) => sum + right, 0) / spots.length,
  spots.reduce((sum, [, down]) => sum + down, 0) / spots.length,
];

/** A number in a ring for each part, in a line over the view, each with a thin line to its part. */
function balloons(
  seen: readonly SteelSeen[],
  members: TableKind['members'],
  spot: (at: Across) => Spot,
  room: Room,
): readonly DrawingMark[] {
  const y = room.y + BALL;
  const used: number[] = [];
  /** How far a place stands from the parts that have their number. */
  const apart = ([right]: Spot) => Math.min(...used.map((x) => Math.abs(x - right)));
  const parts = members.flatMap((member, i) => {
    const key = memberKey(member);
    const own = seen.flatMap(({ box, ring }) =>
      box.of !== 'panel' && memberKey(box) === key ? [middleOf(ring.map(spot))] : [],
    );
    const [first, ...others] = own.reverse();
    if (first === undefined) return [];
    // Legs and blocks stand on each line: each of them has its number on another.
    const at = others.reduce((best, one) => (apart(one) > apart(best) + NEAR ? one : best), first);
    used.push(at[0]);
    return [{ number: i + 1, at }];
  });
  const line = parts.sort((a, b) => a.at[0] - b.at[0]);
  const xs: number[] = [];
  for (const { at } of line)
    xs.push(Math.max(at[0], (xs.at(-1) ?? Number.NEGATIVE_INFINITY) + BALLS_APART));
  // Those pushed past the room's edge move back, and push the ones before them.
  let edge = room.x + room.w - BALL;
  for (let i = xs.length - 1; i >= 0; i--) {
    xs[i] = Math.min(xs[i] as number, edge);
    edge = (xs[i] as number) - BALLS_APART;
  }
  return line.flatMap(({ number, at }, i) => {
    const x = xs[i] as number;
    return [
      linesDrawn('ink', 0.12, [[[x, y + BALL], at]]),
      roundDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, at, 0.45),
      roundDrawn({ ink: 'ink', fill: 'paper', wide: 0.3 }, [x, y], BALL),
      wordsAmid(`${number}`, [x, y], 3.4, { bold: true }),
    ];
  });
}

/** The table from its side in its room. */
export function sideDrawn(
  kind: TableKind,
  [place, room]: readonly [ViewPlace, Room],
  words: DrawingWords,
): readonly SheetMark[] {
  const way = sideWay(kind);
  const put: Put = (deep, high) => place.spot(way(deep, high));
  const seen = fromSideOf(kind);
  const { deep } = panelsReach(kind);
  const floor: readonly [Spot, Spot] = [put(deep[0] - FLOOR_M, 0), put(deep[1] + FLOOR_M, 0)];
  const edges = [...seen.map(({ ring }) => ring.map(place.spot)), floor];
  return [
    ...steelDrawn(seen, place.spot),
    ...floorDrawn(...floor),
    ...marksOf('size', sideSizes(kind, [put, place.k, edges], words)),
    ...marksOf('number', balloons(seen, kind.members, place.spot, room)),
  ];
}
