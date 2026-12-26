import type { StudioDocument } from './document';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import {
  BRACE_WAYS,
  type BraceWay,
  bracesWordOf,
  type LegEnd,
  STEEL_END_M,
  STEEL_SPAN_M,
  type SteelBracesWord,
  type SteelFrame,
  type SteelHand,
  type SteelJoint,
  type SteelPart,
  type TentSide,
} from './steel';
import { handEmpty, handWasOf, steelRowNumberSet, toMm, withHand } from './steel-edit';
import { handWithLines } from './steel-edit-lines';
import type { SteelRowNumber } from './steel-foot';
import { handChangedOn } from './steel-hand-side';
import { takesShield } from './steel-made-by';

/**
 * A row's steel changed by hand: its spacing and
 * ends, its braces and its wind shield, for one row, for rows picked, or for every row.
 * Every row's change is its own `hand`; *All rows* changes the frame, so an untouched row stays
 * untouched and a row with a change of its own keeps it. Each act is a whole new document, one Undo
 * step through the step's one commit; the same document where nothing changes.
 */

/** Where a change of a row goes: these rows' own hands (by panel row id), or every frame. */
export type RowsTo = readonly string[] | 'all';

/** A part on a leg line, as the maker made the row: its leg lines (metres), which one, its end. */
export interface LineAt {
  readonly row: string;
  /** The maker's leg lines of the row, metres along it: written down as they stand on a first change. */
  readonly lines: readonly number[];
  readonly line: number;
  readonly end: LegEnd | null;
  readonly mid: number;
  /** The side of a tent it stands on; a plain row reads none. */
  readonly side: TentSide;
}

const byPerson = (metres: number) => ({ metres, setBy: 'person' as const });
const inside = (range: { min: number; max: number }, value: number) =>
  toMm(Math.min(range.max, Math.max(range.min, value)));

/**
 * The design with each named row's hand as `change` makes it, from the hand it has (or a new one on the
 * row as it stands); `null` leaves a row as it is, and a hand left with nothing of its own goes. A
 * `side` keeps the change to that side of a tent; `null`, both.
 */
export function steelHandsChanged(
  document: StudioDocument,
  rows: readonly string[],
  change: (hand: SteelHand, row: PanelRow) => SteelHand | null,
  side: TentSide | null,
): StudioDocument {
  const steel = document.steel;
  if (steel === undefined) return document;
  const panels = new Map(panelsOf(document).rows.map((row) => [row.id, row]));
  const wanted = new Set(rows);
  let changed = false;
  const next = steel.rows.map((own) => {
    const row = panels.get(own.row);
    if (!wanted.has(own.row) || row === undefined) return own;
    const made = handChangedOn(
      own.hand ?? { was: handWasOf(row) },
      row.form === 'tent' ? side : null,
      (hand) => change(hand, row),
    );
    if (made === null || made === own.hand) return own;
    changed = true;
    return withHand(own, handEmpty(made) ? undefined : made);
  });
  return changed ? { ...document, steel: { ...steel, rows: next } } : document;
}

/** One thing a hand may say for its row in place of the frame: a number, a word, a joint's bolts, a part's size. */
export type HandPart =
  | 'spanM'
  | 'endM'
  | 'braces'
  | 'shield'
  | 'purlins'
  | 'feet'
  | { readonly joint: SteelJoint }
  | { readonly sized: SteelPart };

/** A hand that says nothing of a part any more, not even an empty list; `null` where it said nothing of it. */
function withoutPart(hand: SteelHand, part: HandPart): SteelHand | null {
  if (typeof part === 'string') {
    if (hand[part] === undefined) return null;
    const { [part]: _gone, ...rest } = hand;
    return rest;
  }
  if ('joint' in part) {
    const { bolts = [], ...rest } = hand;
    const left = bolts.filter((one) => one.joint !== part.joint);
    if (left.length === bolts.length) return null;
    return left.length === 0 ? rest : { ...rest, bolts: left };
  }
  const { sizes = [], ...rest } = hand;
  const left = sizes.filter((one) => one.part !== part.sized);
  if (left.length === sizes.length) return null;
  return left.length === 0 ? rest : { ...rest, sizes: left };
}

