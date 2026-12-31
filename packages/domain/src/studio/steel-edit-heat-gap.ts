import type { StudioDocument } from './document';
import { ENDS_APART_M } from './frame-ends';
import { panelSizeOf, type RowLay, rowLayOf } from './panel-rows';
import type { PanelRow } from './panels';
import type { GroundUnderRow } from './panels-cut';
import { panelsOf, rowsMoved } from './panels-edit';
import { rowStartOf } from './row-pieces';
import type { SteelRow } from './steel';
import { steelRelaid } from './steel-edit';
import { type RowCut, type SplitBy, steelSplitAtJoint } from './steel-edit-split';
import { handsCarried, type RowFrom } from './steel-follow-hand';
import { panelsBefore, rowAlong, rowAxisOf, rowPitchOf } from './steel-row-axis';
import { rowStretchOf, steelTablesOf } from './steel-tables';
import type { WiringRules } from './wiring-lengths';

/**
 * A heat gap in a table's long bars: steel grows and shrinks with the day's heat, so bars that run on too
 * long are cut into tables of their own, each row at its own panel gap nearest the place.
 */

/**
 * The cut in the gap between two panels nearest `atM`, metres along the row: the gap alone stands
 * clear, so the halves part evenly about it (a heat gap at a bar's join).
 */
function rowCutNear(row: Pick<PanelRow, 'across'>, lay: RowLay, atM: number): RowCut {
  const first = panelsBefore(row, lay, atM);
  const middle = first * rowPitchOf(lay) - lay.gapM / 2;
  return { first, fromM: middle, toM: middle };
}

/**
 * How much wider than a panel gap a heat gap is at least: rows a panel gap apart have their bars in one
 * piece, and each half's saved place is rounded to the centimetre.
 */
const HEAT_PAST_M = 0.025;

/**
 * How far a half of a row behind may start before its front half: the first legs then still stand under
 * the front row, whose first panel edge a saved leg is measured from.
 */
const BACK_BEFORE_M = 0.45;

/** Where each half of a row cut at its column `first` came from; a half may have lost an empty tier too. */
const halvesFrom = (
  document: StudioDocument,
  row: PanelRow,
  second: { readonly id: string; readonly first: number },
  lay: RowLay,
): readonly (readonly [string, RowFrom])[] =>
  panelsOf(document)
    .rows.filter(({ id }) => id === row.id || id === second.id)
    .map((half) => {
      const { tier } = rowStartOf(row, half, lay);
      return [half.id, { row, column: half.id === second.id ? second.first : 0, tier }];
    });

/** What a heat gap is made with: ids for the halves, its width, and the ground each row stands on. */
export interface HeatGapHow {
  readonly newId: () => string;
  /** Between the ends of the bars: the panels stand farther apart, by what each bar passes them. */
  readonly apartM: number;
  readonly groundUnder: GroundUnderRow;
}

/** The share of a gap's room the rows before it make, by the half that gives way. */
const BEFORE_SHARE: Readonly<Record<SplitBy, number>> = { both: 1 / 2, first: 1, second: 0 };

/** A row of a table as it lies, and its stretch along the table. */
interface GapRow {
  readonly row: PanelRow;
  readonly lay: RowLay;
  readonly fromM: number;
  readonly longM: number;
}

/** A table's rows, the one that leads it first; none where the design has no such table. */
function gapRowsOf(document: StudioDocument, lead: string, groundUnder: GroundUnderRow): GapRow[] {
  const { rows, kinds } = panelsOf(document);
  const first = rows.find((row) => row.id === lead);
  if (first === undefined || document.steel === undefined) return [];
  const joined = steelTablesOf(document, document.steel).joined.get(lead) ?? [];
  return [first, ...joined].flatMap((row) => {
    const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (size === null) return [];
    return [{ row, lay: rowLayOf(row, size, groundUnder(row)), ...rowStretchOf(row, kinds) }];
  });
}

/** A row a heat gap does not cut, and whether it stands before the gap. */
interface UncutRow extends Pick<GapRow, 'row' | 'lay'> {
  readonly before: boolean;
}

/** The rows of a table a heat gap cuts none of, each gone with the half on its own side of it. */
function rowsBesideCut(
  document: StudioDocument,
  uncut: readonly UncutRow[],
  roomM: number,
  by: SplitBy,
): StudioDocument {
  const moved = uncut.flatMap(({ row, lay, before }) => {
    const alongM = before ? -roomM * BEFORE_SHARE[by] : roomM * (1 - BEFORE_SHARE[by]);
    return alongM === 0 ? [] : [rowAlong(row, rowAxisOf(row, lay).step, alongM)];
  });
  if (moved.length === 0) return document;
  return steelRelaid(
    rowsMoved(document, moved),
    moved.map(({ id }) => id),
  );
}

/**
 * A heat gap in a table's long bars, `atM` metres from its leading row's first panel edge: each of its
 * rows two panels wide or more that runs over that place split at its own panel gap nearest it, the bars
 * of the halves `apartM` apart, or more where a panel gap is near it, and the others gone with the half beside
 * them. The cuts are one change: what a hand placed goes to the halves once all of them stand. The same
 * design where no row runs over it; `null` past the rows a design holds.
 */
