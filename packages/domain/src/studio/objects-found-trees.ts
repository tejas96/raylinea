import { foundKeyOf } from './found-things';
import { houseMask } from './objects-found-house';
import {
  at,
  boxOf,
  type Cell,
  canShade,
  cellsRound,
  type FinderInput,
  type FinderRoof,
  heightOf,
  inBox,
  partsOf,
  type Suns,
} from './objects-found-reads';
import { pointInside } from './roof-shape';
import type { HeightGrid } from './site-data';
import type { FoundObject, ObjectKind } from './site-objects';

/** The finder's trees and bushes (`objects-found.ts`). */

/** A tree stands at least this far above the ground round it. */
const TREE_RISE_M = 2.5;
/** The ground round a cell is the lowest within this many cells of the coarse grid. */
const GROUND_REACH_CELLS = 8;
/** A crown smaller than this is a bush or noise, and one narrower than `CROWN_MIN_SIDE_M` a sliver. */
const CROWN_MIN_M2 = 4;
const CROWN_MIN_SIDE_M = 2;
/** A building's edge reaches this far past its outline in the scan: its sloping wall, or the outline's own error. */
const WALL_M = 1;
/** Things this far from every roof are left out. */
const REACH_M = 60;
/**
 * A crown's top is uneven, a building's flat: a cell is flat where the
 * cells round it differ by less than this, and a part more flat than `FLAT_MOST` is a roof.
 */
const FLAT_RANGE_M = 0.5;
const FLAT_MOST = 0.5;
/** A roof's top spreads less than this from its low tenth to its high tenth; a big smooth crown more. */
const FLAT_SPREAD_M = 1.5;
/** One crown's own top: peaks nearer than this are one tree; farther, each its own. */
const PEAKS_APART_M = 5;
/** A peak is the highest cell within this many cells round it. */
const PEAK_REACH_CELLS = 2;

/** The lowest height within reach of one cell. */
function lowestAround(grid: HeightGrid, c: number, r: number): number {
  let low = Number.POSITIVE_INFINITY;
  const rows = [
    Math.max(0, r - GROUND_REACH_CELLS),
    Math.min(grid.rows - 1, r + GROUND_REACH_CELLS),
  ];
  const cols = [
    Math.max(0, c - GROUND_REACH_CELLS),
    Math.min(grid.cols - 1, c + GROUND_REACH_CELLS),
  ];
  for (let rr = rows[0] as number; rr <= (rows[1] as number); rr += 1) {
    for (let cc = cols[0] as number; cc <= (cols[1] as number); cc += 1) {
      const h = heightOf(grid, cc, rr);
      if (h < low) low = h;
    }
  }
  return Number.isFinite(low) ? low : Number.NaN;
}

/** The lowest height within reach of each cell: the ground under a crown. */
function groundOf(grid: HeightGrid): Float32Array {
  const ground = new Float32Array(grid.heights.length);
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) ground[r * grid.cols + c] = lowestAround(grid, c, r);
  }
  return ground;
}

/**
 * The cells of every building — the house as the scan stands it, the map's outlines, the drawn
 * roofs — grown by `WALL_M` each way: the scan's walls slope down over a metre or two, and an
 * outline can lie as far off the scan, so a building's edge is never a crown.
 */
function buildingCells(
  grid: HeightGrid,
  input: FinderInput,
  raised: (k: number) => boolean,
): Uint8Array {
  const blocked = houseMask(grid, input.roofs, raised);
  const blocks = [
    ...input.buildings.map((b) => b.outline),
    ...input.roofs.map((roof) => roof.corners),
  ];
  // Each outline marks only the cells inside its own box: a dense town has hundreds of outlines.
  for (const outline of blocks) {
    const box = boxOf(outline);
    const c0 = Math.max(0, Math.floor((box.west - grid.west) / grid.stepM));
    const c1 = Math.min(grid.cols - 1, Math.floor((box.east - grid.west) / grid.stepM));
    const r0 = Math.max(0, Math.floor((box.south - grid.south) / grid.stepM));
    const r1 = Math.min(grid.rows - 1, Math.floor((box.north - grid.south) / grid.stepM));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        if (pointInside(at(grid, { c, r }), outline)) blocked[r * grid.cols + c] = 1;
      }
    }
  }
  return grownBy(blocked, grid, Math.round(WALL_M / grid.stepM));
}

/** A mask grown by `cells` each way, side or corner. */
function grownBy(mask: Uint8Array, grid: HeightGrid, cells: number): Uint8Array {
  let now = mask;
  for (let step = 0; step < cells; step += 1) {
    const next = Uint8Array.from(now);
    for (let k = 0; k < now.length; k += 1) {
      if (now[k] === 1) for (const n of cellsRound(k, grid.cols, grid.rows)) next[n] = 1;
    }
    now = next;
  }
  return now;
}

/** The cells that stand above the ground round them, near the roofs and off every building. */
function crownMask(grid: HeightGrid, ground: Float32Array, input: FinderInput): Uint8Array {
  const raised = (k: number) =>
    (grid.heights[k] ?? Number.NaN) - (ground[k] ?? Number.NaN) >= TREE_RISE_M;
  const blocked = buildingCells(grid, input, raised);
  const near = boxOf(
    input.roofs.flatMap((roof) => roof.corners),
    REACH_M,
  );
  const mask = new Uint8Array(grid.heights.length);
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const i = r * grid.cols + c;
      const rise = heightOf(grid, c, r) - (ground[i] ?? Number.NaN);
      const p = at(grid, { c, r });
      if (rise >= TREE_RISE_M && blocked[i] !== 1 && inBox(p, near)) mask[i] = 1;
    }
  }
  return mask;
}

