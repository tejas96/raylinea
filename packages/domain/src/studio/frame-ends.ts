import type { KnownHold, PanelRow } from './panels';

/**
 * The room two frames need where their ends meet: end to end in one line, or at the top of a tent. There
 * each side's bars run on past its last panel, and an end clamp holds that panel's edge, so a gap that is
 * right between two panels of one frame is too small between two frames.
 */

/** Bars pass the outer panels by this much, where nothing stands near their end. */
export const BAR_PAST_M = 0.05;
/** Two bars end this far apart at least: for the saw, the crew's hand and the day's heat. */
export const BARS_APART_M = 0.01;
/** A bar passes a clamped panel by this at least: the clamp's bolt, and the steel past its hole. */
const CLAMP_PAST_M = 0.03;

/**
 * What the studio leaves between the panels of two frames whose ends meet: nearly a whole bar end for each, and
 * `BARS_APART_M` between them.
 */
export const ENDS_APART_M = 2 * BAR_PAST_M;
/** The least two such panels stand apart with room for an end clamp on each. */
export const ENDS_LEAST_M = 2 * CLAMP_PAST_M + BARS_APART_M;

/** How far steel may pass a frame's outer panel, the next frame's panel `clearM` away: half of what two bars leave. */
export const endRoomOf = (clearM: number): number => Math.max(0, (clearM - BARS_APART_M) / 2);
/** How far a bar passes its outer panel where it has this much room. */
export const barPastIn = (roomM: number): number => Math.min(BAR_PAST_M, roomM);
/** What the studio leaves between two frames whose panels stand `gapM` apart in each. */
export const endsApartOf = (gapM: number): number => Math.max(gapM, ENDS_APART_M);

/** The holds a tilted frame on legs is made for. */
export const ON_LEGS: ReadonlySet<PanelRow['hold']> = new Set<KnownHold>([
  'blocks',
  'bolted',
  'walk_under',
]);

/**
 * How far apart the two sides of a tent stand at its top, level. A panel gap, as their bars run along the
 * row; but sideways panels on legs lie on short rails up the tilt, so both sides' rails and end clamps meet
 * there.
 */
export const ridgeGapOf = (row: Pick<PanelRow, 'way' | 'hold'>, gapM: number): number =>
  row.way === 'sideways' && ON_LEGS.has(row.hold) ? endsApartOf(gapM) : gapM;
