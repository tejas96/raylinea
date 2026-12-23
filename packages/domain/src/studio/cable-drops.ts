import {
  addSpot,
  CABLE_OFF_M,
  type CableNet,
  type FloorGrid,
  FOOT_M,
  HIGH_M,
  join,
  nearestTop,
} from './cable-net';
import {
  type CableFloor,
  type CableSurfaces,
  dot,
  floorUnder,
  outBy,
  parapetAt,
  raised,
  times,
  UP,
} from './cable-surfaces';
import type { CablePiece } from './cables';
import type { GroundPoint } from './ground';
import { LEVEL_M } from './roof-levels';
import type { ModelPoint } from './roof-scene';
import { minus, plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';

/**
 * Where a cable leaves a roof (`T-M05-006`): over its parapet and down its wall, onto a lower roof or to
 * the wall's own points over the ground, and down a post where a roof has no walls.
 */

const level = ({ east, north }: GroundPoint): ModelPoint => ({ east, north, up: 0 });
const turnedBack = ({ east, north }: GroundPoint): ModelPoint => ({
  east: -east,
  north: -north,
  up: 0,
});

/** The way over the edge of a roof at a place of its wall, down to a height on the outside. */
function overEdge(
  surfaces: CableSurfaces,
  wall: CableWall,
  { at, topM, downM, flat }: { at: GroundPoint; topM: number; downM: number; flat: ModelPoint },
): readonly CablePiece[] {
  const outside = level(wall.out);
  const parapet = parapetAt(surfaces, wall, at);
  const beside = outBy(at, wall.out, CABLE_OFF_M);
  if (parapet === null) {
    return [
      { to: raised(beside, topM + CABLE_OFF_M), flat },
      { to: raised(beside, downM), flat: outside },
    ];
  }
  const inner = outBy(at, wall.out, parapet.inM - CABLE_OFF_M);
  const outer = outBy(at, wall.out, parapet.outM + CABLE_OFF_M);
  const overM = topM + parapet.highM + CABLE_OFF_M;
  const pieces: CablePiece[] = [
    { to: raised(inner, topM + CABLE_OFF_M), flat },
    { to: raised(inner, overM), flat: turnedBack(wall.out) },
    { to: raised(outer, overM), flat: UP },
  ];
  // A parapet that stands outside the wall under it: the cable goes back to that wall.
  if (parapet.outM > CABLE_OFF_M) {
    pieces.push({ to: raised(outer, topM), flat: outside }, { to: raised(beside, topM), flat: UP });
  }
  return [...pieces, { to: raised(beside, downM), flat: outside }];
}

/** The places along a wall in line with the points of its roof's top; `null` where they do not lie along it. */
function placesInLine({ along: a, across, from }: FloorGrid, wall: CableWall): number[] | null {
  const way = [a, across].find(
    (each) => Math.abs(dot(each, wall.along)) >= Math.hypot(each.east, each.north) * IN_LINE,
  );
  if (way === undefined) return null;
  const stepM = Math.abs(dot(way, wall.along));
  const first = dot(minus(from, wall.from), wall.along);
  const start = first - Math.floor(first / stepM) * stepM;
  const count = Math.floor((wall.lengthM - start) / stepM) + 1;
  return Array.from({ length: count }, (_, i) => start + i * stepM).filter(
    (at) => at > CORNER_M && at < wall.lengthM - CORNER_M,
  );
}

/** The places along a wall where a cable may go over it. */
function placesAlong(net: CableNet, wall: CableWall): readonly number[] {
  const grid = net.tops.get(wall.roof);
  const inLine = grid === undefined ? null : placesInLine(grid, wall);
  if (inLine !== null) return inLine;
  const count = Math.max(1, Math.round(wall.lengthM / (grid?.stepM ?? 1)));
  return Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * wall.lengthM);
}
/** A wall that lies along the points of its roof's top, as a cosine. */
const IN_LINE = 0.999;
/** No cable goes down closer than this to a corner of the wall. */
const CORNER_M = 0.15;
/** Outside a wall, this far off, it is looked at what lies there. */
const BEYOND_M = 0.2;

/** What lies outside a wall at a place: a roof no higher, the ground (`null`), or a higher wall (`wall`). */
function beyond(
  surfaces: CableSurfaces,
  wall: CableWall,
  at: GroundPoint,
  topM: number,
): CableFloor | null | 'wall' {
  const there = floorUnder(surfaces, outBy(at, wall.out, BEYOND_M));
  if (there === null || there.roof === wall.roof) return null;
  return there.topM > topM + LEVEL_M ? 'wall' : there;
}

/** Two points of a wall over the ground at one place, one over the other, joined. */
interface WallPair {
  readonly foot: number;
  readonly high: number;
}
function wallPair(net: CableNet, wall: CableWall, alongM: number, topM: number): WallPair {
  const at = outBy(plus(wall.from, times(wall.along, alongM)), wall.out, CABLE_OFF_M);
  const flat = level(wall.out);
  const foot = addSpot(net, raised(at, FOOT_M));
  const high = addSpot(
    net,
    raised(at, Math.max(FOOT_M + LEVEL_M, Math.min(HIGH_M, topM - FOOT_M))),
  );
  join(net, foot, high, flat);
  net.foot.push({ node: foot, wall, alongM });
  net.high.push({ node: high, wall, alongM });
  return { foot, high };
}

/** A place of a wall: what a cable that goes over it there meets. */
interface EdgeAt {
  readonly at: GroundPoint;
  readonly alongM: number;
  readonly topM: number;
  readonly flat: ModelPoint;
  readonly there: CableFloor | null | 'wall';
  readonly corner: boolean;
}

