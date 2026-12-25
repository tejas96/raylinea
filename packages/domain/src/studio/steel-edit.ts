import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import {
  laidOf,
  STEEL_END_M,
  STEEL_FRAMES_MAX,
  STEEL_ROWS_MAX,
  STEEL_SPAN_M,
  type SteelHand,
  type SteelRange,
  type SteelRow,
  type StudioSteel,
} from './steel';
import type { SteelRowNumber } from './steel-foot';

/**
 * The Structure step's acts on the design: each a whole new document, one Undo step
 * through the studio's one commit. × on the first card is no act: nothing is saved.
 */

/** The steel a yes chose (`steelOfferedOf`), for every row it covers. */
export const steelUsed = (document: StudioDocument, steel: StudioSteel): StudioDocument => ({
  ...document,
  steel,
});

/** No steel: the key goes, and the design reads as one that never had any. */
export function steelRemoved(document: StudioDocument): StudioDocument {
  if (document.steel === undefined) return document;
  const { steel: _gone, ...rest } = document;
  return rest;
}

/** No steel under `rows`: every other row keeps its own; with no row left whose panels stand, the design has none. */
export function steelRemovedUnder(
  document: StudioDocument,
  rows: readonly string[],
): StudioDocument {
  const { steel } = document;
  if (steel === undefined) return document;
  const kept = steel.rows.filter((own) => !rows.includes(own.row));
  const standing = new Set(panelsOf(document).rows.map((row) => row.id));
  if (!kept.some((own) => standing.has(own.row))) return steelRemoved(document);
  return kept.length === steel.rows.length
    ? document
    : { ...document, steel: { ...steel, rows: kept } };
}

/** How many rows of the design have steel. */
export const steelRowCount = (document: StudioDocument | null): number =>
  document?.steel?.rows.length ?? 0;

/** The counts no one change sees: past either a reader refuses the save, so the change is refused first. */
export function steelReadable({ steel }: StudioDocument): boolean {
  if (steel === undefined) return true;
  return steel.rows.length <= STEEL_ROWS_MAX && steel.frames.length <= STEEL_FRAMES_MAX;
}

/** What a reader takes of a row's number: a number set is kept inside it. */
export const STEEL_ROW_NUMBER_RANGE: Readonly<Record<SteelRowNumber, SteelRange>> = {
  span: STEEL_SPAN_M,
  end: STEEL_END_M,
};

/** Metres kept to the mm, as a hand writes every place and length. */
export const toMm = (metres: number): number => Math.round(metres * MM_PER_M) / MM_PER_M;

/** How far a place kept to the mm (`toMm`) may stand past a rule and still keep it, m. */
export const TO_MM_M = 1 / MM_PER_M;

/** The row as it stands: what a hand made on it keeps. */
export const handWasOf = (row: Pick<PanelRow, 'across' | 'way' | 'up'>): SteelHand['was'] => ({
  across: row.across,
  way: row.way,
  up: row.up,
});

/**
 * Each steel row of these panel rows in step with its panels again (`laid`), after the Structure step
 * changed the panels itself — a height, a hold, a raise — in the same change, so none reads as changed
 * while the steel was away. The same document where every sum stands.
 */
export function steelRelaid(document: StudioDocument, rows: Iterable<string>): StudioDocument {
  const steel = document.steel;
  const wanted = new Set(rows);
  if (steel === undefined || wanted.size === 0) return document;
  const panels = panelsOf(document);
  const byId = new Map(panels.rows.map((row) => [row.id, row]));
  const specOf = new Map(panels.kinds.map((kind) => [kind.id, kind.spec]));
  let changed = false;
  const next = steel.rows.map((own) => {
    const row = byId.get(own.row);
    if (row === undefined || !wanted.has(own.row)) return own;
    const laid = laidOf(row, specOf.get(row.kind));
    if (laid === own.laid) return own;
    changed = true;
    return { ...own, laid };
  });
  return changed ? { ...document, steel: { ...steel, rows: next } } : document;
}

/** A hand that names nothing of its own but the row it was made on: the row reads as one nobody changed. */
export const handEmpty = (hand: SteelHand): boolean =>
  Object.keys(hand).every(
    (key) => key === 'was' || (key === 'far' && Object.keys(hand.far ?? {}).length === 0),
  );

/** The row with another hand; `undefined`: none, the row reads as one nobody changed. */
export const withHand = (row: SteelRow, hand: SteelHand | undefined): SteelRow => {
  const { hand: _old, ...rest } = row;
  return hand === undefined ? rest : { ...rest, hand };
};

/** A row's number as its hand holds it: `spanM` or `endM`. */
export function rowNumberOf(hand: SteelHand | undefined, number: SteelRowNumber) {
  return number === 'span' ? hand?.spanM : hand?.endM;
}

/** The hand once a row's number goes back to its frame: `null` where it named none; `undefined`, no hand left. */
function handCleared(
  hand: SteelHand | undefined,
  number: SteelRowNumber,
): SteelHand | undefined | null {
  if (hand === undefined || rowNumberOf(hand, number) === undefined) return null;
  const { spanM, endM, ...rest } = hand;
  const kept =
    number === 'span' ? { ...rest, ...(endM && { endM }) } : { ...rest, ...(spanM && { spanM }) };
  return handEmpty(kept) ? undefined : kept;
}

/**
 * The hand with a row's number set by a person, to the mm inside its range; `null` where nothing
 * changes, and on a row whose lines are written down: its legs stand where they are, and a reader
 * refuses a spacing beside them (*Space them again* takes the lines away first).
 */
function handSet(
  document: StudioDocument,
  own: SteelRow,
  number: SteelRowNumber,
  metres: number,
): SteelHand | null {
  const { hand } = own;
  if (hand?.lines !== undefined) return null;
  const panels = document.panels?.rows.find((one) => one.id === own.row);
  const was = hand?.was ?? (panels && handWasOf(panels));
  if (was === undefined) return null;
  const range = STEEL_ROW_NUMBER_RANGE[number];
  const kept = toMm(Math.min(range.max, Math.max(range.min, metres)));
  const set = { metres: kept, setBy: 'person' as const };
  const now = rowNumberOf(hand, number);
  if (now?.metres === set.metres && now.setBy === 'person') return null;
  return number === 'span' ? { ...hand, was, spanM: set } : { ...hand, was, endM: set };
}

/**
 * A row's own number: its legs apart at most, or how far its panels pass the last leg, set by a person;
 * `null` gives it back to its frame. A row no hand changed takes its hand here, with the row as it
 * stands; a hand left with nothing of its own goes. The same document where nothing changes.
 */
export function steelRowNumberSet(
  document: StudioDocument,
  row: string,
  number: SteelRowNumber,
  metres: number | null,
): StudioDocument {
  const steel = document.steel;
  const own = steel?.rows.find((one) => one.row === row);
  if (steel === undefined || own === undefined) return document;
  const next =
    metres === null ? handCleared(own.hand, number) : handSet(document, own, number, metres);
  if (next === null) return document;
  return {
    ...document,
    steel: { ...steel, rows: steel.rows.map((one) => (one === own ? withHand(one, next) : one)) },
  };
}
