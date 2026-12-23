import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import type { PanelKind, PanelRow } from './panels';
import type { SteelHand, SteelRow, StudioSteel } from './steel';
import { handChangedOn } from './steel-hand-side';
import { rowStretchOf, type SteelTables, steelTablesOf } from './steel-tables';

/**
 * Where a hand's changes go when the rows of a table change (`T-M05-005`): a table's hand is its leading
 * row's, and its leg lines are metres from that row's first panel edge. Whatever takes a row out of its
 * table — a cut, a move, a delete, a copy — each row that leads a table after it keeps the lines that
 * stand in that table, measured again from its own first edge.
 */

/** A row's saved place is rounded to the centimetre: a line this near a piece's edge stands on it. */
const EDGE_M = 0.01;
/** A place along a row, measured again, kept to the millimetre. */
const toMm = (metres: number) => Math.round(metres * MM_PER_M) / MM_PER_M;

/** The stretch of a hand's row a row takes, in metres along it. */
interface Cut {
  readonly row: PanelRow;
  readonly fromM: number;
  readonly lengthM: number;
}

const holds = ({ fromM, lengthM }: Cut, at: number) =>
  at >= fromM - EDGE_M && at <= fromM + lengthM + EDGE_M;

/** A place on a stretch, from its first edge: one just past an edge stands on that edge. */
const placeOn = ({ fromM, lengthM }: Cut, at: number) =>
  Math.min(Math.max(0, toMm(at - fromM)), lengthM);

/** A list with nothing left in it is left out. */
const some = <Item>(items: readonly Item[] | undefined): readonly Item[] | undefined =>
  items === undefined || items.length === 0 ? undefined : items;

/** One side's changes, kept on a stretch: what names a line keeps it where the line went. */
function sideOn(hand: SteelHand, cut: Cut): SteelHand {
  const { row } = cut;
  const inCut = hand.lines?.filter((line) => holds(cut, line.at));
  const ids: ReadonlySet<string> = new Set(inCut?.map(({ id }) => id));
  const onCut = <Item extends { readonly line?: string }>(items: readonly Item[] | undefined) =>
    some(items?.filter((item) => item.line === undefined || ids.has(item.line)));
  const { lines: _lines, sizes, feet, bolts, braces, joins, beams, rods, was, ...rest } = hand;
  const kept = {
    lines: some(inCut?.map((line) => ({ ...line, at: placeOn(cut, line.at) }))),
    sizes: onCut(sizes),
    feet: onCut(feet),
    bolts: onCut(bolts),
    braces: typeof braces === 'string' ? braces : some(braces?.filter((one) => ids.has(one.at))),
    joins: some(
      joins
        ?.filter((join) => holds(cut, join.at))
        .map((join) => ({ ...join, at: placeOn(cut, join.at) })),
    ),
    beams: some(beams?.filter((beam) => ids.has(beam.from) && ids.has(beam.to))),
    rods: some(rods?.filter((rod) => ids.has(rod))),
  };
  return {
    ...rest,
    ...(kept.lines === undefined ? {} : { lines: kept.lines }),
    ...(kept.sizes === undefined ? {} : { sizes: kept.sizes }),
    ...(kept.feet === undefined ? {} : { feet: kept.feet }),
    ...(kept.bolts === undefined ? {} : { bolts: kept.bolts }),
    ...(kept.braces === undefined ? {} : { braces: kept.braces }),
    ...(kept.joins === undefined ? {} : { joins: kept.joins }),
    ...(kept.beams === undefined ? {} : { beams: kept.beams }),
    ...(kept.rods === undefined ? {} : { rods: kept.rods }),
    was: { ...was, across: row.across },
  };
}

const handOn = (hand: SteelHand, cut: Cut): SteelHand =>
  handChangedOn(hand, null, (side) => sideOn(side, cut)) ?? hand;

/** The row, as it was before the change, that a new row is a piece or a copy of. */
export interface RowFrom {
  readonly row: PanelRow;
  /** The first of its columns the new row holds. */
  readonly column: number;
}
type RowsFrom = ReadonlyMap<string, RowFrom>;

/** A design's rows after a change, and the tables its steel then stands in. */
interface Change {
  readonly kinds: readonly PanelKind[];
  readonly from: RowsFrom;
  readonly rows: ReadonlyMap<string, PanelRow>;
  readonly tables: SteelTables;
}

/** A hand that is in use, or a joined row's, which is not: the rows it holds, its own first. */
interface HandWas {
  readonly hand: SteelHand;
  readonly lead: PanelRow;
  readonly rows: readonly PanelRow[];
}

const firstEdgeOf = (row: PanelRow, kinds: readonly PanelKind[]) => rowStretchOf(row, kinds).fromM;

/** Where a row stood on the hand's row before the change, in metres from that one's first panel edge. */
function placeWas({ lead, rows }: HandWas, row: PanelRow, { from, kinds }: Change): number {
  const stood = rows.find((each) => each.id === row.id) ?? row;
  const came = from.get(row.id) ?? { row: stood, column: 0 };
  const own = rowStretchOf(came.row, kinds);
  // A piece starts at its column: its own saved place is rounded.
  const pitchM = own.longM === 0 ? 0 : (own.longM + came.row.gap.metres) / came.row.across;
  return own.fromM - firstEdgeOf(lead, kinds) + came.column * pitchM;
}

