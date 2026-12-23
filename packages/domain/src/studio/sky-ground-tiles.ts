import type { Coordinate } from '../format/areas';
import {
  boxHolds,
  boxShared,
  coordinateOf,
  type GroundBox,
  type GroundPoint,
  ringBox,
} from './ground';
import {
  metresPerPixelAt,
  sharpestAt,
  TILE_ZOOM_MAX,
  worldBoxOf,
  worldPointOf,
  type ZoomArea,
} from './sky-ground';

/**
 * Which of Google's sharp tiles the studio's ground loads (the owner's plan of 11 Dec
 * 2026): only those on screen, only where the view stretches the picture under them, sharper as
 * the canvas draws more pixels, at most 16 a view; and in 3D one patch of at most 16 round the
 * roofs (Reslink's own rule). Nothing is asked ahead of being seen (Google's terms).
 */

/** One of Google's tiles: its zoom, and its column and row in that zoom's world. */
export interface Tile {
  readonly zoom: number;
  /** Its column as counted from the pin's side: past the 180° line it runs on, never wraps. */
  readonly x: number;
  readonly y: number;
}

/** A tile and the ground it covers, in metres from the pin. */
export interface LaidTile extends Tile {
  readonly box: GroundBox;
}

/** A picture already under the tiles, at its zoom: a tile no sharper than it is never asked. */
export interface GroundUnder {
  readonly zoom: number;
  readonly box: GroundBox;
}

/** What the tiles are picked from: the site, how far it reaches, and what Google holds there. */
export interface TileGround {
  readonly pin: Coordinate;
  readonly reach: GroundBox;
  readonly areas: readonly ZoomArea[];
  readonly under: readonly GroundUnder[];
  /** Pictures lying over the ground (the straight-down one): no tile is asked under them. */
  readonly over?: readonly GroundBox[];
}

/** The view the tiles are picked for. */
export interface TileView {
  /** The ground the screen shows: its corners on the ground, in order round it. */
  readonly corners: readonly GroundPoint[];
  /** The ground one screen point covers at the view's middle. */
  readonly metresPerPoint: number;
  /** The pixels the canvas draws for each screen point. */
  readonly pixelRatio: number;
}

/** At most this many tiles a view; past it, one zoom coarser. */
export const VIEW_TILE_BUDGET = 16;
/** At most this many tiles in the 3D view's roof patch. */
export const PATCH_TILE_BUDGET = 16;
/** The patch reaches this far past the roofs. */
const PATCH_MARGIN_M = 15;
/** The square of tiles a patch falls back to: 4 × 4. */
const PATCH_SIDE = 4;
/** A tile's side in points of Google's world. */
const TILE_POINTS = 256;

export const tileKeyOf = (tile: Tile): string => `${tile.zoom}/${tile.x}/${tile.y}`;

/** A tile's column as Google counts it: the world wraps at the 180° line. */
export function wrappedColumnOf(tile: Tile): number {
  const columns = 2 ** tile.zoom;
  return ((tile.x % columns) + columns) % columns;
}

/** The ground a tile covers. */
export function tileBoxOf(pin: Coordinate, tile: Tile): GroundBox {
  return worldBoxOf(
    pin,
    { x: tile.x * TILE_POINTS, y: tile.y * TILE_POINTS },
    { x: (tile.x + 1) * TILE_POINTS, y: (tile.y + 1) * TILE_POINTS },
    tile.zoom,
  );
}

const laid = (pin: Coordinate, tile: Tile): LaidTile => ({ ...tile, box: tileBoxOf(pin, tile) });
const centreOf = (box: GroundBox): GroundPoint => ({
  east: (box.west + box.east) / 2,
  north: (box.south + box.north) / 2,
});

/** Every tile at a zoom that covers part of a box. */
export function tilesCovering(pin: Coordinate, box: GroundBox, zoom: number): LaidTile[] {
  const northWest = worldPointOf(coordinateOf(pin, { east: box.west, north: box.north }), zoom);
  const southEast = worldPointOf(coordinateOf(pin, { east: box.east, north: box.south }), zoom);
  const rows = 2 ** zoom;
  const top = Math.max(0, Math.floor(northWest.y / TILE_POINTS));
  const bottom = Math.min(rows - 1, Math.floor(southEast.y / TILE_POINTS));
  const tiles: LaidTile[] = [];
  for (let x = Math.floor(northWest.x / TILE_POINTS); x <= southEast.x / TILE_POINTS; x += 1) {
    for (let y = top; y <= bottom; y += 1) tiles.push(laid(pin, { zoom, x, y }));
  }
  return tiles;
}

