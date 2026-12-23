import type { GroundBox, GroundPoint } from './ground';
import { farFromLine, insideRings, type Quad } from './panel-quads';

/**
 * The floor of one flat roof in small squares: where the middle of a person may stand,
 * which panels are in the way, and how far a person gets from where they come up.
 */

/** A square's side, in metres: fine enough for a person 45 cm wide, and coarser on a wide roof. */
const STEP_M = 0.1;
const STEP_WIDE_M = 0.15;
/** A floor wider than this, in square metres, is read in the coarser squares. */
const WIDE_M2 = 1_500;

export interface WayGrid {
  readonly stepM: number;
  readonly west: number;
  readonly south: number;
  readonly cols: number;
  readonly rows: number;
  /** Squares no person's middle may be on: off the roof, at an open edge, in a thing. */
  readonly shut: Uint8Array;
  /** The panels within a person's half width of a square: the first, the second, and any more. */
  readonly one: Int32Array;
  readonly two: Int32Array;
  readonly more: Map<number, number[]>;
}

const NONE = -1;
/** A square this near a line is on it, as a share of itself. */
const NEAR_SQUARE = 1e-6;

/** The ground a box covers, in square metres. */
export const areaOf = ({ west, east, south, north }: GroundBox): number =>
  (east - west) * (north - south);

/** Whether a floor is a wide one to walk. */
export const isWide = (box: GroundBox): boolean => areaOf(box) > WIDE_M2;

/** An empty floor over a box of ground; `part`: over that piece of it alone, on the same squares. */
export function wayGrid(box: GroundBox, part: GroundBox = box): WayGrid {
  const stepM = isWide(box) ? STEP_WIDE_M : STEP_M;
  const first = (from: number, start: number) =>
    Math.max(0, Math.floor((from - start) / stepM + NEAR_SQUARE));
  const last = (to: number, start: number, end: number) =>
    Math.ceil((Math.min(to, end) - start) / stepM);
  const [c0, r0] = [first(part.west, box.west), first(part.south, box.south)];
  const cols = last(part.east, box.west, box.east) - c0 + 1;
  const rows = last(part.north, box.south, box.north) - r0 + 1;
  return {
    stepM,
    west: box.west + c0 * stepM,
    south: box.south + r0 * stepM,
    cols,
    rows,
    shut: new Uint8Array(cols * rows),
    one: new Int32Array(cols * rows).fill(NONE),
    two: new Int32Array(cols * rows).fill(NONE),
    more: new Map(),
  };
}

export const squareAt = (grid: WayGrid, i: number): GroundPoint => ({
  east: grid.west + (i % grid.cols) * grid.stepM,
  north: grid.south + Math.floor(i / grid.cols) * grid.stepM,
});

/** Each square whose middle lies in a ring, or within `reachM` of it. */
export function eachNear(
  grid: WayGrid,
  ring: Quad,
  reachM: number,
  visit: (square: number) => void,
): void {
  const es = ring.map((p) => p.east);
  const ns = ring.map((p) => p.north);
  const at = (metres: number, from: number) => (metres - from) / grid.stepM;
  const c0 = Math.max(0, Math.ceil(at(Math.min(...es) - reachM, grid.west)));
  const c1 = Math.min(grid.cols - 1, Math.floor(at(Math.max(...es) + reachM, grid.west)));
  const r0 = Math.max(0, Math.ceil(at(Math.min(...ns) - reachM, grid.south)));
  const r1 = Math.min(grid.rows - 1, Math.floor(at(Math.max(...ns) + reachM, grid.south)));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const spot = squareAt(grid, r * grid.cols + c);
      const near =
        insideRings(spot, [ring]) ||
        ring.some(
          (p, i) => farFromLine(spot, p, ring[(i + 1) % ring.length] as GroundPoint) < reachM,
        );
      if (near) visit(r * grid.cols + c);
    }
  }
}

/** A panel stands within a person's reach of these squares: it is in the way there. */
export function panelOn(grid: WayGrid, panel: number, quad: Quad, halfM: number): void {
  eachNear(grid, quad, halfM, (i) => {
    if (grid.one[i] === NONE) grid.one[i] = panel;
    else if (grid.two[i] === NONE) grid.two[i] = panel;
    else {
      const held = grid.more.get(i);
      if (held === undefined) grid.more.set(i, [panel]);
      else held.push(panel);
    }
  });
}

/** The panels in a person's way on a square, of those still standing. */
export function panelsAt(grid: WayGrid, i: number, stands: (panel: number) => boolean): number[] {
  const found: number[] = [];
  const one = grid.one[i] as number;
  const two = grid.two[i] as number;
  if (one !== NONE && stands(one)) found.push(one);
  if (two !== NONE && stands(two)) found.push(two);
  for (const panel of grid.more.get(i) ?? []) if (stands(panel)) found.push(panel);
  return found;
}

