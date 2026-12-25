import type { StudioDocument } from './document';
import { panelsOf } from './panels-edit';
import {
  type LegEnd,
  type LineSlides,
  type PartId,
  partIdOf,
  STEEL_LINES_MAX,
  type SteelHand,
  type SteelLine,
  type TentSide,
} from './steel';
import { handWasOf, toMm, withHand } from './steel-edit';
import { handChangedOn } from './steel-hand-side';

/**
 * How a hand change of a row's legs reaches the design: the first change of a part on a
 * line writes ALL lines of its row down, each with an id that never changes, and names the line it
 * changes by that id ever after. Every act on legs, feet, bolts, braces and beams stands on this one
 * writer.
 */

/**
 * A table's lines as the maker laid them: the panel row that leads it, each line in metres along the
 * row from its first panel edge, the id a hand gave each (`null` while none did), and what it slid each
 * line's feet onto a column stub (`SteelRowMade.stubbed`).
 */
export interface SteelRowLines {
  readonly row: string;
  readonly lines: readonly number[];
  readonly ids: readonly (PartId | null)[];
  readonly stubbed: readonly (LineSlides | null)[];
}

/** A leg of a line: which end of it, and a middle one by its number from the front. */
export interface LegAt {
  readonly line: number;
  readonly end: LegEnd;
  readonly mid: number;
  /** The side of a tent it stands on; a plain row reads none. */
  readonly side: TentSide;
}

/** The nearest a hand may put two lines; nearer than a block's length, their blocks are cast as one. */
export const LINE_GAP_LEAST_M = 0.1;
const LETTERS = 26;
const A = 'a'.charCodeAt(0);

/** The number an id was given as, from 0: the inverse of `partIdOf`. */
function partNumberOf(id: PartId): number {
  const [first, second] = [id.charCodeAt(0) - A, id.charCodeAt(1) - A];
  return id.length === 1 ? first : LETTERS + first * LETTERS + second;
}

/**
 * The ids a row gives out next, from the one after its last: the one counter every line, purlin and
 * post of a row takes its id from, so none is given twice. `null` past the last id there is.
 */
export function idsFrom(hand: Pick<SteelHand, 'last'> | undefined): () => PartId | null {
  let next = hand?.last === undefined ? 0 : partNumberOf(hand.last) + 1;
  return () => partIdOf(next++);
}

export type Written = SteelHand & { readonly lines: readonly SteelLine[] };

/** A hand with its lines written has no spacing or ends of its own: a reader refuses both together. */
function unspaced(hand: Written): Written {
  if (hand.spanM === undefined && hand.endM === undefined) return hand;
  const { spanM: _span, endM: _end, ...rest } = hand;
  return rest;
}

/**
 * A row's hand with every leg line written down (`lines`, the maker's, metres along the row): each
 * with an id from the row's own counter, and its spacing and ends gone, since the lines now say
 * where every leg stands. A hand that wrote them before keeps its own. A leg under a row behind that
 * starts before the leading row stands at that one's first panel edge: a saved line starts at 0. `null`
 * past the ids or the most lines a row holds.
 */
export function handWithLines(
  hand: SteelHand | undefined,
  was: SteelHand['was'],
  lines: readonly number[],
): Written | null {
  if (hand?.lines !== undefined) return unspaced(hand as Written);
  if (lines.length === 0 || lines.length > STEEL_LINES_MAX) return null;
  const give = idsFrom(hand);
  const written: SteelLine[] = [];
  for (const at of lines) {
    const id = give();
    if (id === null) return null;
    written.push({ id, at: Math.max(0, toMm(at)) });
  }
  const last = written[written.length - 1]?.id;
  const kept = { ...(hand ?? { was }), was: hand?.was ?? was, lines: written };
  return unspaced(last === undefined ? kept : { ...kept, last });
}

/**
 * The design with one steel row's hand changed; the same where the change gives `null`. A `side` keeps
 * it to that side of a tent; `null`, both.
 */
export function rowHandChanged(
  document: StudioDocument,
  id: string,
  change: (hand: SteelHand, was: SteelHand['was']) => SteelHand | null,
  side: TentSide | null,
): StudioDocument {
  const steel = document.steel;
  const own = steel?.rows.find((one) => one.row === id);
  const row = panelsOf(document).rows.find((one) => one.id === id);
  const was = own?.hand?.was ?? (row && handWasOf(row));
  if (steel === undefined || own === undefined || was === undefined) return document;
  const on = row?.form === 'tent' ? side : null;
  const next = handChangedOn(own.hand ?? { was }, on, (hand) => change(hand, was));
  if (next === null) return document;
  const rows = steel.rows.map((one) => (one === own ? withHand(one, next) : one));
  return { ...document, steel: { ...steel, rows } };
}

/**
 * The design with a table's lines changed: every line written down first. Where they cannot all be
 * written (past the most lines or ids a row holds) nothing changes, and `refused` hears of it. A
 * `side` keeps the change to that side of a tent.
 */
export function linesChanged(
  document: StudioDocument,
  laid: SteelRowLines,
  change: (hand: Written) => SteelHand | null,
  side: TentSide | null,
  refused?: () => void,
): StudioDocument {
  return rowHandChanged(
    document,
    laid.row,
    (hand, was) => {
      const all = handWithLines(hand, was, laid.lines);
      if (all === null && laid.lines.length > 0) refused?.();
      return all === null ? null : change(all);
    },
    side,
  );
}

/** The line a place of the maker's lines names, in a hand that wrote them all. */
export const lineIn = (
  hand: Written,
  laid: SteelRowLines,
  index: number,
): SteelLine | undefined => {
  const id = laid.ids[index];
  return id === null || id === undefined ? hand.lines[index] : hand.lines.find((l) => l.id === id);
};

export const linesSorted = (lines: readonly SteelLine[]): SteelLine[] =>
  [...lines].sort((a, b) => a.at - b.at);
