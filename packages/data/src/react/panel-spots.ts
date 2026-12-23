import { type ModelPoint, panelKey } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';

/** Where one panel lies: the middle of its glass, the way square out of it, and the way along its row. */
export interface PanelSpot {
  readonly at: ModelPoint;
  readonly out: ModelPoint;
  readonly along: ModelPoint;
  /** From one place of its row to the next. */
  readonly pitchM: number;
}

const UP: ModelPoint = { east: 0, north: 0, up: 1 };
const EAST: ModelPoint = { east: 1, north: 0, up: 0 };

/** Each panel of the rows by its key (`panelKey`). */
export function panelSpotsOf(rows: readonly PanelRowShown[]): ReadonlyMap<string, PanelSpot> {
  const spots = new Map<string, PanelSpot>();
  for (const { id: row, model, size, gapM } of rows) {
    const pitchM = size.alongM + gapM;
    for (const { cell, side, at } of model.panels) {
      const { normal: out = UP, along = EAST } = model.sides[side] ?? {};
      spots.set(panelKey({ row, cell }), { at, out, along, pitchM });
    }
  }
  return spots;
}

/** The point so far square out of a panel's glass. */
export const overPanel = ({ at, out }: PanelSpot, metres: number): ModelPoint => ({
  east: at.east + out.east * metres,
  north: at.north + out.north * metres,
  up: at.up + out.up * metres,
});
