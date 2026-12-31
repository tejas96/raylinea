import { endRoomOf } from './frame-ends';
import type { SteelSize } from './steel';
import { type SteelTable, sizeH } from './steel-maker';

/** Where the two sides of a tent meet at its top: their rafters over one line of legs, or their short rails. */

/** A tent's rafters stop this short of its top. */
const RIDGE_GAP_M = 0.02;

/** What the top of a side reads: its table's ways, and the sections under its panels. */
export interface Ridge {
  readonly table: SteelTable;
  readonly sizes: { readonly rafter: SteelSize; readonly purlin: SteelSize };
}

/**
 * Where a tent's two sides meet, along a side's own tilt: `meetS`, where the middle lines of its rafters do, right
 * under the panels' ridge, and `sR1`, where a side's rafter ends, so that the lower corners of two sawn ends keep
 * the gap. Rafters lie under the panels, so both stand lower than the ridge.
 */
export function ridgeOf(gapM: number, ridge: number, { table, sizes }: Ridge) {
  const level = Math.hypot(table.u[0], table.u[1]);
  const rise = table.u[2] / level;
  // The gap between the two sides is level; a side's own places run up its tilt.
  const top = ridge + (gapM / 2) * (1 / level - 1);
  const under = -rafterDownOf(sizes);
  const deep = sizeH(sizes.rafter) / 2;
  return { meetS: top - under * rise, sR1: top - (under + deep) * rise - RIDGE_GAP_M };
}

/**
 * The room past the high edge of a tent's side, up its tilt: the other side's short rails end there too, and
 * both hang under the panels, so their lower corners come nearer than the panels do.
 */
export function ridgeRoomOf(ridgeGapM: number, { table, sizes }: Ridge): number {
  const level = Math.hypot(table.u[0], table.u[1]);
  return endRoomOf(ridgeGapM - 2 * sizeH(sizes.purlin) * table.u[2]) / level;
}

/** The rafter's middle over the panels' back: under it, by the purlin and half of itself. */
export const rafterDownOf = ({ purlin, rafter }: Ridge['sizes']): number =>
  -sizeH(purlin) - sizeH(rafter) / 2;
