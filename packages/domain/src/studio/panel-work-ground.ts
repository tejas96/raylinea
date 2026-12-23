import type { GroundPoint } from './ground';
import type { GroundShape } from './panel-layout';
import { farFromLine, farFromRing, insideRings, squareRound } from './panel-quads';
import type { PanelRoom } from './panel-room';
import { type FlatShape, shapeOf, shared, without } from './roof-polygons';
import { ringArea } from './wavefront-lines';

/** Pieces of a roof's ground: what lights up where a person asks why a place is empty. */

const ringTurn = (ring: readonly GroundPoint[]) =>
  ringArea(ring.map((at) => ({ x: at.east, y: at.north })));

/** Rings that run one way round ground and the other way round its holes, as shapes. */
export function shapesOfRings(rings: readonly (readonly GroundPoint[])[]): FlatShape[] {
  const holes = rings.filter((ring) => ringTurn(ring) < 0);
  return rings
    .filter((ring) => ringTurn(ring) > 0)
    .map((outer) => ({
      outer,
      holes: holes.filter((hole) => hole.some((at) => insideRings(at, [outer]))),
    }));
}

/** The part of a room that lies in an area a person drew. */
export function roomWithin(room: PanelRoom, area: readonly GroundPoint[]): PanelRoom {
  const inside = shared(shapesOfRings(room.usable), [shapeOf(area)]) ?? [];
  return { ...room, usable: inside.flatMap(({ outer, holes }) => [outer, ...holes]) };
}

/** Whether a place lies on a piece of ground, and in none of its holes. */
export const holds = ({ outer, holes }: GroundShape, at: GroundPoint) =>
  insideRings(at, [outer, ...holes]);

/** How far from a place its free ground is looked for, and how near it must lie. */
export const ROUND_M = 12;
const NEAR_M = 1.2;

/** The free ground a place lies in, or the nearest to it: the piece of `usable` none of `taken` covers. */
export function freeGroundAt(
  at: GroundPoint,
  usable: readonly (readonly GroundPoint[])[],
  taken: readonly (readonly GroundPoint[])[],
): readonly FlatShape[] {
  const near = shared(shapesOfRings(usable), [shapeOf(squareRound(at, ROUND_M))]) ?? [];
  const free = without(near, taken.map(shapeOf)) ?? near;
  const own = free.find((shape) => holds(shape, at));
  if (own !== undefined) return [own];
  const far = free.map((shape) => ({ shape, far: farFromRing(at, shape.outer) }));
  const [nearest] = far.sort((a, b) => a.far - b.far);
  return nearest !== undefined && nearest.far <= NEAR_M ? [nearest.shape] : [];
}

/** A line the panels keep off, and which side of its ring it is. */
export interface EdgeNear {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly side: number;
  readonly far: number;
}

/** The side of a ring nearest a place. */
export const edgeNear = (at: GroundPoint, ring: readonly GroundPoint[]): EdgeNear =>
  edgesAt(at, ring).reduce((best, edge) => (edge.far < best.far - 1e-9 ? edge : best));

/** Every edge of a ring, and how far a place lies from each. */
export const edgesAt = (at: GroundPoint, ring: readonly GroundPoint[]): readonly EdgeNear[] =>
  ring.map((from, side): EdgeNear => {
    const to = ring[(side + 1) % ring.length] as GroundPoint;
    return { from, to, side, far: farFromLine(at, from, to) };
  });

/** How the strip beside an edge is measured: at these places along it, so deep at most. */
const LOOKS = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9];
const STEP_M = 0.02;
const DEEPEST_M = 3;

/** The strip between an edge and the ground panels may use, on the side `at` lies; how deep it is. */
export function stripBeside(
  edge: EdgeNear,
  at: GroundPoint,
  usable: readonly (readonly GroundPoint[])[],
): { readonly deepM: number; readonly ring: readonly GroundPoint[] } {
  const { from, to } = edge;
  const [e, n] = [to.east - from.east, to.north - from.north];
  const length = Math.hypot(e, n) || 1;
  const left = { east: -n / length, north: e / length };
  const turn =
    (at.east - from.east) * left.east + (at.north - from.north) * left.north < 0 ? -1 : 1;
  const into = (place: GroundPoint, deep: number): GroundPoint => ({
    east: place.east + left.east * turn * deep,
    north: place.north + left.north * turn * deep,
  });
  const deeps = LOOKS.flatMap((share) => {
    const place = { east: from.east + e * share, north: from.north + n * share };
    for (let deep = STEP_M; deep <= DEEPEST_M; deep += STEP_M) {
      if (insideRings(into(place, deep), usable)) return [deep];
    }
    return [];
  }).sort((a, b) => a - b);
  const deepM = deeps[0] ?? DEEPEST_M / 4;
  return { deepM, ring: [from, to, into(to, deepM), into(from, deepM)] };
}
