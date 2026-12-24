import {
  type CableWay,
  type EarthWire,
  laneApartM,
  type ModelPoint,
  type WiringCables,
} from '@raylinea/domain';

/**
 * Cables that go to one inverter share the studio's path. On a wall they hang side
 * by side, so each string's colour is seen and pressed: here each gets its own lane, and its way in it. The
 * metres that are counted stay the path's own.
 */

/** A way that turns back this sharply keeps each lane where it was: else they would cross like a knot. */
const TURN_BACK = -0.5;

type Lanes = ReadonlyMap<CableWay, number>;
interface InLane {
  readonly way: CableWay;
  readonly sign: 1 | -1;
}

/** How far each way lies from the path, by the way itself: its strings in turn, then the grid's side. */
export function lanesOf({ strings, grid }: Pick<WiringCables, 'strings' | 'grid'>): Lanes {
  const byBox = new Map<string, InLane[]>();
  const put = (box: string, way: CableWay, sign: 1 | -1) => {
    const known = byBox.get(box);
    if (known === undefined) byBox.set(box, [{ way, sign }]);
    else known.push({ way, sign });
  };
  // The lines of small inverters all end at their board.
  for (const { box, ends } of strings) for (const way of ends) put(box ?? 'lines', way, 1);
  // The grid's side goes out of the inverter, so its left is a string's right.
  for (const { goes, from, way } of grid) {
    const [box] = from;
    if (goes === 'to_board' && box !== undefined) put(box, way, -1);
  }
  return sideBySide(byBox);
}

/** The earth wires: those that end at one pit, or at one end of a frame, lie side by side there. */
export function earthLanesOf(wires: readonly EarthWire[]): Lanes {
  const byEnd = new Map<string, InLane[]>();
  for (const { way } of wires) {
    const { east, north } = way.pieces.at(-1)?.to ?? way.from;
    const end = `${east.toFixed(2)}:${north.toFixed(2)}`;
    byEnd.set(end, [...(byEnd.get(end) ?? []), { way, sign: 1 }]);
  }
  return sideBySide(byEnd);
}

/** A lane for each way of a group, about the path they share. */
function sideBySide(groups: ReadonlyMap<string, readonly InLane[]>): Lanes {
  const lanes = new Map<CableWay, number>();
  for (const ways of groups.values()) {
    const apartM = laneApartM(ways.length);
    for (const [i, { way, sign }] of ways.entries()) {
      lanes.set(way, sign * (i - (ways.length - 1) / 2) * apartM);
    }
  }
  return lanes;
}

const along = (a: ModelPoint, b: ModelPoint): number =>
  a.east * b.east + a.north * b.north + a.up * b.up;

/** Square to both, one metre long; `null` where they lie closer to one line than `leastSin`. */
function squareTo(a: ModelPoint, b: ModelPoint, leastSin = 1e-6): ModelPoint | null {
  const east = a.north * b.up - a.up * b.north;
  const north = a.up * b.east - a.east * b.up;
  const up = a.east * b.north - a.north * b.east;
  const long = Math.hypot(east, north, up);
  return long < leastSin ? null : { east: east / long, north: north / long, up: up / long };
}

/** Across a piece, on its own surface: right around a corner and over an edge it stays the same side. */
const acrossPiece = (from: ModelPoint, to: ModelPoint, flat: ModelPoint): ModelPoint | null =>
  squareTo(flat, {
    east: to.east - from.east,
    north: to.north - from.north,
    up: to.up - from.up,
  });

/** Two surfaces this far off one level meet in an edge: the sine of about 6°. */
const EDGE_SIN = 0.1;

/** A corner where a way leaves one surface for another stays on their edge: beside it a lane is in the wall. */
function onEdge(corner: ModelPoint, before: ModelPoint, after: ModelPoint): ModelPoint {
  const edge = squareTo(before, after, EDGE_SIN);
  if (edge === null) return corner;
  const far = along(corner, edge);
  return { east: edge.east * far, north: edge.north * far, up: edge.up * far };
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

/**
 * The side of each piece the lane lies on, told from the inverter: there the ways lie beside each other, and
 * told from its far end, one that turned back on the roof would come down in another's lane.
 */
function sidesOf(
  { pieces }: CableWay,
  points: readonly ModelPoint[],
  out: boolean,
): readonly (ModelPoint | null)[] {
  const sides = pieces.map(({ to, flat }, i) => acrossPiece(points[i] ?? to, to, flat));
  const fromBox = (each: readonly (ModelPoint | null)[]) => (out ? each : [...each].reverse());
  let last: ModelPoint | null = null;
  let hand = 1;
  return fromBox(
    fromBox(sides).map((side) => {
      // A piece that stands straight out of its surface has no side of its own: it goes on as its neighbour.
      if (side === null) return last;
      if (last !== null && along(last, side) * hand < TURN_BACK) hand = -hand;
      last = { east: side.east * hand, north: side.north * hand, up: side.up * hand };
      return last;
    }),
  );
}

/**
 * A way's points in its lane, `acrossM` from the path. One of the grid's side goes `out` of the inverter, and
 * at its end it is back on the path itself.
 */
export function pointsInLane(way: CableWay, acrossM: number, out = false): readonly ModelPoint[] {
  const { from, pieces } = way;
  const points = [from, ...pieces.map(({ to }) => to)];
  if (acrossM === 0) return points;
  const sides = sidesOf(way, points, out);
  const first = sides.find((side) => side !== null);
  if (first === undefined) return points;
  const end = points.length - 1;
  return points.map((at, i) => {
    if (out && i === end) return at;
    const before = sides[i - 1] ?? sides[i] ?? first;
    const flat = pieces[i - 1]?.flat ?? pieces[i]?.flat;
    // The last piece of that one lies on the path: only the piece before it is still in its lane.
    const after = out && i === end - 1 ? null : sides[i];
    const corner = cornerOf(before, after ?? before);
    const side = flat === undefined ? corner : onEdge(corner, flat, pieces[i]?.flat ?? flat);
    return {
      east: at.east + side.east * acrossM,
      north: at.north + side.north * acrossM,
      up: at.up + side.up * acrossM,
    };
  });
}
