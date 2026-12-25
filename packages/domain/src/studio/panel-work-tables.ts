import { savedPoint } from './ground';
import { fillFrame } from './panel-fill-ground';
import { rowReachOf } from './panel-holds';
import { type RowTable, rowTablesIn, withTables } from './panel-tables';
import { passes, type RowInLine, rowsInLine, sameLine } from './panel-work-lines';
import type { HandReady } from './panel-work-ready';
import type { PanelKind, PanelRow } from './panels';
import { panelsOf } from './panels-edit';

/**
 * A number set on a row moves its whole table: the row that leads takes it, and the rows behind keep their
 * place on one plane with it. And how rows stand one behind the other, each table as one: the gap is read,
 * and moved, from table to table.
 */

/** What a person's hand set. */
export const person = { setBy: 'person' } as const;

const RADIANS = Math.PI / 180;

/** How far back of its lead a row of a table stands, and how much higher: none for one beside it. */
function behindOf(lead: PanelRow, row: PanelRow, kinds: readonly PanelKind[]) {
  const [front, own] = [rowReachOf(lead, kinds), rowReachOf(row, kinds)];
  if (row.way === lead.way || front === null || own === null) return { backM: 0, upM: 0 };
  const tilt = lead.tilt.degrees * RADIANS;
  const gapM = lead.gap.metres;
  return {
    backM: (front.upM + own.upM + gapM) * Math.cos(tilt),
    upM: (2 * front.upM + gapM) * Math.sin(tilt),
  };
}

/** A row of a table once its lead changed: `next`, its own new numbers, on one plane with the lead's. */
function behindLead(
  was: { readonly lead: PanelRow; readonly row: PanelRow },
  lead: PanelRow,
  next: PanelRow,
  kinds: readonly PanelKind[],
): PanelRow {
  const from = behindOf(was.lead, was.row, kinds);
  const to = behindOf(lead, next, kinds);
  const { back } = fillFrame(was.row.turnDeg);
  const byM = to.backM - from.backM;
  const { at, low } = was.row;
  const upM = low.metres - was.lead.low.metres + to.upM - from.upM;
  return {
    ...next,
    at:
      byM === 0
        ? at
        : savedPoint({ east: at.east + back.east * byM, north: at.north + back.north * byM }),
    // One frame holds the table, so the height of its front says how it is held down.
    hold: was.row.hold === was.lead.hold ? lead.hold : next.hold,
    low: { ...lead.low, metres: Math.round((lead.low.metres + upM) * 1000) / 1000 },
  };
}

/** Rows as they stand one behind the other, each table as one. */
interface TableInLine extends RowInLine {
  readonly rows: readonly PanelRow[];
}

/** The rows of each table as one, from its front edge to its back edge; `row` is the first of them. */
export function tablesInLine(
  lined: readonly RowInLine[],
  tables: ReadonlyMap<string, RowTable>,
): readonly TableInLine[] {
  const whole = new Map<string, TableInLine>();
  for (const each of lined) {
    const id = tables.get(each.row.id)?.lead.id ?? each.row.id;
    const was = whole.get(id);
    if (was === undefined) whole.set(id, { ...each, rows: [each.row] });
    else {
      const front = Math.min(was.front, each.front);
      whole.set(id, {
        row: was.row,
        rows: [...was.rows, each.row],
        from: Math.min(was.from, each.from),
        to: Math.max(was.to, each.to),
        front,
        deepM: Math.max(was.front + was.deepM, each.front + each.deepM) - front,
      });
    }
  }
  return [...whole.values()];
}

/** A row's place on the lines of the row in hand, each row on its own. */
export function inLine(ready: HandReady, rows: readonly PanelRow[]): readonly RowInLine[] {
  const { row, design } = ready;
  const like = rows.filter((each) => each.on === row.on && sameLine(each.turnDeg, row.turnDeg));
  return rowsInLine(like, panelsOf(design.document).kinds, fillFrame(row.turnDeg));
}

