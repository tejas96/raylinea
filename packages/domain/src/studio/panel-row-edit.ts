import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import {
  cellPlace,
  cellsOf,
  columnOf,
  filledCells,
  mateOf,
  type RowLay,
  type RowSide,
} from './panel-rows';
import { rowStretch } from './panel-rows-cut';
import type { PanelRow, StudioPanels } from './panels';
import { PANEL_ROWS_MAX, panelsOf, rowsMoved } from './panels-edit';
import { rowPiecesOf } from './row-pieces';
import { steelSplit } from './steel-follow';
import { wiringSplit } from './wiring-follow';
import type { WiringRules } from './wiring-lengths';

/**
 * A placed row changed by hand (`T-M05-004`, S23 to S25): moved, turned, longer or shorter at an end,
 * one panel out or in, split, copied, locked, gone. Each is one change of the design, and each leaves
 * the row a person's own (`setBy`), so a later layout can go round it.
 */

/** The most panels along a row. */
export const ROW_ACROSS_MAX = 100;
const FULL_TURN = 360;
const HALF_TURN = 180;
const DEGREE_PARTS = 10;
const CM = 100;

const byPerson = (row: PanelRow): PanelRow => ({ ...row, setBy: 'person' });

/** The row with its middle at a place. */
export const rowMovedTo = (row: PanelRow, at: GroundPoint): PanelRow =>
  byPerson({ ...row, at: savedPoint(at) });

/** The row looking another way: the compass direction of its low edge, to a tenth of a degree. */
export function rowTurnedTo(row: PanelRow, turnDeg: number): PanelRow {
  const around = ((turnDeg % FULL_TURN) + FULL_TURN) % FULL_TURN;
  const shown = Math.round(around * DEGREE_PARTS) / DEGREE_PARTS;
  return byPerson({ ...row, turnDeg: shown === FULL_TURN ? 0 : shown });
}

/** The two ends of a row, as a person looks at it the way its low edge looks: from the left. */
export const ROW_ENDS = ['first', 'last'] as const;
export type RowEnd = (typeof ROW_ENDS)[number];

/**
 * The row with `by` more columns at one end — fewer when negative — its other end where it was. It
 * keeps one column, and takes no more than a design holds. The places taken out keep theirs; a new
 * column comes full.
 */
export function rowEndPulled(row: PanelRow, lay: RowLay, end: RowEnd, by: number): PanelRow {
  const across = Math.min(ROW_ACROSS_MAX, Math.max(1, row.across + Math.trunc(by)));
  const change = across - row.across;
  if (change === 0) return row;
  // At its first end the columns a person sees there come before the old first one.
  const before = end === 'first' ? change : 0;
  const perSide = across * row.up;
  const out = row.out.flatMap((cell) => {
    const column = columnOf(row, lay, cell) + before;
    if (column < 0 || column >= across) return [];
    const { side, tier } = cellPlace(lay, cell);
    return [side * perSide + tier * across + (side === 0 ? column : across - 1 - column)];
  });
  const pitch = lay.size.alongM + lay.gapM;
  const by2 = ((end === 'first' ? -change : change) * pitch) / 2;
  const along = (lay.sides[0] as RowSide).along;
  const at = { east: row.at.east + along.east * by2, north: row.at.north + along.north * by2 };
  return byPerson({ ...row, across, out: out.sort((a, b) => a - b), at: savedPoint(at) });
}

/**
 * A table of several tiers with its front or its back one gone, the others where they were; its low edge
 * stands as high over the roof as before.
 */
export function rowTierLess(row: PanelRow, lay: RowLay, tier: 'front' | 'back'): PanelRow {
  if (row.up < 2 || row.form !== 'row') return row;
  const front = tier === 'front';
  const last = (row.up - 1) * row.across;
  const out = row.out
    .map((cell) => (front ? cell - row.across : cell))
    .filter((cell) => cell >= 0 && cell < last);
  const turn = (row.turnDeg * Math.PI) / HALF_TURN;
  // Half of what the tier took, towards the edge that stays.
  const by = ((lay.deepM / row.up) * (front ? -1 : 1)) / 2;
  const at = { east: row.at.east + Math.sin(turn) * by, north: row.at.north + Math.cos(turn) * by };
  return byPerson({ ...row, up: row.up - 1, out, at: savedPoint(at) });
}

/** The row without the empty columns at its ends: its outline is always that of its panels. */
function trimmed(row: PanelRow, lay: RowLay): PanelRow {
  const full = filledCells(row).map((cell) => columnOf(row, lay, cell));
  const [first, last] = [Math.min(...full), Math.max(...full)];
  const open = rowEndPulled(row, lay, 'last', last + 1 - row.across);
  return first === 0 ? open : rowEndPulled(open, { ...lay, across: open.across }, 'first', -first);
}

/**
 * The row pulled at one end by so many columns, as a person's hand leaves it: no empty column stays at
 * either end, and the last panel of a row is never pulled away — Delete takes the row.
 */
export function rowEndMoved(row: PanelRow, lay: RowLay, end: RowEnd, by: number): PanelRow {
  const next = rowEndPulled(row, lay, end, by);
  if (by >= 0) return next;
  return filledCells(next).length === 0 ? row : trimmed(next, { ...lay, across: next.across });
}

/** One panel out of the row, or back in, with the other side of its tent; `null`: the last one went, and the
 * row with it. */
