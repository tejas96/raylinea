import type { StudioDocument } from './document';
import {
  type LegEnd,
  type PartId,
  STEEL_LINES_MAX,
  STEEL_SPAN_M,
  type SteelHand,
  type SteelLine,
  type SteelOnLine,
  type TentSide,
} from './steel';
import { toMm } from './steel-edit';
import {
  idsFrom,
  type LegAt,
  LINE_GAP_LEAST_M,
  lineIn,
  linesChanged,
  linesSorted,
  type SteelRowLines,
  type Written,
} from './steel-edit-lines';
import type { LegBayRule, LegOutRefused } from './steel-foot';

export { type LegAt, LINE_GAP_LEAST_M, type SteelRowLines } from './steel-edit-lines';

/**
 * A person's changes to the legs of a row (`T-M05-005`): pull a line
 * along the row, slide one foot along its rafter, put a line in, copy one, take one out. Each act
 * writes the row's lines down first (`steel-edit-lines.ts`), and is a whole new document, one Undo step
 * through the step's one commit; the same document where nothing changes.
 */

/** An arrow key moves a picked leg this far, and with Shift this far. */
export const LEG_NUDGE_M = 0.05;
export const LEG_NUDGE_FINE_M = 0.01;

/**
 * A line changed by the hand that places it, on one side of a tent or on both (`null`). The maker lets a
 * line a hand placed stand, so what it slid the line onto a column stub is written down first, on both
 * sides: no foot moves but the one asked. The same design where the change gives `null`.
 */
function linePlaced(
  document: StudioDocument,
  laid: SteelRowLines,
  index: number,
  side: TentSide | null,
  change: (line: SteelLine, hand: Written) => SteelLine | null,
): StudioDocument {
  const own = laid.stubbed[index] ?? null;
  const onLine = (now: StudioDocument, on: TentSide | null, make: typeof change) =>
    linesChanged(
      now,
      laid,
      (hand) => {
        const line = lineIn(hand, laid, index);
        const next = line === undefined ? null : make(line, hand);
        return next === null
          ? null
          : { ...hand, lines: hand.lines.map((one) => (one === line ? next : one)) };
      },
      on,
    );
  const held =
    own === null
      ? document
      : onLine(document, null, (line) => (line.hand === true ? null : { ...line, ...own }));
  const next = onLine(held, side, change);
  return next === held ? document : next;
}

/**
 * A line pulled along the row: both its legs and its rafter go. It stops short of its
 * neighbours, so lines keep their order.
 */
export function steelLineMoved(
  document: StudioDocument,
  laid: SteelRowLines,
  index: number,
  byM: number,
): StudioDocument {
  return linePlaced(document, laid, index, null, (line, hand) => {
    const at = hand.lines.indexOf(line);
    const low = (hand.lines[at - 1]?.at ?? -Infinity) + LINE_GAP_LEAST_M;
    const high = (hand.lines[at + 1]?.at ?? Infinity) - LINE_GAP_LEAST_M;
    const to = toMm(Math.min(high, Math.max(low, Math.max(0, line.at + byM))));
    return to === line.at ? null : { ...line, at: to, hand: true };
  });
}

/** How far a leg's foot slid along its rafter now, metres up the tilt. */
export function footSlideOf(line: SteelLine | undefined, end: LegEnd, mid: number): number {
  if (line === undefined) return 0;
  if (end === 'front') return line.front ?? 0;
  if (end === 'back') return line.back ?? 0;
  return end === 'middle' ? (line.mid?.[mid] ?? 0) : 0;
}

/** A line with one foot slid to `slide`; a slide of nought leaves no key behind. */
function slid(line: SteelLine, end: LegEnd, mid: number, slide: number): SteelLine {
  const { front, back, mid: middles, ...rest } = line;
  let [low, high] = [front ?? 0, back ?? 0];
  const list = [...(middles ?? [])];
  if (end === 'front') low = slide;
  else if (end === 'back') high = slide;
  else {
    while (list.length <= mid) list.push(0);
    list[mid] = slide;
  }
  return {
    ...rest,
    ...(low !== 0 && { front: low }),
    ...(high !== 0 && { back: high }),
    ...(list.some((one) => one !== 0) && { mid: list }),
    hand: true,
  };
}

/** One foot slid along its rafter: front or back, the others stay. A top leg stays put. */
export function steelFootSlid(
  document: StudioDocument,
  laid: SteelRowLines,
  leg: LegAt,
  byM: number,
): StudioDocument {
  if (leg.end === 'top') return document;
  return linePlaced(document, laid, leg.line, leg.side, (line) => {
    const slide = toMm(footSlideOf(line, leg.end, leg.mid) + byM);
    return slide === footSlideOf(line, leg.end, leg.mid)
      ? null
      : slid(line, leg.end, leg.mid, slide);
  });
}

