import type { StudioDocument } from './document';
import type { History } from './history';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import {
  laidByOther,
  laidFollowed,
  laidOf,
  laidRead,
  type SteelLaid,
  type SteelLaidNow,
  type SteelRow,
} from './steel';
import { framesByPlace, rowsFramed, steelOf } from './steel-rows-framed';
import { tableNumbersOf } from './steel-tables';

/**
 * What changed under the steel while the Structure step was away. Each row
 * keeps `laid`, a short sum of its panels and where they stand: a row whose panels give another sum
 * changed, or was moved, while a person worked in another step or on another phone. The step names
 * every such row once, in one note; *Show* or × writes the new sums in one save, so the note never
 * comes again, on any device. The amber dot in the step list counts the same rows. A sum made by
 * another method names nothing: it is taken again quietly (`steelSumsRenewed`).
 */

/** What the step names when it opens: each list by panel row id, in the design's order. */
export interface SteelAway {
  /**
   * Rows nobody changed by hand whose steel the maker worked out again, and rows new since the yes:
   * their steel is new.
   */
  readonly fresh: readonly string[];
  /**
   * Rows a hand changed whose panels moved or changed on a page that asks first — no line the hand
   * placed was lost, else the change asked first: what the hand made stands, and its legs are worth a
   * look.
   */
  readonly kept: readonly string[];
  /**
   * Rows a hand changed whose panels changed where nothing was asked (an older page): a line the hand
   * placed may be gone with them, so the row is worth a look.
   */
  readonly older: readonly string[];
  /**
   * Rows whose panels are gone, by the panel row they stood under: their number went with them, so
   * the note counts them.
   */
  readonly gone: readonly string[];
}

export const NO_STEEL_AWAY: SteelAway = { fresh: [], kept: [], older: [], gone: [] };

/**
 * What the note names, by each row's number as All steel says it — its table's place among the steel's
 * tables, from 1 (`tableNumbersOf`), the steel as the note's answer writes it, so a row new since the
 * yes takes the number it will stand at — rows gone counted.
 */
export interface SteelAwayNumbers {
  readonly fresh: readonly number[];
  readonly kept: readonly number[];
  readonly older: readonly number[];
  readonly gone: number;
}

/**
 * The rows the note names by their numbers, as a person knows them: each by its table among the steel's
 * tables once the note's answer writes the new rows in; a row in none (past what a design keeps) after
 * every table, so no two rows share a number.
 */
export function steelAwayNumbered(document: StudioDocument, away: SteelAway): SteelAwayNumbers {
  const { fresh, kept, older, gone } = away;
  if (fresh.length + kept.length + older.length === 0)
    return { fresh: [], kept: [], older: [], gone: gone.length };
  const numberOf = tableNumbersOf(steelAwaySeen(document, () => true));
  // Two rows of one table share its number: said once.
  const numbers = (ids: readonly string[]) => [
    ...new Set(ids.flatMap((id) => numberOf.get(id) ?? [])),
  ];
  return {
    fresh: numbers(fresh),
    kept: numbers(kept),
    older: numbers(older),
    gone: gone.length,
  };
}

/** How many rows the note names: the amber dot's number. */
export const steelAwayCount = ({ fresh, kept, older, gone }: SteelAwayNumbers): number =>
  new Set([...fresh, ...kept, ...older]).size + gone;

/**
 * The design's steel rows whose panel row stands: a row whose panels are gone is kept only for the note
 * to name, never counted, drawn or listed.
 */
export function steelRowsStanding(document: StudioDocument): readonly SteelRow[] {
  const standing = new Set(panelsOf(document).rows.map((row) => row.id));
  return (document.steel?.rows ?? []).filter((row) => standing.has(row.row));
}

/** The list of the note a row with steel goes in, by its sum against `now`; `null`: it names nothing. */
function awayListOf(mine: SteelRow, now: SteelLaidNow): 'fresh' | 'kept' | 'older' | null {
  const read = laidRead(mine.laid, now);
  if (read === 'same' || read === 'other') return null;
  if (mine.hand === undefined || read === 'new') return 'fresh';
  return read === 'here' ? 'kept' : 'older';
}

