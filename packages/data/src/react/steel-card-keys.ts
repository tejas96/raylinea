import {
  type CardFrame,
  type CardLine,
  type CardLinePick,
  lineBlocked,
  lineStartOf,
  type RoofLineKey,
} from '@raylinea/domain';
import type { SteelLead } from './steel-change-view';

/**
 * The names of the card's steels and each line's frame now: what the card, its tiles, the
 * card's hook and the card that changes the steel all read, so each says it one way.
 */

/** The design's own steel, as it stands. */
export const STANDING = 'steel' as const;
/** The steel of every line's pick together: what the 3D draws and the notes speak of. */
export const PICKED = 'picked' as const;
/** Over steel that stands, the steel as it is with its legs moved apart (*Fewer legs*, `M18`). */
export const FEWER = 'fewer' as const;
/**
 * Over steel that stands, *As now* as the yes keeps it: the steel as it stands, with the rows of each roof
 * *Keep the rows I changed* is off on taken back — the design's own steel itself where none is.
 */
export const NOW = 'now' as const;

/**
 * A steel the step asks for: the design's own (`STANDING`), the card's picks together (`PICKED`),
 * *Fewer legs* (`FEWER`), *As now* (`NOW`), one ready frame of one line (`tileKey`) or one company frame
 * of one line (`ownKey`).
 */
export type SteelKey =
  | typeof STANDING
  | typeof PICKED
  | typeof FEWER
  | typeof NOW
  | `${RoofLineKey}#${CardFrame}`
  | `${RoofLineKey}#own:${string}`;

/**
 * The steel the yes writes, by its key: over steel that stands with *As now* the card's lead, the steel as
 * it stands as the yes keeps it (`NOW`); else the picks together (`PICKED`). The card's figures, its yes's
 * words and whether the yes may be pressed are read from this one steel.
 */
export const yesKeyOf = (lead: SteelLead | null | undefined): typeof NOW | typeof PICKED =>
  lead === 'now' ? NOW : PICKED;

/** The steel of one frame on one line: its tile's numbers. */
export const tileKey = (line: RoofLineKey, ready: CardFrame): SteelKey => `${line}#${ready}`;

/** A lead of the card (*As now*, *Fewer legs*) as weighed on one line: never the steel key `fewer`. */
export type SteelLeadKey = `${RoofLineKey}@${SteelLead}`;
export const leadKeyOf = (line: RoofLineKey, lead: SteelLead): SteelLeadKey => `${line}@${lead}`;

/** What the Lightest tag stands on: a frame's tile or a lead, each of the line it was weighed on. */
export type SteelLightest = SteelKey | SteelLeadKey;

const offers = (line: CardLine, ready: CardFrame): boolean =>
  line.offers.some((offer) => offer.ready === ready && offer.off === null);

/** A line's frame now: the person's pick where the line still offers it, else its start. */
export const linePickOf = (
  line: CardLine,
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
): CardFrame | null => {
  const pick = picks[line.key];
  return pick !== undefined && offers(line, pick) ? pick : lineStartOf(line);
};

/**
 * The picks without the ready frames their line no longer offers. A roof that changed under the open
 * card (an *Undo*) may take other frames: its pick is gone then, and over steel that stands the line is
 * *As now* again, never on a frame nobody picked.
 */
export function picksOffered(
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardLinePick>>,
): Readonly<Record<RoofLineKey, CardLinePick>> {
  const kept: Record<RoofLineKey, CardLinePick> = {};
  for (const line of lines) {
    const pick = picks[line.key];
    if (pick !== undefined && ('own' in pick || offers(line, pick.ready))) kept[line.key] = pick;
  }
  return kept;
}

/** The lines that take steel with the yes: a roof with no word of its own and no blocking question. */
export const linesTaking = (lines: readonly CardLine[]): readonly CardLine[] =>
  lines.filter((line) => line.none === null && !lineBlocked(line) && line.offers.length > 0);

/** The line a person opened among several: its tiles weigh its own rows; `null` with one line or none. */
export const openAmongOf = (
  lines: readonly CardLine[],
  open: RoofLineKey | null,
): CardLine | null => (lines.length > 1 ? (lines.find((line) => line.key === open) ?? null) : null);
