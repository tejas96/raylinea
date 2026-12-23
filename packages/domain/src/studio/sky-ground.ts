import type { Coordinate } from '../format/areas';
import { coordinateOf, type GroundBox, type GroundPoint, groundOf } from './ground';
import type { DesignMount } from './vocabulary';

/**
 * The studio's ground (the owner's plan of 11 Dec 2026): one wide Google picture sized
 * by the design's mount, a wider one for zooming out, and Google's sharp tiles only where a person
 * zooms in. Every zoom here is Google's, drawn at twice the density: a zoom-z picture or
 * tile holds 512 pixels where Google's zoom-z world holds 256 points, so zoom 20 is about 7 cm a
 * pixel at India's latitudes.
 */

/** Google's world at zoom 0 is one tile of 256 points; each zoom doubles it. */
const WORLD_POINTS_AT_ZOOM_0 = 256;
/** Pictures and tiles are asked at twice the density: 2 pixels a point. */
const DENSITY = 2;
/** A tile's side in pixels (`scaleFactor2x` with `highDpi`). */
export const TILE_PX = WORLD_POINTS_AT_ZOOM_0 * DENSITY;
/** A Static picture's side in points; at `scale=2` it is 1,280 pixels. */
export const STATIC_SIDE_POINTS = 640;
/** The sharpest zoom ever asked: Google's 7 cm, where it has it. */
export const TILE_ZOOM_MAX = 20;

/** WGS 84's equator radius, the one Web Mercator tiles are cut by. */
const EARTH_RADIUS_M = 6_378_137;
const HALF_TURN = 180;
const TURN = 360;
const RADIANS = Math.PI / HALF_TURN;

/**
 * The wide picture's zoom by the design's mount: a house and its street (zoom 18, about 366 m a
 * side), or open land (zoom 16, about 1.46 km).
 */
const WIDE_ZOOM: Record<DesignMount, number> = { roof: 18, ground: 16 };
/**
 * The wider picture is this many zooms coarser, for zooming out: a roof design's one zoom — zoom 17,
 * about 730 m a side at 17° N, its reach's width, and narrower farther north (670 m at Delhi), where
 * the picture bounds the camera (`groundRoomOf`) — and a ground design's two, zoom 14.
 */
const WIDER_STEP: Record<DesignMount, number> = { roof: 1, ground: 2 };
/**
 * The farthest a person zooms out, as the ground's width across (the owner's rulings): a square
 * 730 m across for a roof design — 365 m each way from the pin — and 3 km for a ground design. The
 * ground beyond is never shown, so nothing is asked of it.
 */
const REACH_ACROSS_M: Record<DesignMount, number> = { roof: 730, ground: 3_000 };
/** Google's sharpest-zoom areas are asked for the reach and this share more on every side. */
const AREAS_MARGIN_SHARE = 0.1;

/** A point of Google's world at one zoom, in points from its north-west corner. */
export interface WorldPoint {
  readonly x: number;
  readonly y: number;
}

/** The ground one pixel covers at a latitude and zoom, at twice the density. */
export function metresPerPixelAt(latitude: number, zoom: number): number {
  const equator = 2 * Math.PI * EARTH_RADIUS_M;
  return (equator * Math.cos(latitude * RADIANS)) / (WORLD_POINTS_AT_ZOOM_0 * 2 ** zoom) / DENSITY;
}

/** Where a point of the globe lies in Google's world at a zoom. */
export function worldPointOf(at: Coordinate, zoom: number): WorldPoint {
  const world = WORLD_POINTS_AT_ZOOM_0 * 2 ** zoom;
  const phi = at.latitude * RADIANS;
  return {
    x: ((at.longitude + HALF_TURN) / TURN) * world,
    y: ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * world,
  };
}

/** The point of the globe at a point of Google's world at a zoom. */
export function coordinateAtWorld(point: WorldPoint, zoom: number): Coordinate {
  const world = WORLD_POINTS_AT_ZOOM_0 * 2 ** zoom;
  return {
    latitude: Math.atan(Math.sinh(Math.PI * (1 - (2 * point.y) / world))) / RADIANS,
    longitude: (point.x / world) * TURN - HALF_TURN,
  };
}

/** The ground between two points of Google's world, as a box of the site pinned at `pin`. */
export function worldBoxOf(
  pin: Coordinate,
  northWest: WorldPoint,
  southEast: WorldPoint,
  zoom: number,
): GroundBox {
  const nw = groundOf(pin, coordinateAtWorld(northWest, zoom));
  const se = groundOf(pin, coordinateAtWorld(southEast, zoom));
  return { west: nw.east, north: nw.north, east: se.east, south: se.north };
}