/**
 * The row in hand under *All rows*: what it had of its own for the part goes, so it follows its frame with
 * the others. A row that is not in hand keeps its own.
 */
export const steelFollowsFrame = (
  document: StudioDocument,
  row: string,
  part: HandPart,
): StudioDocument => steelHandsChanged(document, [row], (hand) => withoutPart(hand, part), null);

/** The design with every frame as `change` makes it; the same document where none changes. */
export function steelFramesChanged(
  document: StudioDocument,
  change: (frame: SteelFrame) => SteelFrame,
): StudioDocument {
  const steel = document.steel;
  if (steel === undefined) return document;
  const frames = steel.frames.map(change);
  return frames.every((frame, i) => frame === steel.frames[i])
    ? document
    : { ...document, steel: { ...steel, frames } };
}

/** Each row's frame, by the panel row's id. */
export function frameOfRow(document: StudioDocument): (row: string) => SteelFrame | undefined {
  const frames = new Map((document.steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const frameOf = new Map((document.steel?.rows ?? []).map((own) => [own.row, own.frame]));
  return (row) => {
    const id = frameOf.get(row);
    return id === undefined ? undefined : frames.get(id);
  };
}

/**
 * A row's spacing or its ends: for these rows, their own hand (`steelRowNumberSet`);
 * for all, every frame's — back to `start` of a frame where `null`, and a frame's typed ends taken
 * back to its share. A row with its legs written down keeps them: *Space them again* first.
 */
export function steelNumberSet(
  document: StudioDocument,
  to: RowsTo,
  number: SteelRowNumber,
  metres: number | null,
  start: (frame: SteelFrame) => number,
): StudioDocument {
  if (to !== 'all')
    return to.reduce((now, row) => steelRowNumberSet(now, row, number, metres), document);
  return steelFramesChanged(document, (frame) =>
    number === 'span' ? frameSpanSet(frame, metres, start(frame)) : frameEndSet(frame, metres),
  );
}

/** A frame's spacing set by a person, or back to its start (`null`). */
function frameSpanSet(frame: SteelFrame, metres: number | null, start: number): SteelFrame {
  const spanM =
    metres === null
      ? { metres: start, setBy: 'system' as const }
      : byPerson(inside(STEEL_SPAN_M, metres));
  const same = frame.spanM.metres === spanM.metres && frame.spanM.setBy === spanM.setBy;
  return same ? frame : { ...frame, spanM };
}

/** A frame's ends typed by a person, or back to its share (`null`). */
function frameEndSet(frame: SteelFrame, metres: number | null): SteelFrame {
  if (metres === null) {
    if (frame.endM === undefined) return frame;
    const { endM: _gone, ...rest } = frame;
    return rest;
  }
  const endM = byPerson(inside(STEEL_END_M, metres));
  return frame.endM?.metres === endM.metres ? frame : { ...frame, endM };
}

/**
 * *Space them again*: the rows' written leg lines go, so the maker spaces them by the
 * spacing; what named a gone line is left to `steelTidied`.
 */
export const steelSpacedAgain = (document: StudioDocument, rows: readonly string[]) =>
  steelHandsChanged(
    document,
    rows,
    (hand) => {
      if (hand.lines === undefined) return null;
      const { lines: _gone, ...rest } = hand;
      return rest;
    },
    null,
  );

/** Of the rows, those whose leg lines are written down: a new spacing asks them first. */
export const rowsWithLines = (document: StudioDocument, rows: RowsTo): readonly string[] =>
  (document.steel?.rows ?? []).flatMap((own) =>
    own.hand?.lines !== undefined && (rows === 'all' || rows.includes(own.row)) ? [own.row] : [],
  );

/**
 * Braces: none, in every bay, or back to the rule (`null`). *All rows* says it on every frame, so a row
 * nobody changed stays so and a row with its own word keeps it; these rows each take it in their hand.
 */
export function steelBracesSet(
  document: StudioDocument,
  to: RowsTo,
  braces: SteelBracesWord | null,
): StudioDocument {
  if (to === 'all')
    return steelFramesChanged(document, (frame) => {
      if (frame.braces === (braces ?? undefined)) return frame;
      const { braces: _old, ...rest } = frame;
      return braces === null ? rest : { ...rest, braces };
    });
  return steelHandsChanged(
    document,
    to,
    (hand) => {
      if (hand.braces === braces || (braces === null && hand.braces === undefined)) return null;
      const { braces: _old, ...rest } = hand;
      return braces === null ? rest : { ...rest, braces };
    },
    null,
  );
}

/**
 * One brace on or off: along the bay that starts at a line, or front to back on it. The row's
 * lines are written down first; a row under *none* or *every* — its own word, else its frame's for
 * every row — names each line's then, so the one brace changes and no other.
 */
export function steelBraceSet(
  document: StudioDocument,
  at: LineAt,
  way: BraceWay,
  on: boolean,
): StudioDocument | null {
  const frame = frameOfRow(document)(at.row);
  let refused = false;
  const next = steelHandsChanged(
    document,
    [at.row],
    (hand) => {
      const written = handWithLines(hand, hand.was, at.lines);
      if (written === null) {
        refused = at.lines.length > 0;
        return null;
      }
      const ids = written.lines?.map((line) => line.id) ?? [];
      const id = ids[at.line];
      if (id === undefined) return null;
      const word = bracesWordOf(written, frame ?? {});
      const listed =
        typeof written.braces === 'object'
          ? written.braces
          : word === null
            ? []
            : ids.flatMap((line) =>
                BRACE_WAYS.map((each) => ({ at: line, way: each, on: word === 'every' })),
              );
      const others = listed.filter((brace) => brace.at !== id || brace.way !== way);
      return { ...written, braces: [...others, { at: id, way, on }] };
    },
    at.side,
  );
  return refused ? null : next;
}

/** The wind shield (MNRE 3.7): every frame's, or the own word of each of these rows that takes one. */
export function steelShieldSet(document: StudioDocument, to: RowsTo, on: boolean): StudioDocument {
  if (to === 'all')
    return steelFramesChanged(document, (frame) =>
      frame.shield === on ? frame : { ...frame, shield: on },
    );
  const frameOf = frameOfRow(document);
  const shielded = (hand: SteelHand, row: PanelRow) => {
    const frame = frameOf(row.id);
    if (frame === undefined || !takesShield(row.hold, frame.ready, row.form === 'tent'))
      return null;
    const { shield: _old, ...rest } = hand;
    if (frame.shield !== on) return { ...rest, shield: on };
    return hand.shield === undefined ? null : rest;
  };
  return steelHandsChanged(document, to, shielded, null);
}

/**
 * *All automatic*: every row's hand goes, so the maker works out each row again;
 * the frames, floors and walkways stay. The design asks first how many rows it takes back.
 */
export const steelHandsTakenBack = (document: StudioDocument): StudioDocument =>
  steelHandsTakenBackOn(document, () => true);

/**
 * The hand of each row `on` holds goes, so the maker works that row out again; every other row keeps its
 * own (the card's yes on the roofs *Keep the rows I changed* is off on).
 */
export function steelHandsTakenBackOn(
  document: StudioDocument,
  on: (row: string) => boolean,
): StudioDocument {
  const steel = document.steel;
  if (steel === undefined || !steel.rows.some((own) => own.hand !== undefined && on(own.row)))
    return document;
  const rows = steel.rows.map((own) => (on(own.row) ? withHand(own, undefined) : own));
  return { ...document, steel: { ...steel, rows } };
}
