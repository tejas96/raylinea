import type { SkyPictureWire } from '@raylinea/contracts';
import { type Coordinate, type GroundPoint, groundOf } from '@raylinea/domain';
import {
  PLAIN_RADIUS_MAX_M,
  RADIUS_STEP_M,
  rasterOnGround,
  roofGroupsOf,
  snappedRadius,
} from '@raylinea/domain/studio-kernel';
import { bandsOf } from './geotiff-read';
import { pngOf } from './png-encode';
import { siteShownOf } from './site-data-answer';
import { fresh, type KeptHeightMap, keptPinMapSchema, keys, snapped } from './site-data-kept';
import type { SiteDataStore } from './site-data-near';

/**
 * Google's straight-down picture: the colour picture from the same
 * height data call, read onto the site's ground round the pin at its own sharpness — a tall wall
 * stands where it is, never leaning over the street. No new call: it is kept with the height map.
 */

/**
 * The picture reaches as far round the pin as the height map it came with, within what the site
 * shows (`siteShownOf`), so LiDAR's scan wears it out to the scan's own edge.
 */
const STEP_M = 0.25;
const RGB = 3;
const CREDIT = 'Imagery © Google';

/** The map's own ground round the pin, within what the site shows. */
function reachOf(kept: KeptHeightMap, pin: Coordinate, roofs: readonly (readonly GroundPoint[])[]) {
  const by = groundOf(pin, kept.middle);
  const { west, south, stepM, cols, rows } = kept.grid;
  const whole = {
    west: west + by.east,
    east: west + cols * stepM + by.east,
    south: south + by.north,
    north: south + rows * stepM + by.north,
  };
  const shown = siteShownOf(kept, pin, roofs);
  if (shown === null) return whole;
  return {
    west: Math.max(whole.west, shown.west),
    east: Math.min(whole.east, shown.east),
    south: Math.max(whole.south, shown.south),
    north: Math.min(whole.north, shown.north),
  };
}

export async function straightDownOf(
  kept: KeptHeightMap,
  pin: Coordinate,
  roofs: readonly (readonly GroundPoint[])[],
): Promise<SkyPictureWire | null> {
  if (kept.files.picture === null) return null;
  const bands = await bandsOf(Buffer.from(kept.files.picture, 'base64'));
  if (bands.length < RGB) return null;
  const box = reachOf(kept, pin, roofs);
  const [red, green, blue] = bands
    .slice(0, RGB)
    .map((band) => rasterOnGround(band, pin, box, STEP_M, true));
  if (red === undefined || green === undefined || blue === undefined) return null;
  const { cols, rows } = red;
  const rgb = new Uint8Array(cols * rows * RGB);
  // A grid's row 0 is its southmost; a picture's first row is its top, the north.
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const from = row * cols + col;
      const to = ((rows - 1 - row) * cols + col) * RGB;
      rgb[to] = Math.round(red.heights[from] ?? 0) || 0;
      rgb[to + 1] = Math.round(green.heights[from] ?? 0) || 0;
      rgb[to + 2] = Math.round(blue.heights[from] ?? 0) || 0;
    }
  }
  const png = pngOf(cols, rows, rgb);
  return {
    kind: 'picture',
    source: 'google_solar',
    credit: CREDIT,
    metresPerPixel: STEP_M,
    takenOn: kept.dataOn,
    pieces: [
      {
        image: `data:image/png;base64,${png.toString('base64')}`,
        west: red.west,
        south: red.south,
        east: red.west + cols * STEP_M,
        north: red.south + rows * STEP_M,
      },
    ],
  };
}

/** The radii the pin's plain call is kept at: from a house's, step by step, to Google's widest. */
const SMALLEST_PIN_CALL_M = snappedRadius(roofGroupsOf([])[0]?.radiusM ?? 0);
const PIN_CALL_RADII = Array.from(
  { length: (PLAIN_RADIUS_MAX_M - SMALLEST_PIN_CALL_M) / RADIUS_STEP_M + 1 },
  (_, i) => SMALLEST_PIN_CALL_M + i * RADIUS_STEP_M,
);

/**
 * Google's straight-down picture round the pin, from the height map kept for the pin's call;
 * none where no map with a picture is kept — it is never asked for on its own.
 */
export async function keptStraightDownAt(
  store: Pick<SiteDataStore, 'read' | 'mapAt'>,
  pin: Coordinate,
  now: number,
  roofs: readonly (readonly GroundPoint[])[],
): Promise<SkyPictureWire> {
  const opening = { now };
  // The map the site data kept for the pin — the sharpest one, or one called where the roofs
  // are — then the pin's own snapped calls.
  const noted = await store.read(keys.pinMap(pin), keptPinMapSchema);
  const at = snapped(pin);
  const tried = [
    ...(noted !== null && fresh(noted, now) ? [noted.key] : []),
    ...PIN_CALL_RADII.map((radiusM) => keys.heightMap(at, radiusM, false)),
  ];
  for (const key of tried) {
    const kept = await store.mapAt(key, opening);
    if (kept === null || 'none' in kept || !fresh(kept, now)) continue;
    const picture = await straightDownOf(kept, pin, roofs);
    if (picture !== null) return picture;
  }
  return { kind: 'none', gap: 'not_covered' };
}
