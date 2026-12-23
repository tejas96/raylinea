import type { PanelWant } from './panel-card';
import type { PanelLayout, PickedPanel } from './panel-layout';
import { filledCells, panelsInRows, type RowGround } from './panel-rows';
import { panelsOfKwp } from './panel-size';
import type { PanelRow, StudioPanels } from './panels';

/**
 * The layout changed later: the rows a person changed stay, the new ones go round
 * them, and the card counts them together.
 */

/** A row that stays, as the card counts it. */
export interface KeptRow {
  readonly row: PanelRow;
  readonly ground: RowGround;
  /** The side of a sloped roof it lies on; `null` on a flat one. */
  readonly side: number | null;
  /** What one of its panels makes of one new panel in full sun on the best plane, on average. */
  readonly worth: number;
  /** The least sun one of its panels gets, 0 to 1. */
  readonly leastSun: number;
}

/** A person moved, turned or otherwise changed it, or locked it. */
export const rowIsOwn = (row: PanelRow): boolean => row.setBy === 'person' || row.locked === true;

/** The new layout with the rows that stay before its own: the first panels of the order are theirs. */
export function layoutBeside(layout: PanelLayout, kept: readonly KeptRow[]): PanelLayout {
  if (kept.length === 0) return layout;
  const order: PickedPanel[] = [];
  const worthAfter = [0];
  kept.forEach(({ row, worth }, i) => {
    for (const cell of filledCells(row)) {
      order.push({ row: i, cell });
      worthAfter.push((worthAfter.at(-1) as number) + worth);
    }
  });
  const before = worthAfter.at(-1) as number;
  const moved = layout.order.map(({ row, cell }) => ({ row: row + kept.length, cell }));
  const onSide = (on: string, side: number) =>
    panelsInRows(kept.filter((each) => each.row.on === on && each.side === side).map((k) => k.row));
  return {
    ...layout,
    rows: [...kept.map(({ row }) => row), ...layout.rows],
    grounds: [...kept.map(({ ground }) => ground), ...layout.grounds],
    order: [...order, ...moved],
    worthAfter: [...worthAfter, ...layout.worthAfter.slice(1).map((worth) => before + worth)],
    leastSun: Math.min(layout.leastSun, ...kept.map(({ leastSun }) => leastSun)),
    roofs: layout.roofs.map((roof) => ({
      ...roof,
      sides: roof.sides.map((side) => ({ ...side, fits: side.fits + onSide(roof.on, side.side) })),
    })),
    kept: order.length,
  };
}

/**
 * How many panels a card opens with on roofs that hold some already: as many as stand there, or the
 * size typed for the design while it still gives that number. `null`: none stands there, or the number
 * came from the need and another panel is to be laid, so it is worked out again.
 */
export function wantStanding(
  panels: StudioPanels,
  on: string | null,
  otherPanel: boolean,
): PanelWant | null {
  const here = ({ on: roof }: { readonly on: string }) => on === null || roof === on;
  const rows = panels.rows.filter(here);
  const count = panelsInRows(rows);
  if (count === 0) return null;
  const watt = panels.kinds[0]?.spec.watt ?? 0;
  const { askedKwp } = panels;
  if (on === null && askedKwp !== undefined) {
    // A tent's two sides go together: the size typed may stand one panel off its own number.
    const apart = Math.abs(panelsOfKwp(askedKwp, watt) - count);
    const tents = rows.some((row) => row.form === 'tent');
    if (apart <= (tents ? 1 : 0)) return { from: 'typed', kwp: askedKwp };
  }
  const setups = panels.setups.filter((setup) => here(setup) && setup.none !== true);
  const laid = setups.reduce((sum, { want }) => sum + want.count, 0);
  const byNeed = setups.every(({ want }) => want.setBy === 'system') && laid === count;
  return otherPanel && byNeed && !rows.some(rowIsOwn) ? null : { from: 'person', count };
}
