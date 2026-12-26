import {
  filledCells,
  handSidesOf,
  type PartScope,
  partScopesShown,
  type RoofScene,
  roofNameOf,
  STEEL_FALL_IN,
  type SteelHand,
  type SteelLongRun,
  type SteelMarketFacts,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import {
  legEndCode,
  type SteelMade,
  type SteelRowAsk,
  type SteelRowMade,
  steelAsksOf,
  steelTablesOf,
  tableHoldsOf,
  tablesKgOf,
} from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';
import { rowsToChange } from './steel-row-kind';
import type { SteelScopeView, SteelTablesTo } from './steel-rows-moves-view';
import type { SteelRowLine, SteelRowsView, SteelSlopeView } from './steel-rows-view';
import { shownOf } from './steel-shown';

/**
 * What All steel and the floor's fall show, and what the row's sheet (`steel-row-sheet-of.ts`) shares
 * with them, from the design and the steel its maker made.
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
export const tablePanels = (document: StudioDocument | null, { rows }: SteelRowMade): number =>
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

/** The tables whose bars run past the longest run, of these or of the whole steel, and where each is cut. */
export function longRunsOf({ made }: RowsSource, to: SteelTablesTo): SteelLongRun[] {
  if (made === null) return [];
  const tables = to === 'all' ? made.rows : to.flatMap((table) => made.rows[table] ?? []);
  return tables.flatMap(({ rows: [lead], notes }) => {
    const cuts = notes.flatMap((note) => (note.kind === 'run_long' ? note.cuts : []));
    return lead === undefined || cuts.length === 0 ? [] : [{ lead, cuts }];
  });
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
      ...tableHoldsOf(made, row),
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
    changes: rowsToChange({ document, made }, picked ?? []).length > 0,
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