/** Whether a person may stand on a square. */
export const openAt = (grid: WayGrid, i: number, stands: (panel: number) => boolean): boolean => {
  if (grid.shut[i] === 1) return false;
  const one = grid.one[i] as number;
  if (one === NONE) return true;
  if (stands(one)) return false;
  return panelsAt(grid, i, stands).length === 0;
};

/** The four squares beside one. */
export const besideOf = (grid: WayGrid, i: number): readonly number[] => {
  const c = i % grid.cols;
  const beside: number[] = [];
  if (c > 0) beside.push(i - 1);
  if (c < grid.cols - 1) beside.push(i + 1);
  if (i >= grid.cols) beside.push(i - grid.cols);
  if (i + grid.cols < grid.shut.length) beside.push(i + grid.cols);
  return beside;
};

/** Every square a person gets to from `starts`. */
export function walkedFrom(
  grid: WayGrid,
  starts: readonly number[],
  stands: (panel: number) => boolean,
): Uint8Array {
  const seen = new Uint8Array(grid.shut.length);
  const next = starts.filter((i) => openAt(grid, i, stands));
  for (const i of next) seen[i] = 1;
  for (let i = next.pop(); i !== undefined; i = next.pop()) {
    for (const beside of besideOf(grid, i)) {
      if (seen[beside] === 1 || !openAt(grid, beside, stands)) continue;
      seen[beside] = 1;
      next.push(beside);
    }
  }
  return seen;
}

/** The largest stretch of open floor: where people walk when nothing says how they come up. */
export function widestOf(grid: WayGrid, stands: (panel: number) => boolean): readonly number[] {
  const seen = new Uint8Array(grid.shut.length);
  let best: { readonly start: number; readonly size: number } | null = null;
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] === 1 || !openAt(grid, i, stands)) continue;
    const part = walkedFrom(grid, [i], stands);
    let size = 0;
    for (let k = 0; k < part.length; k++) {
      if (part[k] !== 1) continue;
      seen[k] = 1;
      size += 1;
    }
    if (best === null || size > best.size) best = { start: i, size };
  }
  return best === null ? [] : [best.start];
}

/** What it costs, in panels, to get to each square, worked out cheapest first. */
interface Reached {
  readonly cost: Int32Array;
  readonly before: Int32Array;
  /** The squares to go on from, by what they cost. */
  readonly steps: number[][];
}

/** Each square beside one, reached through it where that is cheaper than before. */
function stepOn(
  grid: WayGrid,
  at: Reached,
  i: number,
  stands: (panel: number) => boolean,
  stays: (panel: number) => boolean,
): void {
  const here = new Set(panelsAt(grid, i, stands));
  const spent = at.cost[i] as number;
  for (const beside of besideOf(grid, i)) {
    if (grid.shut[beside] === 1) continue;
    const there = panelsAt(grid, beside, stands);
    if (there.some(stays)) continue;
    const then = spent + there.filter((panel) => !here.has(panel)).length;
    const known = at.cost[beside] as number;
    if (known !== NONE && known <= then) continue;
    at.cost[beside] = then;
    at.before[beside] = i;
    while (at.steps.length <= then) at.steps.push([]);
    at.steps[then]?.push(beside);
  }
}

/**
 * The shortest way from where a person gets to a goal, counted in the panels that would have to go:
 * those panels, or `null` where no way leads there at all. No way leads through a panel that `stays`.
 */
export function panelsOnWay(
  grid: WayGrid,
  from: Uint8Array,
  goal: ReadonlySet<number>,
  stands: (panel: number) => boolean,
  stays: (panel: number) => boolean = () => false,
): readonly number[] | null {
  const start: number[] = [];
  const cost = new Int32Array(from.length).fill(NONE);
  from.forEach((walked, i) => {
    if (walked !== 1) return;
    cost[i] = 0;
    start.push(i);
  });
  const at: Reached = { cost, before: new Int32Array(from.length).fill(NONE), steps: [start] };
  for (let spent = 0; spent < at.steps.length; spent++) {
    const level = at.steps[spent] as number[];
    // A level grows while it is read: a square beside one may cost no more.
    for (let next = 0; next < level.length; next++) {
      const i = level[next] as number;
      if (cost[i] !== spent) continue;
      if (goal.has(i)) return takenOn(grid, at.before, i, stands);
      stepOn(grid, at, i, stands, stays);
    }
  }
  return null;
}

/** The panels in the way back from a square. */
function takenOn(
  grid: WayGrid,
  before: Int32Array,
  goal: number,
  stands: (panel: number) => boolean,
): readonly number[] {
  const out = new Set<number>();
  for (let i = goal; i !== NONE; i = before[i] as number) {
    for (const panel of panelsAt(grid, i, stands)) out.add(panel);
  }
  return [...out];
}
