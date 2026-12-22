import type { BoxId, CableWay, ModelPoint, WiringCables } from '@raylinea/domain';

/**
 * Cables that go to one inverter share the studio's path (`T-M05-006`, board `A4`). On a wall they hang side
 * by side, so each string's colour is seen and pressed: here each gets its own lane, and its way in it. The
 * metres that are counted stay the path's own.
 */

const LANE = { apartM: 0.045, allM: 0.36 } as const;
/** A way that turns back this sharply keeps each lane where it was: else they would cross like a knot. */
const TURN_BACK = -0.5;

type Lanes = ReadonlyMap<CableWay, number>;

/** How far each way lies from the path, by the way itself: its strings in turn, then the grid's side. */
export function lanesOf({ strings, grid }: Pick<WiringCables, 'strings' | 'grid'>): Lanes {
  const byBox = new Map<BoxId, { readonly way: CableWay; readonly sign: 1 | -1 }[]>();
  const put = (box: BoxId, way: CableWay, sign: 1 | -1) => {
    const known = byBox.get(box);
    if (known === undefined) byBox.set(box, [{ way, sign }]);
    else known.push({ way, sign });
  };
  for (const { box, ends } of strings) for (const way of ends) put(box, way, 1);
  // The grid's side goes out of the inverter, so its left is a string's right.
  for (const { goes, boxes, way } of grid) {
    const [box] = boxes;
    if (goes === 'to_board' && box !== undefined) put(box, way, -1);
  }
  const lanes = new Map<CableWay, number>();
  for (const ways of byBox.values()) {
    const apartM = Math.min(LANE.apartM, LANE.allM / Math.max(1, ways.length - 1));
    for (const [i, { way, sign }] of ways.entries()) {
      lanes.set(way, sign * (i - (ways.length - 1) / 2) * apartM);
    }
  }
  return lanes;
}

const along = (a: ModelPoint, b: ModelPoint): number =>
  a.east * b.east + a.north * b.north + a.up * b.up;

/** Across a piece, on its own surface: right around a corner and over an edge it stays the same side. */
function acrossPiece(from: ModelPoint, to: ModelPoint, flat: ModelPoint): ModelPoint | null {
  const go = { east: to.east - from.east, north: to.north - from.north, up: to.up - from.up };
  const side = {
    east: flat.north * go.up - flat.up * go.north,
    north: flat.up * go.east - flat.east * go.up,
    up: flat.east * go.north - flat.north * go.east,
  };
  const long = Math.hypot(side.east, side.north, side.up);
  if (long < 1e-6) return null;
  return { east: side.east / long, north: side.north / long, up: side.up / long };
}

/** Where two lanes meet at a corner. */
function cornerOf(before: ModelPoint, after: ModelPoint): ModelPoint {
  const by = 1 / (1 + along(before, after));
  return {
    east: (before.east + after.east) * by,
    north: (before.north + after.north) * by,
    up: (before.up + after.up) * by,
  };
}

/** A way's points in its lane, `acrossM` from the path. */
export function pointsInLane({ from, pieces }: CableWay, acrossM: number): readonly ModelPoint[] {
  const points = [from, ...pieces.map(({ to }) => to)];
  if (acrossM === 0) return points;
  // A piece that stands straight out of its surface has no side of its own: it goes on as the one before.
  let last: ModelPoint | null = null;
  let hand = 1;
  const sides = pieces.map(({ to, flat }, i) => {
    const side = acrossPiece(points[i] ?? from, to, flat);
    if (side === null) return last;
    if (last !== null && along(last, side) * hand < TURN_BACK) hand = -hand;
    last = { east: side.east * hand, north: side.north * hand, up: side.up * hand };
    return last;
  });
  const first = sides.find((side) => side !== null);
  if (first === undefined) return points;
  return points.map((at, i) => {
    const before = sides[i - 1] ?? sides[i] ?? first;
    const side = cornerOf(before, sides[i] ?? before);
    return {
      east: at.east + side.east * acrossM,
      north: at.north + side.north * acrossM,
      up: at.up + side.up * acrossM,
    };
  });
}
