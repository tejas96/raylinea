import polygonClipping, { type MultiPolygon, type Pair, type Polygon } from 'polygon-clipping';
import { type GroundPoint, ringBox } from './ground';
import { nearestOn, withoutLeftCorners, withSharedCorners } from './roof-polygon-corners';
import { type PlanPoint, ringArea } from './wavefront-lines';

/**
 * Roofs as flat shapes: joined, cut out of each other and laid over each
 * other. The shape maths is a proven library's, hidden here; this file adds what the studio
 * needs round it — roofs drawn by hand whose edges are meant to meet, and do within 0.3 m.
 */

/** A flat shape: its outer ring, and the holes in it. */
export interface FlatShape {
  readonly outer: readonly GroundPoint[];
  readonly holes: readonly (readonly GroundPoint[])[];
}

/** Edges within this of each other count as met, in metres. */
export const MET_M = 0.3;
/** `MET_M` with room for a sum's last digit: a roof drawn 0.3 m off is met. */
const MET_REACH_M = MET_M + 1e-9;
/** A sliver smaller than this is no shape, in square metres. */
const NO_SHAPE_M2 = 1e-4;

const pairOf = (point: GroundPoint): Pair => [point.east, point.north];
const pointOf = ([east, north]: Pair): GroundPoint => ({ east, north });
const planOf = (point: GroundPoint): PlanPoint => ({ x: point.east, y: point.north });

/** A ring as the library gives it, its closing corner left out. */
function ringOf(ring: readonly Pair[]): GroundPoint[] {
  const points = ring.map(pointOf);
  const first = points[0];
  const last = points.at(-1);
  const closed =
    first !== undefined &&
    last !== undefined &&
    first.east === last.east &&
    first.north === last.north;
  return closed ? points.slice(0, -1) : points;
}

/**
 * One run of the library over shapes, each corner as the studio holds it: none said twice, none
 * left on a straight side. A shape the library cannot resolve answers `null`, never a throw.
 */
function worked(
  given: readonly FlatShape[],
  run: (polygons: readonly Polygon[]) => MultiPolygon,
): FlatShape[] | null {
  const { shapes, ownStraight } = withSharedCorners(
    given.map((shape) => [shape.outer, ...shape.holes]),
  );
  try {
    const found = run(shapes.map((rings) => rings.map((ring) => ring.map(pairOf))));
    return found
      .map((polygon) => polygon.map((ring) => withoutLeftCorners(ringOf(ring), ownStraight)))
      .map(([outer = [], ...holes]) => ({
        outer,
        holes: holes.filter((hole) => ringAreaM2(hole) > NO_SHAPE_M2),
      }))
      .filter((shape) => shapeArea(shape) > NO_SHAPE_M2);
  } catch {
    return null;
  }
}

/** A ring's area, whichever way it runs, in square metres. */
export function ringAreaM2(ring: readonly GroundPoint[]): number {
  return Math.abs(ringArea(ring.map(planOf)));
}

export function shapeArea(shape: FlatShape): number {
  return ringAreaM2(shape.outer) - shape.holes.reduce((sum, hole) => sum + ringAreaM2(hole), 0);
}

export function shapesArea(shapes: readonly FlatShape[]): number {
  return shapes.reduce((sum, shape) => sum + shapeArea(shape), 0);
}

export const shapeOf = (outer: readonly GroundPoint[]): FlatShape => ({ outer, holes: [] });

type Operation = (
  subject: Polygon | MultiPolygon,
  ...others: (Polygon | MultiPolygon)[]
) => MultiPolygon;

/** One operation over two sets of shapes. */
function operated(
  operation: Operation,
  subject: readonly FlatShape[],
  others: readonly FlatShape[],
): FlatShape[] | null {
  if (subject.length === 0) return [];
  const count = subject.length;
  return worked([...subject, ...others], (polygons) =>
    operation(polygons.slice(0, count), polygons.slice(count)),
  );
}

/** Everything either set covers. */
export function joined(a: readonly FlatShape[], b: readonly FlatShape[]): FlatShape[] | null {
  if (a.length === 0) return [...b];
  return operated(polygonClipping.union, a, b);
}

/** Everything a set of shapes covers, joined in one pass. */
export function joinedAll(shapes: readonly FlatShape[]): FlatShape[] | null {
  if (shapes.length === 0) return [];
  return worked(shapes, ([first, ...rest]) => polygonClipping.union(first as Polygon, ...rest));
}

/** What both sets cover. */
export function shared(a: readonly FlatShape[], b: readonly FlatShape[]): FlatShape[] | null {
  if (b.length === 0) return [];
  return operated(polygonClipping.intersection, a, b);
}

/** What the first set covers and the second does not. */
export function without(a: readonly FlatShape[], b: readonly FlatShape[]): FlatShape[] | null {
  if (b.length === 0) return [...a];
  return operated(polygonClipping.difference, a, b);
}

