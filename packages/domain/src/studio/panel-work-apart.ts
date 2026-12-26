import { wayOf } from './panel-cross-ways';
import { panelFaultsOf } from './panel-faults';
import { fillFrame } from './panel-fill-ground';
import type { OfferWork } from './panel-offers-work';
import { MOVED_M, movesFrom, rowsInLine, rowsShifted, sameLine } from './panel-work-lines';
import type { PanelKind, PanelRow } from './panels';
import { panelsOf } from './panels-edit';

/**
 * *Move the rows apart*: rows that stand too close for a person go back to the least
 * way, each along its own tilt and no further than it must.
 */

/** The row that stays is tried this many times, the middle ones first. */
const TRIES = 8;

/** The middle ones first: the row that stays is the one the others part round. */
const staysFirst = (count: number): readonly number[] =>
  Array.from({ length: count }, (_, i) => i)
    .sort((a, b) => Math.abs(a - (count - 1) / 2) - Math.abs(b - (count - 1) / 2))
    .slice(0, TRIES);

/**
 * The rows of one roof moved apart until `opens` says a person reaches everything: none past the roof's
 * edge or over a thing, none a person locked; `null` where there is no room for it.
 */
export function rowsApart(
  work: OfferWork,
  {
    rows,
    on,
    kinds,
  }: {
    /** Every row of the design, and those of the one roof. */
    readonly rows: readonly PanelRow[];
    readonly on: readonly PanelRow[];
    readonly kinds: readonly PanelKind[];
  },
  opens: (moved: readonly PanelRow[]) => boolean,
): readonly PanelRow[] | null {
  const turnDeg = on[0]?.turnDeg;
  if (turnDeg === undefined || !on.every((row) => sameLine(row.turnDeg, turnDeg))) return null;
  const frame = fillFrame(turnDeg);
  const standing = rowsInLine(on, kinds, frame);
  const { document, facts, panel, scene } = work.input;
  const wayM = wayOf(document, panel);
  const others = rows.filter((row) => !on.includes(row));
  for (const stays of staysFirst(standing.length)) {
    const by = movesFrom(standing, stays, wayM, false);
    if (standing.some(({ row }, i) => row.locked === true && Math.abs(by[i] ?? 0) > MOVED_M))
      continue;
    const moved = rowsShifted(standing, by, frame);
    const next = { ...document, panels: { ...panelsOf(document), rows: [...others, ...moved] } };
    const ids = new Set(moved.map(({ id }) => id));
    const faults = panelFaultsOf({ document: next, facts, panel, scene }, ids);
    if (faults.length === 0 && opens(moved)) return moved;
  }
  return null;
}
