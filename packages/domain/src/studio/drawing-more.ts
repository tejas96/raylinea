import { DRAWING_WHOLE } from './drawing-frame';
import type { DrawingSheet } from './drawing-marks';
import { type Block, type Grid, gridBlock, gridRowsIn, stackHigh, stackOf } from './drawing-tables';
import type { DrawingCode } from './vocabulary';

/** The columns some lists take: a list that has no room under the last one starts a new column. */
function columnsOf(grids: readonly Grid[]): readonly (readonly Block[])[] {
  const rows = gridRowsIn(DRAWING_WHOLE.h);
  const columns: Block[][] = [];
  for (const grid of grids) {
    for (let from = 0; from < grid.rows.length; from += rows) {
      const block = gridBlock({ ...grid, rows: grid.rows.slice(from, from + rows) });
      const last = columns.at(-1);
      if (last !== undefined && stackHigh([...last, block]) <= DRAWING_WHOLE.h) last.push(block);
      else columns.push([block]);
    }
  }
  return columns;
}

/**
 * What stands in the column beside a drawing, and what goes to a sheet of its own where that is too high: the first
 * blocks go first.
 */
export function columnFits(
  blocks: readonly Block[],
  high: number,
): readonly [here: readonly Block[], further: readonly Block[]] {
  let from = 0;
  while (from < blocks.length - 1 && stackHigh(blocks.slice(from)) > high) from += 1;
  return [blocks.slice(from), blocks.slice(0, from)];
}

/** Lists that a sheet has no room for, on sheets of their own: so many columns side by side. */
export function furtherSheets(
  code: DrawingCode,
  grids: readonly Grid[],
  beside = 4,
): readonly DrawingSheet[] {
  const w = DRAWING_WHOLE.w / beside;
  const columns = columnsOf(grids);
  return Array.from({ length: Math.ceil(columns.length / beside) }, (_, sheet) => ({
    ...{ code, views: [] },
    page: columns
      .slice(sheet * beside, (sheet + 1) * beside)
      .flatMap((blocks, i) =>
        stackOf(blocks, { x: DRAWING_WHOLE.x + i * w, y: DRAWING_WHOLE.y, w }),
      ),
  }));
}