/** A corner moved onto another roof where it lies within reach of it: its corner first, else its edge. */
function metPoint(point: GroundPoint, onto: readonly GroundPoint[], reachM: number): GroundPoint {
  const corner = onto.find(
    (other) => Math.hypot(other.east - point.east, other.north - point.north) <= reachM,
  );
  if (corner !== undefined) return corner;
  let best: { at: GroundPoint; far: number } | null = null;
  onto.forEach((from, i) => {
    const near = nearestOn(point, from, onto[(i + 1) % onto.length] as GroundPoint);
    if (near.far <= reachM && (best === null || near.far < best.far)) best = near;
  });
  return (best as { at: GroundPoint } | null)?.at ?? point;
}

/**
 * A roof's outline with each corner that lies within 0.3 m of another roof moved onto it, so two
 * roofs drawn by hand to meet do meet: no sliver between them, and no strip of one over the other.
 */
export function metWith(
  ring: readonly GroundPoint[],
  onto: readonly GroundPoint[],
  reachM = MET_REACH_M,
): GroundPoint[] {
  const moved = ring.map((point) => metPoint(point, onto, reachM));
  // Two corners moved onto one place are one corner.
  return moved.filter((point, i) => {
    const before = moved[(i - 1 + moved.length) % moved.length] as GroundPoint;
    return moved.length <= 3 || point.east !== before.east || point.north !== before.north;
  });
}

/** Whether two sets of points lie too far apart to meet: their boxes are more than `MET_M` apart. */
export function farApart(one: readonly GroundPoint[], other: readonly GroundPoint[]): boolean {
  const a = ringBox(one);
  const b = ringBox(other);
  return (
    b.west - MET_REACH_M > a.east + MET_REACH_M ||
    b.east + MET_REACH_M < a.west - MET_REACH_M ||
    b.south - MET_REACH_M > a.north + MET_REACH_M ||
    b.north + MET_REACH_M < a.south - MET_REACH_M
  );
}

/** One stretch of a side: from one share of its length to another, 0 at its first corner. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

/** A stretch shorter than this share of its side is none. */
const NO_STRETCH = 1e-6;

/** Where along a side a point of it lies, as a share of the side; `null` when it is off the side. */
function shareOn(point: GroundPoint, from: GroundPoint, to: GroundPoint): number | null {
  const near = nearestOn(point, from, to);
  return near.far <= MET_REACH_M ? near.share : null;
}

/** Whether a point lies inside a ring, its edge left out. */
function inside(point: GroundPoint, ring: readonly GroundPoint[]): boolean {
  let within = false;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const spans = a.north > point.north !== b.north > point.north;
    if (!spans) return;
    const eastAt = a.east + ((point.north - a.north) / (b.north - a.north)) * (b.east - a.east);
    if (point.east < eastAt) within = !within;
  });
  return within;
}

/** How far a point lies from a ring's edge, in metres. */
export function farFromEdge(point: GroundPoint, ring: readonly GroundPoint[]): number {
  return Math.min(
    ...ring.map(
      (from, i) => nearestOn(point, from, ring[(i + 1) % ring.length] as GroundPoint).far,
    ),
  );
}

/** Whether a point lies on a ring's edge, or within `MET_M` of it. */
function onEdge(point: GroundPoint, ring: readonly GroundPoint[]): boolean {
  return farFromEdge(point, ring) <= MET_REACH_M;
}

/**
 * The stretches of a side that another roof takes: where the side runs along that roof's edge,
 * within 0.3 m, or under the roof. The side splits exactly where the other roof starts and ends.
 */
export function stretchesTaken(
  from: GroundPoint,
  to: GroundPoint,
  other: readonly GroundPoint[],
): Stretch[] {
  if (farApart([from, to], other)) return [];
  const cuts = new Set<number>([0, 1]);
  other.forEach((corner, i) => {
    const share = shareOn(corner, from, to);
    if (share !== null) cuts.add(share);
    const crossing = crossingShare(from, to, corner, other[(i + 1) % other.length] as GroundPoint);
    if (crossing !== null) cuts.add(crossing);
  });
  const shares = [...cuts].sort((a, b) => a - b);
  const taken: Stretch[] = [];
  for (let i = 0; i + 1 < shares.length; i++) {
    const start = shares[i] as number;
    const end = shares[i + 1] as number;
    if (end - start < NO_STRETCH) continue;
    const middle = (start + end) / 2;
    const at = {
      east: from.east + (to.east - from.east) * middle,
      north: from.north + (to.north - from.north) * middle,
    };
    if (!onEdge(at, other) && !inside(at, other)) continue;
    const last = taken.at(-1);
    if (last !== undefined && start - last.to < NO_STRETCH)
      taken[taken.length - 1] = { from: last.from, to: end };
    else taken.push({ from: start, to: end });
  }
  return taken;
}

/** Where a side is crossed by another segment, as a share of the side; `null` when it is not. */
function crossingShare(
  from: GroundPoint,
  to: GroundPoint,
  a: GroundPoint,
  b: GroundPoint,
): number | null {
  const rx = to.east - from.east;
  const ry = to.north - from.north;
  const sx = b.east - a.east;
  const sy = b.north - a.north;
  const det = rx * sy - ry * sx;
  if (Math.abs(det) < NO_STRETCH) return null;
  const t = ((a.east - from.east) * sy - (a.north - from.north) * sx) / det;
  const u = ((a.east - from.east) * ry - (a.north - from.north) * rx) / det;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
}
