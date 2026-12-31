import { STEEL_FACTS_DEFAULT } from '../format/steel-facts-values';
import { STEEL_SPAN_M } from '../format/steel-ranges';
import {
  type BraceWay,
  bracesWordOf,
  type LegEnd,
  type PartId,
  type SteelBolt,
  type SteelFoot,
  type SteelFrame,
  type SteelHand,
  type SteelJoint,
  type SteelOnLine,
  type SteelPart,
  type SteelSize,
} from './steel';
import { namesEnd } from './steel-leg-places';
import { legEndCode } from './steel-maker';

/**
 * What a person changed on a row by hand (`SteelHand`), as the maker asks it: the size, the foot and
 * the bolt of one part, and whether a brace stands. The most particular change wins — this end of
 * this line, then this line, then the whole row — and with none the frame's own.
 */

/** Where a part stands: its line by id (`null` while the row's lines are not written down), its end. */
export interface PartPlace {
  readonly line: PartId | null;
  readonly end?: LegEnd;
  readonly mid?: number;
}

const ROW: PartPlace = { line: null };

/** How well a change names a place: −1 for another place, more for a nearer match. */
function fitOf(on: SteelOnLine, place: PartPlace): number {
  if (on.line === undefined) return 0;
  if (on.line !== place.line) return -1;
  if (on.end === undefined) return 1;
  if (!namesEnd(on.end, place.end) || (on.end === 'middle' && on.mid !== place.mid)) return -1;
  return on.end === place.end ? 3 : 2;
}

/** The change of a list that names a place best; `undefined` with none. */
function best<Item extends SteelOnLine>(list: readonly Item[] | undefined, place: PartPlace) {
  let found: Item | undefined;
  let score = -1;
  for (const item of list ?? []) {
    const own = fitOf(item, place);
    if (own > score) [found, score] = [item, own];
  }
  return found;
}

/** A part's section: a hand's, else the frame's (a beam has none in the frame). */
export function sizeFor(
  frame: SteelFrame,
  hand: SteelHand | null,
  part: SteelPart,
  place: PartPlace = ROW,
): SteelSize | null {
  const own = best(
    hand?.sizes?.filter((size) => size.part === part),
    place,
  );
  if (own !== undefined) return own.size;
  return part === 'beam' ? null : frame.parts[part];
}

/** A foot: a hand's, else the frame's. */
export const footFor = (frame: SteelFrame, hand: SteelHand | null, place: PartPlace): SteelFoot =>
  best(hand?.feet, place)?.foot ?? frame.foot;

/** A joint's bolt: a hand's, else the frame's. */
export function boltFor(
  frame: SteelFrame,
  hand: SteelHand | null,
  joint: SteelJoint,
  place: PartPlace = ROW,
): SteelBolt {
  const own = best(
    hand?.bolts?.filter((bolt) => bolt.joint === joint),
    place,
  );
  return own?.bolt ?? frame.bolts[joint];
}

/**
 * Whether a brace stands: the hand's word for its own line, where it gave one; else the row's word
 * for every brace (`bracesWordOf`: its own *none* or *every*, else its frame's *All rows*); else the
 * maker's own rule (`auto`).
 */
export function braceStands(
  hand: SteelHand | null,
  frame: Pick<SteelFrame, 'braces'>,
  line: PartId | null,
  way: BraceWay,
  auto: boolean,
): boolean {
  const listed = typeof hand?.braces === 'string' ? undefined : hand?.braces;
  const own = line === null ? undefined : listed?.find((one) => one.at === line && one.way === way);
  if (own !== undefined) return own.on;
  const word = bracesWordOf(hand, frame);
  return word === null ? auto : word === 'every';
}

/** A row's wind shield: its own word, else its frame's. */
export const shieldOn = (frame: SteelFrame, hand: SteelHand | null): boolean =>
  hand?.shield ?? frame.shield;

/**
 * Rules a frame copies from its market's pack, as the pack starts them: what a frame saved before the
 * pack named them is read with.
 */