/** The `side` × `side` tiles whose middles lie nearest a spot. */
export function tilesRound(
  pin: Coordinate,
  spot: GroundPoint,
  zoom: number,
  side: number,
): LaidTile[] {
  const at = worldPointOf(coordinateOf(pin, spot), zoom);
  const left = Math.round(at.x / TILE_POINTS - side / 2);
  const top = Math.round(at.y / TILE_POINTS - side / 2);
  const tiles: LaidTile[] = [];
  for (let x = left; x < left + side; x += 1) {
    for (let y = top; y < top + side; y += 1) tiles.push(laid(pin, { zoom, x, y }));
  }
  return tiles;
}

/**
 * A picture is stretched past this many screen pixels a pixel before the next zoom is asked
 * (Reslink's 1.5×): the zoom for `metres` of ground a pixel is the sharpest one stretched so far.
 */
const STRETCH_START = 1.5;

/** The zoom asked where a pixel shows `metres` of ground: the next one once a pixel spans 1.5. */
function zoomFor(pin: Coordinate, metres: number): number {
  const stretch = Math.log2(metresPerPixelAt(pin.latitude, 0) / metres);
  const zoom = Math.floor(stretch - Math.log2(STRETCH_START)) + 1;
  return Math.max(0, Math.min(zoom, TILE_ZOOM_MAX));
}

/** Whether a box and a convex ring of ground meet (their shadows meet on every edge's normal). */
function meets(box: GroundBox, ring: readonly GroundPoint[]): boolean {
  if (boxShared(box, ringBox(ring)) === null) return false;
  const corners: GroundPoint[] = [
    { east: box.west, north: box.south },
    { east: box.east, north: box.south },
    { east: box.east, north: box.north },
    { east: box.west, north: box.north },
  ];
  const span = (points: readonly GroundPoint[], east: number, north: number) => {
    const along = points.map((p) => p.east * east + p.north * north);
    return [Math.min(...along), Math.max(...along)] as const;
  };
  return ring.every((a, i) => {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const [east, north] = [a.north - b.north, b.east - a.east];
    const [ringLow, ringHigh] = span(ring, east, north);
    const [boxLow, boxHigh] = span(corners, east, north);
    return ringHigh >= boxLow && boxHigh >= ringLow;
  });
}

/**
 * The sharpest picture already under a box; `-Infinity` where none lies under all of it. A
 * sliver of a screen point past a picture's edge counts as under it.
 */
function underZoomOf(under: readonly GroundUnder[], box: GroundBox, slack: number): number {
  return under.reduce(
    (sharpest, layer) =>
      boxHolds(layer.box, box, slack) ? Math.max(sharpest, layer.zoom) : sharpest,
    Number.NEGATIVE_INFINITY,
  );
}

/** The tile at a coarser zoom that holds this one. */
function holderAt(pin: Coordinate, tile: Tile, zoom: number): LaidTile {
  const step = 2 ** (tile.zoom - zoom);
  return laid(pin, { zoom, x: Math.floor(tile.x / step), y: Math.floor(tile.y / step) });
}

/**
 * The tiles at one zoom a view needs: on screen, inside the reach, where the view stretches the
 * picture under them (`start`, the zoom of one tile pixel a screen point, is sharper than it), and
 * sharper than it themselves.
 */
function tilesAt(
  ground: TileGround,
  view: TileView,
  seen: GroundBox,
  zoom: number,
  start: number,
): LaidTile[] {
  const picked = new Map<string, LaidTile>();
  for (const tile of tilesCovering(ground.pin, seen, zoom)) {
    if (!meets(tile.box, view.corners)) continue;
    const sharpest = sharpestAt(ground.areas, centreOf(tile.box));
    // Google holds nothing here: no tile is asked, the picture under shows.
    if (sharpest === null) continue;
    // Never past Google's sharpest in the tile's own area: the coarser tile holding it instead.
    const fitted = sharpest >= zoom ? tile : holderAt(ground.pin, tile, sharpest);
    // What lies under the part of it on screen: a tile half past the picture's edge, its outer half
    // off screen, is not needed there.
    const onScreen = boxShared(fitted.box, seen) ?? fitted.box;
    if ((ground.over ?? []).some((box) => boxHolds(box, onScreen, view.metresPerPoint))) continue;
    const under = underZoomOf(ground.under, onScreen, view.metresPerPoint);
    if (start <= under || fitted.zoom <= under) continue;
    picked.set(tileKeyOf(fitted), fitted);
  }
  return [...picked.values()];
}

