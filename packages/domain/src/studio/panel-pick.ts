import type { GroundPoint } from './ground';
import { givenAt, type PickedPanel } from './panel-layout';
import { cellPlace, columnOf, filledCells, panelMiddle, type RowLay } from './panel-rows';
import { type RowSun, sunWithRows } from './panel-sun';
import type { PanelRow } from './panels';

/**
 * Which panels come first: whole tables, the sunniest, close together, on as few roofs
 * as it takes. The order is worked out once for a layout, so one more panel is the next in it; the
 * others stay, but for the one a frame lends so that no panel stands alone (`firstPanels`).
 */

export interface OrderRow {
  readonly row: Omit<PanelRow, 'id'>;
  readonly lay: RowLay;
  readonly sun: RowSun;
}

/** What one more table costs, what a metre away from the others costs, and a roof of its own. */
const TABLE_COSTS = 0.25;
const AWAY_COSTS_PER_M = 0.07;
const ROOF_COSTS = 0.5;
/** Where the sun is as good, the first table stands on the roof with the most room: the others follow it. */
const ROOM_WORTH = 0.04;
/** A little for a place away from the roof's middle: a family keeps the open floor of its terrace. */
const SIDE_WORTH = 0.02;
/** A block of panels on a roof grows this many times as wide as it is deep. */
const WIDE_FOR_DEEP = 1.5;

/** What each panel of a row makes of a panel in full sun on the best plane. */
export function worthsOf({ lay, sun }: Pick<OrderRow, 'lay' | 'sun'>): ReadonlyMap<number, number> {
  return new Map(
    sun.panels.map((panel) => {
      const plane = sun.planeShares[cellPlace(lay, panel.cell).side] ?? 1;
      return [panel.cell, plane * sunWithRows(panel)];
    }),
  );
}

interface Table {
  readonly at: number;
  readonly on: string;
  readonly middle: GroundPoint;
  readonly count: number;
  readonly mean: number;
  /** Its roof's share of every panel of the layout, 0 to 1. */
  readonly roofShare: number;
  /** How far it stands from the middle of its roof's tables, the farthest one at 1. */
  readonly out: number;
}

/** What a table adds for each of its panels, beside those picked before it: their middle and their roofs. */
function scoreOf(table: Table, near: GroundPoint | null, roofs: ReadonlySet<string>): number {
  if (near === null) {
    return (
      table.mean - TABLE_COSTS / table.count + ROOM_WORTH * table.roofShare + SIDE_WORTH * table.out
    );
  }
  const away = Math.hypot(table.middle.east - near.east, table.middle.north - near.north);
  const costs = TABLE_COSTS + AWAY_COSTS_PER_M * away + (roofs.has(table.on) ? 0 : ROOF_COSTS);
  return table.mean - costs / table.count;
}

/**
 * The places of one table in the order they are filled: from the end nearer to the others, growing as
 * a block; both sides of a tent together.
 */
function cellsInOrder({ row, lay }: OrderRow, near: GroundPoint | null): readonly number[] {
  const cells = filledCells(row);
  const perSide = lay.across * lay.tiers;
  const spotOf = (cell: number) => {
    const { side, tier } = cellPlace(lay, cell);
    return { side, tier, place: columnOf(row, lay, cell) };
  };
  const ends = [0, lay.across - 1].map((cell) => panelMiddle(row, lay, cell));
  const far = (at: GroundPoint | undefined) =>
    near === null || at === undefined ? 0 : Math.hypot(at.east - near.east, at.north - near.north);
  const fromLast = far(ends[1]) < far(ends[0]) - 1e-6;
  const shell = (cell: number) => {
    const spot = spotOf(cell);
    const along = (fromLast ? lay.across - spot.place : spot.place + 1) * lay.size.alongM;
    return Math.max(along / WIDE_FOR_DEEP, (spot.tier + 1) * lay.size.upM);
  };
  const keyed = cells.map((cell) => {
    const spot = spotOf(cell);
    const along = fromLast ? lay.across - 1 - spot.place : spot.place;
    return { cell, shell: shell(cell), along, tier: spot.tier, side: spot.side };
  });
  keyed.sort(
    (a, b) => a.shell - b.shell || a.along - b.along || a.tier - b.tier || a.side - b.side,
  );
  return perSide === 0 ? [] : keyed.map((each) => each.cell);
}

