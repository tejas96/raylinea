import {
  bracesWordOf,
  handSidesOf,
  rowsWithLines,
  STEEL_PURLIN_COUNTS,
  type SteelFrame,
  type SteelHand,
  type StructureFoot,
  type StudioDocument,
  takesShield,
} from '@raylinea/domain';
import { purlinCountsOf, type SteelMade } from '@raylinea/domain/studio-kernel';
import { apartOf, apartRangeOf, rowEndsOf } from './steel-marks-of';
import { steelLengthOf, steelRowAt } from './steel-number-of';
import { rowHeldOf, rowMakerOf, rowsToChange } from './steel-row-kind';
import type { SteelBracesWay, SteelTablesTo } from './steel-rows-moves-view';
import {
  longRunsOf,
  type RowsSource,
  rowNameOf,
  scopeOf,
  tableAsksOf,
  tablePanels,
} from './steel-rows-of';
import type { SteelRowNumbersView, SteelRowSheetView } from './steel-rows-view';

/**
 * What a row's own sheet shows, from the design and the steel its maker made: the numbers of a row on legs,
 * of the rows picked or of them all, or what holds a row its frame lays by itself.
 */

/** The braces a sheet shows: the word the steel reads (`bracesWordOf`), else the maker's rule. */
function bracesOf(frame: SteelFrame, hand: SteelHand | undefined): SteelBracesWay {
  const [near, far = near] = (hand === undefined ? [hand] : handSidesOf(hand)).map((side) =>
    bracesWordOf(side, frame),
  );
  return (near === far ? near : null) ?? 'rule';
}

/**
 * Purlins under each panel: the frame's count, or — where a hand placed the table's — what stands under
 * each tier of every row it joins, each count once; and whether one fewer or one more may stand.
 */
function purlinsOf(source: RowsSource, row: string, frame: SteelFrame, hand?: SteelHand) {
  if (frame.parts.purlin === null) return null;
  const placed = hand && handSidesOf(hand).some((side) => side.purlins !== undefined);
  const ask = placed ? tableAsksOf(source, [row]).get(row) : undefined;
  const each = ask === undefined ? [frame.purlins] : [...new Set(purlinCountsOf(ask))];
  const most = Math.max(...each);
  return {
    each,
    fewer: most > Math.min(...STEEL_PURLIN_COUNTS),
    more: most < Math.max(...STEEL_PURLIN_COUNTS),
  };
}

/** A row's spacing and ends as its sheet shows them: every frame's for all, else its own hand's. */
function numbersOf(frame: SteelFrame, hand: SteelHand | undefined, all: boolean) {
  if (all) return { span: frame.spanM, end: frame.endM };
  if (hand?.lines !== undefined) return { span: undefined, end: undefined };
  return { span: hand?.spanM ?? frame.spanM, end: hand?.endM ?? frame.endM };
}

/**
 * A new spacing asks first where any row it reaches has its legs written down, not only the first:
 * every row, or these tables' rows.
 */
function linesAsked(document: StudioDocument | null, made: SteelMade, to: SteelTablesTo): boolean {
  if (document === null) return false;
  const rows = to === 'all' ? to : to.flatMap((table) => made.rows[table]?.rows[0] ?? []);
  return rowsWithLines(document, rows).length > 0;
}

/** Whether a row the change goes to takes a wind shield: every row, or these tables' rows. */
function shieldFits(document: StudioDocument, made: SteelMade, to: SteelTablesTo) {
  const rows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const frameOf = new Map((document.steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const tables = to === 'all' ? made.rows : to.flatMap((table) => made.rows[table] ?? []);
  return tables.some((table) => {
    const row = rows.get(table.rows[0] ?? '');
    const frame = frameOf.get(table.frame);
    if (row === undefined || frame === undefined) return false;
    return takesShield(row.hold, frame.ready, row.form === 'tent');
  });
}

/** The rows a sheet's numbers go to: every row, or these tables. */

/** The numbers of table `table`'s row on legs, as a change to `to` starts from them. */
function numbersShown(
  source: RowsSource,
  table: number,
  to: SteelTablesTo,
): SteelRowNumbersView | null {
  const { document, made } = source;
  const at = steelRowAt(document, made, table);
  const row = made?.rows[table];
  if (document === null || made === null || at === null || row === undefined) return null;
  const { own, frame } = at;
  const hand = to === 'all' ? undefined : own.hand;
  const { span, end } = numbersOf(frame, hand, to === 'all');
  const apart = apartOf(row);
  const range = apartRangeOf(row);
  return {
    kind: 'numbers',
    span: steelLengthOf('span', span, apart ?? frame.spanM.metres),
    apart: range === null ? null : { lines: row.lines.length, ...range },
    end: steelLengthOf('end', end, rowEndsOf(made, table)[0] ?? 0),
    purlins: purlinsOf(source, own.row, frame, hand),
    braces: bracesOf(frame, hand),
    shield: shieldFits(document, made, to) ? (hand?.shield ?? frame.shield) : null,
    lines: linesAsked(document, made, to),
    long: { to, rows: longRunsOf(source, to).length },
  };
}

/**
 * A row's sheet, or that of the rows picked in All steel the change goes to (every number the first
 * one's); a row on a frame that lays its parts by itself says what holds it.
 */
export function rowSheetOf(
  source: RowsSource,
  foot: StructureFoot | null,
  picked: readonly number[] | null,
): SteelRowSheetView | null {
  const { document, made } = source;
  if (foot?.kind !== 'row' || document === null || made === null) return null;
  const changed = picked === null ? null : rowsToChange(source, picked);
  const table = changed?.[0] ?? foot.row;
  const row = made.rows[table];
  const lead = steelRowAt(document, made, table)?.own.row;
  if (row === undefined || lead === undefined) return null;
  const said = { table, name: rowNameOf(table), panels: tablePanels(document, row) };
  if (rowMakerOf(source, table) !== 'frame') {
    const held = rowHeldOf(source, table);
    return held === null ? null : { ...said, picked: null, scope: null, shows: held };
  }
  const to = changed ?? (foot.scope === 'all' ? 'all' : [table]);
  const shows = numbersShown(source, table, to);
  if (shows === null) return null;
  const spaced = (one: SteelHand) => one.spanM !== undefined;
  const scope =
    changed === null ? scopeOf(document, ['row', 'all'], foot.scope, spaced, lead) : null;
  return { ...said, picked: changed?.length ?? null, shows, scope };
}
