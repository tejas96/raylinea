import type { StudioDocument } from './document';
import { holdAt } from './panel-holds';
import type { PanelRow, StudioPanels } from './panels';
import { panelsOf } from './panels-edit';
import { tableLeadsOf } from './steel-tables';

/**
 * A table of two ways is saved as rows on one plane, and that plane is all that says they are one
 * (`tableFrontsOf`). So its rows go together: a number is set on the row that leads, and the others keep
 * their place behind it.
 */

/** Rows that stand as one table: the row that leads it, and the others. */
export interface RowTable {
  readonly lead: PanelRow;
  readonly others: readonly PanelRow[];
}

const TABLES = new WeakMap<StudioPanels, ReadonlyMap<string, RowTable>>();

/** The table each row shares with others, by the row's id; none for a row that is a table of its own. */
export function rowTablesIn(panels: StudioPanels): ReadonlyMap<string, RowTable> {
  const known = TABLES.get(panels);
  if (known !== undefined) return known;
  const byId = new Map(panels.rows.map((row) => [row.id, row]));
  const others = new Map<string, PanelRow[]>();
  for (const [id, lead] of tableLeadsOf(panels.rows, panels.kinds)) {
    const row = byId.get(id);
    if (row !== undefined) others.set(lead, [...(others.get(lead) ?? []), row]);
  }
  const tables = new Map<string, RowTable>();
  for (const [id, rows] of others) {
    const lead = byId.get(id);
    if (lead === undefined) continue;
    const table = { lead, others: rows };
    for (const row of [lead, ...rows]) tables.set(row.id, table);
  }
  TABLES.set(panels, tables);
  return tables;
}

/** These rows, and every row that shares a table with one of them. */
export function withTables(
  document: StudioDocument,
  rows: ReadonlySet<string>,
): ReadonlySet<string> {
  const tables = rowTablesIn(panelsOf(document));
  const whole = new Set(rows);
  for (const id of rows) {
    const table = tables.get(id);
    if (table !== undefined) for (const row of [table.lead, ...table.others]) whole.add(row.id);
  }
  return whole;
}

/** How many tables these rows are: what a person counts, for rows on one plane look as one. */
export function tablesAmong(document: StudioDocument, rows: readonly PanelRow[]): number {
  const tables = rowTablesIn(panelsOf(document));
  return new Set(rows.map(({ id }) => tables.get(id)?.lead.id ?? id)).size;
}

/** *Raise the row over it*: these rows with their low edge at a height at least, each with its whole table. */
export function rowsRaised(
  document: StudioDocument,
  rows: ReadonlySet<string>,
  lowM: number,
): StudioDocument {
  const panels = panelsOf(document);
  const tables = rowTablesIn(panels);
  /** How far a row, and so its table, goes up. */
  const upOf = (row: PanelRow): number => {
    const table = tables.get(row.id);
    const own = table === undefined ? [row] : [table.lead, ...table.others];
    return Math.max(0, ...own.flatMap(({ id, low }) => (rows.has(id) ? [lowM - low.metres] : [])));
  };
  const raised = panels.rows.map((row) => {
    const up = upOf(row);
    if (up === 0) return row;
    const to = (metres: number) => Math.round((metres + up) * 1000) / 1000;
    const lead = tables.get(row.id)?.lead ?? row;
    return {
      ...row,
      hold: holdAt(row.hold, to(lead.low.metres)),
      low: { metres: to(row.low.metres), setBy: 'person' as const },
    };
  });
  return { ...document, panels: { ...panels, rows: raised } };
}