/** The hand's part on the stretch from a row's first panel edge to the last edge of the rows beside it. */
function partOf(was: HandWas, row: PanelRow, beside: readonly PanelRow[], change: Change) {
  const { kinds } = change;
  const { fromM, longM } = rowStretchOf(row, kinds);
  // A panel of no known size: every line stays, on each piece.
  if (longM === 0) return handOn(was.hand, { row, fromM: 0, lengthM: Number.POSITIVE_INFINITY });
  const ends = beside.map((each) => {
    const other = rowStretchOf(each, kinds);
    return other.fromM + other.longM - fromM;
  });
  const startM = toMm(placeWas(was, row, change));
  return handOn(was.hand, { row, fromM: startM, lengthM: toMm(Math.max(longM, ...ends)) });
}

/** Rows this near where they stood beside each other before the change did not part. */
const PARTED_M = 0.1;

/**
 * What one table after the change takes of a hand, `out` its rows that came out of the hand's rows: the
 * first of them has the part of the whole table where it leads it (`undefined`: a row beside it needs
 * none of its own). Where another row leads, or a row went elsewhere, each keeps its own part.
 */
function shareIn(id: string, out: readonly PanelRow[], was: HandWas, change: Change) {
  const { from, rows, tables, kinds } = change;
  const lead = rows.get(id);
  const table = lead === undefined ? [] : [lead, ...(tables.joined.get(id) ?? [])];
  const ids = new Set(table.map((row) => row.id));
  // Every row it held is still here, uncut: the hand stays, and a copy beside them has its own.
  const whole = was.rows.every((row) => ids.has(row.id) && !from.has(row.id));
  const partedM = (row: PanelRow) =>
    lead === undefined
      ? 0
      : placeWas(was, row, change) -
        placeWas(was, lead, change) -
        (firstEdgeOf(row, kinds) - firstEdgeOf(lead, kinds));
  const leads = !whole && out.some((row) => row.id === id);
  return out.flatMap((row): (readonly [string, SteelHand | undefined])[] => {
    if (whole && !from.has(row.id)) return [];
    if (leads && row.id === id) return [[id, partOf(was, row, table, change)]];
    if (leads && Math.abs(partedM(row)) < PARTED_M) return [[row.id, undefined]];
    return [[row.id, partOf(was, row, [], change)]];
  });
}

/** Each row after the change with the row before it came from, by that one's id. */
function cameOut({ from, rows }: Change): ReadonlyMap<string, readonly PanelRow[]> {
  const out = new Map<string, PanelRow[]>();
  for (const row of rows.values()) {
    const id = from.get(row.id)?.row.id ?? row.id;
    const others = out.get(id);
    if (others === undefined) out.set(id, [row]);
    else others.push(row);
  }
  return out;
}

/** The hands before a change that it did not write itself, each with the rows it holds the lines of. */
function handsWas(before: StudioDocument, old: StudioSteel, steel: StudioSteel): HandWas[] {
  const rows = new Map((before.panels?.rows ?? []).map((row) => [row.id, row]));
  const now = new Map(steel.rows.map((own) => [own.row, own]));
  const tables = steelTablesOf(before, old);
  return old.rows.flatMap(({ row: id, hand }): HandWas[] => {
    const lead = rows.get(id);
    const own = now.get(id);
    if (hand === undefined || lead === undefined || (own !== undefined && own.hand !== hand))
      return [];
    // Its front line alone: a row behind has its panels, and so its bars, another way.
    const line = (tables.joined.get(id) ?? []).filter((row) => row.way === lead.way);
    return [{ hand, lead, rows: [lead, ...line] }];
  });
}

/** The rows after the change that came out of one hand's rows, by the row that leads their table now. */
function outByTable(
  was: HandWas,
  { tables }: Change,
  out: ReadonlyMap<string, readonly PanelRow[]>,
  handNow: ReadonlyMap<string, SteelHand | undefined>,
) {
  const byTable = new Map<string, PanelRow[]>();
  for (const row of was.rows.flatMap(({ id }) => out.get(id) ?? [])) {
    // A row with a hand of its own keeps that one.
    const own = handNow.get(row.id);
    if (!handNow.has(row.id) || (own !== undefined && own !== was.hand)) continue;
    const id = tables.leadOf.get(row.id) ?? row.id;
    byTable.set(id, [...(byTable.get(id) ?? []), row]);
  }
  return byTable;
}

/**
 * The design after a change of its rows, each hand's changes where their rows went. `after` has the rows
 * already, a new row's steel a copy of the steel of the row it came from; `from` names that row for each
 * piece and each copy. A hand the change wrote itself is left as it is.
 */
export function handsCarried(
  before: StudioDocument,
  after: StudioDocument,
  from: RowsFrom = new Map(),
): StudioDocument {
  const [old, steel] = [before.steel, after.steel];
  if (old === undefined || steel === undefined || before.panels === after.panels) return after;
  // Only a hand asks where the tables stand: a row the maker makes by itself needs nothing kept.
  if (old.rows.every((own) => own.hand === undefined)) return after;
  const change: Change = {
    kinds: [...(before.panels?.kinds ?? []), ...(after.panels?.kinds ?? [])],
    from,
    rows: new Map((after.panels?.rows ?? []).map((row) => [row.id, row])),
    tables: steelTablesOf(after, steel),
  };
  const out = cameOut(change);
  const handNow = new Map(steel.rows.map((own) => [own.row, own.hand]));
  const shares = new Map(
    handsWas(before, old, steel).flatMap((was) =>
      [...outByTable(was, change, out, handNow)].flatMap(([id, rows]) =>
        shareIn(id, rows, was, change),
      ),
    ),
  );
  if (shares.size === 0) return after;
  const rows = steel.rows.map((row): SteelRow => {
    if (!shares.has(row.row)) return row;
    const { hand: _hand, ...plain } = row;
    const hand = shares.get(row.row);
    return hand === undefined ? plain : { ...plain, hand };
  });
  return { ...after, steel: { ...steel, rows } };
}
