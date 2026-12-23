import { type GroundPoint, ringBox } from './ground';
import type { HeightGrid } from './site-data';
import { skyLightOf } from './site-sky-light';
import type { Skyline } from './site-skyline';
import { type DrawnRoofs, type SunBlockers, sunBlockersOf } from './site-sun-blockers';

/**
 * The one shade model where a site has no height map: the same model on level, empty
 * ground round the drawn roofs, so their walls, stair rooms, tanks and the trees a person added
 * still cast. It knows no neighbour, and says nothing of one.
 */

/** How far past the roofs the empty ground runs: a wall's longest shade that counts. */
const ROUND_M = 40;
/** The map's cell, and the most cells it holds: a wide site is read a little coarser. */
const CELL_M = 0.25;
const CELLS_MAX = 2_000_000;

/** Level ground round a set of roofs. */
export function emptyMapOf(
  roofs: readonly { readonly corners: readonly GroundPoint[] }[],
): HeightGrid | null {
  const corners = roofs.flatMap((roof) => roof.corners);
  if (corners.length === 0) return null;
  const box = ringBox(corners, ROUND_M);
  const [wide, deep] = [box.east - box.west, box.north - box.south];
  const stepM = Math.max(CELL_M, Math.sqrt((wide * deep) / CELLS_MAX));
  const cols = Math.ceil(wide / stepM);
  const rows = Math.ceil(deep / stepM);
  return {
    west: box.west,
    south: box.south,
    stepM,
    cols,
    rows,
    heights: new Float32Array(cols * rows),
  };
}

/** The shade model of a site with no height map. */
export function emptySiteBlockers(input: {
  readonly roofs: readonly { readonly corners: readonly GroundPoint[] }[];
  readonly scene: DrawnRoofs;
  readonly far: Skyline | null;
  readonly skyShare: number | undefined;
}): SunBlockers | null {
  const grid = emptyMapOf(input.roofs);
  if (grid === null) return null;
  return sunBlockersOf({
    areas: [{ grid, surround: { ...grid, cols: 0, rows: 0, heights: new Float32Array(0) } }],
    lineUp: { east: 0, north: 0, lift: 0 },
    cuts: [],
    drawn: input.scene,
    far: input.far,
    sky: skyLightOf(input.skyShare),
  });
}