/** How far out a place of a roof lies, between the middle of its tables and the farthest of them. */
function outOn(rows: readonly OrderRow[], on: string): (at: GroundPoint) => number {
  const at = rows.flatMap(({ row }) => (row.on === on ? [row.at] : []));
  const mean = (of: (point: GroundPoint) => number) =>
    at.reduce((sum, point) => sum + of(point), 0) / at.length;
  const [east, north] = [mean((point) => point.east), mean((point) => point.north)];
  const far = (point: GroundPoint) => Math.hypot(point.east - east, point.north - north);
  const most = at.reduce((max, point) => Math.max(max, far(point)), 0);
  return (point) => (most === 0 ? 0 : far(point) / most);
}

/** Every panel of a layout, the first to be placed first. */
export function panelsInOrder(rows: readonly OrderRow[]): readonly PickedPanel[] {
  const onRoof = new Map<string, number>();
  for (const { row } of rows) {
    onRoof.set(row.on, (onRoof.get(row.on) ?? 0) + filledCells(row).length);
  }
  const all = [...onRoof.values()].reduce((sum, count) => sum + count, 0);
  const outs = new Map([...onRoof.keys()].map((on) => [on, outOn(rows, on)] as const));
  const tables = rows.flatMap((each, at): Table[] => {
    const worths = [...worthsOf(each).values()];
    if (worths.length === 0) return [];
    const mean = worths.reduce((sum, worth) => sum + worth, 0) / worths.length;
    const { on, at: middle } = each.row;
    const roofShare = (onRoof.get(on) ?? 0) / Math.max(1, all);
    const out = outs.get(on)?.(middle) ?? 0;
    return [{ at, on, middle, count: worths.length, mean, roofShare, out }];
  });
  const left = new Set(tables);
  const roofs = new Set<string>();
  let [picked, east, north] = [0, 0, 0];
  const order: PickedPanel[] = [];
  while (left.size > 0) {
    const near = picked === 0 ? null : { east: east / picked, north: north / picked };
    let best: Table | null = null;
    let score = Number.NEGATIVE_INFINITY;
    for (const table of left) {
      const its = scoreOf(table, near, roofs);
      if (its <= score + 1e-9) continue;
      score = its;
      best = table;
    }
    if (best === null) break;
    const { at, middle, on } = best;
    for (const cell of cellsInOrder(rows[at] as OrderRow, near)) order.push({ row: at, cell });
    picked += 1;
    east += middle.east;
    north += middle.north;
    roofs.add(on);
    left.delete(best);
  }
  return order;
}

/**
 * What the first 0, 1, 2… panels of an order make together, each counted as a share of a panel in full
 * sun on the best plane. A row takes its shade from the panels behind it only once it stands.
 */
export function worthAfterOf(rows: readonly OrderRow[], order: readonly PickedPanel[]): number[] {
  const suns = rows.map(
    (each) => new Map(each.sun.panels.map((panel) => [panel.cell, panel] as const)),
  );
  const planeOf = (at: number, cell: number) => {
    const each = rows[at] as OrderRow;
    return each.sun.planeShares[cellPlace(each.lay, cell).side] ?? 1;
  };
  // What each row, once it stands, takes from the panels already there.
  const owed = new Map<number, number>();
  const stands = new Set<number>();
  const after = [0];
  let sum = 0;
  for (const { row, cell } of order) {
    if (!stands.has(row)) {
      stands.add(row);
      sum -= owed.get(row) ?? 0;
    }
    const sun = suns[row]?.get(cell);
    const plane = planeOf(row, cell);
    sum += plane * (sun?.alone ?? 1);
    for (const [by, loss] of sun?.lossBy ?? []) {
      if (stands.has(by)) sum -= plane * loss;
      else owed.set(by, (owed.get(by) ?? 0) + plane * loss);
    }
    after.push(sum);
  }
  const adds = (at: number) => (after[at + 1] ?? 0) - (after[at] ?? 0);
  return after.map((worth, count) => {
    const given = givenAt(order, count, (at) => rows[at]?.row);
    return given === null ? worth : worth + adds(count) - adds(given);
  });
}
