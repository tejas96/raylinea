import type { GroundPoint } from './ground';
import type { RoofScene } from './roof-scene';
import { cornerAfter, pointInside } from './roof-shape';
import { type Guide, guideOf } from './roof-snap';

/**
 * A thing's lengths to the sides near it (frames 7, 10 and 22): the clear gap from
 * its edge to the two nearest sides — a wall's face, a roof's edge, a house's wall from the
 * ground — each in its own direction, so the two fix the thing's place. A length typed moves the
 * thing until that gap is the length.
 */

/** A thing's box on the plan: its middle, its half sizes and its turn, clockwise from north. */
export interface ObjectBox {
  readonly at: GroundPoint;
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly turnDeg: number;
}

/** A side a thing measures to, from one end to the other. */
export interface ObjectSide {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
}

/** A length from a thing to a side. */
export interface ObjectSideLength {
  /** The side measured to, by its place in the list of sides. */
  readonly side: number;
  /** The way from the thing to the side, one metre long. */
  readonly way: GroundPoint;
  /** Where the length starts, on the thing's edge, and ends, on the side. */
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** The clear gap; 0 where the thing touches or passes the side. */
  readonly metres: number;
  /** The gap as it is: under 0 where the thing passes the side by that much. */
  readonly clearM: number;
}

/** The second length's way turns at least this far from the first's (cos 45°). */
const OTHER_WAY_COS = Math.SQRT1_2;
/** A side shorter than this is a point, not a side. */
const SIDE_MIN_M = 1e-6;
const DEGREES = 180;

/** The box's own axes on the plan: across (its width) and along (its depth). */
export function objectAxes(turnDeg: number): { across: GroundPoint; along: GroundPoint } {
  const rad = (-turnDeg * Math.PI) / DEGREES;
  return {
    across: { east: Math.cos(rad), north: Math.sin(rad) },
    along: { east: -Math.sin(rad), north: Math.cos(rad) },
  };
}

/** How far the box reaches from its middle the way `way` points. */
export function objectReach(box: ObjectBox, way: GroundPoint): number {
  const { across, along } = objectAxes(box.turnDeg);
  return (
    Math.abs(box.halfWidth * (way.east * across.east + way.north * across.north)) +
    Math.abs(box.halfDepth * (way.east * along.east + way.north * along.north))
  );
}

/** The sides of a ring of corners. */
export const ringSides = (corners: readonly GroundPoint[]): readonly ObjectSide[] =>
  corners.map((from, i) => ({ from, to: cornerAfter(corners, i) }));

/**
 * The outline of a roof's top as it is drawn: each flat part's, or a sloped roof's eaves. The walls under
 * a sloped roof stand in from its eaves, out of sight, so nothing on it is measured to them.
 */
function topsOf(scene: RoofScene, roof: number): readonly (readonly GroundPoint[])[] {
  const flat = scene.prisms.filter((prism) => prism.roof === roof && prism.top === 'roof');
  if (flat.length > 0) return flat.map((prism) => prism.outer);
  return [(scene.levels[roof]?.rim ?? []).flatMap(([corner]) => corner ?? [])];
}

/**
 * What a thing on `roof` measures to, is pulled to and stops at: the edges of the top it stands on, what
 * is cut out of that top, each step up or down in it, and both faces of its parapets.
 */
export function sidesOnRoof(scene: RoofScene, roof: number): readonly ObjectSide[] {
  const rings = scene.prisms
    .filter((prism) => prism.roof === roof)
    .flatMap(({ part, top, outer, holes }) =>
      part === 'parapet' ? [outer, ...holes] : top === 'roof' ? holes : [],
    );
  const cuts = scene.faces
    .filter((face) => face.roof === roof)
    .flatMap(({ corners, edges, holes }) => [
      ...ringSides(corners).filter((_, i) => edges[i] === 'wall'),
      ...holes.flatMap(ringSides),
    ]);
  return [...topsOf(scene, roof), ...rings].flatMap(ringSides).concat(cuts);
}

/**
 * The foot of the square from `p` to a side; `null` where it falls past the side's ends, or the side is
 * a point.
 */
function footOn(side: ObjectSide, p: GroundPoint): GroundPoint | null {
  const de = side.to.east - side.from.east;
  const dn = side.to.north - side.from.north;
  if (Math.hypot(de, dn) < SIDE_MIN_M) return null;
  const t =
    ((p.east - side.from.east) * de + (p.north - side.from.north) * dn) / (de * de + dn * dn);
  if (t < 0 || t > 1) return null;
  return { east: side.from.east + t * de, north: side.from.north + t * dn };
}

