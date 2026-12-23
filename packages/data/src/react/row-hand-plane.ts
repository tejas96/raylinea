import type { GroundPoint } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import type { HeldRow } from './row-hand-held';

const UP: HeldRow['normal'] = [0, 0, 1];
const DEGREES = 180 / Math.PI;

const bearing = (from: GroundPoint, to: GroundPoint): number =>
  Math.atan2(to.east - from.east, to.north - from.north) * DEGREES;

/** The plane a press on a row is read on: through one of its panels, level or along its side. */
export function planeOf(
  { model }: PanelRowShown,
  sloped: boolean,
): Pick<HeldRow, 'from' | 'normal'> | null {
  const [panel] = model.panels;
  if (panel === undefined) return null;
  const side = model.sides[panel.side];
  const along = sloped && side !== undefined ? side.normal : null;
  return { from: panel.at, normal: along === null ? UP : [along.east, along.north, along.up] };
}

/** How far a hand turned a row round its middle, from one place to another, in degrees. */
export function turnedBy(shown: PanelRowShown, from: GroundPoint, to: GroundPoint): number {
  if (shown.model.panels.length === 0) return 0;
  const middle = middleOf(shown);
  return bearing(middle, to) - bearing(middle, from);
}

/** The middle of a row's panels as they are drawn. */
function middleOf({ model }: PanelRowShown): GroundPoint {
  const count = model.panels.length;
  const sum = model.panels.reduce(
    (all, { at }) => ({ east: all.east + at.east, north: all.north + at.north }),
    { east: 0, north: 0 },
  );
  return { east: sum.east / count, north: sum.north / count };
}