/** What changed while the step was away; nothing for a design with no steel chosen yet, or with no panels. */
export function steelAwayOf(document: StudioDocument): SteelAway {
  const steel = steelOf(document);
  if (steel === null) return NO_STEEL_AWAY;
  const { rows, kinds } = panelsOf(document);
  // With no panels left the step itself says to put them first.
  if (rows.length === 0) return NO_STEEL_AWAY;
  const specOf = new Map(kinds.map((kind) => [kind.id, kind.spec]));
  const own = new Map(steel.rows.map((row) => [row.row, row]));
  const frameFor = framesByPlace(steel, rows);
  const lists = { fresh: [] as string[], kept: [] as string[], older: [] as string[] };
  for (const row of rows) {
    const mine = own.get(row.id);
    const list =
      mine === undefined
        ? frameFor(row) === null
          ? null
          : 'fresh'
        : awayListOf(mine, laidOf(row, specOf.get(row.kind)));
    if (list !== null) lists[list].push(row.id);
  }
  const { fresh, kept, older } = lists;
  const standing = new Set(rows.map((row) => row.id));
  const gone = steel.rows.filter((row) => !standing.has(row.row)).map((row) => row.row);
  return fresh.length + kept.length + older.length + gone.length === 0
    ? NO_STEEL_AWAY
    : { fresh, kept, older, gone };
}

/** Whether a row of a state may be written as seen: its id, and its panel row there (none: gone). */
type SeenWrites = (id: string, row: PanelRow | undefined) => boolean;

/**
 * The design with what the note named written as seen, in one change: each row's true sum, the steel of
 * gone rows dropped, and a row new since the yes on its roof's frame — only rows `writes` allows. The
 * same design where there is nothing to write.
 */
