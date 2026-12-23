import { addPosts, addWall } from './cable-drops';
import {
  addFloor,
  addSpot,
  CABLE_OFF_M,
  type CableNet,
  cableNet,
  farBetween,
  join,
  type WallSpot,
} from './cable-net';
import { type CableSurfaces, UP } from './cable-surfaces';
import type { CablePiece } from './cables';
import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import { segmentsCross } from './roof-shape';

/**
 * The ways of a cable over the ground (`T-M05-006`): round the foot of a building, from one building to
 * the next, and out to a thing that stands apart. In the ground it lies in a trench, so a metre there
 * counts for more than one on a wall.
 */

/** What a metre in a trench counts as. */
const TRENCH = 1.3;
/** Two walls whose points stand this near meet there. */
const MEET_M = 0.8;
/** The points of the walls a thing on the ground looks at, the nearest ones. */
const LOOKS_AT = 60;

/** No wall stands between two places on the ground. */
function clearOnGround(
  { walls }: Pick<CableSurfaces, 'walls'>,
  a: GroundPoint,
  b: GroundPoint,
): boolean {
  return !walls.some(({ from, to }) => segmentsCross(a, b, from, to));
}

/** Joins two places over the ground: down the wall one hangs on, over the ground, and up the other's. */
function joinOverGround(
  net: CableNet,
  a: { readonly node: number; readonly wall?: WallSpot['wall'] },
  b: { readonly node: number; readonly wall?: WallSpot['wall'] },
): void {
  const [from, to] = [net.spots[a.node], net.spots[b.node]];
  if (from === undefined || to === undefined) return;
  const low = (spot: ModelPoint): ModelPoint => ({ ...spot, up: Math.min(spot.up, CABLE_OFF_M) });
  const along = (wall?: WallSpot['wall']): ModelPoint =>
    wall === undefined ? UP : { ...wall.out, up: 0 };
  const pieces: CablePiece[] = [
    ...(from.up > CABLE_OFF_M ? [{ to: low(from), flat: along(a.wall) }] : []),
    { to: low(to), flat: UP },
    ...(to.up > CABLE_OFF_M ? [{ to, flat: along(b.wall) }] : []),
  ];
  join(net, a.node, b.node, UP, { pieces, times: TRENCH });
}

/** Points of two walls that meet at a corner are one way round it. */
function joinCorners(net: CableNet, spots: readonly WallSpot[]): void {
  const ends = spots.filter(
    ({ alongM, wall }, i) =>
      alongM === 0 ||
      alongM === wall.lengthM ||
      spots[i - 1]?.wall !== wall ||
      spots[i + 1]?.wall !== wall,
  );
  for (const [i, one] of ends.entries()) {
    for (const other of ends.slice(i + 1)) {
      if (one.wall === other.wall) continue;
      const [a, b] = [net.spots[one.node], net.spots[other.node]];
      if (a === undefined || b === undefined || farBetween(a, b) > MEET_M) continue;
      const { east, north } = one.wall.out;
      join(net, one.node, other.node, { east, north, up: 0 });
    }
  }
}

/** Which points a search reaches from each: one number a part of the net that hangs together. */
function partsOf({ links }: CableNet): Int32Array {
  const parts = new Int32Array(links.length).fill(-1);
  let part = 0;
  for (let first = 0; first < links.length; first++) {
    if (parts[first] !== -1) continue;
    const open = [first];
    parts[first] = part;
    for (let node = open.pop(); node !== undefined; node = open.pop()) {
      for (const { to } of links[node] ?? []) {
        if (parts[to] !== -1) continue;
        parts[to] = part;
        open.push(to);
      }
    }
    part++;
  }
  return parts;
}

/** The nearest two places at the walls of two buildings, with nothing between; joined over the ground. */
function joinBuildings(net: CableNet, surfaces: CableSurfaces): void {
  const parts = partsOf(net);
  const by = new Map<number, WallSpot[]>();
  for (const spot of net.foot) {
    const part = parts[spot.node] ?? -1;
    by.set(part, [...(by.get(part) ?? []), spot]);
  }
  const groups = [...by.values()];
  for (const [i, one] of groups.entries()) {
    for (const other of groups.slice(i + 1)) {
      const near = nearestTwo(net, surfaces, one, other);
      if (near !== null) joinOverGround(net, near.a, near.b);
    }
  }
}

function nearestTwo(
  net: CableNet,
  surfaces: CableSurfaces,
  one: readonly WallSpot[],
  other: readonly WallSpot[],
): { readonly a: WallSpot; readonly b: WallSpot } | null {
  let best: { a: WallSpot; b: WallSpot } | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const a of one) {
    for (const b of other) {
      const [from, to] = [net.spots[a.node], net.spots[b.node]];
      if (from === undefined || to === undefined) continue;
      const far = farBetween(from, to);
      if (far < least && clearOnGround(surfaces, from, to)) {
        least = far;
        best = { a, b };
      }
    }
  }
  return best;
}

/** The whole net of a design: its roofs, its walls, and the ground from one building to the next. */
export function cableNetOf(surfaces: CableSurfaces): CableNet {
  const net = cableNet();
  for (const floor of surfaces.floors) addFloor(net, floor);
  for (const wall of surfaces.walls) addWall(net, surfaces, wall);
  for (const floor of surfaces.floors) addPosts(net, surfaces, floor);
  joinCorners(net, net.foot);
  joinCorners(net, net.high);
  joinBuildings(net, surfaces);
  return net;
}

/** A place on the ground, joined to the walls it sees and to the other places on the ground. */
export function addOnGround(
  net: CableNet,
  surfaces: CableSurfaces,
  at: ModelPoint,
  others: readonly number[],
): number {
  const node = addSpot(net, at);
  const seen = net.foot
    .map((spot) => ({ spot, far: farTo(net, spot.node, at) }))
    .sort((a, b) => a.far - b.far)
    .slice(0, LOOKS_AT);
  for (const other of [...seen.map(({ spot }) => spot), ...others.map((id) => ({ node: id }))]) {
    const to = net.spots[other.node];
    if (to !== undefined && clearOnGround(surfaces, at, to)) joinOverGround(net, { node }, other);
  }
  return node;
}

const farTo = (net: CableNet, node: number, at: ModelPoint): number => {
  const spot = net.spots[node];
  return spot === undefined ? Number.POSITIVE_INFINITY : farBetween(spot, at);
};
