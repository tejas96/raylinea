import { type ModelPoint, panelKey } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';

/** Where one panel lies: the middle of its glass, and the way square out of it. */
export interface PanelSpot {
  readonly at: ModelPoint;
  readonly out: ModelPoint;
}

const UP: ModelPoint = { east: 0, north: 0, up: 1 };

/** Each panel of the rows by its key (`panelKey`). */
export function panelSpotsOf(rows: readonly PanelRowShown[]): ReadonlyMap<string, PanelSpot> {
  const spots = new Map<string, PanelSpot>();
  for (const { id: row, model } of rows) {
    for (const { cell, side, at } of model.panels) {
      spots.set(panelKey({ row, cell }), { at, out: model.sides[side]?.normal ?? UP });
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
