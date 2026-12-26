import {
  CARD_FRAMES,
  type CardLine,
  type CardLinePick,
  cardSpanOf,
  frameOnLegs,
  type RoofLineKey,
  type SteelStepEvent,
  type StudioDocument,
  type StudioSteel,
} from '@raylinea/domain';
import { openAmongOf, picksOffered } from './steel-card-keys';
import { type CardLeads, steelOnLine } from './steel-card-leads';
import type { SteelChangeView, SteelLead } from './steel-change-view';
import { steelLengthOf } from './steel-number-of';
import type { SteelMoves } from './steel-screen-view';
import { steelChosen } from './use-steel-made';

/**
 * The line the card that changes the steel acts on — the only one, or the one open
 * among several — and the legs apart at most set on it: one spacing for each roof's line, so *As now*,
 * *Fewer legs*, the slide and *Keep the rows I changed* on one roof never change another roof's steel.
 */

/**
 * The legs apart at most the card that changes the steel marks *Now*: the widest of the frames on legs
 * the rows stand on, for no leg stands farther from the next; a design with no frame on legs, its first
 * frame's. A slide sets one spacing on every frame on legs of its roof: closer than a frame's own it may
 * add legs there, and where two frames stand at different spacings a slide between them moves one's legs
 * apart and the other's closer — so whether it moves a leg is told table by table (`changeOf`).
 */
export function spanNowOf(steel: StudioSteel | null | undefined): number {
  if (steel == null) return 0;
  const used = new Set(steel.rows.map((row) => row.frame));
  const spans = steel.frames.flatMap((frame) => {
    const ready = CARD_FRAMES.find((kind) => kind === frame.ready);
    const onLegs = used.has(frame.id) && ready !== undefined && frameOnLegs(ready);
    return onLegs ? [frame.spanM.metres] : [];
  });
  return spans.length > 0 ? Math.max(...spans) : (steel.frames[0]?.spanM.metres ?? 0);
}

/** *Now* on the line open among several, its own rows' (`spanNowOf`); one line or none open, the whole steel's. */
export const spanNowOn = (steel: StudioSteel | null | undefined, line: CardLine | null): number =>
  spanNowOf(steel == null || line === null ? steel : steelOnLine(steel, line));

const NO_SPANS: Readonly<Record<string, number>> = {};

/**
 * The legs apart set on the card that changes the steel, by line: the first card, after *No steel*, has
 * none, so it never asks for frames at the spacing the steel stood at.
 */
export const changeSpansOf = (
  document: StudioDocument | null,
  spans: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> => (steelChosen(document) ? spans : NO_SPANS);

/** The line the card that changes the steel acts on, and whether a spacing moves its legs. */
export interface ActedLine {
  readonly line: CardLine;
  readonly legs: boolean;
}

/**
 * The line the card's spacing, *As now*, *Fewer legs* and *Keep the rows I changed* act on — the only
 * one, or the one open among several; `null` with several and none open — and whether a spacing moves
 * its legs: its ready frame
 * picked stands on legs, or with no pick some of its rows stand on legs now (`CardLeads.fewerOn`). A
 * company frame keeps its own spacing.
 */
export function actedLineOf(
  lines: readonly CardLine[],
  open: RoofLineKey | null,
  picks: Readonly<Record<string, CardLinePick>>,
  leads: CardLeads | null,
): ActedLine | null {
  const line = lines.length === 1 ? (lines[0] ?? null) : openAmongOf(lines, open);
  if (line === null) return null;
  const pick = picksOffered([line], picks)[line.key];
  if (pick === undefined) return { line, legs: leads?.fewerOn.has(line.key) === true };
  return { line, legs: 'ready' in pick && frameOnLegs(pick.ready) };
}

/**
 * The line the card acts on as the card that changes the steel weighs it: the spacing set on it, the
 * lead its rows stand on, and the spacing its *Fewer legs* stands at; all `null` with none.
 */
export function actedHereOf(
  acted: ActedLine | null,
  spans: Readonly<Record<string, number>>,
  leads: CardLeads,
): {
  readonly spanM: number | null;
  readonly lead: SteelLead | null;
  readonly fewerM: number | null;
} {
  const key = acted?.line.key;
  if (key === undefined) return { spanM: null, lead: null, fewerM: null };
  return {
    spanM: spans[key] ?? null,
    lead: leads.lines.get(key) ?? null,
    fewerM: leads.fewerOn.get(key) ?? null,
  };
}

/**
 * The legs apart at most the line the card acts on takes, *Now* where its rows stand (`spanNowOn`);
 * `null` where a spacing moves no leg (`SteelChangeView.span`).
 */
export function changeSpanOf(
  steel: StudioSteel,
  open: CardLine | null,
  acted: ActedLine | null,
  spanM: number | null,
): SteelChangeView['span'] {
  if (acted?.legs !== true) return null;
  const now = spanNowOn(steel, open);
  const set = spanM === null ? undefined : { metres: spanM, setBy: 'person' as const };
  return { ...steelLengthOf('span', set, now), now };
}

/**
 * The card's slide and its two leads, on the line the card acts on alone; nothing with several lines and
 * none open. A slide that lands on *Now* is that roof's steel as it is: each frame keeps its own spacing.
 */
export function changeSpanMoves(
  dispatch: (event: SteelStepEvent) => void,
  steel: StudioSteel | null,
  open: CardLine | null,
  acted: ActedLine | null,
): Pick<SteelMoves, 'cardSpan' | 'cardNow'> {
  return {
    cardSpan: (metres) => {
      if (acted === null) return;
      const at = cardSpanOf(metres, spanNowOn(steel, open));
      dispatch({ type: 'card_span', metres: at, line: acted.line.key });
    },
    cardNow: (metres) => {
      if (acted !== null) dispatch({ type: 'card_now', metres, line: acted.line.key });
    },
  };
}
