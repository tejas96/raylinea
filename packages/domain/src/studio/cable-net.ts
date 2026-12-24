import { type CableFloor, dot, nearEdge, raised, times } from './cable-surfaces';
import type { CablePiece } from './cables';
import type { GroundPoint } from './ground';
import { LEVEL_M } from './roof-levels';
import type { ModelPoint } from './roof-scene';
import { pointInside } from './roof-shape';
import { minus, plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';

/**
 * The net of places a cable may pass: points over each roof's top, along its walls a hand's
 * reach over the ground and at their foot, and the ways between them over a parapet and down a wall. One
 * search over it from an inverter gives the way of every string that ends there (`cable-tree.ts`).
 */

export interface CableLink {
  readonly to: number;
  /** What the search counts: its metres, more where a cable is unwelcome. */
  readonly cost: number;
  /** The way of it, piece by piece; one piece to the point itself where it is not told. */
  readonly pieces?: readonly CablePiece[];
  readonly flat: ModelPoint;
}

export interface CableNet {
  readonly spots: ModelPoint[];
  readonly links: CableLink[][];
  /** The points of each roof's top, by its place in the design. */
  readonly tops: Map<number, FloorGrid>;
  /** The points along the walls that stand on the ground: at a hand's reach, and at their foot. */
  readonly high: WallSpot[];
  readonly foot: WallSpot[];
}

/** A point on a wall, over the ground. */
export interface WallSpot {
  readonly node: number;
  readonly wall: CableWall;
  /** Metres along its wall. */
  readonly alongM: number;
}

export interface FloorGrid {
  readonly floor: CableFloor;
  readonly along: GroundPoint;
  readonly across: GroundPoint;
  readonly from: GroundPoint;
  /** Its first points stand this far in from the edges. */
  readonly inM: number;
  readonly stepM: number;
  readonly wide: number;
  readonly deep: number;
  readonly nodes: Int32Array;
  /** Its points are the net's from this one up to that one. */
  readonly first: number;
  readonly end: number;
}

/** A cable lies this far off the surface it runs on, its middle. */
export const CABLE_OFF_M = 0.02;
/** On a wall over the ground a cable runs at this height, over a door; an AC one at the wall's foot. */
export const HIGH_M = 2.6;
export const FOOT_M = 0.3;
/** Points no closer than this, and no more than about this many on one roof. */
const STEP_LEAST_M = 0.5;
const FLOOR_SPOTS = 4000;
/** Along a roof's edge a cable is out of the way: such a metre counts as this. */
const BESIDE_EDGE = 0.8;
const EDGE_ROOM_M = 0.3;
/** On a narrow roof cables run no more than this share of its width from an edge. */
const NARROW_SHARE = 1 / 3;

export const farBetween = (a: ModelPoint, b: ModelPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north, a.up - b.up);

export const cableNet = (): CableNet => ({
  spots: [],
  links: [],
  tops: new Map(),
  high: [],
  foot: [],
});

export function addSpot(net: CableNet, spot: ModelPoint): number {
  net.spots.push(spot);
  net.links.push([]);
  return net.spots.length - 1;
}

/** Joins two points both ways; `pieces` runs from the first to the second. */
export function join(
  net: CableNet,
  a: number,
  b: number,
  flat: ModelPoint,
  { pieces, times: by = 1 }: { pieces?: readonly CablePiece[]; times?: number } = {},
): void {
  const from = net.spots[a];
  const to = net.spots[b];
  if (from === undefined || to === undefined) return;
  if (pieces === undefined) {
    const cost = farBetween(from, to) * by;
    net.links[a]?.push({ to: b, cost, flat });
    net.links[b]?.push({ to: a, cost, flat });
    return;
  }
  let cost = 0;
  let at = from;
  const back: CablePiece[] = [];
  for (const piece of pieces) {
    cost += farBetween(at, piece.to) * by;
    back.unshift({ to: at, flat: piece.flat });
    at = piece.to;
  }
  net.links[a]?.push({ to: b, cost, flat, pieces });
  net.links[b]?.push({ to: a, cost, flat, pieces: back });
}

/** The way of a roof's longest side, and the box round the roof that lies along it. */
function gridFrame(corners: readonly GroundPoint[]) {
  let along: GroundPoint = { east: 1, north: 0 };
  let longest = 0;
  for (const [i, from] of corners.entries()) {
    const by = minus(corners[(i + 1) % corners.length] ?? from, from);
    const long = Math.hypot(by.east, by.north);
    if (long <= longest) continue;
    longest = long;
    along = times(by, 1 / long);
  }
  const across = { east: -along.north, north: along.east };
  const us = corners.map((corner) => dot(corner, along));
  const vs = corners.map((corner) => dot(corner, across));
  const [u, v] = [Math.min(...us), Math.min(...vs)];
  return { along, across, u, v, wideM: Math.max(...us) - u, deepM: Math.max(...vs) - v };
}

/** A line of about one step of the points over a floor meets nothing that stands on it. */
export function clearOver({ keeps }: CableFloor, a: GroundPoint, b: GroundPoint): boolean {
  if (keeps.length === 0) return true;
  return [0.25, 0.5, 0.75, 1].every((share) => {
    const at = plus(a, times(minus(b, a), share));
    return !keeps.some((ring) => pointInside(at, ring));
  });
}

/** How the points of a roof lie: in rows along its longest side; `null` on one too small for any. */
function gridOf(floor: CableFloor): Omit<FloorGrid, 'nodes' | 'first' | 'end'> | null {
  const { along, across, u, v, wideM, deepM } = gridFrame(floor.corners);
  const inM = Math.min(floor.edgeInM, Math.min(wideM, deepM) * NARROW_SHARE);
  const [roomU, roomV] = [wideM - 2 * inM, deepM - 2 * inM];
  if (roomU <= 0 || roomV <= 0) return null;
  const stepM = Math.max(STEP_LEAST_M, Math.sqrt((roomU * roomV) / FLOOR_SPOTS));
  const wide = Math.max(1, Math.round(roomU / stepM)) + 1;
  const deep = Math.max(1, Math.round(roomV / stepM)) + 1;
  const [du, dv] = [roomU / (wide - 1), roomV / (deep - 1)];
  const from = plus(times(along, u + inM), times(across, v + inM));
  const ways = { along: times(along, du), across: times(across, dv) };
  return { floor, ...ways, from, inM, stepM: Math.max(du, dv), wide, deep };
}

/** Where the roof folds between two points of it, at a ridge or in a valley; `null` where both are on one face. */
function foldOf(
  a: ModelPoint,
  b: ModelPoint,
  { flatA, flatB }: { readonly flatA: ModelPoint; readonly flatB: ModelPoint },
): ModelPoint | null {
  const by = minus(b, a);
  const rise = (flat: ModelPoint) => -dot(by, flat) / flat.up;
  const [riseA, riseB] = [rise(flatA), rise(flatB)];
  // The two faces are as high as each other there; one face has no such place.
  const share = (b.up - riseB - a.up) / (riseA - riseB);
  if (!(share > 0 && share < 1)) return null;
  return raised(plus(a, times(by, share)), a.up + riseA * share);
}

/** Joins a point of a roof to the one before it, where nothing stands between; over a ridge it goes with the roof. */
function joinTop(net: CableNet, floor: CableFloor, node: number, other: number | undefined): void {
  const [a, b] = [net.spots[node], net.spots[other ?? -1]];
  if (a === undefined || b === undefined || other === undefined) return;
  if (!clearOver(floor, a, b)) return;
  const beside = [a, b].every((at) => nearEdge(at, floor.corners) < floor.edgeInM + EDGE_ROOM_M);
  const [flatA, flatB] = [floor.normalAt(a), floor.normalAt(b)];
  const fold = foldOf(a, b, { flatA, flatB });
  const over =
    fold === null
      ? {}
      : {
          pieces: [
            { to: fold, flat: flatA },
            { to: b, flat: flatB },
          ],
        };
  join(net, node, other, flatA, { ...over, times: beside ? BESIDE_EDGE : 1 });
}

/** The points over one roof's top, each joined to its neighbours. */
export function addFloor(net: CableNet, floor: CableFloor): void {
  const grid = gridOf(floor);
  if (grid === null) return;
  const { wide, deep, from, along, across, inM } = grid;
  const nodes = new Int32Array(wide * deep).fill(-1);
  const first = net.spots.length;
  for (let k = 0; k < nodes.length; k++) {
    const [i, j] = [k % wide, Math.floor(k / wide)];
    const at = plus(from, plus(times(along, i), times(across, j)));
    const free =
      pointInside(at, floor.corners) &&
      nearEdge(at, floor.corners) >= inM - LEVEL_M &&
      !floor.keeps.some((ring) => pointInside(at, ring));
    if (!free) continue;
    const node = addSpot(net, raised(at, floor.upAt(at) + CABLE_OFF_M));
    nodes[k] = node;
    if (i > 0) joinTop(net, floor, node, nodes[k - 1]);
    if (j > 0) joinTop(net, floor, node, nodes[k - wide]);
  }
  net.tops.set(floor.roof, { ...grid, nodes, first, end: net.spots.length });
}

/**
 * The nearest point of a roof's top to a place, with a clear line to it. `own`: the floor as the thing at
 * that place sees it, without what is kept clear for that thing itself.
 */
export function nearestTop(
  net: CableNet,
  roof: number,
  at: GroundPoint,
  own?: CableFloor,
): number | null {
  const top = net.tops.get(roof);
  if (top === undefined) return null;
  const grid = { ...top, floor: own ?? top.floor };
  const by = minus(at, grid.from);
  const unit = (way: GroundPoint) => dot(by, way) / dot(way, way);
  const [ci, cj] = [Math.round(unit(grid.along)), Math.round(unit(grid.across))];
  for (let ring = 0; ring < RINGS; ring++) {
    const found = nearestInRing(net, grid, at, { ci, cj, ring });
    if (found !== null) return found;
  }
  return null;
}
const RINGS = 12;

function nearestInRing(
  net: CableNet,
  { floor, nodes, wide, deep }: FloorGrid,
  at: GroundPoint,
  { ci, cj, ring }: { readonly ci: number; readonly cj: number; readonly ring: number },
): number | null {
  let best: number | null = null;
  let nearest = Number.POSITIVE_INFINITY;
  for (let j = Math.max(0, cj - ring); j <= Math.min(deep - 1, cj + ring); j++) {
    for (let i = Math.max(0, ci - ring); i <= Math.min(wide - 1, ci + ring); i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue;
      const node = nodes[j * wide + i] ?? -1;
      const spot = net.spots[node];
      if (spot === undefined) continue;
      const far = Math.hypot(spot.east - at.east, spot.north - at.north);
      if (far < nearest && clearOver(floor, at, spot)) {
        nearest = far;
        best = node;
      }
    }
  }
  return best;
}