/** The trees and bushes round the roofs: crowns off every building, above the ground round them. */
export function treesOf(input: FinderInput, suns: Suns): FoundObject[] {
  if (input.roofs.length === 0) return [];
  const found: FoundObject[] = [];
  for (const { surround: grid } of input.areas) {
    const ground = groundOf(grid);
    const mask = crownMask(grid, ground, input);
    for (const part of partsOf(mask, grid.cols, grid.rows)) {
      found.push(...crownsOf(grid, ground, part, input.roofs, suns));
    }
  }
  return found;
}

/** One crown from its cells: its box, its top and foot; `null` when it is small or shades no roof. */
function crownOf(
  grid: HeightGrid,
  ground: Float32Array,
  cells: readonly Cell[],
  roofs: readonly FinderRoof[],
  suns: Suns,
): FoundObject | null {
  const areaM2 = cells.length * grid.stepM * grid.stepM;
  if (areaM2 < CROWN_MIN_M2 || flatTop(grid, cells)) return null;
  const box = boxOf(
    cells.map((cell) => at(grid, cell)),
    grid.stepM / 2,
  );
  const top = Math.max(...cells.map((cell) => heightOf(grid, cell.c, cell.r)));
  const foot = Math.min(...cells.map((cell) => ground[cell.r * grid.cols + cell.c] ?? top));
  const middle = { east: (box.west + box.east) / 2, north: (box.south + box.north) / 2 };
  const width = box.east - box.west;
  const depth = box.north - box.south;
  if (Math.min(width, depth) < CROWN_MIN_SIDE_M) return null;
  const height = top - foot;
  if (!canShade(middle, Math.max(width, depth) / 2, top, roofs, suns)) return null;
  // A tall crown narrow for its height is a palm; a low one a bush.
  const palm = Math.max(width, depth) < height * 0.45;
  const kind: ObjectKind = height < 3 ? 'bush' : palm ? 'palm' : 'tree';
  return {
    key: foundKeyOf(kind, middle),
    kind,
    at: middle,
    width,
    depth,
    height,
    footM: foot,
    outline: null,
    roof: null,
    sure: areaM2 >= 9 && height >= 3.5,
  };
}

/** A part with a roof's top: most of its cells flat, and its whole top within `FLAT_SPREAD_M`. */
function flatTop(grid: HeightGrid, cells: readonly Cell[]): boolean {
  if (flatShare(grid, cells) <= FLAT_MOST) return false;
  const heights = cells.map(({ c, r }) => heightOf(grid, c, r)).filter(Number.isFinite);
  heights.sort((a, b) => a - b);
  const tenth = (share: number) => heights[Math.floor((heights.length - 1) * share)] ?? 0;
  return tenth(0.9) - tenth(0.1) < FLAT_SPREAD_M;
}

/** The share of a part's cells whose round differs by less than `FLAT_RANGE_M`: a roof's top. */
function flatShare(grid: HeightGrid, cells: readonly Cell[]): number {
  let flat = 0;
  for (const { c, r } of cells) {
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const h = heightOf(
          grid,
          Math.min(grid.cols - 1, Math.max(0, c + dc)),
          Math.min(grid.rows - 1, Math.max(0, r + dr)),
        );
        if (!Number.isFinite(h)) continue;
        low = Math.min(low, h);
        high = Math.max(high, h);
      }
    }
    if (high - low < FLAT_RANGE_M) flat += 1;
  }
  return cells.length === 0 ? 0 : flat / cells.length;
}

/** A part's own tops, highest first: each the highest near it, none nearer another than `PEAKS_APART_M`. */
function peaksOf(grid: HeightGrid, part: readonly Cell[]): Cell[] {
  const inPart = new Set(part.map(({ c, r }) => r * grid.cols + c));
  const tops = part.filter(({ c, r }) => {
    const h = heightOf(grid, c, r);
    for (let dr = -PEAK_REACH_CELLS; dr <= PEAK_REACH_CELLS; dr += 1) {
      for (let dc = -PEAK_REACH_CELLS; dc <= PEAK_REACH_CELLS; dc += 1) {
        const k = (r + dr) * grid.cols + (c + dc);
        if (inPart.has(k) && heightOf(grid, c + dc, r + dr) > h) return false;
      }
    }
    return true;
  });
  tops.sort((a, b) => heightOf(grid, b.c, b.r) - heightOf(grid, a.c, a.r));
  const kept: Cell[] = [];
  const apart = PEAKS_APART_M / grid.stepM;
  for (const top of tops) {
    if (kept.every((k) => Math.hypot(k.c - top.c, k.r - top.r) >= apart)) kept.push(top);
  }
  return kept;
}

/** One part's crowns: each cell goes to the nearest of the part's own tops, so one tree is one crown. */
function crownsOf(
  grid: HeightGrid,
  ground: Float32Array,
  part: readonly Cell[],
  roofs: readonly FinderRoof[],
  suns: Suns,
): FoundObject[] {
  const peaks = peaksOf(grid, part);
  if (peaks.length <= 1) {
    const one = crownOf(grid, ground, part, roofs, suns);
    return one === null ? [] : [one];
  }
  const crowns = peaks.map((): Cell[] => []);
  for (const cell of part) {
    let best = 0;
    peaks.forEach((peak, i) => {
      const far = Math.hypot(peak.c - cell.c, peak.r - cell.r);
      const was = peaks[best] as Cell;
      if (far < Math.hypot(was.c - cell.c, was.r - cell.r)) best = i;
    });
    crowns[best]?.push(cell);
  }
  return crowns.flatMap((cells) => crownOf(grid, ground, cells, roofs, suns) ?? []);
}
