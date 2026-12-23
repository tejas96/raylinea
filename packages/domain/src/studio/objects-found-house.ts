import { at, boxOf, cellsRound, type FinderRoof, heightOf, inBox } from './objects-found-reads';
import { pointInside } from './roof-shape';
import type { HeightGrid } from './site-data';

/**
 * The house as the scan stands it: the cells under each drawn roof at that roof's
 * own height, grown over the cells joined to them that stand about as tall, no farther from the
 * roof than the picture it was traced on can lie off the scan. Read by the drawn outline alone, the
 * house's own walls and top past it were found as trees and palms as tall as the house.
 */

/** A house cell stands no more than this below its roof's height in the scan, nor more above it. */
const HOUSE_BELOW_M = 3;
const HOUSE_ABOVE_M = 3;
/** The picture a roof is traced on can lie this far off the scan: the house reaches no farther. */
const HOUSE_REACH_M = 8;
/** A roof's height in the scan: this share of its cells stand lower (its top, never a chimney). */
const ROOF_TOP_SHARE = 0.75;

/** A roof's own height as the scan stands it: high among its cells, `NaN` with none. */
function scanTopOf(grid: HeightGrid, roof: FinderRoof): number {
  const box = boxOf(roof.corners);
  const heights: number[] = [];
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const p = at(grid, { c, r });
      const h = heightOf(grid, c, r);
      if (Number.isFinite(h) && inBox(p, box) && pointInside(p, roof.corners)) heights.push(h);
    }
  }
  if (heights.length === 0) return Number.NaN;
  heights.sort((a, b) => a - b);
  return heights[Math.floor((heights.length - 1) * ROOF_TOP_SHARE)] as number;
}

/** Which cells a roof's house may take: about as tall as the roof, raised off the ground, near it. */
interface HouseReach {
  readonly low: number;
  readonly high: number;
  readonly near: ReturnType<typeof boxOf>;
}
const takes = (grid: HeightGrid, k: number, reach: HouseReach, raised: (k: number) => boolean) => {
  const h = grid.heights[k] ?? Number.NaN;
  const c = k % grid.cols;
  return (
    h >= reach.low &&
    h <= reach.high &&
    raised(k) &&
    inBox(at(grid, { c, r: (k - c) / grid.cols }), reach.near)
  );
};

/** The cells under a roof that its house takes: where the house is grown from. */
function seedsOf(
  grid: HeightGrid,
  roof: FinderRoof,
  reach: HouseReach,
  raised: (k: number) => boolean,
) {
  const box = boxOf(roof.corners);
  const seeds: number[] = [];
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const k = r * grid.cols + c;
      const p = at(grid, { c, r });
      if (inBox(p, box) && pointInside(p, roof.corners) && takes(grid, k, reach, raised))
        seeds.push(k);
    }
  }
  return seeds;
}

/** Marks the seeds and every cell joined to them that the house takes. */
function grow(
  grid: HeightGrid,
  mask: Uint8Array,
  seeds: readonly number[],
  reach: HouseReach,
  raised: (k: number) => boolean,
) {
  const stack = seeds.filter((k) => mask[k] !== 1);
  for (const k of stack) mask[k] = 1;
  while (stack.length > 0) {
    const k = stack.pop() as number;
    for (const n of cellsRound(k, grid.cols, grid.rows)) {
      if (mask[n] === 1 || !takes(grid, n, reach, raised)) continue;
      mask[n] = 1;
      stack.push(n);
    }
  }
}

/**
 * The cells of the house: 1 where the scan stands the house, 0 elsewhere. `raised` says a cell
 * stands off the ground round it as a crown would: the ground, a yard or a low wall is never the
 * house, so a low roof or one on the ground takes nothing past itself.
 */
export function houseMask(
  grid: HeightGrid,
  roofs: readonly FinderRoof[],
  raised: (k: number) => boolean,
): Uint8Array {
  const mask = new Uint8Array(grid.heights.length);
  for (const roof of roofs) {
    const top = scanTopOf(grid, roof);
    if (!Number.isFinite(top)) continue;
    const reach = {
      low: top - HOUSE_BELOW_M,
      high: top + HOUSE_ABOVE_M,
      near: boxOf(roof.corners, HOUSE_REACH_M),
    };
    grow(grid, mask, seedsOf(grid, roof, reach, raised), reach, raised);
  }
  return mask;
}
