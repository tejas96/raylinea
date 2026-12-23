import {
  type ModelPoint,
  panelsInRows,
  type RoadPanel,
  type RoofScene,
  roofShiftOn,
  type StudioDocument,
} from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import { rowsStanding } from './panels-shown';
import { rowOutline } from './row-hand-drawn';

/** The design's panels for the street photo (plan §10). */

/** Past so many panels each table is drawn whole: no eye tells its panels apart on a photo. */
const EACH_UP_TO = 400;
const HALF = 0.5;

/** Each panel of a row, its corners in turn. */
const panelsIn = ({ model, size }: PanelRowShown): readonly RoadPanel[] =>
  model.panels.flatMap(({ at, side }) => {
    const ways = model.sides[side];
    if (ways === undefined) return [];
    const { along, up } = ways;
    const corner = (a: number, u: number): ModelPoint => ({
      east: at.east + along.east * a * size.alongM + up.east * u * size.upM,
      north: at.north + along.north * a * size.alongM + up.north * u * size.upM,
      up: at.up + along.up * a * size.alongM + up.up * u * size.upM,
    });
    return [[corner(-HALF, -HALF), corner(HALF, -HALF), corner(HALF, HALF), corner(-HALF, HALF)]];
  });

/** Every panel at its true place, as the roofs' edges are: the photo and the height map share it. */
export function roadPanelsOf(document: StudioDocument, scene: RoofScene): readonly RoadPanel[] {
  const rows = document.panels?.rows ?? [];
  const whole = panelsInRows(rows) > EACH_UP_TO;
  const shifts = new Map(
    document.roofs.map((roof) => [roof.id, roofShiftOn(document, roof, 'straight_down')]),
  );
  const onOf = new Map(rows.map((row) => [row.id, row.on]));
  return rowsStanding(document, scene).flatMap((row) => {
    const by = shifts.get(onOf.get(row.id) ?? '') ?? { east: 0, north: 0 };
    return (whole ? rowOutline(row) : panelsIn(row)).map((ring) =>
      ring.map((at) => ({ ...at, east: at.east + by.east, north: at.north + by.north })),
    );
  });
}