function steelAwaySeen(document: StudioDocument, writes: SeenWrites): StudioDocument {
  const steel = steelOf(document);
  if (steel === null) return document;
  const panels = panelsOf(document);
  const { rows, kinds } = panels;
  const specOf = new Map(kinds.map((kind) => [kind.id, kind.spec]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  let changed = false;
  const kept = steel.rows.flatMap((own): SteelRow[] => {
    const row = byId.get(own.row);
    if (!writes(own.row, row)) return [own];
    if (row === undefined) {
      changed = true;
      return [];
    }
    const laid = sumOf(row);
    if (own.laid === laid) return [own];
    changed = true;
    return [{ ...own, laid }];
  });
  const standing = { ...steel, rows: kept };
  const added = rowsFramed(standing, panels, {
    wanted: (row) => writes(row.id, row),
    laid: sumOf,
    frameFor: framesByPlace(standing, rows),
  });
  if (!changed && added.length === 0) return document;
  return { ...document, steel: { ...steel, rows: [...kept, ...added] } };
}

/** Each steel row's sum, by its panel row. */
const sumsOf = (document: StudioDocument) =>
  new Map((steelOf(document)?.rows ?? []).map((row) => [row.row, row.laid]));

/**
 * The note's answer through the whole history, one quiet write: the present as `steelAwaySeen` writes
 * it; every other state (Undo's past, Redo's future) only at the rows the note named, and only where that
 * state's panel row is the present's very row — a change still waiting in Redo (a hand row moved, a row
 * new there) keeps its own note for when it comes back. The same history where there is nothing to write.
 */
export function steelAwaySeenEvery(history: History<StudioDocument>): History<StudioDocument> {
  const present = steelAwaySeen(history.present, () => true);
  if (present === history.present) return history;
  const before = sumsOf(history.present);
  const after = sumsOf(present);
  const named = new Set(
    [...before.keys(), ...after.keys()].filter((id) => before.get(id) !== after.get(id)),
  );
  const rowsNow = new Map(panelsOf(history.present).rows.map((row) => [row.id, row]));
  const writes: SeenWrites = (id, row) => named.has(id) && rowsNow.get(id) === row;
  const other = (state: StudioDocument) => steelAwaySeen(state, writes);
  return { ...history, past: history.past.map(other), present, future: history.future.map(other) };
}

/**
 * The design with each sum made by another method taken again, quietly, a row's and an engineer's
 * mark's alike: such a sum cannot say whether its row changed, so it names nothing, and from now on the
 * row is read by this method. The same design where every sum is of this method.
 */
export function steelSumsRenewed(document: StudioDocument): StudioDocument {
  const steel = steelOf(document);
  const marks = steel?.byEngineer;
  const otherMark = (marks ?? []).some((mark) => laidByOther(mark.laid));
  if (steel === null || (!steel.rows.some((own) => laidByOther(own.laid)) && !otherMark))
    return document;
  const { rows, kinds } = panelsOf(document);
  const specOf = new Map(kinds.map((kind) => [kind.id, kind.spec]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  let changed = false;
  /* A sum of another method, a row's or a mark's (an engineer draws it), taken again: a mark stands on
     after a method change as the row's steel does. */
  const renewed = <T extends { readonly row: string; readonly laid: SteelLaid }>(one: T): T => {
    const row = byId.get(one.row);
    if (row === undefined || !laidByOther(one.laid)) return one;
    changed = true;
    return { ...one, laid: laidOf(row, specOf.get(row.kind)) };
  };
  const next = steel.rows.map(renewed);
  const nextMarks = marks?.map(renewed);
  if (!changed) return document;
  return {
    ...document,
    steel: { ...steel, rows: next, ...(nextMarks === undefined ? {} : { byEngineer: nextMarks }) },
  };
}

/**
 * The design after a change made on this page, each row a hand changed that the change took out of
 * step marked as followed here (`laidFollowed`): this page asks before it takes anything a hand made,
 * so the step's note says that row's steel stays. A page that asks nothing (an older one) leaves the
 * sum as it stood, and the note says a hand's line may be gone. A piece of a row cut in two carries
 * its row's sum, so it is read against that row as it stood. The same design where nothing changes.
 */
export function steelMarkedHere(before: StudioDocument, after: StudioDocument): StudioDocument {
  const steel = steelOf(after);
  if (steel === null || before.panels === after.panels) return after;
  if (steel.rows.every((own) => own.hand === undefined)) return after;
  const was = panelsOf(before);
  const now = panelsOf(after);
  const specOf = new Map([...was.kinds, ...now.kinds].map((kind) => [kind.id, kind.spec]));
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  const rowBefore = new Map(was.rows.map((row) => [row.id, row]));
  const rowAfter = new Map(now.rows.map((row) => [row.id, row]));
  const steelBefore = before.steel?.rows ?? [];
  const hadSteel = new Set(steelBefore.map((own) => own.row));
  const hadHand = new Set(steelBefore.flatMap((own) => (own.hand === undefined ? [] : [own.row])));
  const cutFrom = new Map(steelBefore.map((own) => [own.laid, own.row]));
  /** The panel row a steel row's panels came from: itself, or the row it was cut from. */
  const cameFrom = (own: SteelRow) =>
    rowBefore.get(hadSteel.has(own.row) ? own.row : (cutFrom.get(own.laid) ?? ''));
  /** Its sum then; `null` where it had no hand's change: a move before took nothing of the part it has now. */
  const sumWas = (from: PanelRow) => (hadHand.has(from.id) ? sumOf(from) : null);
  let changed = false;
  const rows = steel.rows.map((own) => {
    const row = own.hand === undefined ? undefined : rowAfter.get(own.row);
    const from = row === undefined ? undefined : cameFrom(own);
    if (row === undefined || from === undefined) return own;
    if (row === from && hadHand.has(from.id)) return own;
    const laid = laidFollowed(own.laid, sumWas(from), sumOf(row));
    if (laid === null) return own;
    changed = true;
    return { ...own, laid };
  });
  return changed ? { ...after, steel: { ...steel, rows } } : after;
}