export const RULE_STARTS = STEEL_FACTS_DEFAULT.rules;

/** How far a foot keeps from what it must not stand on, beside its own half. */
export const footClearOf = (frame: SteelFrame): number =>
  frame.rules.footClearM ?? RULE_STARTS.footClearM;
/**
 * The free height under a walk-under frame's or a pergola's lowest steel, and over a thing under a
 * pergola: the market's figure where the site asks one (India's subsidy, 2.44 m), else the frame's own
 * copy of it, and never less than the frame's head room over a walkway (2.10 m). The knees, the
 * pergola and the checker all read this one.
 */
export const walkUnderFreeOf = (
  frame: SteelFrame,
  site: { readonly freeM: number | null },
): number => Math.max(frame.rules.headRoomM, site.freeM ?? frame.rules.walkUnderFreeM ?? 0);
/** The most the end past the last leg may hang, as a share of a span. */
export const endShareMostOf = (frame: SteelFrame): number =>
  frame.rules.endShareMost ?? RULE_STARTS.endShareMost;
/** The shortest piece any bar is cut to. */
export const pieceLeastOf = (frame: SteelFrame): number =>
  frame.rules.pieceLeastM ?? RULE_STARTS.pieceLeastM;

/** The most a row's bays span along it: the hand's while it writes no lines down, else the frame's. */
export const rowSpanOf = (ask: { readonly frame: SteelFrame; readonly hand: SteelHand | null }) =>
  Math.max(
    (ask.hand?.lines === undefined ? ask.hand?.spanM?.metres : undefined) ?? ask.frame.spanM.metres,
    STEEL_SPAN_M.min,
  );

/** A row's typed end length: the hand's while it writes no lines down, else the frame's; `null`: none. */
export const typedEndOf = (ask: {
  readonly frame: SteelFrame;
  readonly hand: SteelHand | null;
}): number | null =>
  (ask.hand?.lines === undefined ? ask.hand?.endM?.metres : undefined) ??
  ask.frame.endM?.metres ??
  null;

/** The longest piece people can carry up to this roof, where the frame or the ask names one. */
export function carryOf(frame: SteelFrame, asked: number | undefined): number | null {
  const most = Math.min(frame.carryM?.metres ?? Infinity, asked ?? Infinity);
  return Number.isFinite(most) ? most : null;
}

/** A hand's beam as the lines read it: its two end lines by place in `ids`, the leg end it carries. */
export interface HandBeam {
  readonly from: number;
  readonly to: number;
  /** The leg end it takes the place of, as `legEndCode` gives it: a middle by its number. */
  readonly end: number;
  readonly size: SteelSize;
}

/**
 * A hand's beams over the lines `ids` names, each from its lower line to its higher; one of a line gone is passed
 * by. `oneTop`: the table's two sides share their top legs (`onOneTop`), else a beam over one lies on the back legs.
 */
export function handBeams(
  hand: SteelHand | null,
  ids: readonly (PartId | null)[],
  oneTop: boolean,
): HandBeam[] {
  const out: HandBeam[] = [];
  for (const beam of hand?.beams ?? []) {
    const [a, b] = [ids.indexOf(beam.from), ids.indexOf(beam.to)];
    if (a < 0 || b < 0 || a === b) continue;
    const over = !oneTop && namesEnd(beam.end, 'back') ? 'back' : beam.end;
    const end = legEndCode(over, over === 'middle' ? (beam.mid ?? 0) : 0);
    out.push({ from: Math.min(a, b), to: Math.max(a, b), end, size: beam.size });
  }
  return out;
}

/** The leg ends of each line a hand's beam carries instead of a leg of its own, by the line's place. */
export function bareOf(beams: readonly HandBeam[]): Map<number, Set<number>> {
  const bare = new Map<number, Set<number>>();
  for (const beam of beams) {
    for (let i = beam.from + 1; i < beam.to; i++)
      bare.set(i, new Set([...(bare.get(i) ?? []), beam.end]));
  }
  return bare;
}