export function steelTableSplitAt(
  document: StudioDocument,
  { lead, atM }: { readonly lead: string; readonly atM: number },
  { newId, apartM, groundUnder }: HeatGapHow,
  rules: WiringRules,
  by: SplitBy = 'both',
): StudioDocument | null {
  const lines = gapRowsOf(document, lead, groundUnder);
  const [first] = lines;
  if (first === undefined) return document;
  let placeM = first.fromM + atM;
  const from: (readonly [string, RowFrom])[] = [];
  const uncut: UncutRow[] = [];
  let roomM = 0;
  let now = document;
  for (const { row, lay, fromM, longM } of lines) {
    const own = placeM - fromM;
    if (row.across < 2 || own <= 0 || own >= longM) {
      uncut.push({ row, lay, before: own >= longM / 2 });
      continue;
    }
    const wideM = Math.max(apartM + ENDS_APART_M, lay.gapM + HEAT_PAST_M);
    const front = row.way === first.row.way;
    const cut = rowCutNear(row, lay, front ? own : own + rowPitchOf(lay) / 2 - BACK_BEFORE_M);
    // The rows behind are cut where the front line was, not where the bars' join stood.
    if (front) placeM = fromM + cut.first * rowPitchOf(lay);
    const id = newId();
    const split = steelSplitAtJoint(now, row, lay, id, cut, wideM, rules, by);
    if (split === null) return null;
    now = split;
    from.push(...halvesFrom(now, row, { id, first: cut.first }, lay));
    roomM = Math.max(roomM, wideM - lay.gapM);
  }
  return handsShared(document, rowsBesideCut(now, uncut, roomM, by), new Map(from));
}

/** A table whose bars run on past the longest run: its leading row, and where a heat gap is due along it. */
export interface SteelLongRun {
  readonly lead: string;
  /** Metres from the leading row's first panel edge. */
  readonly cuts: readonly number[];
}

/** How far a table's rows go back to the room its gaps took before its first piece. */
const ROOM_SHARE: Readonly<Record<Exclude<SplitBy, 'first'>, number>> = { both: 1 / 2, second: 1 };

/** One table cut at every place of its long run, a gap between each two pieces; `null` past a limit. */
function runSplit(
  document: StudioDocument,
  { lead, cuts }: SteelLongRun,
  how: HeatGapHow,
  rules: WiringRules,
  by: SplitBy,
): StudioDocument | null {
  const [atM, ...others] = [...cuts].sort((a, b) => b - a);
  if (atM === undefined) return document;
  if (others.length === 0) return steelTableSplitAt(document, { lead, atM }, how, rules, by);
  const { rows, kinds } = panelsOf(document);
  const first = rows.find((row) => row.id === lead);
  const spec = kinds.find((kind) => kind.id === first?.kind)?.spec;
  if (first === undefined || spec === undefined || document.steel === undefined) return document;
  const joined = steelTablesOf(document, document.steel).joined.get(lead) ?? [];
  const pieces = new Set([lead, ...joined.map(({ id }) => id)]);
  const newId = () => {
    const id = how.newId();
    pieces.add(id);
    return id;
  };
  // From the far end: the part before a cut keeps its id and its places, and gives way alone.
  let now: StudioDocument | null = document;
  for (const place of [atM, ...others]) {
    now = steelTableSplitAt(now, { lead, atM: place }, { ...how, newId }, rules, 'first');
    if (now === null) return null;
  }
  const kept = panelsOf(now).rows.find((row) => row.id === lead);
  if (by === 'first' || kept === undefined) return now;
  const size = panelSizeOf(spec, first.way);
  if (size === null) return now;
  const ground = how.groundUnder(first);
  const { step, flat, u, first: was } = rowAxisOf(first, rowLayOf(first, size, ground));
  const { first: is } = rowAxisOf(kept, rowLayOf(kept, size, ground));
  const tookM = ((was.east - is.east) * u.east + (was.north - is.north) * u.north) / flat;
  const onM = tookM * ROOM_SHARE[by];
  const moved = panelsOf(now)
    .rows.filter(({ id }) => pieces.has(id))
    .map((row) => rowAlong(row, step, onM));
  return steelRelaid(
    rowsMoved(now, moved),
    moved.map(({ id }) => id),
  );
}

/**
 * Every table whose bars run on too long as the pieces its run names, their bars' ends
 * a heat gap of `apartM` apart: one change. `null` past the rows a design holds, with nothing cut.
 */
export function steelRunsSplit(
  document: StudioDocument,
  runs: readonly SteelLongRun[],
  how: HeatGapHow,
  rules: WiringRules,
  by: SplitBy = 'both',
): StudioDocument | null {
  let now: StudioDocument | null = document;
  for (const run of runs) {
    now = runSplit(now, run, how, rules, by);
    if (now === null) return null;
  }
  return now;
}

/**
 * The design with a table's rows cut, each hand as it stood before the first cut given to the halves:
 * shared after each cut alone, a half's part would wait on a row that a later cut joins again.
 */
function handsShared(
  before: StudioDocument,
  after: StudioDocument,
  from: ReadonlyMap<string, RowFrom>,
): StudioDocument {
  if (after.steel === undefined || from.size === 0) return after;
  const was = new Map(before.steel?.rows.map((own) => [own.row, own.hand]));
  const rows = after.steel.rows.map((own): SteelRow => {
    const { hand: _hand, ...plain } = own;
    const hand = was.get(from.get(own.row)?.row.id ?? own.row);
    return hand === undefined ? plain : { ...plain, hand };
  });
  return handsCarried(before, { ...after, steel: { ...after.steel, rows } }, from);
}
