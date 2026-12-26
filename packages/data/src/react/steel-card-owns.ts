import {
  CARD_FRAMES,
  type CardFrame,
  type CardLine,
  type CardLinePick,
  type CardPick,
  limitLinesOf,
  linesPickedOf,
  type OwnFrameTaken,
  type RoofHere,
  type RoofLineKey,
  type StudioDocument,
  type StudioSteel,
  steelOwnUsed,
} from '@raylinea/domain';
import { picksOffered, type SteelKey } from './steel-card-keys';

/**
 * A company's own frames on the card. The decision: a company frame (from
 * `/studio/steel-frames`) whose kind a line offers, and whose hold the steel picked there takes, stands
 * as one more tile on that line, after the ready frames, with *Saved*. Its kilos and legs are made by
 * the steel maker in the worker as a ready frame's are: the company frame carries every number. Picked,
 * the yes writes a copy of it (its `own` the company frame's id, its name) for that line's rows, through
 * the frames sheet's own *Use it* act (`steelOwnUsed`), one Undo. A frame the roof goes past still
 * stands, and says so. While the company's frames are read, or where they could not be, the line has
 * its ready frames alone.
 */

/** A company frame that suits a line of the card: the line, the frame, and the ready kind it is. */
export interface CardOwn {
  readonly line: CardLine;
  readonly own: OwnFrameTaken;
  readonly ready: CardFrame;
}

/** A company frame's tile as the card lists it: on which line, its name, and the limits it goes past. */
export interface CardOwnShown {
  readonly line: RoofLineKey;
  readonly id: string;
  readonly name: string;
  readonly ready: CardFrame;
  /** Limits the roof goes past, of those its signer named. */
  readonly past: number;
}

/** The steel of a company frame's tile on a line, by the line's key and the frame's id. */
export const ownKey = (line: RoofLineKey, own: string): SteelKey => `${line}#own:${own}`;

/** The ready kind a company frame is, where the card knows it. */
export const ownReadyOf = (own: OwnFrameTaken): CardFrame | null =>
  CARD_FRAMES.find((kind) => kind === own.frame.ready) ?? null;

/**
 * The steel the picks write, then each company frame picked put under its own line's rows; `null`
 * where no row takes a frame, or a company frame takes none of its line's rows (another hold).
 */
export function steelOwnedOf(
  document: StudioDocument,
  steel: StudioSteel | null,
  owned: readonly CardOwn[],
): StudioSteel | null {
  let made = steel;
  for (const { line, own } of owned) {
    if (made === null) return null;
    const used = steelOwnUsed({ ...document, steel: made }, own, null, new Set(line.rows));
    if (used.kind !== 'used') return null;
    made = used.document.steel ?? null;
  }
  return made;
}

/**
 * The card's picks apart, by line: the ready frames picked that their line still offers, and the company
 * frames picked by their row ids. A line holds one or the other.
 */
export function picksApart(
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardLinePick>>,
): {
  readonly ready: Readonly<Record<RoofLineKey, CardFrame>>;
  readonly own: Readonly<Record<RoofLineKey, string>>;
} {
  const ready: Record<RoofLineKey, CardFrame> = {};
  const own: Record<RoofLineKey, string> = {};
  for (const [line, pick] of linesPickedOf(picksOffered(lines, picks))) {
    if ('own' in pick) own[line] = pick.own;
    else ready[line] = pick.ready;
  }
  return { ready, own };
}

/** The company frames picked on the card, among those that suit their line. */
export const ownedPicks = (
  owns: readonly CardOwn[],
  ownPicks: Readonly<Record<RoofLineKey, string>>,
): readonly CardOwn[] => owns.filter((each) => ownPicks[each.line.key] === each.own.id);

/** The picks as the steel is made from them: a line with a company frame takes that frame's kind. */
export function picksWithOwns(
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  owned: readonly CardOwn[],
): Readonly<Record<RoofLineKey, CardFrame>> {
  if (owned.length === 0) return picks;
  return { ...picks, ...Object.fromEntries(owned.map((each) => [each.line.key, each.ready])) };
}

/** A line's picks, one line on one kind: what a company frame's tile is made from first. */
export const ownPickOf = ({ line, ready }: CardOwn): readonly CardPick[] => [{ line, ready }];

/** A company frame's tile with the limits the roof goes past under its own steel. */
export function ownShownOf(
  each: CardOwn,
  hereOf: (steel: StudioSteel) => RoofHere,
  steel: StudioSteel | undefined,
  land: readonly string[],
): CardOwnShown {
  const past =
    steel === undefined
      ? 0
      : limitLinesOf(each.own.frame.limits, hereOf(steel), {
          signed: each.own.signed,
          land,
        }).filter((line) => line.past).length;
  return {
    line: each.line.key,
    id: each.own.id,
    name: each.own.name,
    ready: each.ready,
    past,
  };
}
