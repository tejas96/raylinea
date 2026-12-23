import { savedPoint } from './ground';
import { cellPlace, cellsOf, columnOf, filledCells, type RowLay } from './panel-rows';
import type { PanelRow } from './panels';

/**
 * A row with panels taken out: where a whole column of it goes, it becomes two rows,
 * each in its own place, so no row holds a gap a person walks through.
 */

type RowBody = Omit<PanelRow, 'id'>;

/** The places that go with `gone`: both sides of a tent go together. */
function withMates(row: RowBody, lay: RowLay, gone: ReadonlySet<number>): ReadonlySet<number> {
  if (row.form !== 'tent') return gone;
  const columns = new Set(
    [...gone].map((cell) => `${cellPlace(lay, cell).tier}:${columnOf(row, lay, cell)}`),
  );
  return new Set(
    filledCells({ ...row, out: [] }).filter((cell) =>
      columns.has(`${cellPlace(lay, cell).tier}:${columnOf(row, lay, cell)}`),
    ),
  );
}

/** The stretch of a row from one column to another, as a row of its own. */
export function rowStretch(
  row: RowBody,
  lay: RowLay,
  from: number,
  to: number,
  gone: ReadonlySet<number> = new Set(),
): RowBody {
  const across = to - from + 1;
  const pitch = lay.size.alongM + lay.gapM;
  const by = ((from + to) / 2 - (row.across - 1) / 2) * pitch;
  const along = lay.sides[0]?.along ?? { east: 0, north: 0 };
  const out: number[] = [];
  const perSide = across * row.up;
  for (let cell = 0; cell < cellsOf(row); cell++) {
    const column = columnOf(row, lay, cell);
    if (column < from || column > to) continue;
    if (!gone.has(cell) && !row.out.includes(cell)) continue;
    const { side, tier } = cellPlace(lay, cell);
    const place = side === 0 ? column - from : to - column;
    out.push(side * perSide + tier * across + place);
  }
  return {
    ...row,
    at: savedPoint({ east: row.at.east + along.east * by, north: row.at.north + along.north * by }),
    across,
    out: out.sort((a, b) => a - b),
  };
}

/** A row without some of its panels, as the rows that are left; none shorter than `leastPanels`. */
export function rowsWithout(
  row: RowBody,
  lay: RowLay,
  taken: ReadonlySet<number>,
  leastPanels: number,
): readonly RowBody[] {
  const gone = withMates(row, lay, taken);
  const left = filledCells(row).filter((cell) => !gone.has(cell));
  const columns = [...new Set(left.map((cell) => columnOf(row, lay, cell)))].sort((a, b) => a - b);
  const stretches: [number, number][] = [];
  for (const column of columns) {
    const last = stretches.at(-1);
    if (last !== undefined && column === last[1] + 1) last[1] = column;
    else stretches.push([column, column]);
  }
  return stretches
    .map(([from, to]) => rowStretch(row, lay, from, to, gone))
    .filter((each) => filledCells(each).length >= leastPanels);
}
