import { LEAST_PANELS } from './panel-lay';
import type { RoofOffer } from './panel-layout';
import { panelsInRows, rowLayOf } from './panel-rows';
import { rowsWithout } from './panel-rows-cut';
import { type RowStanding, type RowSun, sunWithRows, underSun } from './panel-sun';

/** The rows of a layout by the sun each of their panels gets. */

/** A row of a layout as it stands, and the side of a sloped roof it lies on; `null` on a flat one. */
export interface LaidRow extends RowStanding {
  readonly side: number | null;
}

/** A row without some of its panels, as the rows that are left. */
export const laidWithout = (each: LaidRow, taken: ReadonlySet<number>): readonly LaidRow[] =>
  rowsWithout(each.row, each.lay, taken, LEAST_PANELS).map((row) => ({
    ...each,
    row,
    lay: rowLayOf(row, each.lay.size, each.ground),
  }));

/**
 * The rows with the sun of each panel, those panels left out that get less of it than the market takes.
 * The fill reads the sun along the middle of a table before any row stands; here each panel is read for
 * itself, as *Sun on each panel* reads it, so no card offers what that one asks to take out. Cut once: a
 * panel less only lets more sun in, so none of those left falls under the limit.
 */
export function rowsInSun(
  rows: readonly LaidRow[],
  sunsOf: (rows: readonly LaidRow[]) => readonly RowSun[],
  asked: {
    readonly limitPercent: number;
    /** The roofs whose shady places are used too, by id. */
    readonly shady: ReadonlySet<string>;
  },
): { readonly rows: readonly LaidRow[]; readonly suns: readonly RowSun[] } {
  const suns = sunsOf(rows);
  let isCut = false;
  const left = rows.flatMap((each, i) => {
    if (asked.shady.has(each.row.on)) return [each];
    const under = (suns[i]?.panels ?? []).flatMap((panel) =>
      underSun(sunWithRows(panel), asked.limitPercent) ? [panel.cell] : [],
    );
    if (under.length === 0) return [each];
    isCut = true;
    return laidWithout(each, new Set(under));
  });
  return isCut ? { rows: left, suns: sunsOf(left) } : { rows, suns };
}

/** A roof's word on its sides once some of its panels are left out: each side that is on counts what it holds. */
export const sidesLeft = (
  { sides }: RoofOffer,
  rows: readonly LaidRow[],
): readonly RoofOffer['sides'][number][] =>
  sides.map((side) =>
    side.off
      ? side
      : {
          ...side,
          fits: panelsInRows(rows.filter((each) => each.side === side.side).map(({ row }) => row)),
        },
  );