/** The row the gap is read to: the one behind it, which it shades, else the one in front; `null` with none. */
export function nextTo(ready: HandReady, row: PanelRow) {
  const panels = panelsOf(ready.design.document);
  const others = panels.rows.filter((each) => each.id !== row.id);
  const lined = tablesInLine(inLine(ready, [...others, row]), rowTablesIn(panels));
  const own = lined.find((each) => each.rows.includes(row));
  if (own === undefined) return null;
  const near = lined.filter((each) => each !== own && passes(each, own));
  const ahead = near
    .map((each) => own.front - each.front - each.deepM)
    .filter((gap) => gap >= -SLACK_M);
  const behind = near
    .map((each) => each.front - own.front - own.deepM)
    .filter((gap) => gap >= -SLACK_M);
  if (behind.length > 0) return { gapM: Math.max(0, Math.min(...behind)), way: -1 } as const;
  if (ahead.length > 0) return { gapM: Math.max(0, Math.min(...ahead)), way: 1 } as const;
  return null;
}
export const SLACK_M = 0.02;

export const cm = (metres: number) => Math.round(metres * 100) / 100;

/** The table the row in hand shares with others; none where it is a table of its own. */
const tableOf = ({ design, row }: HandReady) =>
  rowTablesIn(panelsOf(design.document)).get(row.id) ?? null;

/** How much higher the row in hand stands than the front of its table. */
export const overLeadOf = (ready: HandReady): number =>
  ready.row.low.metres - (tableOf(ready)?.lead ?? ready.row).low.metres;

/** The rows that go with these, for they stand in a table with one of them: a locked one stays. */
export function withMates(ready: HandReady, rows: readonly PanelRow[]): readonly PanelRow[] {
  const { document } = ready.design;
  const whole = withTables(document, new Set(rows.map(({ id }) => id)));
  if (whole.size === rows.length) return rows;
  const given = new Set(rows);
  return panelsOf(document).rows.filter(
    (row) => given.has(row) || (whole.has(row.id) && row.locked !== true),
  );
}

/** Whether a number set on the row in hand moves more rows than that one: they are checked on the release. */
export const numberMovesMany = (ready: HandReady, forAll: boolean): boolean =>
  forAll || ready.others.length > 0 || tableOf(ready) !== null;

/** Every row given a change of its own, a table's rows behind its front one kept on one plane with it. */
export function eachChanged(
  ready: HandReady,
  rows: readonly PanelRow[],
  change: (row: PanelRow) => PanelRow,
): readonly PanelRow[] {
  const panels = panelsOf(ready.design.document);
  const tables = rowTablesIn(panels);
  const moves = new Set(rows.map(({ id }) => id));
  return rows.flatMap((row) => {
    const lead = tables.get(row.id)?.lead ?? row;
    if (lead.id === row.id) return [change(row)];
    // Its front is locked: only the row a person has in hand goes without it.
    if (!moves.has(lead.id)) return row.id === ready.row.id ? [change(row)] : [];
    return [behindLead({ lead, row }, change(lead), change(row), panels.kinds)];
  });
}

/** The height of a table's front that brings the row in hand to a height. */
export const leadLowFor = (ready: HandReady, value: number): number =>
  tableOf(ready)?.lead.locked === true ? value : value - overLeadOf(ready);

/** The row in hand moved to a gap from the next one, its table with it. */
export function movedToGap(ready: HandReady, value: number): readonly PanelRow[] {
  const { row } = ready;
  const next = nextTo(ready, row);
  if (next === null) return [row];
  const { back } = fillFrame(row.turnDeg);
  const by = (value - next.gapM) * next.way;
  return withMates(ready, [row]).map((each) => {
    const at = { east: each.at.east + back.east * by, north: each.at.north + back.north * by };
    return { ...each, ...person, at: { east: cm(at.east), north: cm(at.north) } };
  });
}
