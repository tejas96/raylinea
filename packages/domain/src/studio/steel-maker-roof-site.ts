import type { EdgeStripRule } from '../format/steel-facts';
import type { SceneFace } from './roof-scene';
import { type RoofZones, ridgesOf, roofZonesOf, zonesAlong } from './roof-zones';
import type { SteelBarsAt, SteelFloor } from './steel';
import {
  cross3,
  dot3,
  minus3,
  placeOn,
  type SteelTable,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import { inRing, type P2, type SteelRoofSite, type SteelRowAsk } from './steel-maker-input';

/**
 * One side of a sloped roof as its rails meet it: what a
 * person said of that side — its rafters, ribs or seams, laps and purlins — in the side's own measure,
 * from the first corner of its eave along the eave and up the slope, and the edge strip over it. A
 * rafter, a rib and a lap stand along the eave and run up the slope; a purlin runs along the eave.
 */

/** A side's own measure: the first corner of its eave, the way along the eave and the way up the slope. */
export interface RoofSide {
  readonly floor: SteelFloor | undefined;
  readonly origin: V3;
  readonly along: V3;
  readonly up: V3;
  /** The strip where the wind pulls hardest, over this side; `null` where the code names none. */
  readonly zones: RoofZones | null;
}

/** Lines of a side, by its measure: every `every` from `from`, or the places a person pulled. */
export interface SideGrid {
  readonly every: number;
  readonly from: number;
  readonly at?: readonly number[];
}

/** Two ways closer to square than this cross; nearer to parallel, a grid never meets the rail. */
const CROSS_LEAST = 0.2;

const plan = (p: V3): P2 => [p[0], p[1]];

/** A side's floor: the one a person set for it (its point inside it), else the roof's own. */
function floorOf(roof: SteelRoofSite, ring: readonly P2[] | null): SteelFloor | undefined {
  const own =
    ring === null
      ? undefined
      : roof.floors.find(
          (floor) => floor.side !== undefined && inRing(ring, floor.side.east, floor.side.north),
        );
  return own ?? roof.floors.find((floor) => floor.side === undefined);
}

/** The edge of a side that its eave is: the lowest of its edges marked so, else its lowest edge. */
function eaveOf(corners: readonly V3[], edges: readonly string[]): number {
  let best = 0;
  let low = Number.POSITIVE_INFINITY;
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length] as V3;
    const mid = (a[2] + b[2]) / 2 - (edges[i] === 'eave' ? 1_000 : 0);
    if (mid < low) [best, low] = [i, mid];
  });
  return best;
}

/** A side's own measure alone: the first corner of its eave, the way along the eave and up the slope. */
export type SideMeasure = Pick<RoofSide, 'origin' | 'along' | 'up'>;

/**
 * A side's measure from its face; a sheet or tile roof read as flat (no face) has its outline's first
 * edge for an eave. The maker measures rails by it, and a tap on the roof is read by it too.
 */
export function sideMeasureOf(
  face: Pick<SceneFace, 'corners' | 'edges'> | null,
  ring: readonly P2[],
): SideMeasure {
  const corners: V3[] = face?.corners.map((c): V3 => [c.east, c.north, c.up]) ?? [];
  if (face === null || corners.length < 3) {
    const [a, b] = [ring[0] ?? [0, 0], ring[1] ?? [1, 0]];
    const along = unit3([b[0] - a[0], b[1] - a[1], 0]);
    return { origin: [a[0], a[1], 0], along, up: [-along[1], along[0], 0] };
  }
  const i = eaveOf(corners, face.edges);
  const origin = corners[i] as V3;
  const along = unit3(minus3(corners[(i + 1) % corners.length] as V3, origin));
  // Up the slope, in the side's plane: square to the eave, on the side's far side from it.
  const out = unit3(cross3(along, minus3(corners[(i + 2) % corners.length] as V3, origin)));
  const up = unit3(cross3(out[2] < 0 ? times3(out, -1) : out, along));
  return { origin, along, up };
}

/**
 * The side a table lies on, in its own measure, with the market's edge strip (`rule`) over it; a
 * sheet or tile roof read as flat has its outline's first edge for an eave.
 */
export function roofSideOf(
  roof: SteelRoofSite,
  ask: SteelRowAsk,
  rule: EdgeStripRule | null | undefined,
): RoofSide {
  const face = ask.face;
  const zones = roofZonesOf(roof.ring, roof.wallM, face === null ? [] : ridgesOf([face]), rule);
  const flat = face === null || face.corners.length < 3;
  const ring = flat ? null : face.corners.map((c): P2 => [c.east, c.north]);
  return { floor: floorOf(roof, ring), ...sideMeasureOf(face, roof.ring), zones };
}

