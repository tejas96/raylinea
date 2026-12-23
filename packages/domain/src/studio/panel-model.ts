import { savedPoint } from './ground';
import type { PanelBeam, PanelLeg, RowModel } from './panel-row-model';
import { cellPlace, cellPoint, filledCells, panelUpM, type RowLay } from './panel-rows';
import type { RowSurface } from './panel-stand';
import type { PanelRow } from './panels';
import { upOn } from './roof-cuts';
import type { ModelPoint } from './roof-scene';

/**
 * A row as the 3D model draws it: where each panel's glass stands, and the plain legs
 * that hold a raised row, so a person sees its height. The Structure step draws the real steel.
 */

/** A panel's frame, from its back to its glass. */
export const PANEL_THICK_M = 0.035;
/** A leg stands this share of a panel's half length in from its low and its high edge. */
const LEG_IN = 0.62;
/** A pair of legs under every so many panels, and under the last one. */
const LEG_EVERY = 2;

type Standing = Pick<PanelRow, 'at' | 'form' | 'across' | 'up' | 'out' | 'low' | 'hold'>;

/** A place of a row in the model: the glass over it, at `up` metres up the tilt of the cell. */
function modelAt(
  row: Standing,
  lay: RowLay,
  surface: RowSurface,
  cell: number,
  up = 0,
): ModelPoint {
  const middle = cellPoint(lay, cell);
  const point = cellPoint(lay, cell, 0, up);
  const at = { east: row.at.east + point.east, north: row.at.north + point.north };
  const under = { east: row.at.east + middle.east, north: row.at.north + middle.north };
  const upM =
    upOn(surface.deck, under) + panelUpM(row.low.metres, lay, cell, surface.ground) + PANEL_THICK_M;
  return { ...at, up: upM + point.up - middle.up };
}

/**
 * The plain frame of a raised row: a line of legs under its lowest tier and one under its highest, at
 * every second panel and at the last, with a beam along each line, on each side of a tent. Panels that
 * lie on the roof have none.
 */
function frameOf(row: Standing, lay: RowLay, surface: RowSurface, filled: ReadonlySet<number>) {
  if (row.hold === 'flat_on') return { legs: [], beams: [] };
  const half = (lay.size.upM / 2) * LEG_IN;
  const perSide = lay.across * lay.tiers;
  const places = Array.from({ length: lay.across }, (_, place) => place).filter(
    (place) => place % LEG_EVERY === 0 || place === lay.across - 1,
  );
  const lines = lay.sides.flatMap((_, side) =>
    [
      { tier: 0, up: -half },
      { tier: lay.tiers - 1, up: half },
    ].map(({ tier, up }) =>
      places
        .map((place) => side * perSide + tier * lay.across + place)
        .filter((cell) => filled.has(cell))
        .map((cell) => modelAt(row, lay, surface, cell, up)),
    ),
  );
  const legs = lines.flat().map((head): PanelLeg => {
    const { east, north } = savedPoint(head);
    return { east, north, footM: upOn(surface.deck, head), headM: head.up - PANEL_THICK_M };
  });
  const beams = lines.flatMap((line): PanelBeam[] => {
    const [from] = line;
    const to = line.at(-1);
    return from === undefined || to === undefined || from === to ? [] : [{ from, to }];
  });
  return { legs, beams };
}

/** A row of panels standing on its surface. */
export function rowModelOf(row: Standing, lay: RowLay, surface: RowSurface): RowModel {
  const cells = filledCells(row);
  return {
    sides: lay.sides.map(({ along, up, normal }) => ({ along, up, normal })),
    panels: cells.map((cell) => ({
      cell,
      side: cellPlace(lay, cell).side,
      at: modelAt(row, lay, surface, cell),
    })),
    ...frameOf(row, lay, surface, new Set(cells)),
  };
}
