import type { Coordinate } from '../format/areas';

/**
 * The site's ground: metres east and north of the pin. A roof, a picture and every part of a design
 * are stored in it, so a picture fetched again lands where the last one lay and the roof keeps its
 * place. Flat over a site: across 500 m the earth's curve moves a point by under a millimetre.
 */
export interface GroundPoint {
  readonly east: number;
  readonly north: number;
}

/** A box of the site's ground, in metres east and north of the pin. */
export interface GroundBox {
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}

/**
 * The box round a ring of ground points, `marginM` wider on every side. One pass and no lists: a hot
 * loop asks it of every row near another, and a long ring never meets the spread's argument limit.
 */
export function ringBox(ring: readonly GroundPoint[], marginM = 0): GroundBox {
  let west = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  for (const point of ring) {
    west = Math.min(west, point.east);
    east = Math.max(east, point.east);
    south = Math.min(south, point.north);
    north = Math.max(north, point.north);
  }
  return {
    west: west - marginM,
    east: east + marginM,
    south: south - marginM,
    north: north + marginM,
  };
}

/** Whether `outer` holds `inner`, give or take `slack` metres on each side. */
export function boxHolds(outer: GroundBox, inner: GroundBox, slack = 0): boolean {
  return (
    outer.west <= inner.west + slack &&
    outer.east >= inner.east - slack &&
    outer.south <= inner.south + slack &&
    outer.north >= inner.north - slack
  );
}

/** The box two boxes share; `null` where they do not meet. */
export function boxShared(a: GroundBox, b: GroundBox): GroundBox | null {
  const box = {
    west: Math.max(a.west, b.west),
    east: Math.min(a.east, b.east),
    south: Math.max(a.south, b.south),
    north: Math.min(a.north, b.north),
  };
  return box.west < box.east && box.south < box.north ? box : null;
}

/** WGS 84's equator radius, the one Web Mercator tiles are cut by. */
const EARTH_RADIUS_M = 6_378_137;
const RADIANS = Math.PI / 180;

/** Where a point on the globe lies on the ground of a site pinned at `origin`. */
export function groundOf(origin: Coordinate, point: Coordinate): GroundPoint {
  return {
    east:
      (point.longitude - origin.longitude) *
      RADIANS *
      EARTH_RADIUS_M *
      Math.cos(origin.latitude * RADIANS),
    north: (point.latitude - origin.latitude) * RADIANS * EARTH_RADIUS_M,
  };
}

const METRES_A_KM = 1000;

/** A point's longitude moved by whole turns to the side of `origin`, so the date line splits nothing. */
const besideOrigin = (origin: Coordinate, point: Coordinate): Coordinate => ({
  latitude: point.latitude,
  longitude: point.longitude + 360 * Math.round((origin.longitude - point.longitude) / 360),
});

/** How far the origin of a site's ground is from the straight line between two of its points. */
function metresFromOriginTo(a: GroundPoint, b: GroundPoint): number {
  const east = b.east - a.east;
  const north = b.north - a.north;
  const length = east * east + north * north;
  const along =
    length === 0 ? 0 : Math.min(1, Math.max(0, -(a.east * east + a.north * north) / length));
  return Math.hypot(a.east + along * east, a.north + along * north);
}

/**
 * How far `origin` is from the nearest of some lines on the globe — a coast, as points in order — in
 * kilometres; `null` for no line. Measured on the ground round `origin` (`groundOf`), so the error
 * grows with the distance and the latitude: under 0.5 % out to 100 km below 50°, 1 to 2 % at 300 km,
 * and up to 4 % at 600 km at 60°.
 */
export function distanceToLinesKm(
  origin: Coordinate,
  lines: readonly (readonly Coordinate[])[],
): number | null {
  let best = Number.POSITIVE_INFINITY;
  for (const line of lines) {
    const ground = line.map((point) => groundOf(origin, besideOrigin(origin, point)));
    ground.forEach((point, at) => {
      best = Math.min(best, metresFromOriginTo(ground[at - 1] ?? point, point));
    });
  }
  return best === Number.POSITIVE_INFINITY ? null : best / METRES_A_KM;
}

/** How far a point on the globe is from `origin`, in kilometres, measured as `distanceToLinesKm` does. */
export const distanceKm = (origin: Coordinate, point: Coordinate): number =>
  distanceToLinesKm(origin, [[point]]) ?? 0;

/** The point on the globe a spot of the ground of a site pinned at `origin` stands on. */
export function coordinateOf(origin: Coordinate, ground: GroundPoint): Coordinate {
  return {
    latitude: origin.latitude + ground.north / EARTH_RADIUS_M / RADIANS,
    longitude:
      origin.longitude +
      ground.east / (EARTH_RADIUS_M * Math.cos(origin.latitude * RADIANS)) / RADIANS,
  };
}

/** The mean of a set of points. */
export function meanOf(points: readonly GroundPoint[]): GroundPoint {
  return {
    east: points.reduce((sum, c) => sum + c.east, 0) / points.length,
    north: points.reduce((sum, c) => sum + c.north, 0) / points.length,
  };
}

/** An arrow's way on the ground, turned by the view: `turn` radians from north up. */
export function groundWayOf(screenEast: number, screenNorth: number, turn: number): GroundPoint {
  return {
    east: screenEast * Math.cos(turn) - screenNorth * Math.sin(turn),
    north: screenEast * Math.sin(turn) + screenNorth * Math.cos(turn),
  };
}

/** A stored point is kept to the centimetre: the stored design stays small at the cap. */
const CM = 100;
export const toCentimetre = (point: GroundPoint): GroundPoint => ({
  east: Math.round(point.east * CM) / CM,
  north: Math.round(point.north * CM) / CM,
});

/**
 * How far from the pin a point may lie, in metres east or north: far past any picture (about
 * 460 m across), near enough that the ground stays flat.
 */
export const GROUND_REACH_M = 2_000;

const held = (metres: number) => Math.min(GROUND_REACH_M, Math.max(-GROUND_REACH_M, metres));

/**
 * Where a thing on a roof is kept by the save: to the centimetre, and held at the reach's end where
 * one left off its roof was carried past it. The save refuses a point past the reach, and a refused
 * save stops every save after it.
 */
export const savedPoint = (point: GroundPoint): GroundPoint =>
  toCentimetre({ east: held(point.east), north: held(point.north) });