/** A floor's bars as a grid of the side's measure; `null` where a person has not said. */
export const gridOf = (bars: SteelBarsAt | undefined): SideGrid | null =>
  bars === undefined
    ? null
    : { every: bars.every.metres, from: bars.from, ...(bars.at ? { at: bars.at } : {}) };

/**
 * The side's ribs or seams, from one a person tapped (`ribAt`), else from a tapped lap, which is a rib
 * too; `null` until both their spacing and one of them are known: nothing snaps to a guessed rib.
 */
export function ribsOf(side: RoofSide): SideGrid | null {
  const every = side.floor?.ribM?.metres;
  const tapped = side.floor?.ribAt ?? side.floor?.lapAt;
  if (every === undefined || every <= 0 || tapped === undefined) return null;
  return { every, from: alongOf(side, [tapped.east, tapped.north, side.origin[2]]) };
}

/** What a side's ribs wait on: their spacing, then one tapped; `null` once both are known. */
export function ribsAsked(side: RoofSide): 'ribs' | 'rib_at' | null {
  const every = side.floor?.ribM?.metres;
  if (every === undefined || every <= 0) return 'ribs';
  return side.floor?.ribAt === undefined && side.floor?.lapAt === undefined ? 'rib_at' : null;
}

/** The side's lap ribs, where a person tapped one; `null` where not. */
export function lapsOf(side: RoofSide): SideGrid | null {
  const lap = side.floor?.lapAt;
  const every = side.floor?.lapEveryM?.metres;
  if (lap === undefined || every === undefined || every <= 0) return null;
  return { every, from: alongOf(side, [lap.east, lap.north, side.origin[2]]) };
}

/** How far a point stands along the eave from its first corner, seen from above. */
export function alongOf(side: SideMeasure, p: V3): number {
  const flat = unit3([side.along[0], side.along[1], 0]);
  const d = minus3(p, side.origin);
  return (d[0] * flat[0] + d[1] * flat[1]) / Math.hypot(side.along[0], side.along[1]);
}

/** How far a point of the side stands up the slope from the eave line, as purlins are measured. */
export const upOf = (side: SideMeasure, p: V3): number => dot3(minus3(p, side.origin), side.up);

/** A grid's lines between two places of its measure, in order. */
export function gridBetween(grid: SideGrid, lo: number, hi: number): number[] {
  if (grid.at !== undefined) return grid.at.filter((g) => g >= lo && g <= hi).sort((p, q) => p - q);
  if (!(grid.every > 0)) return [];
  const out: number[] = [];
  for (let k = Math.ceil((lo - grid.from) / grid.every - 1e-9); ; k++) {
    const g = grid.from + k * grid.every;
    if (g > hi + 1e-9) return out;
    out.push(g);
  }
}

/**
 * Where a grid's lines cross a straight path of a table, as places along it: `way` is the table's
 * own way the path runs (`a` along the row, `u` up it) and `on` the side's way the grid is measured
 * by (`along` for rafters, ribs and laps, `up` for purlins). Empty where the path runs with the lines.
 */
export function gridOnPath(
  side: RoofSide,
  grid: SideGrid,
  path: { readonly start: V3; readonly way: V3 },
  on: V3,
  [p0, p1]: readonly [number, number],
): number[] {
  const k = dot3(path.way, on);
  if (Math.abs(k) < CROSS_LEAST) return [];
  const m0 = dot3(minus3(path.start, side.origin), on);
  const [lo, hi] = [m0 + k * p0, m0 + k * p1].sort((p, q) => p - q) as [number, number];
  return gridBetween(grid, lo, hi)
    .map((g) => (g - m0) / k)
    .sort((p, q) => p - q);
}

/** A path along the row at `s` up the table and `h` out of it, from its first panel edge. */
export const pathAlong = (table: SteelTable, s: number, h: number) => ({
  start: placeOn(table, 0, s, h),
  way: table.a,
});
/** A path up the table at `x` along it. */
export const pathUp = (table: SteelTable, x: number, h: number) => ({
  start: placeOn(table, x, 0, h),
  way: table.u,
});

