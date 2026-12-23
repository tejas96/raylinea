import type { WiringMarketFacts } from '../format/wiring-facts';
import { columnIn, filledCells, mateOf, panelsIn } from './panel-rows';
import type { PanelRow } from './panels';
import type { PanelAt } from './wiring-runs';

/** The sun a panel keeps beside the others: 1 is all of it. */
export type SunKept = (panel: PanelAt) => number;

/** The panels of a row from one of its ends, whole columns first: both sides of a tent stand and go together. */
function fromEnd(row: PanelRow, sunOf: SunKept): readonly (readonly number[])[] {
  const columns = Array.from({ length: row.across }, (): number[] => []);
  for (const cell of filledCells(row)) columns[columnIn(row, cell)]?.push(cell);
  const filled = columns.filter((column) => column.length > 0);
  const sunAt = (column: readonly number[] | undefined): number =>
    (column ?? []).reduce((sum, cell) => sum + sunOf({ row: row.id, cell }), 0) /
    Math.max(1, column?.length ?? 0);
  // The end with less sun goes.
  if (sunAt(filled[0]) >= sunAt(filled.at(-1))) filled.reverse();
  return filled.flatMap((column) => {
    const pairs = new Map(
      column.map((cell) => {
        const both = [cell, mateOf(row, cell) ?? cell].filter((each) => column.includes(each));
        return [Math.min(...both), [...new Set(both)]];
      }),
    );
    return [...pairs.values()];
  });
}

/**
 * The panels that come off a roof so that `keep` stay (`T-M05-006`, `E07`, `E08`): whole rows first, those
 * with the least sun, then the end of one more row. Fewer rows are less steel and less work than a hole in
 * each. Off a tent they come in pairs, so one panel fewer may stay than asked.
 */
export function panelsComingOff(
  rows: readonly PanelRow[],
  keep: number,
  sunOf: SunKept,
): readonly PanelAt[] {
  let over = rows.reduce((sum, row) => sum + panelsIn(row), 0) - keep;
  const left = rows
    .map((row) => {
      const cells = filledCells(row);
      const sun = cells.reduce((sum, cell) => sum + sunOf({ row: row.id, cell }), 0);
      return { row, cells, mean: sun / Math.max(1, cells.length) };
    })
    .sort((a, b) => a.mean - b.mean || a.cells.length - b.cells.length);
  const off: PanelAt[] = [];
  const stay: PanelRow[] = [];
  for (const { row, cells } of left) {
    if (cells.length > over) stay.push(row);
    else {
      over -= cells.length;
      off.push(...cells.map((cell) => ({ row: row.id, cell })));
    }
  }
  const last = stay[0];
  for (const cells of over > 0 && last !== undefined ? fromEnd(last, sunOf) : []) {
    if (over <= 0 || last === undefined) break;
    over -= cells.length;
    off.push(...cells.map((cell) => ({ row: last.id, cell })));
  }
  return off;
}

/** The most panels whose kW a power company lets a site have, counted as it counts them; `null`: none. */
export function panelsUnder(
  kw: number,
  panelKw: number,
  {
    counts,
    lastPanelMayPass,
  }: Pick<WiringMarketFacts['powerCompany'], 'counts' | 'lastPanelMayPass'>,
): number | null {
  if (panelKw <= 0) return null;
  const whole = Math.floor(kw / panelKw + ROUNDS_KW);
  const panels =
    lastPanelMayPass && counts !== 'inverter' && whole * panelKw < kw ? whole + 1 : whole;
  return panels > 0 ? panels : null;
}
const ROUNDS_KW = 1e-6;
