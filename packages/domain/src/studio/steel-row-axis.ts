import type { GroundPoint } from './ground';
import { rowMovedTo } from './panel-row-edit';
import type { RowLay } from './panel-rows';
import type { PanelRow } from './panels';

/** A row in its own measure, metres along it from its first panel edge: how it runs, and where it is cut. */

/**
 * A row's way seen from above: a metre along it, shorter than a metre where it runs up a slope; one long
 * along it and across it; and its first panel edge.
 */
export function rowAxisOf(row: Pick<PanelRow, 'at'>, lay: RowLay) {
  const { east, north } = lay.sides[0]?.along ?? { east: 1, north: 0 };
  const flat = Math.hypot(east, north) || 1;
  const u = { east: east / flat, north: north / flat };
  const half = lay.wideM / 2;
  return {
    step: { east, north },
    flat,
    u,
    v: { east: -u.north, north: u.east },
    first: { east: row.at.east - east * half, north: row.at.north - north * half },
  };
}

/** A row moved `alongM` metres along itself. */
export function rowAlong(row: PanelRow, step: GroundPoint, alongM: number): PanelRow {
  const { east, north } = row.at;
  return rowMovedTo(row, { east: east + step.east * alongM, north: north + step.north * alongM });
}

/** From one panel to the next along a row, its gap in. */
export const rowPitchOf = (lay: RowLay): number => lay.size.alongM + lay.gapM;

/** The panels before a cut in the gap between two panels nearest `atM`: never none, never all. */
export const panelsBefore = (row: Pick<PanelRow, 'across'>, lay: RowLay, atM: number): number =>
  Math.min(row.across - 1, Math.max(1, Math.round((atM + lay.gapM / 2) / rowPitchOf(lay))));