/** The zoom a view draws its tiles at: one tile pixel to a pixel the canvas draws. */
export function viewZoomOf(pin: Coordinate, view: TileView): number {
  return zoomFor(pin, view.metresPerPoint / view.pixelRatio);
}

/**
 * The tiles a view loads. They start where the view stretches the picture under them to 1.5
 * screen points a pixel or more (Reslink's rule, counted in screen points so a sharper screen does
 * not start them at the opening view), and wherever nothing as sharp lies under the ground shown.
 * Each is one tile pixel to a pixel the canvas draws, up to Google's sharpest there; over the
 * budget, one zoom coarser, never coarser than one tile pixel a screen point — and there, the
 * budget's worth nearest the view's middle.
 */
export function viewTilesOf(
  ground: TileGround,
  view: TileView,
  budget = VIEW_TILE_BUDGET,
): readonly LaidTile[] {
  if (view.corners.length < 3 || !(view.metresPerPoint > 0)) return [];
  const seen = boxShared(ringBox(view.corners), ground.reach);
  if (seen === null) return [];
  const coarsest = zoomFor(ground.pin, view.metresPerPoint);
  const finest = Math.max(coarsest, zoomFor(ground.pin, view.metresPerPoint / view.pixelRatio));
  let picked: LaidTile[] = [];
  for (let zoom = finest; zoom >= coarsest; zoom -= 1) {
    picked = tilesAt(ground, view, seen, zoom, coarsest);
    if (picked.length <= budget) return picked;
  }
  // Still over at one tile pixel a screen point (a very big screen): the tiles nearest the middle.
  const middle = centreOf(ringBox(view.corners));
  const off = (tile: LaidTile) => {
    const at = centreOf(tile.box);
    return Math.hypot(at.east - middle.east, at.north - middle.north);
  };
  return picked.sort((a, b) => off(a) - off(b)).slice(0, budget);
}

/**
 * The 3D view's sharp patch (Reslink's rule): the standing roofs and 15 m round them in at most 16
 * tiles, at the sharpest zoom that fits and no coarser than `coarsest`; past that, the 4 × 4
 * nearest the roofs' middle. With no roof yet, the 4 × 4 at Google's sharpest round the pin, as
 * sharp there as the wide picture's first view.
 */
export function roofPatchOf(
  pin: Coordinate,
  areas: readonly ZoomArea[],
  roofs: GroundBox | null,
  coarsest: number,
): readonly LaidTile[] {
  const middle = roofs === null ? { east: 0, north: 0 } : centreOf(roofs);
  const sharpest = sharpestAt(areas, middle);
  if (sharpest === null) return [];
  if (roofs === null) return tilesRound(pin, middle, sharpest, PATCH_SIDE);
  const around = {
    west: roofs.west - PATCH_MARGIN_M,
    east: roofs.east + PATCH_MARGIN_M,
    south: roofs.south - PATCH_MARGIN_M,
    north: roofs.north + PATCH_MARGIN_M,
  };
  for (let zoom = sharpest; zoom >= coarsest; zoom -= 1) {
    const tiles = tilesCovering(pin, around, zoom);
    if (tiles.length <= PATCH_TILE_BUDGET) return tiles;
  }
  return tilesRound(pin, middle, Math.min(sharpest, coarsest), PATCH_SIDE);
}

/** Where a tile's zoom, column and row go in the tile address the api sends. */
export const TILE_ADDRESS_SLOTS = { zoom: '{z}', column: '{x}', row: '{y}' } as const;

/** A tile's address: the api's template with the tile's zoom, column (wrapped) and row. */
export function tileAddressOf(template: string, tile: Tile): string {
  return template
    .replace(TILE_ADDRESS_SLOTS.zoom, String(tile.zoom))
    .replace(TILE_ADDRESS_SLOTS.column, String(wrappedColumnOf(tile)))
    .replace(TILE_ADDRESS_SLOTS.row, String(tile.y));
}
