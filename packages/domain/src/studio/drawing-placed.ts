import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { planeOfNormal } from './panel-energy';
import {
  filledCells,
  panelCorners,
  panelSizeOf,
  type RowGround,
  rowCorners,
  rowLayOf,
} from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import type { PanelRow } from './panels';
import type { RoofScene } from './roof-scene';
import { tableNumbersOf } from './steel-tables';

/** The tables of a design as a drawing places them. */

export interface TablePlaced {
  readonly row: PanelRow;
  /** The number that every step says. */
  readonly number: number;
  /** Its roof's place in the design. */
  readonly roof: number;
  readonly ground: RowGround;
  /** The whole table and each of its panels, seen from above. */
  readonly ring: readonly GroundPoint[];
  readonly panels: readonly (readonly GroundPoint[])[];
  readonly wideM: number;
  readonly deepM: number;
  /** Its high edge over the roof, square to it. */
  readonly highM: number;
  /** How steep its panels stand over level ground, and the compass way they look. */
  readonly tiltDeg: number;
  readonly facingDeg: number;
  /** Two rows back to back: it looks both ways. */
  readonly tent: boolean;
}

/** Every table that has its place and its panel's size, in the order of their numbers. */
export function tablesPlaced(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
): readonly TablePlaced[] {
  const { rows = [], kinds = [] } = document.panels ?? {};
  const numbers = tableNumbersOf(document);
  const roofs = new Map(document.roofs.map(({ id }, i) => [id, i]));
  const specs = new Map(kinds.map(({ id, spec }) => [id, spec]));
  const placed = rows.flatMap((row): TablePlaced[] => {
    const roof = roofs.get(row.on);
    const spec = specs.get(row.kind);
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (roof === undefined || size === null) return [];
    const { ground } = rowSurfaceOf(scene, roof, row.at);
    const lay = rowLayOf(row, size, ground);
    const [side] = lay.sides;
    if (side === undefined) return [];
    const { tiltDeg, facingDeg } = planeOfNormal(side.normal);
    return [
      {
        ...{ row, roof, ground, number: numbers.get(row.id) ?? 0 },
        ring: rowCorners(row, lay),
        panels: filledCells(row).map((cell) => panelCorners(row, lay, cell)),
        ...{ wideM: lay.wideM, deepM: lay.deepM, highM: row.low.metres + lay.riseM },
        ...{ tiltDeg, facingDeg },
        tent: row.form === 'tent',
      },
    ];
  });
  return placed.sort((a, b) => a.number - b.number);
}