/**
 * The length from the box to one side, square to it; `null` where the thing does not stand beside
 * it (the square falls past its ends) or its middle lies on it.
 */
function lengthTo(box: ObjectBox, side: ObjectSide, index: number): ObjectSideLength | null {
  const to = footOn(side, box.at);
  if (to === null) return null;
  const far = Math.hypot(to.east - box.at.east, to.north - box.at.north);
  if (far < SIDE_MIN_M) return null;
  const way = { east: (to.east - box.at.east) / far, north: (to.north - box.at.north) / far };
  const reach = Math.min(objectReach(box, way), far);
  return {
    side: index,
    way,
    from: { east: box.at.east + way.east * reach, north: box.at.north + way.north * reach },
    to,
    metres: Math.max(0, far - objectReach(box, way)),
    clearM: far - objectReach(box, way),
  };
}

/** The lengths to the two nearest sides, nearest first, each its own way; fewer with fewer sides. */
export function objectSideLengths(
  box: ObjectBox,
  sides: readonly ObjectSide[],
): readonly ObjectSideLength[] {
  const all = sides
    .map((side, i) => lengthTo(box, side, i))
    .filter((length): length is ObjectSideLength => length !== null)
    .sort((a, b) => a.clearM - b.clearM);
  const [first] = all;
  if (first === undefined) return [];
  const other = all.find(
    (length) =>
      Math.abs(length.way.east * first.way.east + length.way.north * first.way.north) <
      OTHER_WAY_COS,
  );
  return other === undefined ? [first] : [first, other];
}

/** Where the thing's middle goes so its gap along `length` is `metres`. */
export function objectGapSet(
  at: GroundPoint,
  length: Pick<ObjectSideLength, 'way' | 'clearM'>,
  metres: number,
): GroundPoint {
  const by = length.clearM - metres;
  return { east: at.east + length.way.east * by, north: at.north + length.way.north * by };
}

/** Where a thing is pulled to, and the sides it was pulled flush to, as guides across the map. */
export interface ObjectPull {
  readonly at: GroundPoint;
  readonly guides: readonly Guide[];
}

/**
 * The pull of the walls and edges (frame 7; there is no Magnet button in this step):
 * a thing whose gap to one of its two nearest sides is within `reachM`, or that passes the side,
 * stands flush to it, and that side shows as a guide right across the map. Past the reach it stays
 * where it is.
 */
export function objectPulled(
  box: ObjectBox,
  sides: readonly ObjectSide[],
  reachM: number,
): ObjectPull {
  let at = box.at;
  const guides: Guide[] = [];
  for (const length of objectSideLengths(box, sides)) {
    const side = sides[length.side];
    if (side === undefined || length.clearM > reachM) continue;
    at = objectGapSet(at, length, 0);
    guides.push(
      guideOf(side.from, {
        east: side.to.east - side.from.east,
        north: side.to.north - side.from.north,
      }),
    );
  }
  return { at, guides };
}

/** A hair past a wall's face, in metres: clear of the wall, on the roof. */
const PAST_FACE_M = 0.01;
/** Walls met at a corner, one after the other, before a spot is left where it is. */
const WALLS_CROSSED_MAX = 4;

/** The nearest spot of a side's line to `at`, a hair past it; `null` where `at` is not beside the side. */
function pastSide(side: ObjectSide, at: GroundPoint) {
  const foot = footOn(side, at);
  const far = foot === null ? 0 : Math.hypot(foot.east - at.east, foot.north - at.north);
  if (foot === null || far === 0) return null;
  const by = (far + PAST_FACE_M) / far;
  return {
    far,
    at: {
      east: at.east + (foot.east - at.east) * by,
      north: at.north + (foot.north - at.north) * by,
    },
  };
}

/**
 * A spot over a parapet of `roof`, brought to that wall's face on the roof's side, so the pull reads the
 * roof's room and not the wall's thickness; any other spot as it is.
 */
export function offParapets(scene: RoofScene, roof: number, spot: GroundPoint): GroundPoint {
  const walls = scene.prisms.filter((prism) => prism.roof === roof && prism.part === 'parapet');
  const decks = topsOf(scene, roof);
  const onDeck = (at: GroundPoint) => decks.some((deck) => pointInside(at, deck));
  let at = spot;
  for (let crossed = 0; crossed < WALLS_CROSSED_MAX; crossed++) {
    const wall = walls.find((each) => pointInside(at, each.outer));
    if (wall === undefined) return at;
    const [next] = ringSides(wall.outer)
      .flatMap((side) => pastSide(side, at) ?? [])
      .filter((face) => onDeck(face.at))
      .sort((a, b) => a.far - b.far);
    if (next === undefined) return spot;
    at = next.at;
  }
  return spot;
}