/**
 * Google lays a Static picture's centre in the middle of its middle pixel, not on a pixel's corner:
 * the picture lies half a pixel — a quarter point at twice the density — west and north of the
 * exact centre's square. Measured 11 Dec 2026 against Google's own tiles at 4 places (Kupwad, a
 * Sangli house, a Pune roof, open land) at zoom 20 and 18: −0.46 px across and −0.54 px down on
 * average, the rest within a pixel.
 */
const CENTRE_PIXEL_SHIFT_POINTS = 0.25;

/** The ground a Static picture centred on the pin covers, and the ground one of its pixels covers. */
export function staticPictureOf(
  pin: Coordinate,
  zoom: number,
): { readonly box: GroundBox; readonly metresPerPixel: number } {
  const centre = worldPointOf(pin, zoom);
  const half = STATIC_SIDE_POINTS / 2;
  const x = centre.x - CENTRE_PIXEL_SHIFT_POINTS;
  const y = centre.y - CENTRE_PIXEL_SHIFT_POINTS;
  return {
    box: worldBoxOf(pin, { x: x - half, y: y - half }, { x: x + half, y: y + half }, zoom),
    metresPerPixel: metresPerPixelAt(pin.latitude, zoom),
  };
}

/** The wide picture's zoom: the mount's, never sharper than Google's sharpest at the pin. */
export function wideZoomOf(mount: DesignMount, sharpestAtPin: number): number {
  return Math.min(WIDE_ZOOM[mount], sharpestAtPin);
}

/** The wider picture's zoom by the design's mount, for zooming out past the wide one. */
export const widerZoomOf = (mount: DesignMount, wideZoom: number): number =>
  wideZoom - WIDER_STEP[mount];

/** The ground a design may show: a square round the pin, as wide as the farthest zoom out. */
export function reachOf(mount: DesignMount): GroundBox {
  const half = REACH_ACROSS_M[mount] / 2;
  return { west: -half, south: -half, east: half, north: half };
}

/** The box Google's sharpest-zoom areas are asked for: the reach and a margin round it. */
export function zoomAreasBoxOf(reach: GroundBox): GroundBox {
  const marginEast = (reach.east - reach.west) * AREAS_MARGIN_SHARE;
  const marginNorth = (reach.north - reach.south) * AREAS_MARGIN_SHARE;
  return {
    west: reach.west - marginEast,
    east: reach.east + marginEast,
    south: reach.south - marginNorth,
    north: reach.north + marginNorth,
  };
}

/** A box of the site's ground as the globe's corners: north-east and south-west. */
export function cornersOf(
  pin: Coordinate,
  box: GroundBox,
): { readonly northEast: Coordinate; readonly southWest: Coordinate } {
  return {
    northEast: coordinateOf(pin, { east: box.east, north: box.north }),
    southWest: coordinateOf(pin, { east: box.west, north: box.south }),
  };
}

/** An area of the ground and the sharpest zoom Google holds in it. */
export interface ZoomArea extends GroundBox {
  readonly zoom: number;
}

const contains = (box: GroundBox, point: GroundPoint) =>
  point.east >= box.west &&
  point.east <= box.east &&
  point.north >= box.south &&
  point.north <= box.north;

/**
 * Google's sharpest zoom at a spot: the highest of the areas round it (Google's own areas overlap,
 * the whole world's among them), never past `TILE_ZOOM_MAX`; `null` where no area reaches it.
 */
export function sharpestAt(areas: readonly ZoomArea[], point: GroundPoint): number | null {
  let sharpest: number | null = null;
  for (const area of areas) {
    if (contains(area, point) && (sharpest === null || area.zoom > sharpest)) sharpest = area.zoom;
  }
  return sharpest === null ? null : Math.min(sharpest, TILE_ZOOM_MAX);
}

/** Google's line naming the imagery's owners at one zoom. */
export interface ZoomCredit {
  readonly zoom: number;
  readonly line: string;
}

/**
 * The credit line for the sharpest zoom shown: its own, else the nearest coarser one's, else the
 * coarsest there is.
 */
export function creditAt(credits: readonly ZoomCredit[], zoom: number): string {
  const sorted = [...credits].sort((a, b) => b.zoom - a.zoom);
  return (sorted.find((credit) => credit.zoom <= zoom) ?? sorted.at(-1))?.line ?? '';
}
