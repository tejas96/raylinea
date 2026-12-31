import { MM_PER_M } from '../format/measurement';
import type { PartId, SteelSize } from './steel';
import { isClosed } from './steel-bolt-fit';
import { raised3, sizeB, sizeH, type V3 } from './steel-maker';
import { BOLTS_PITCH } from './steel-maker-cleat';
import { boltFor, sizeFor } from './steel-maker-hand';
import type { LegMade } from './steel-maker-legs';
import { type FrameRun, placeOf } from './steel-maker-run';

/**
 * Where a brace or a knee meets a leg: clear of the bolts and the plate at the leg's top, a knee no lower than the
 * free height the frame asks, and two knees of one tube leg apart where that leaves room, as the bolt of each goes
 * right through it.
 */

/** Steel past each end's hole. */
export const BRACE_PAST_M = 0.025;
/** A knee shorter down its leg than this does not brace it (ours, confirm). */
const KNEE_LEAST_M = 0.15;

/**
 * How high a leg's frame stands over the floor under it — to the rafter's top over it, as the rules
 * measure a frame: a block counts, it lifts the leg.
 */
export const topOver = (leg: LegMade | undefined) =>
  leg === undefined ? 0 : leg.frameTop[2] - leg.floor[2];

/**
 * A point on a leg, moved down where it would stand nearer its cleat's bolts than a brace may; on the
 * leg's back (`size`: the brace there), also clear of its cleat plate by the brace's end.
 */
export function clearOn(leg: LegMade, at: V3, size?: SteelSize): V3 {
  const under = size === undefined ? leg.clear : Math.min(leg.clear, leg.plateLow - reachOf(size));
  return at[2] > under ? [at[0], at[1], under] : at;
}

/** How far a brace's steel reaches past its hole: its end, and half its width. */
export const reachOf = (size: SteelSize) => BRACE_PAST_M + Math.max(sizeH(size), sizeB(size)) / 2;

/**
 * How far down its leg a knee starts: the frame's knee, or shorter where that would hang its steel
 * under the free height (`walkUnderFreeOf`), so long as it still braces; a leg too short for both
 * keeps the least knee, and the checker marks the row's head room.
 */
function kneeDrop(run: FrameRun, leg: LegMade, size: SteelSize): number {
  const most = run.ask.frame.rules.kneeM;
  const room = topOver(leg) - run.free - reachOf(size);
  return Math.max(Math.min(most, room), Math.min(most, KNEE_LEAST_M));
}

/** The section of the braces a line leads: a hand's own, else the row's. */
export const braceAt = ({ ask, sizes }: FrameRun, id: PartId | null): SteelSize =>
  sizeFor(ask.frame, ask.hand, 'brace', placeOf(id)) ?? sizes.brace;

/** How far apart two knees' bolts stand on a leg: on a tube each goes right through it, so two at one height meet in it. */
const crossingOf = (run: FrameRun, leg: LegMade, id: PartId | null): number =>
  isClosed(leg.size)
    ? (BOLTS_PITCH * boltFor(run.ask.frame, run.ask.hand, 'brace', placeOf(id)).d) / MM_PER_M
    : 0;

/** A line as its knees read it: its id, and the lines that lead the bays beside it, whose knees along the row its legs hold too. */
export interface LineKneed {
  readonly id: PartId | null;
  readonly leads: readonly (PartId | null)[];
}

/** Where the knee across the row leaves its leg: over the ones along the row, which may not hang any lower. */
export function kneeAcrossFrom(run: FrameRun, leg: LegMade, { id, leads }: LineKneed): V3 {
  const size = braceAt(run, id);
  const drop = Math.min(...[id, ...leads].map((one) => kneeDrop(run, leg, braceAt(run, one))));
  const over = Math.max(drop - crossingOf(run, leg, id), Math.min(drop, KNEE_LEAST_M));
  return clearOn(leg, raised3(leg.frameTop, -over), size);
}

/**
 * Where a knee along the row, of the section `size`, leaves a leg of a line: under the bolt of the knee across
 * there, but never lower than the free height asks. A leg too short for both keeps the free height, and its
 * drawing marks the two bolts.
 */
export function kneeAlongFrom(run: FrameRun, leg: LegMade, size: SteelSize, line: LineKneed): V3 {
  const from = clearOn(leg, raised3(leg.frameTop, -kneeDrop(run, leg, size)));
  const crossing = crossingOf(run, leg, line.id);
  if (crossing === 0) return from;
  const free = leg.floor[2] + run.free + reachOf(size);
  const most = Math.max(kneeAcrossFrom(run, leg, line)[2] - crossing, free);
  return [from[0], from[1], Math.min(from[2], most)];
}