/** Whether a line may stand at `at`: at least `gap` from every other line of the row. */
export const lineFreeAt = (lines: readonly number[], at: number, gap = LINE_GAP_LEAST_M): boolean =>
  at >= 0 && lines.every((one) => Math.abs(one - at) >= gap);

/** The changes of a hand that name a line, copied over to another one. */
function namedCopied<Item extends SteelOnLine>(
  list: readonly Item[] | undefined,
  from: PartId,
  to: PartId,
): Item[] {
  return (list ?? []).filter((one) => one.line === from).map((one) => ({ ...one, line: to }));
}

/** The hand with every size, foot and bolt it gave one line given to another as well. */
function withCopies(hand: Written, from: PartId, to: PartId): Written {
  const sizes = namedCopied(hand.sizes, from, to);
  const feet = namedCopied(hand.feet, from, to);
  const bolts = namedCopied(hand.bolts, from, to);
  return {
    ...hand,
    ...(sizes.length > 0 && { sizes: [...(hand.sizes ?? []), ...sizes] }),
    ...(feet.length > 0 && { feet: [...(hand.feet ?? []), ...feet] }),
    ...(bolts.length > 0 && { bolts: [...(hand.bolts ?? []), ...bolts] }),
  };
}

/**
 * A new line where a person put it, or a copy of one: the copy takes the line's slides
 * and every size, foot and bolt a hand gave it. The same design where it would stand on another line;
 * `null` past the most lines or ids a row holds, so the person hears the design is full.
 */
export function steelLineAdded(
  document: StudioDocument,
  laid: SteelRowLines,
  atM: number,
  copyOf: number | null = null,
): StudioDocument | null {
  let full = false;
  const refused = () => {
    full = true;
  };
  const next = linesChanged(
    document,
    laid,
    (hand) => {
      const at = toMm(atM);
      if (
        !lineFreeAt(
          hand.lines.map((one) => one.at),
          at,
        )
      )
        return null;
      const id = hand.lines.length >= STEEL_LINES_MAX ? null : idsFrom(hand)();
      if (id === null) {
        full = true;
        return null;
      }
      const from = copyOf === null ? undefined : lineIn(hand, laid, copyOf);
      const { id: _id, at: _at, ...slides } = from ?? { id, at };
      const line: SteelLine = { ...slides, id, at, hand: true };
      const kept = from === undefined ? hand : withCopies(hand, from.id, id);
      return { ...kept, lines: linesSorted([...hand.lines, line]), last: id };
    },
    null,
    refused,
  );
  return full ? null : next;
}

/**
 * Whether a line of a run may go: an end line never does, since its bars would hang a whole
 * bay past the last leg; a middle one does while the bay it leaves stays inside what any frame spans.
 */
export function legOutRefusedOf(run: readonly number[], index: number): LegOutRefused | null {
  if (index <= 0 || index >= run.length - 1) return 'end';
  const bay = (run[index + 1] as number) - (run[index - 1] as number);
  return bay > STEEL_SPAN_M.max ? 'too_long' : null;
}

/** The rule-book line a bay passes, the farther first; `null` within the row's spacing. */
export function legBayRuleOf(bayM: number, spanM: number, sagRodM: number): LegBayRule | null {
  if (sagRodM > 0 && bayM > sagRodM + 1e-6) return { rule: 'sag_rod', ruleM: sagRodM };
  return bayM > spanM + 1e-6 ? { rule: 'span', ruleM: spanM } : null;
}

/**
 * A line taken out, with every change a hand made that names it: its sizes, feet, bolts,
 * braces, beams and sag rods. The ids it had are never given again.
 */
export function steelLineTakenOut(
  document: StudioDocument,
  laid: SteelRowLines,
  index: number,
): StudioDocument {
  const outOf = (hand: Written): SteelHand | null => {
    const line = lineIn(hand, laid, index);
    if (line === undefined) return null;
    const { id } = line;
    const braces = Array.isArray(hand.braces)
      ? hand.braces.filter((one) => one.at !== id)
      : hand.braces;
    return {
      ...hand,
      lines: hand.lines.filter((one) => one !== line),
      ...(hand.sizes && { sizes: hand.sizes.filter((one) => one.line !== id) }),
      ...(hand.feet && { feet: hand.feet.filter((one) => one.line !== id) }),
      ...(hand.bolts && { bolts: hand.bolts.filter((one) => one.line !== id) }),
      ...(braces !== undefined && { braces }),
      ...(hand.beams && { beams: hand.beams.filter((one) => one.from !== id && one.to !== id) }),
      ...(hand.rods && { rods: hand.rods.filter((one) => one !== id) }),
    };
  };
  return linesChanged(document, laid, outOf, null);
}
