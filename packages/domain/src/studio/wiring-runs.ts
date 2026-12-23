import { cellsOf } from './panel-rows';
import type { PanelRow } from './panels';
import type { PanelRun, WiredString } from './wiring';

/**
 * Panels of a string, one by one and as runs (`T-M05-006`). A run is short to save and says how the
 * current walks; to change a string, its panels are read one by one, changed, and written as runs again.
 */

/** One panel: its row, by id, and its place there, as `PanelRow.out` counts. */
export interface PanelAt {
  readonly row: string;
  readonly cell: number;
}

/** One panel as a key: a panel is on one string at most. */
export const panelKey = ({ row, cell }: PanelAt): string => `${row}|${cell}`;

/** A panel that keeps less of its sun than this stands in shade for much of the day. */
const DARK_BELOW = 0.75;

/** The panels that stand in shade for much of the day, by key, each with the share of its sun it keeps. */
export const darkPanelsOf = (
  suns: readonly { readonly row: string; readonly shares: ArrayLike<number> }[],
): ReadonlyMap<string, number> =>
  new Map(
    suns.flatMap(({ row, shares }) =>
      Array.from(shares).flatMap((share, cell) =>
        share > 0 && share < DARK_BELOW ? [[panelKey({ row, cell }), share] as const] : [],
      ),
    ),
  );

/** The panels of some runs, in the order the current walks them. */
export const panelsOfRuns = (runs: readonly PanelRun[]): readonly PanelAt[] =>
  runs.flatMap(({ row, from, to }) => {
    const step = to < from ? -1 : 1;
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => ({
      row,
      cell: from + i * step,
    }));
  });

/** How many panels some runs hold. */
export const panelsInRuns = (runs: readonly PanelRun[]): number =>
  runs.reduce((sum, { from, to }) => sum + Math.abs(to - from) + 1, 0);

type RowShape = Pick<PanelRow, 'id' | 'form' | 'across' | 'up' | 'out'>;

/** The rows of a design, by id, and which places of each hold a panel. */
export interface RowsRead {
  readonly row: (id: string) => PanelRow | undefined;
  /** A panel stands there: its row is there, and the place is in it and not taken out. */
  readonly stands: (panel: PanelAt) => boolean;
}

export function rowsRead(rows: readonly PanelRow[]): RowsRead {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const out = new Map(
    rows.filter((row) => row.out.length > 0).map((row) => [row.id, new Set(row.out)]),
  );
  return {
    row: (id) => byId.get(id),
    stands: ({ row: id, cell }) => {
      const row = byId.get(id);
      if (row === undefined || cell < 0 || cell >= cellsOf(row)) return false;
      return out.get(id)?.has(cell) !== true;
    },
  };
}

/** Whether two places of a row lie in one tier of one side: a run never crosses from one to another. */
const inOneTier = ({ across }: Pick<RowShape, 'across'>, a: number, b: number): boolean =>
  Math.floor(a / across) === Math.floor(b / across);

/** Panels in the order the current walks them, as runs: each as long as it goes on in one direction. */
export function runsOfPanels(panels: readonly PanelAt[], rows: RowsRead): readonly PanelRun[] {
  const runs: { row: string; from: number; to: number }[] = [];
  for (const { row: id, cell } of panels) {
    const last = runs.at(-1);
    const row = rows.row(id);
    const way = last === undefined ? 0 : Math.sign(last.to - last.from);
    const goesOn =
      last !== undefined &&
      row !== undefined &&
      last.row === id &&
      inOneTier(row, last.to, cell) &&
      (way === 0 ? Math.abs(cell - last.to) === 1 : cell - last.to === way);
    if (goesOn) last.to = cell;
    else runs.push({ row: id, from: cell, to: cell });
  }
  return runs;
}

/** Whether every run lies as it should: on panels that stand, in one tier of one side. */
export const runsStand = (runs: readonly PanelRun[], rows: RowsRead): boolean =>
  runs.every((run) => {
    const row = rows.row(run.row);
    return (
      row !== undefined &&
      inOneTier(row, run.from, run.to) &&
      panelsOfRuns([run]).every(rows.stands)
    );
  });

/**
 * Runs without the panels that `keeps` refuses, cut where a panel is out and where a tier or a side
 * ends; the very same list where nothing changes.
 */
export function runsKept(
  runs: readonly PanelRun[],
  rows: RowsRead,
  keeps: (panel: PanelAt) => boolean = () => true,
): readonly PanelRun[] {
  if (runsStand(runs, rows) && panelsOfRuns(runs).every(keeps)) return runs;
  return runsOfPanels(
    panelsOfRuns(runs).filter((panel) => rows.stands(panel) && keeps(panel)),
    rows,
  );
}

/** A string with other panels under it: *Leave it* was said of the shade on those before. */
export function stringWith(
  { shadeLeft, ...string }: WiredString,
  runs: readonly PanelRun[],
): WiredString {
  const keys = (of: readonly PanelRun[]) => panelsOfRuns(of).map(panelKey).sort().join();
  const same = shadeLeft === true && keys(string.runs) === keys(runs);
  return { ...string, runs, ...(same ? { shadeLeft } : {}) };
}