export function panelToggled(row: PanelRow, lay: RowLay, cell: number): PanelRow | null {
  if (cell < 0 || cell >= cellsOf(row)) return row;
  const pair = new Set([cell, mateOf(row, cell) ?? cell]);
  const others = row.out.filter((each) => !pair.has(each));
  const out = row.out.includes(cell) ? others : [...others, ...pair].sort((a, b) => a - b);
  const next = byPerson({ ...row, out });
  return filledCells(next).length === 0 ? null : trimmed(next, lay);
}

/**
 * The row as two, cut in its middle — or after its first `columns` columns, where a slab joint runs
 * (`T-M05-005`, `E04`) — each in its own place; the row alone where it is one column.
 */
export function rowSplit(
  row: PanelRow,
  lay: RowLay,
  newId: string,
  columns = Math.ceil(row.across / 2),
): readonly PanelRow[] {
  if (row.across < 2) return [row];
  const half = Math.min(row.across - 1, Math.max(1, Math.round(columns)));
  const first = rowStretch(row, lay, 0, half - 1);
  const last = rowStretch(row, lay, half, row.across - 1);
  return [byPerson({ ...first, id: row.id }), byPerson({ ...last, id: newId })].filter(
    (each) => filledCells(each).length > 0,
  );
}

/** The row again, `stepM` behind itself — in front where negative — or beside it where `beside`. */
export function rowCopied(
  row: PanelRow,
  lay: RowLay,
  newId: string,
  stepM: number,
  beside = false,
): PanelRow {
  const { along } = lay.sides[0] as RowSide;
  const flat = Math.hypot(along.east, along.north) || 1;
  const way = beside
    ? { east: along.east / flat, north: along.north / flat }
    : { east: along.north / flat, north: -along.east / flat };
  const at = { east: row.at.east + way.east * stepM, north: row.at.north + way.north * stepM };
  const { locked: _free, ...open } = row;
  return byPerson({ ...open, id: newId, at: savedPoint(at) });
}

/**
 * The row with its low edge at the height its frame asks (`T-M05-005`): a rail-less bracket's or
 * an in-roof kit's own, or back to its hold's own when it leaves them. The frame sets it, not a hand:
 * a later layout may move it again. The same row where nothing changes.
 */
export function rowLowSet(row: PanelRow, metres: number): PanelRow {
  const low = Math.round(metres * CM) / CM;
  return row.low.metres === low ? row : { ...row, low: { metres: low, setBy: 'system' } };
}

/**
 * The row held another way to its floor (`T-M05-005`): blocks or bolts, as the Structure step's
 * feet say for a row or for all, in one change with the steel — the row's hold stays the one truth of
 * it. The same row where nothing changes.
 */
export const rowHeldOn = (row: PanelRow, hold: PanelRow['hold']): PanelRow =>
  row.hold === hold ? row : { ...row, hold };

/** A row held where it is: it does not move, and a new layout goes round it. */
export function rowLocked(row: PanelRow, locked: boolean): PanelRow {
  const { locked: _was, ...open } = row;
  return locked ? { ...open, locked: true } : open;
}

const withRows = (document: StudioDocument, rows: readonly PanelRow[]): StudioDocument => {
  const panels: StudioPanels = panelsOf(document);
  return { ...document, panels: { ...panels, rows } };
};

/**
 * The design with one row in place of another, with several, or with none; `null` past the most rows
 * a design holds, or past the most rows a pergola over it holds. A row that is not there changes
 * nothing. The rows in its place are pieces of it: a split, a column pulled or trimmed at an end, or
 * the second half of a split alone. They take its steel with them, each measured again from its own
 * first edge where it stood on `lay`, the row's own (`steel-follow.ts`). A row moved or turned whole
 * keeps its steel as it is, its lines riding with it; a row gone leaves its steel to `steelTidied`. Its
 * strings go with its panels, one panel tapped off or on among it (`wiring-follow.ts`).
 */
export function rowReplaced(
  document: StudioDocument,
  id: string,
  by: readonly PanelRow[],
  lay: RowLay,
  rules: WiringRules,
): StudioDocument | null {
  const { rows } = panelsOf(document);
  const parent = rows.find((row) => row.id === id);
  if (parent === undefined) return document;
  const next = rows.flatMap((row) => (row.id === id ? by : [row]));
  if (next.length > PANEL_ROWS_MAX) return null;
  const pieces = rowPiecesOf(parent, by, lay);
  const cuts = [{ parent, pieces }];
  const replaced = wiringSplit(withRows(document, next), cuts, rules);
  const [only, ...more] = by;
  const whole = only?.id === id && only.across === parent.across && more.length === 0;
  return whole ? replaced : steelSplit(document, replaced, cuts);
}

/**
 * The design with the rows a hand held, as it let them go: the first changed as the hand left it
 * (moved, turned, or pulled at an end, on `lay`, its own), the others moved along. The first one's
 * steel follows it as `rowReplaced` says; `null` where a pergola over it could hold no more rows.
 */
export function rowsLetGo(
  document: StudioDocument,
  rows: readonly PanelRow[],
  lay: RowLay,
  rules: WiringRules,
): StudioDocument | null {
  const [first, ...others] = rows;
  if (first === undefined) return document;
  const kept = rowReplaced(document, first.id, [first], lay, rules);
  return kept === null || others.length === 0 ? kept : rowsMoved(kept, others);
}
