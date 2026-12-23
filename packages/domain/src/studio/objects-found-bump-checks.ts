import { at, boxOf, type FinderRoof, inBox } from './objects-found-reads';
import { pointInside } from './roof-shape';
import type { HeightGrid } from './site-data';
import type { FoundObject } from './site-objects';

/**
 * The finder's checks on what stands on a roof: a raised
 * part that runs on past the roof is a neighbour's wall it meets, and two finds over the same
 * ground are one.
 */

/** A wall that runs on past a roof is read this far outside its outline. */
const WALL_LOOK_M = 2;
/** The scan past the roof standing this close to a raised part's top is the same wall going on. */
const WALL_SAME_M = 0.5;

/**
 * Whether a raised part of a roof is a neighbour's taller wall where the roof meets it: the scan
 * just past the roof's outline, beside the part, stands as tall as the part's top. A tank against
 * a parapet has the drop past the parapet beside it, and a roof whose outline lies off the scan has
 * its own deck there, lower than the tank; neither runs off.
 */
export function runsOff(
  grid: HeightGrid,
  part: readonly { readonly c: number; readonly r: number }[],
  roof: FinderRoof,
): boolean {
  const top = Math.max(...part.map(({ c, r }) => grid.heights[r * grid.cols + c] ?? Number.NaN));
  if (!Number.isFinite(top)) return false;
  const look = Math.ceil(WALL_LOOK_M / grid.stepM);
  const cs = part.map((cell) => cell.c);
  const rs = part.map((cell) => cell.r);
  const c0 = Math.max(0, Math.min(...cs) - look);
  const c1 = Math.min(grid.cols - 1, Math.max(...cs) + look);
  const r0 = Math.max(0, Math.min(...rs) - look);
  const r1 = Math.min(grid.rows - 1, Math.max(...rs) + look);
  const box = boxOf(roof.corners, WALL_LOOK_M);
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) {
      const p = at(grid, { c, r });
      if (!inBox(p, box) || pointInside(p, roof.corners)) continue;
      if ((grid.heights[r * grid.cols + c] ?? Number.NaN) >= top - WALL_SAME_M) return true;
    }
  }
  return false;
}

/** Bumps that cover the same ground are one: the first, larger of each pair over half overlapping. */
export function oneEach(bumps: readonly FoundObject[]): FoundObject[] {
  const kept: FoundObject[] = [];
  const boxOfBump = (b: FoundObject) =>
    boxOf([
      { east: b.at.east - b.width / 2, north: b.at.north - b.depth / 2 },
      { east: b.at.east + b.width / 2, north: b.at.north + b.depth / 2 },
    ]);
  for (const bump of [...bumps].sort((a, b) => b.width * b.depth - a.width * a.depth)) {
    const mine = boxOfBump(bump);
    const same = kept.some((other) => {
      const theirs = boxOfBump(other);
      const e = Math.min(mine.east, theirs.east) - Math.max(mine.west, theirs.west);
      const n = Math.min(mine.north, theirs.north) - Math.max(mine.south, theirs.south);
      const smaller = Math.min(bump.width * bump.depth, other.width * other.depth);
      return e > 0 && n > 0 && e * n > smaller / 2;
    });
    if (!same) kept.push(bump);
  }
  return kept;
}