/** The stretches of a path in the side's edge strip, as places along it. */
export function stripsOn(
  side: RoofSide,
  path: { readonly start: V3; readonly way: V3 },
  [p0, p1]: readonly [number, number],
): [number, number][] {
  return zonesAlong(side.zones, plan(path.start), [path.way[0], path.way[1]], p0, p1);
}

/** The supports of a rail: where they stand along it, its widest gap and longest end past the rule. */
export interface Supports {
  readonly at: readonly number[];
  readonly wide: number;
  readonly hang: number;
}

/** A rail's end hangs past its last support a fifth of the spacing, never more than a third. */
const HANG_SHARE = 0.2;
const HANG_MOST = 1 / 3;
/** Two supports this close are one. */
const ONE_M = 0.12;
/** A support stands this far in from the rail's end at least. */
const END_IN_M = 0.03;

/**
 * The fewest supports that keep each gap at the rail maker's spacing: `every` in the middle, `edge`
 * where the gap touches the edge strip. On a grid (rafters, seams) each stands on a line of it, the
 * farthest one in reach; off a grid they stand evenly in each stretch of the strip and out of it. A
 * rail's end hangs only past the last place it carries a load (`loads`, its own ends unless said): a
 * rail run on past its last cross rail or clamp by its allowance hangs nothing there.
 */
export function supportsOf(
  [x0, x1]: readonly [number, number],
  spacing: { readonly every: number; readonly edge: number | null },
  strips: readonly (readonly [number, number])[],
  grid: readonly number[] | null,
  loads: readonly [number, number] = [x0, x1],
): Supports {
  const edge = spacing.edge ?? spacing.every;
  // The strip changes nothing where its spacing is no closer than the middle's.
  const near = edge < spacing.every ? strips : [];
  const limit = (a: number, b: number) =>
    near.some(([p, q]) => p < b && q > a) ? edge : spacing.every;
  if (grid !== null) return onGrid([x0, x1], limit, grid, loads);
  const w = x1 - x0;
  const h0 = Math.min(limit(x0, x0 + 1e-3) * HANG_SHARE, w / 2);
  const h1 = Math.min(limit(x1 - 1e-3, x1) * HANG_SHARE, w / 2);
  const [lo, hi] = [x0 + h0, x1 - h1];
  const cuts = near.flat().filter((x) => x > lo && x < hi);
  const marks = [lo, ...cuts, hi];
  const at: number[] = [];
  for (let i = 0; i + 1 < marks.length; i++) {
    const [a, b] = [marks[i] as number, marks[i + 1] as number];
    const n = Math.max(1, Math.ceil((b - a) / limit(a, b) - 1e-9));
    for (let k = 0; k < n; k++) at.push(a + ((b - a) * k) / n);
  }
  at.push(hi);
  const kept = at.filter((x, i) => i === 0 || x - (at[i - 1] as number) >= ONE_M);
  return { at: kept, wide: 0, hang: 0 };
}

/**
 * Supports on a grid's lines: from the last at or before the first load (else the first in reach of the
 * rail's start), the farthest in reach each time, until the last load stands within the end's most of
 * one; the hang measured to the loads.
 */
function onGrid(
  [x0, x1]: readonly [number, number],
  limit: (a: number, b: number) => number,
  grid: readonly number[],
  [l0, l1]: readonly [number, number],
): Supports {
  const lines = grid.filter((g) => g >= x0 + END_IN_M && g <= x1 - END_IN_M);
  const first = lines.filter((g) => g <= l0 + 1e-9).at(-1) ?? lines[0];
  if (first === undefined) return { at: [], wide: x1 - x0, hang: 0 };
  const at = [first];
  let wide = 0;
  let p = first;
  while (l1 - p > limit(p, x1) * HANG_MOST + 1e-9) {
    const reach = lines.filter((g) => g > p + 1e-9 && g - p <= limit(p, g) + 1e-9).at(-1);
    const next = reach ?? lines.find((g) => g > p + 1e-9);
    if (next === undefined) break;
    if (reach === undefined) wide = Math.max(wide, next - p);
    at.push(next);
    p = next;
  }
  const ends = [first - l0, l1 - p];
  const hang = Math.max(...ends.map((end) => (end > limit(x0, x1) * HANG_MOST + 1e-9 ? end : 0)));
  return { at, wide, hang };
}

/** A point a table's place stands over, on the roof under it: the low edge is that far off the roof. */
export const onRoof = (table: SteelTable, lowM: number, x: number, s: number): V3 =>
  placeOn(table, x, s, -lowM);
