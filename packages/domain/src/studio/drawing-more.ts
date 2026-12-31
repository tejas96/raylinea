import { DRAWING_WHOLE } from './drawing-frame';
import type { DrawingCode, DrawingSheet } from './drawing-marks';
import { type Grid, gridBlock, gridRowsIn } from './drawing-tables';

/** Lists that a sheet has no room for, on sheets of their own: some columns side by side. */
export function furtherSheets(code: DrawingCode, grids: readonly Grid[]): readonly DrawingSheet[] {
  const COLUMNS = 4;
  const w = DRAWING_WHOLE.w / COLUMNS;
  const rows = gridRowsIn(DRAWING_WHOLE.h);
  const parts = grids.flatMap((grid) =>
    Array.from(
      { length: Math.ceil(grid.rows.length / rows) },
      (_, i): Grid => ({
        ...grid,
        rows: grid.rows.slice(i * rows, (i + 1) * rows),
      }),
    ),
  );
  return Array.from({ length: Math.ceil(parts.length / COLUMNS) }, (_, sheet) => ({
    ...{ code, views: [] },
    page: parts
      .slice(sheet * COLUMNS, (sheet + 1) * COLUMNS)
      .flatMap((grid, i) =>
        gridBlock(grid).at({ x: DRAWING_WHOLE.x + i * w, y: DRAWING_WHOLE.y, w }),
      ),
  }));
}
