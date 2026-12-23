import type { GroundPoint } from '../../src/studio/ground';
import type { HeightGrid, MaskGrid } from '../../src/studio/site-grid';
import type { Skyline } from '../../src/studio/site-skyline';
import { type SunBlockers, sunBlockersOf } from '../../src/studio/site-sun-blockers';

/**
 * Synthetic height maps for part g's proofs: no Google data is kept in the repo
 * (Solar terms §21.2, 30 days), so each test builds the ground it reads.
 */

/** A grid `size` metres a side round the pin, `stepM` a cell, each height from `heightOf`. */
export function gridOf(
  size: number,
  stepM: number,
  heightOf: (point: GroundPoint) => number,
): HeightGrid {
  const cols = Math.round(size / stepM);
  const rows = cols;
  const west = -size / 2;
  const south = -size / 2;
  const heights = new Float32Array(cols * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      heights[row * cols + col] = heightOf({
        east: west + (col + 0.5) * stepM,
        north: south + (row + 0.5) * stepM,
      });
    }
  }
  return { west, south, stepM, cols, rows, heights };
}

/** The mask of a grid: 1 where `on` says a building stands. */
export function maskOf(grid: HeightGrid, on: (point: GroundPoint) => boolean): MaskGrid {
  const cells = new Uint8Array(grid.cols * grid.rows);
  for (let row = 0; row < grid.rows; row += 1) {
    for (let col = 0; col < grid.cols; col += 1) {
      cells[row * grid.cols + col] = on({
        east: grid.west + (col + 0.5) * grid.stepM,
        north: grid.south + (row + 0.5) * grid.stepM,
      })
        ? 1
        : 0;
    }
  }
  const { west, south, stepM, cols, rows } = grid;
  return { west, south, stepM, cols, rows, cells };
}

/** A box's four corners, anticlockwise from the south-west. */
export const boxOf = (west: number, south: number, east: number, north: number): GroundPoint[] => [
  { east: west, north: south },
  { east, north: south },
  { east, north },
  { east: west, north },
];

/** Whether a point lies in a box. */
export const inBox =
  (west: number, south: number, east: number, north: number) => (p: GroundPoint) =>
    p.east >= west && p.east <= east && p.north >= south && p.north <= north;

/** A flat drawn roof as the 3D model stands it: its body, its top `topM` over the ground. */
export function flatRoofPrism(roof: number, outer: readonly GroundPoint[], topM: number) {
  return { roof, part: 'body' as const, outer, holes: [], footM: 0, topM, top: 'roof' as const };
}

/**
 * The shade model over one map (its own metre grid too), with the drawn roofs given — each a flat
 * body — cut out of it, no line-up, the sky's light at 20 %.
 */
export function blockersOver(
  grid: HeightGrid,
  roofs: readonly { readonly corners: readonly GroundPoint[]; readonly topM: number }[] = [],
  options: {
    readonly surround?: HeightGrid;
    readonly far?: Skyline | null;
    readonly sky?: number;
  } = {},
): SunBlockers {
  return sunBlockersOf({
    areas: [{ grid, surround: options.surround ?? grid }],
    lineUp: { east: 0, north: 0, lift: 0 },
    cuts: roofs.map((roof) => ({ outline: roof.corners, topM: roof.topM })),
    drawn: { prisms: roofs.map((roof, i) => flatRoofPrism(i, roof.corners, roof.topM)), faces: [] },
    far: options.far ?? null,
    sky: { share: options.sky ?? 0.2, tier: 'assumed' },
  });
}
