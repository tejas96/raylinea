import { type GroundPoint, ringBox } from './ground';
import type { PanelRoom } from './panel-room';
import { upOn } from './roof-cuts';
import { pointInside } from './roof-shape';
import type { Eye } from './site-skyline';
import type { SunBlockers } from './site-sun-blockers';
import { type SunSample, sunSharesOf } from './site-sunlight';

/**
 * The sun a roof keeps, place by place, before any panel stands on it: the share of
 * the year's sun at the height a panel will stand, on the studio's one shade model. Read every
 * metre where a wall or a thing is near, or where two spots differ, and every fourth metre where
 * nothing is: a wide roof's middle is all one sun.
 */
export interface PanelSunMap {
  /** The share at a place, 0 to 1. */
  readonly at: (at: GroundPoint) => number;
  /** The smallest share on the map: at full sun nothing need be looked up. */
  readonly least: number;
}

const CELL_M = 1;
/** Cells between two wide spots. */
const WIDE = 4;
/** Two wide spots this much apart are read again between. */
const DIFFER = 0.05;
/** A wide spot under this share is shaded by something near: it is read again round it. */
const FULL = 0.985;

/** The samples of a room's sun map, on a grid of one metre. */
interface Grid {
  readonly west: number;
  readonly south: number;
  readonly cols: number;
  readonly rows: number;
  readonly shares: Float32Array;
}

/** Which cells of the fine grid lie on the roof, within a cell of the ground panels may use. */
function cellsOn(grid: Grid, ring: readonly GroundPoint[]): Uint8Array {
  const on = new Uint8Array(grid.cols * grid.rows);
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const at = { east: grid.west + c * CELL_M, north: grid.south + r * CELL_M };
      if (pointInside(at, ring)) on[r * grid.cols + c] = 1;
    }
  }
  return on;
}

/** Every fourth spot each way, and the last of each line. */
const wideSteps = (count: number) => {
  const steps: number[] = [];
  for (let i = 0; i < count; i += WIDE) steps.push(i);
  if (steps.at(-1) !== count - 1) steps.push(count - 1);
  return steps;
};

/** The spots between two wide ones that must be read: their corners differ, or are not all in sun. */
function closeSpots(grid: Grid, on: Uint8Array): number[] {
  const { cols, rows, shares } = grid;
  const wide = { cols: wideSteps(cols), rows: wideSteps(rows) };
  const close = new Set<number>();
  for (let r = 0; r + 1 < wide.rows.length; r++) {
    for (let c = 0; c + 1 < wide.cols.length; c++) {
      const [r0, r1] = [wide.rows[r] as number, wide.rows[r + 1] as number];
      const [c0, c1] = [wide.cols[c] as number, wide.cols[c + 1] as number];
      const corners = [r0 * cols + c0, r0 * cols + c1, r1 * cols + c0, r1 * cols + c1];
      const read = corners.map((i) => shares[i] as number);
      const known = read.filter((share) => !Number.isNaN(share));
      const even =
        known.length === corners.length &&
        Math.max(...known) - Math.min(...known) <= DIFFER &&
        Math.min(...known) >= FULL;
      if (even) continue;
      for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) close.add(y * cols + x);
    }
  }
  return [...close].filter((i) => on[i] === 1 && Number.isNaN(shares[i] as number));
}

/** The share at a place between four spots; a spot off the roof does not count. */
function readAt(grid: Grid, at: GroundPoint): number {
  const x = (at.east - grid.west) / CELL_M;
  const y = (at.north - grid.south) / CELL_M;
  const c = Math.floor(x);
  const r = Math.floor(y);
  let sum = 0;
  let weight = 0;
  for (const [dc, dr] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const [col, row] = [c + dc, r + dr];
    if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) continue;
    const share = grid.shares[row * grid.cols + col] as number;
    if (Number.isNaN(share)) continue;
    const w = (1 - Math.abs(x - col)) * (1 - Math.abs(y - row));
    sum += share * w;
    weight += w;
  }
  return weight === 0 ? 1 : sum / weight;
}

