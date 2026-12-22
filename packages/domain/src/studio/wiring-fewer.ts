import type { WiringMarketFacts } from '../format/wiring-facts';
import { cellsOf, panelsIn } from './panel-rows';
import type { PanelRow } from './panels';
import type { PanelAt } from './wiring-runs';

/** The sun a panel keeps beside the others: 1 is all of it. */
type SunKept = (panel: PanelAt) => number;

const cellsIn = (row: PanelRow): readonly number[] => {
  const out = new Set(row.out);
  return Array.from({ length: cellsOf(row) }, (_, cell) => cell).filter((cell) => !out.has(cell));
};

/**
 * The panels that come off a roof so that `keep` stay (`T-M05-006`, `E07`, `E08`): whole rows first, those
 * with the least sun, then the end of one more row. Fewer rows are less steel and less work than a hole in
 * each.
 */
export function panelsComingOff(
  rows: readonly PanelRow[],
  keep: number,
  sunOf: SunKept,
): readonly PanelAt[] {
  let over = rows.reduce((sum, row) => sum + panelsIn(row), 0) - keep;
  const left = rows
    .map((row) => {
      const cells = cellsIn(row);
      const sun = cells.reduce((sum, cell) => sum + sunOf({ row: row.id, cell }), 0);
      return { row, cells, mean: sun / Math.max(1, cells.length) };
    })
    .sort((a, b) => a.mean - b.mean || a.cells.length - b.cells.length);
  const off: PanelAt[] = [];
  const stay: (typeof left)[number][] = [];
  for (const each of left) {
    if (each.cells.length > over) {
      stay.push(each);
      continue;
    }
    over -= each.cells.length;
    off.push(...each.cells.map((cell) => ({ row: each.row.id, cell })));
  }
  const last = stay[0];
  if (over > 0 && last !== undefined) {
    // The end of the row with less sun goes.
    const sunAt = (cell: number | undefined) =>
      cell === undefined ? 0 : sunOf({ row: last.row.id, cell });
    const fromStart = sunAt(last.cells[0]) < sunAt(last.cells.at(-1));
    const cells = fromStart ? last.cells.slice(0, over) : last.cells.slice(-over);
    off.push(...cells.map((cell) => ({ row: last.row.id, cell })));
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