/** The places of a wall a cable may pass, its two corners with them. */
function edgesOf(
  net: CableNet,
  surfaces: CableSurfaces,
  wall: CableWall,
  floor: CableFloor,
): readonly EdgeAt[] {
  return [0, ...placesAlong(net, wall), wall.lengthM].map((alongM) => {
    const by = Math.min(Math.max(alongM, LEVEL_M), wall.lengthM - LEVEL_M);
    const at = plus(wall.from, times(wall.along, by));
    const topM = floor.upAt(outBy(at, wall.out, -LEVEL_M));
    return {
      ...{ at, alongM, topM, flat: floor.normalAt(at) },
      there: beyond(surfaces, wall, at, topM),
      corner: alongM === 0 || alongM === wall.lengthM,
    };
  });
}

/** The ways off one wall, and the points along it where it stands on the ground. */
export function addWall(net: CableNet, surfaces: CableSurfaces, wall: CableWall): void {
  const floor = surfaces.floors.find(({ roof }) => roof === wall.roof);
  if (floor === undefined) return;
  const flat = level(wall.out);
  let before: WallPair | null = null;
  for (const edge of edgesOf(net, surfaces, wall, floor)) {
    const pair = edge.there === null ? wallPair(net, wall, edge.alongM, edge.topM) : null;
    if (before !== null && pair !== null) {
      join(net, before.foot, pair.foot, flat);
      join(net, before.high, pair.high, flat);
    }
    before = pair;
    if (!edge.corner) goOver(net, surfaces, { wall, edge, pair });
  }
}

/** A way from the roof over its edge at one place: onto the wall, or onto the roof beside it. */
function goOver(
  net: CableNet,
  surfaces: CableSurfaces,
  {
    wall,
    edge,
    pair,
  }: { readonly wall: CableWall; readonly edge: EdgeAt; readonly pair: WallPair | null },
): void {
  const { there } = edge;
  const top = nearestTop(net, wall.roof, outBy(edge.at, wall.out, -EDGE_LOOK_M));
  if (top === null || there === 'wall') return;
  if (there !== null) dropOn(net, surfaces, { wall, top, edge, there });
  else if (pair !== null) {
    const downM = net.spots[pair.high]?.up ?? HIGH_M;
    const pieces = overEdge(surfaces, wall, { ...edge, downM });
    join(net, top, pair.high, level(wall.out), { pieces });
  }
}
const EDGE_LOOK_M = 0.3;

/** A way from a roof down onto a lower one, or across onto one as high. */
function dropOn(
  net: CableNet,
  surfaces: CableSurfaces,
  drop: {
    readonly wall: CableWall;
    readonly top: number;
    readonly edge: { readonly at: GroundPoint; readonly topM: number; readonly flat: ModelPoint };
    readonly there: CableFloor;
  },
): void {
  const { wall, top, edge, there } = drop;
  const foot = outBy(edge.at, wall.out, BEYOND_M);
  const below = nearestTop(net, there.roof, foot);
  const spot = below === null ? undefined : net.spots[below];
  if (below === null || spot === undefined) return;
  const downM = there.upAt(foot) + CABLE_OFF_M;
  const pieces = overEdge(surfaces, wall, { ...edge, downM });
  join(net, top, below, UP, { pieces: [...pieces, { to: spot, flat: there.normalAt(foot) }] });
}

/** Down each post of a roof with no walls, onto what it stands on. */
export function addPosts(net: CableNet, surfaces: CableSurfaces, floor: CableFloor): void {
  for (const post of surfaces.posts.get(floor.roof) ?? []) {
    const top = nearestTop(net, floor.roof, post);
    if (top === null) continue;
    const there = floorUnder(surfaces, post, floor.upAt(post) - LEVEL_M);
    if (there === null) postToGround(net, floor, post, top);
    else postToRoof(net, floor, post, { top, there });
  }
}

/** Beside a post at the height of its roof, where its cable turns down. */
const overPost = (floor: CableFloor, post: GroundPoint) => {
  const beside = outBy(post, POST_OUT, POST_HALF_M + CABLE_OFF_M);
  return { beside, over: { to: raised(beside, floor.upAt(post)), flat: floor.normalAt(post) } };
};

function postToGround(net: CableNet, floor: CableFloor, post: GroundPoint, top: number): void {
  const { beside, over } = overPost(floor, post);
  const foot = addSpot(net, raised(beside, FOOT_M));
  net.foot.push({ node: foot, wall: postWall(floor, post), alongM: 0 });
  const pieces = [over, { to: raised(beside, FOOT_M), flat: level(POST_OUT) }];
  join(net, top, foot, level(POST_OUT), { pieces });
}

function postToRoof(
  net: CableNet,
  floor: CableFloor,
  post: GroundPoint,
  { top, there }: { readonly top: number; readonly there: CableFloor },
): void {
  const below = nearestTop(net, there.roof, post);
  const spot = net.spots[below ?? -1];
  if (below === null || spot === undefined) return;
  const { beside, over } = overPost(floor, post);
  const down = { to: raised(beside, there.upAt(post) + CABLE_OFF_M), flat: level(POST_OUT) };
  join(net, top, below, UP, { pieces: [over, down, { to: spot, flat: UP }] });
}
const POST_HALF_M = 0.05;
/** The side of a post its cable runs down. */
const POST_OUT: GroundPoint = { east: 1, north: 0 };

/** A post as a wall of no length, so a way on the ground finds it. */
const postWall = ({ roof, id }: CableFloor, at: GroundPoint): CableWall => ({
  ...{ roof, id, from: at, to: at, lengthM: 0 },
  ...{ along: { east: 0, north: 1 }, out: POST_OUT },
});
