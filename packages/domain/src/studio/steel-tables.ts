import type { StudioDocument } from './document';
import { type TableFront, tableFrontsOf } from './panel-holds';
import { panelSizeOf, panelsLongOf } from './panel-rows';
import type { PanelKind, PanelRow } from './panels';
import type { SteelHand, StudioSteel } from './steel';

/**
 * The steel's tables: each row with steel is a table, but rows that stand as one table of
 * two ways (`tableFrontsOf`) are one, a row of its front line leading. The maker makes them in the order
 * of the roofs, and on a roof in the order of its panel rows, whatever frame they stand on, so a row's
 * number — as All steel, the notes, the leg plan, a row's sheets and the question before its steel is lost
 * all say it: its table's place among them, from 1 — stays the same when its frame changes.
 */

type Fronts = ReadonlyMap<PanelRow, readonly TableFront<PanelRow>[]>;

const RADIANS = Math.PI / 180;

/** How long a row is, 0 with no size of its panel, and where its first panel edge stands along its way. */
export function rowStretchOf(row: PanelRow, kinds: readonly PanelKind[]) {
  const spec = kinds.find(({ id }) => id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  const longM = size === null ? 0 : panelsLongOf(row.across, size.alongM, row.gap.metres);
  const turn = row.turnDeg * RADIANS;
  const middle = row.at.east * Math.cos(turn) - row.at.north * Math.sin(turn);
  return { longM, fromM: middle - longM / 2 };
}

/** Two rows beside each other for less than this only meet at a corner. */
const CORNER_M = 0.1;

/** The least share of the shorter of two rows they run beside each other for, to be a table of their own. */
const OWN_SHARE = 0.4;

/**
 * The front row each row behind stands on: the one it runs beside the most. Where that one already has a
 * row behind, a front row with none that it runs beside for a fair share (`OWN_SHARE`) has it, so a table
 * split in two at a heat gap is two tables, each with its own front and back.
 */
function frontOfEach(fronts: Fronts, kinds: readonly PanelKind[]) {
  const taken = new Map<PanelRow, number>();
  for (const [first] of fronts.values())
    if (first !== undefined) taken.set(first.row, (taken.get(first.row) ?? 0) + 1);
  const on = new Map<PanelRow, PanelRow>();
  for (const [row, [first, ...more]] of fronts) {
    if (first === undefined) continue;
    const others = taken.get(first.row) ?? 0;
    const { longM } = rowStretchOf(row, kinds);
    const free = more.find(
      (each) =>
        !taken.has(each.row) &&
        each.besideM >= OWN_SHARE * Math.min(longM, rowStretchOf(each.row, kinds).longM),
    );
    const front = others > 1 && free !== undefined ? free.row : first.row;
    if (front !== first.row) {
      taken.set(first.row, others - 1);
      taken.set(front, 1);
    }
    on.set(row, front);
  }
  return on;
}

/**
 * The front rows each table holds past the one it is known by: one with no row of its own behind it that
 * stands before the table's row behind, as where only the front was split. Alone it would take legs and
 * purlins where the table's own already stand.
 */
function besideFronts(
  fronts: Fronts,
  frontOf: ReadonlyMap<PanelRow, PanelRow>,
  known: ReadonlySet<PanelRow>,
) {
  const beside = new Map<PanelRow, PanelRow[]>();
  const held = new Set<PanelRow>();
  for (const [back, all] of fronts) {
    const front = frontOf.get(back);
    if (front === undefined || !known.has(front)) continue;
    for (const { row, besideM } of all) {
      if (known.has(row) || fronts.has(row) || held.has(row) || besideM < CORNER_M) continue;
      held.add(row);
      beside.set(front, [...(beside.get(front) ?? []), row]);
    }
  }
  return beside;
}

/** What a hand changed on a row, by the row's id. */
type HandOf = (row: string) => SteelHand | undefined;

/** A row's place is saved to the centimetre: a leg this near an edge reaches it. */
const EDGE_M = 0.01;

/**
 * Whether a front row stands on the legs of the row that leads: where a person placed those, one must
 * stand under this row, or two sets of legs would share its start; where nobody did, a row a person
 * changed keeps its own.
 */
function legsReach(lead: PanelRow, row: PanelRow, kinds: readonly PanelKind[], handOf: HandOf) {
  const lines = handOf(lead.id)?.lines;
  if (lines === undefined) return handOf(row.id) === undefined;
  const lastM = rowStretchOf(lead, kinds).fromM + Math.max(...lines.map(({ at }) => at));
  return lastM >= rowStretchOf(row, kinds).fromM - EDGE_M;
}

/** A table's front line, `front` the row it is known by: the row that starts it, and those on its legs. */
function frontLineOf(
  front: PanelRow,
  beside: readonly PanelRow[],
  kinds: readonly PanelKind[],
  handOf: HandOf,
): readonly PanelRow[] {
  const line = [front, ...beside].sort(
    (p, q) => rowStretchOf(p, kinds).fromM - rowStretchOf(q, kinds).fromM,
  );
  const starts = line.findIndex((row) => row === front || legsReach(row, front, kinds, handOf));
  const lead = line[starts] ?? front;
  return line
    .slice(starts)
    .filter((row) => row === lead || row === front || legsReach(lead, row, kinds, handOf));
}

/**
 * The other rows of each table of two ways, by the row that leads it: the front line first, then the
 * rows behind. The front row that starts the line leads. Of three rows one behind the other, the last
 * leads a table of its own.
 */
function joinedOf(
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  handOf: HandOf = () => undefined,
) {
  const among = { kinds, among: rows.filter((row) => row.form === 'row') };
  const fronts: Fronts = new Map(
    among.among.flatMap((row) => {
      const before = tableFrontsOf(row, among);
      return before.length === 0 ? [] : [[row, before] as const];
    }),
  );
  const behind = new Map<PanelRow, PanelRow[]>();
  const frontOf = frontOfEach(fronts, kinds);
  for (const [row, front] of frontOf)
    if (!fronts.has(front)) behind.set(front, [...(behind.get(front) ?? []), row]);
  const beside = besideFronts(fronts, frontOf, new Set(behind.keys()));
  const joined = new Map<string, readonly PanelRow[]>();
  for (const [front, backs] of behind) {
    const [lead = front, ...others] = frontLineOf(front, beside.get(front) ?? [], kinds, handOf);
    joined.set(lead.id, [...others, ...backs]);
  }
  return joined;
}

export interface SteelTables {
  /**
   * Each table by its leading row's id, in the order the maker makes them: a row whose panel, panel
   * kind, roof or frame is gone is passed by, as the maker passes it.
   */
  readonly leads: readonly string[];
  /** The other rows of a table of two ways, by its leading row: its front line, then those behind. */
  readonly joined: ReadonlyMap<string, readonly PanelRow[]>;
  /** The leading row of each row joined to one. */
  readonly leadOf: ReadonlyMap<string, string>;
}

/** The leading row of each row joined to one in a table of two ways, among the rows given. */
export const tableLeadsOf = (rows: readonly PanelRow[], kinds: readonly PanelKind[]) =>
  leadsIn(joinedOf(rows, kinds));

const leadsIn = (joined: SteelTables['joined']): SteelTables['leadOf'] =>
  new Map([...joined].flatMap(([lead, others]) => others.map(({ id }) => [id, lead])));

/** The steel's tables, in the order the maker makes them. */
export function steelTablesOf(document: StudioDocument, steel: StudioSteel): SteelTables {
  const rows = document.panels?.rows ?? [];
  const kinds = document.panels?.kinds ?? [];
  const own = new Map(steel.rows.map((row) => [row.row, row]));
  const joined = joinedOf(
    rows.filter((row) => own.has(row.id)),
    kinds,
    (id) => own.get(id)?.hand,
  );
  const leadOf = leadsIn(joined);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const frames = new Set(steel.frames.map((frame) => frame.id));
  const roofs = new Set(document.roofs.map((roof) => roof.id));
  /** A table the maker makes: its row with its panel, its roof and its frame. */
  const made = (id: string) => {
    const row = byId.get(id);
    const frame = own.get(id)?.frame;
    const kind = kinds.find((each) => each.id === row?.kind);
    if (row === undefined || frame === undefined || kind === undefined) return false;
    return frames.has(frame) && roofs.has(row.on) && panelSizeOf(kind.spec, row.way) !== null;
  };
  const roofAt = new Map(document.roofs.map((roof, at) => [roof.id, at]));
  const placeOf = new Map(rows.map((row, at) => [row.id, { roof: roofAt.get(row.on) ?? 0, at }]));
  const ofRow = (id: string) => placeOf.get(id) ?? { roof: 0, at: 0 };
  const leads = [...new Set(steel.rows.map((row) => leadOf.get(row.row) ?? row.row))]
    .filter(made)
    .map((id) => ({ id, ...ofRow(id) }))
    .sort((a, b) => a.roof - b.roof || a.at - b.at)
    .map(({ id }) => id);
  return { leads, joined, leadOf };
}

/** A row's number among the steel's tables, from 1; `null` where it stands in none. */
export function steelRowNumberOf(tables: SteelTables, row: string): number | null {
  const at = tables.leads.indexOf(tables.leadOf.get(row) ?? row);
  return at < 0 ? null : at + 1;
}

/** How many tables these rows are: the rows of one table count once. */
export const tablesCount = (tables: SteelTables, rows: readonly string[]): number =>
  new Set(rows.map((row) => tables.leadOf.get(row) ?? row)).size;

/**
 * The number of every panel row, by its id, as the studio says it: its table's among the steel's, and
 * past them all, one each, the rows in none, so no two of them share a number.
 */
export function tableNumbersOf(document: StudioDocument): ReadonlyMap<string, number> {
  const tables = document.steel === undefined ? null : steelTablesOf(document, document.steel);
  let past = tables?.leads.length ?? 0;
  return new Map(
    (document.panels?.rows ?? []).map(({ id }) => {
      const number = tables === null ? null : steelRowNumberOf(tables, id);
      if (number === null) past += 1;
      return [id, number ?? past];
    }),
  );
}