/** The wide cells nothing near shades, filled from their four corners. */
function filledIn(grid: Grid, on: Uint8Array): void {
  const { cols, rows, shares } = grid;
  const wide = { cols: wideSteps(cols), rows: wideSteps(rows) };
  const below = (steps: readonly number[], i: number) => {
    const at = Math.min(Math.floor(i / WIDE), steps.length - 2);
    return [steps[Math.max(at, 0)] as number, steps[Math.max(at, 0) + 1] ?? (steps[0] as number)];
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (on[i] !== 1 || !Number.isNaN(shares[i] as number)) continue;
      const [r0, r1] = below(wide.rows, r) as [number, number];
      const [c0, c1] = below(wide.cols, c) as [number, number];
      const corners = [r0 * cols + c0, r0 * cols + c1, r1 * cols + c0, r1 * cols + c1]
        .map((k) => shares[k] as number)
        .filter((share) => !Number.isNaN(share));
      if (corners.length > 0) {
        shares[i] = corners.reduce((sum, share) => sum + share, 0) / corners.length;
      }
    }
  }
}

/**
 * The sun map of a room at `upM` over its surface: nothing on the roof but its walls and its things
 * casts on it, and all that stands round the site does.
 */
export function panelSunMapOf(
  blockers: SunBlockers | null,
  room: PanelRoom,
  /** The step from the room's place on the picture to its place in the shade model, and its lift. */
  step: { readonly by: GroundPoint; readonly liftM: number },
  upM: number,
  samples: readonly SunSample[],
): PanelSunMap {
  const outer = room.usable.reduce<readonly GroundPoint[]>(
    (most, ring) => (ring.length > 0 && spanOf(ring) > spanOf(most) ? ring : most),
    [],
  );
  if (blockers === null || outer.length === 0) return { at: () => 1, least: 1 };
  const box = ringBox(room.usable.flat(), CELL_M);
  const cols = Math.ceil((box.east - box.west) / CELL_M) + 1;
  const rows = Math.ceil((box.north - box.south) / CELL_M) + 1;
  const shares = new Float32Array(cols * rows).fill(Number.NaN);
  const grid = { west: box.west, south: box.south, cols, rows, shares };
  const on = onAny(grid, room.usable);
  const read = (spots: readonly number[]) => {
    const eyes = spots.map((i): Eye => {
      const at = {
        east: grid.west + (i % cols) * CELL_M,
        north: grid.south + Math.floor(i / cols) * CELL_M,
      };
      return {
        east: at.east + step.by.east,
        north: at.north + step.by.north,
        height: upOn(room.deck, at) + step.liftM + upM,
      };
    });
    sunSharesOf(blockers, eyes, samples).forEach((share, i) => {
      shares[spots[i] as number] = share;
    });
  };
  const wide: number[] = [];
  for (const r of wideSteps(rows)) {
    for (const c of wideSteps(cols)) if (on[r * cols + c] === 1) wide.push(r * cols + c);
  }
  read(wide);
  read(closeSpots(grid, on));
  filledIn(grid, on);
  let least = 1;
  for (const share of shares) if (share < least) least = share;
  return { at: (at) => readAt(grid, at), least };
}

const spanOf = (ring: readonly GroundPoint[]) => {
  if (ring.length === 0) return 0;
  const box = ringBox(ring);
  return (box.east - box.west) * (box.north - box.south);
};

/** The cells within reach of any of the rings, so a panel at the edge has a spot on each side. */
function onAny(grid: Grid, rings: readonly (readonly GroundPoint[])[]): Uint8Array {
  const on = new Uint8Array(grid.cols * grid.rows);
  for (const ring of rings) {
    cellsOn(grid, ring).forEach((inside, i) => {
      if (inside === 1) on[i] = 1;
    });
  }
  const near = (row: number, col: number) =>
    [-1, 0, 1].some((dr) =>
      [-1, 0, 1].some((dc) => {
        const [r, c] = [row + dr, col + dc];
        if (r < 0 || c < 0 || r >= grid.rows || c >= grid.cols) return false;
        return on[r * grid.cols + c] === 1;
      }),
    );
  return on.map((_, i) => (near(Math.floor(i / grid.cols), i % grid.cols) ? 1 : 0));
}
