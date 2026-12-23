import { addOnGround } from './cable-ground';
import { addSpot, CABLE_OFF_M, type CableNet, type FloorGrid, join, nearestTop } from './cable-net';
import { type CableSurfaces, outBy, raised, UP } from './cable-surfaces';
import { type CableTree, cableTreeOf, wayBack, wayThen } from './cable-tree';
import type { CableWay } from './cables';
import type { ModelPoint } from './roof-scene';
import { between, nearestOnSegment } from './roof-shape';
import type { CablePoint } from './wiring';

/**
 * Where a cable is on its way to (`T-M05-006`): straight to its end, by the one place where all the cables
 * of a roof leave it, or by the points a person pulled it to.
 */

export interface CableGoal {
  /** What the way from a point of the net costs. */
  readonly farOf: (node: number) => number;
  readonly wayFrom: (node: number) => CableWay | null;
}

export const goalOf = (net: CableNet, tree: CableTree): CableGoal => ({
  farOf: (node) => tree.far[node] ?? Number.POSITIVE_INFINITY,
  wayFrom: (node) => wayBack(net, tree, node),
});

/** By one point first, and from there to the goal. */
function goalBy(
  net: CableNet,
  node: number,
  goal: CableGoal,
  within?: Pick<FloorGrid, 'first' | 'end'>,
): CableGoal {
  const tree = cableTreeOf(net, node, within === undefined ? {} : { within });
  const more = goal.farOf(node);
  const rest = goal.wayFrom(node);
  return {
    farOf: (from) => (tree.far[from] ?? Number.POSITIVE_INFINITY) + more,
    wayFrom: (from) => {
      const way = wayBack(net, tree, from);
      return way === null || rest === null ? null : wayThen(way, rest);
    },
  };
}

/** The last point of a roof on a way that leaves it. */
function exitOf({ back }: CableTree, { first, end }: FloorGrid, node: number): number {
  let at = node;
  for (let to = back[at] ?? -1; to >= first && to < end; to = back[at] ?? -1) at = to;
  return at;
}

/** One way down is shared by all cables of a roof where that adds less than this share of their metres. */
const SHARED_WAY = 1.15;
/** So many of the places the cables would leave a roof at are tried as the one for all. */
const TRIED = 3;

/**
 * The goal of all cables that begin on one roof: together by one place where that is hardly longer, so
 * one pipe goes down the wall and not three; else each by its own shortest way.
 */
export function goalFromRoof(
  net: CableNet,
  tree: CableTree,
  grid: FloorGrid | undefined,
  starts: readonly number[],
): CableGoal {
  const goal = goalOf(net, tree);
  if (grid === undefined || starts.length < 2) return goal;
  const used = new Map<number, number>();
  for (const node of starts) {
    const exit = exitOf(tree, grid, node);
    used.set(exit, (used.get(exit) ?? 0) + 1);
  }
  if (used.size < 2) return goal;
  const sumOf = ({ farOf }: CableGoal) => starts.reduce((sum, node) => sum + farOf(node), 0);
  const apart = sumOf(goal);
  let best = { goal, sum: apart * SHARED_WAY };
  for (const [exit] of [...used].sort(([, a], [, b]) => b - a).slice(0, TRIED)) {
    const by = goalBy(net, exit, goal, grid);
    const sum = sumOf(by);
    if (sum <= best.sum) best = { goal: by, sum };
  }
  return best.goal;
}

/** A point a person pulled a cable to, joined to the surface it lies on. */
function bentAt(net: CableNet, surfaces: CableSurfaces, point: CablePoint, onGround: number[]) {
  const floor = surfaces.floors.find(({ id }) => id === point.roof);
  if (floor !== undefined) {
    const at = raised(point.at, floor.upAt(point.at) + CABLE_OFF_M);
    return joinedTo(net, at, nearestTop(net, floor.roof, point.at), floor.normalAt(point.at));
  }
  const wall = surfaces.walls.find(
    ({ from, to }) =>
      between(point.at, nearestOnSegment(point.at, from, to)) < ON_WALL_M && point.upM > ON_WALL_M,
  );
  if (wall === undefined) {
    const node = addOnGround(net, surfaces, raised(point.at, CABLE_OFF_M), onGround);
    onGround.push(node);
    return node;
  }
  const face = outBy(nearestOnSegment(point.at, wall.from, wall.to), wall.out, CABLE_OFF_M);
  const at = raised(face, point.upM);
  const node = addSpot(net, at);
  const flat: ModelPoint = { ...wall.out, up: 0 };
  const near = [...net.high, ...net.foot]
    .filter((spot) => spot.wall === wall)
    .sort((a, b) => farTo(net, a.node, at) - farTo(net, b.node, at))
    .slice(0, WALL_LINKS);
  for (const spot of near) {
    const to = net.spots[spot.node];
    if (to === undefined) continue;
    const turn = raised(to, point.upM);
    join(net, node, spot.node, flat, { pieces: [turn, to].map((each) => ({ to: each, flat })) });
    const top = topOver(net, spot.node, wall.roof);
    if (top !== null) join(net, node, top.node, flat, { pieces: [{ to: turn, flat }, ...top.up] });
  }
  return node;
}
const ON_WALL_M = 0.35;
const WALL_LINKS = 6;

/** The point of the roof over a point of its wall, with the way up to it: no other way of it ends on a top. */
function topOver(net: CableNet, node: number, roof: number) {
  const { first = 0, end = 0 } = net.tops.get(roof) ?? {};
  const link = net.links[node]?.find(
    ({ pieces, to }) => pieces !== undefined && to >= first && to < end,
  );
  return link?.pieces === undefined ? null : { node: link.to, up: link.pieces };
}

const farTo = (net: CableNet, node: number, at: ModelPoint): number => {
  const spot = net.spots[node];
  if (spot === undefined) return Number.POSITIVE_INFINITY;
  return Math.hypot(spot.east - at.east, spot.north - at.north);
};

function joinedTo(net: CableNet, at: ModelPoint, top: number | null, flat: ModelPoint): number {
  const node = addSpot(net, at);
  if (top !== null) join(net, node, top, flat ?? UP);
  return node;
}

/** The points of the net a person pulled a cable to. All are added before any search. */
export const bendNodes = (
  net: CableNet,
  surfaces: CableSurfaces,
  points: readonly CablePoint[],
  onGround: number[],
): readonly number[] => points.map((point) => bentAt(net, surfaces, point, onGround));

/** The goal by some points of the net, the first one first. */
export const goalByNodes = (net: CableNet, nodes: readonly number[], goal: CableGoal): CableGoal =>
  nodes.reduceRight((next, node) => goalBy(net, node, next), goal);
