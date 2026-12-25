import {
  bracesWordOf,
  filledCells,
  handSidesOf,
  type PartScope,
  partScopesShown,
  type RoofScene,
  roofNameOf,
  rowsWithLines,
  STEEL_FALL_IN,
  STEEL_PURLIN_COUNTS,
  type SteelFrame,
  type SteelHand,
  type SteelMarketFacts,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import {
  legEndCode,
  purlinCountsOf,
  type SteelMade,
  type SteelRowAsk,
  type SteelRowMade,
  steelAsksOf,
  steelTablesOf,
  tableRailsOf,
  tablesKgOf,
} from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';
import { apartOf, rowEndsOf } from './steel-marks-of';
import { steelLengthOf, steelRowAt } from './steel-number-of';
import type { SteelBracesWay, SteelScopeView } from './steel-rows-moves-view';
import type {
  SteelRowLine,
  SteelRowSheetView,
  SteelRowsView,
  SteelSlopeView,
} from './steel-rows-view';
import { shownOf } from './steel-shown';

/**
 * What the sheets of a row, of All steel and of the floor's fall show,
 * from the design and the steel its maker made.
 */

/** What the sheets read: the design, its made steel, and the market's facts. */
export interface RowsSource {
  readonly document: StudioDocument | null;
  readonly made: SteelMade | null;
  readonly facts: SteelMarketFacts;
  /** The roofs as the 3D draws them: a table's rows are laid on them (`tableAsksOf`). */
  readonly scene: RoofScene;
}

/** The tables these rows lead as the maker reads them, by the row: each with every row it joins. */
export function tableAsksOf(
  { document, scene }: Pick<RowsSource, 'document' | 'scene'>,
  leads: readonly string[],
): ReadonlyMap<string, SteelRowAsk> {
  const steel = document?.steel;
  if (document === null || steel === undefined) return new Map();
  return new Map(steelAsksOf(document, scene, steel, leads).map((ask) => [ask.rows[0] ?? '', ask]));
}

/** A row's number as the list says it: its table's place, from 1. */
export const rowNameOf = (table: number): number => table + 1;

/** The panels a table holds, in every row it joins. */
const tablePanels = (document: StudioDocument | null, { rows }: SteelRowMade): number =>
  (document?.panels?.rows ?? [])
    .filter((one) => rows.includes(one.id))
    .reduce((sum, one) => sum + filledCells(one).length, 0);

/**
 * The switch of a sheet: how many tables *All rows* reaches — shown only where it reaches more than the
 * one — and those that keep their own.
 */
export function scopeOf(
  document: StudioDocument | null,
  scopes: readonly PartScope[],
  on: PartScope,
  own: (hand: SteelHand) => boolean,
  /** The row in hand: *All rows* changes it too, whatever it had of its own. */
  inHand: string | undefined,
): SteelScopeView {
  const steel = document?.steel;
  const leads = document && steel ? new Set(steelTablesOf(document, steel).leads) : new Set();
  const keep = (steel?.rows ?? []).filter(
    ({ row, hand }) => row !== inHand && leads.has(row) && hand && handSidesOf(hand).some(own),
  ).length;
  return { ...partScopesShown(scopes, on, leads.size), rows: leads.size, keep };
}

/**
 * What a sheet of a picked part may reach: *this part* only on a table whose legs a hand's lines place.
 * A pergola's posts and a weights frame's are the row's, so there it would change nothing.
 */
export const scopesOn = (
  made: SteelMade,
  table: number,
  scopes: readonly PartScope[],
): readonly PartScope[] =>
  made.rows[table]?.handLines === true ? scopes : scopes.filter((one) => one !== 'part');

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
function linesAsked(
  document: StudioDocument | null,
  made: SteelMade,
  to: 'all' | readonly number[],
): boolean {
  if (document === null) return false;
  const rows = to === 'all' ? to : to.flatMap((table) => made.rows[table]?.rows[0] ?? []);
  return rowsWithLines(document, rows).length > 0;
}

/** A row's sheet, or the rows picked in All steel (every number the first one's). */
export function rowSheetOf(
  source: RowsSource,
  foot: StructureFoot | null,
  picked: readonly number[] | null,
): SteelRowSheetView | null {
  const { document, made } = source;
  if (foot?.kind !== 'row' || made === null) return null;
  const table = picked?.[0] ?? foot.row;
  const at = steelRowAt(document, made, table);
  const row = made.rows[table];
  if (at === null || row === undefined) return null;
  const { own, frame } = at;
  const all = picked === null && foot.scope === 'all';
  const lines = linesAsked(document, made, all ? 'all' : (picked ?? [table]));
  const hand = all ? undefined : own.hand;
  const { span, end } = numbersOf(frame, hand, all);
  const apart = apartOf(row);
  const scope = scopeOf(
    document,
    ['row', 'all'],
    foot.scope,
    (one) => one.spanM !== undefined,
    own.row,
  );
  return {
    table,
    name: rowNameOf(table),
    panels: tablePanels(document, row),
    picked: picked?.length ?? null,
    span: steelLengthOf('span', span, apart ?? frame.spanM.metres),
    apart: apart === null ? null : { pairs: row.lines.length, apartM: apart },
    end: steelLengthOf('end', end, rowEndsOf(made, table)[0] ?? 0),
    purlins: purlinsOf(source, own.row, frame, hand),
    braces: bracesOf(frame, hand),
    shield: hand?.shield ?? frame.shield,
    lines,
    scope: picked === null ? scope : null,
  };
}

/** All steel, rows grouped by roof, and the rows picked. */
export function rowsListOf(
  { document, made }: RowsSource,
  foot: StructureFoot | null,
  picked: readonly number[] | null,
  lit: number | null,
  /** The walkway offer was put off (*Not now*) and waits here. */
  walkLater = false,
): SteelRowsView | null {
  if (foot?.kind !== 'rows' || made === null || document === null) return null;
  const steel = document.steel;
  const frames = new Map((steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const ownOf = new Map((steel?.rows ?? []).map((row) => [row.row, row]));
  const roofOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  const groups = new Map<string, SteelRowLine[]>();
  const kgs = tablesKgOf(made);
  made.rows.forEach((row, table) => {
    const lead = row.rows[0];
    const own = lead === undefined ? undefined : ownOf.get(lead);
    const roof = (lead === undefined ? undefined : roofOf.get(lead)) ?? '';
    const line: SteelRowLine = {
      table,
      name: rowNameOf(table),
      panels: tablePanels(document, row),
      legs: row.legs,
      rails: tableRailsOf(made, row),
      ready: frames.get(row.frame)?.ready ?? null,
      // The steel's own list's sum for this table, small parts in: the rows add up to the bar's kilos.
      kg: kgs[table] ?? 0,
      changed: own?.hand !== undefined,
      size: shownOf(frames.get(row.frame)),
    };
    groups.set(roof, [...(groups.get(roof) ?? []), line]);
  });
  const changed = (steel?.rows ?? []).filter((row) => row.hand !== undefined).length;
  return {
    groups: [...groups].map(([roof, rows]) => ({
      roof: roofNameOf(
        document,
        document.roofs.findIndex((each) => each.id === roof),
      ),
      rows,
    })),
    count: made.rows.length,
    changed,
    picked,
    lit,
    walkLater,
  };
}

/** The front legs of the rows on a roof, shortest and longest; `null` with none made. */
function frontLegsOf(made: SteelMade, document: StudioDocument, roof: string) {
  const on = new Set(
    (document.panels?.rows ?? []).filter((row) => row.on === roof).map((r) => r.id),
  );
  const front = legEndCode('front');
  // Every front leg, a tent's two sides both: each stands on its own floor.
  const lengths = made.rows.flatMap((row) =>
    on.has(row.rows[0] ?? '')
      ? legsOf(made, row)
          .filter((leg) => leg.end === front)
          .map((leg) => leg.top[2] - leg.floor[2])
      : [],
  );
  return lengths.length === 0
    ? null
    : ([Math.min(...lengths), Math.max(...lengths)] as const satisfies readonly [number, number]);
}

/** A floor's fall. */
export function slopeOf(
  { document, made, facts }: RowsSource,
  foot: StructureFoot | null,
): SteelSlopeView | null {
  if (foot?.kind !== 'slope' || document === null) return null;
  const floor = document.steel?.floors.find(
    (one) => one.on === foot.roof && one.side === undefined,
  );
  return {
    roof: foot.roof,
    fallIn: floor?.fallIn?.value ?? null,
    start: facts.fallIn,
    min: STEEL_FALL_IN.min,
    max: STEEL_FALL_IN.max,
    legsM: made === null ? null : frontLegsOf(made, document, foot.roof),
  };
}
