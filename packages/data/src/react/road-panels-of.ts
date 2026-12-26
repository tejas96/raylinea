import {
  panelsInRows,
  type RoadPanel,
  type RoofScene,
  roofShiftOn,
  type StudioDocument,
} from '@raylinea/domain';
import { panelRingsIn } from './panel-rings';
import { rowsStanding } from './panels-shown';
import { rowOutline } from './row-hand-drawn';

/** The design's panels for the street photo (plan §10). */

/** Past so many panels each table is drawn whole: no eye tells its panels apart on a photo. */
const EACH_UP_TO = 400;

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
    return (whole ? rowOutline(row) : panelRingsIn(row)).map((ring) =>
      ring.map((at) => ({ ...at, east: at.east + by.east, north: at.north + by.north })),
    );
  });
}
