import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelBolt, SteelFrame, SteelJoint, SteelSize } from './steel';
import { holeMmOf } from './steel-bolt-fit';
import { along, type Piece, type Put, sideOut, throughOf } from './steel-holes-on';
import {
  boltAt,
  dot3,
  legEndCode,
  length3,
  plus3,
  pointOf,
  type SteelMade,
  type SteelSpotKind,
  sizeAt,
  sizeB,
  sizeH,
  spotBoltKey,
  spotKindOf,
  spotSizeKey,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import { JOIN_PLATE_M } from './steel-maker-joins';
import { angleGaugeMm } from './steel-maker-joint-parts';
import { BOLT_IN_LEG, BOLT_IN_RAFTER } from './steel-maker-legs';
import type { SteelBarKind } from './steel-parts';

/**
 * The holes each small part makes in the pieces it touches (`steel-holes.ts`): a leg's
 * cleat plate's bolts, a cleat's, a joint plate's or an inner sleeve's, a clamp's and a bolt through a
 * panel's own hole.
 */

/** A tent's top leg. */
const TOP = legEndCode('top');
/** An end clamp's bolt stands this far outside the panel's frame. */
export const END_CLAMP_OUT_M = 0.012;
/** A joint plate's inner bolts, each side of the joint; its outer ones stand by the plate's ends. */
const SPLICE_IN_M = 0.04;
/** A piece this near a joint ends there. */
const AT_END_M = 0.005;
/** A part touches the piece it is made for to the millimetre: a purlin a hand put beside it is this far off at least. */
const TOUCH_M = 0.002;
/** A drain hole stands this far beside its leg's cleat, 10 mm wide. */
const DRAIN_BESIDE_M = 0.05;
const DRAIN_MM = 10;
/** How near a part stands to a piece's line to touch it, by kind. */
const REACH_M: Partial<Record<SteelSpotKind, number>> = {
  bolt: 0.075,
  cleat: 0.085,
  splice: 0.06,
  sleeve: 0.06,
  mid: 0.085,
  end: 0.085,
  panel_bolt: 0.085,
};
const CARRIERS: readonly SteelBarKind[] = ['purlin', 'long', 'rafter'];
/** The bars a leg's cleat plate is bolted to: a rafter, or a sideways row's long bar on its legs. */
const RAFTERS: readonly SteelBarKind[] = ['rafter', 'long'];
const CLAMPED: readonly SteelBarKind[] = ['purlin', 'rail'];

/** A small part as the holes read it: its place, its ways, its side, its bolt, its section and the frame of its row. */
interface Spot {
  readonly at: V3;
  readonly up: V3;
  readonly way: V3;
  readonly side: number;
  readonly reach: number;
  readonly frame: SteelFrame;
  /** The part's own bolt; with none, its frame's for the joint. */
  readonly bolt: SteelBolt | undefined;
  /** A cleat's angle, a joint plate's or a sleeve's section. */
  readonly size: SteelSize | undefined;
  readonly joints: SteelJointFacts;
}

/** The hole of a part's bolt at a joint. */
const boltMm = (spot: Spot, joint: SteelJoint): number =>
  holeMmOf(spot.bolt ?? spot.frame.bolts[joint]);

/**
 * A bolt of leg to rafter, each through the part its cleat plate meets it at (`legCleatOf`): a slot in
 * the leg's web, so the height is set on site; round on the middle line of the rafter's web, or of a
 * long bar's; through both walls of a tube.
 */
function boltHoles(piece: Piece, spot: Spot, put: Put) {
  const leg = piece.kind === 'leg';
  if (spot.side !== (leg ? BOLT_IN_LEG : BOLT_IN_RAFTER)) return;
  if (!leg && !RAFTERS.includes(piece.kind)) return;
  const on = along(piece, spot.at, spot.reach);
  const slot = leg ? { slot: spot.frame.slots.legMm } : {};
  if (on !== null)
    put(on, { mm: boltMm(spot, 'leg_rafter'), side: 'web', ...slot, ...throughOf(piece) });
}

const isAt = (m: number, atM: number): boolean => Math.abs(m - atM) <= TOUCH_M;

/** Whether a cleat's foot lies on a piece's own face, not on the face of one that lies over or under it. */
const standsOn = ({ size }: Piece, { up }: Spot, off: V3): boolean =>
  size === undefined || isAt(dot3(off, unit3(up)), sizeH(size) / 2);

/** Whether a cleat holds this purlin, by its back or, a knee's, by its middle: another may stand close beside it. */
function holdsIt({ kind, size }: Piece, { way }: Spot, off: V3): boolean {
  if (kind !== 'purlin' || size === undefined) return true;
  const beside = dot3(off, unit3(way));
  return isAt(beside, sizeB(size) / 2) || isAt(beside, 0);
}

/**
 * A cleat: through the bar it stands on at the gauge of the cleat's lying leg, and through the bar it
 * holds on that bar's middle line (`cleatAngleOf`) — slotted along a purlin, so it slides to the
 * panel; a drain hole beside it in the lower side of an open purlin. It stands on the bar's side that
 * its own `up` points out of: a purlin's on the top of the rafter, a knee's under it.
 */
function cleatHoles(piece: Piece, spot: Spot, put: Put) {
  if (piece.kind === 'leg') return;
  const under = piece.kind === 'rafter' || Math.abs(dot3(piece.w, spot.way)) > 0.9;
  const gauge = spot.size === undefined ? 0 : angleGaugeMm(spot.size) / MM_PER_M;
  const middle = piece.size === undefined ? 0 : sizeH(piece.size) / 2;
  const at = under
    ? plus3(spot.at, times3(spot.way, gauge))
    : plus3(spot.at, times3(unit3(spot.up), middle));
  const on = along(piece, at, spot.reach);
  if (on === null || !(under ? standsOn(piece, spot, on.off) : holdsIt(piece, spot, on.off)))
    return;
  const slot = piece.kind === 'purlin' && !under ? { slot: spot.frame.slots.cleatMm } : {};
  const mm = boltMm(spot, 'rafter_purlin');
  const side = under ? sideOut(piece, spot.up) : 'web';
  const holds = put(on, { mm, side, ...slot, ...throughOf(piece) });
  if (holds && piece.kind === 'purlin' && throughOf(piece).through === undefined)
    put(on.s + DRAIN_BESIDE_M, { mm: DRAIN_MM, side: 'under', drain: true });
}

/** The holes of a joint plate or an inner sleeve along it, in metres from the joint; `mm`: how wide each is. */
export function joinHolesOf(
  mm: number,
  { edgeHoles }: Pick<SteelJointFacts, 'edgeHoles'>,
): readonly number[] {
  const out = JOIN_PLATE_M / 2 - (edgeHoles.cut * mm) / MM_PER_M;
  return [-out, -SPLICE_IN_M, SPLICE_IN_M, out];
}

/** A joint plate or an inner sleeve: four bolts through the two bars that end at it, the outer ones the cut edge's distance in from its ends. */
function spliceHoles(piece: Piece, spot: Spot, put: Put) {
  const on = CARRIERS.includes(piece.kind) ? along(piece, spot.at, spot.reach) : null;
  // Its middle is the joint: the end of another bar close beside it is off this line.
  if (on === null || length3(on.off) > AT_END_M) return;
  if (Math.min(on.s, piece.long - on.s) > AT_END_M) return;
  const mm = boltMm(spot, 'bar_join');
  for (const d of joinHolesOf(mm, spot.joints))
    put(on.s + d, { mm, side: 'web', ...throughOf(piece) });
}

/** A clamp's bolt in the bar's top: an end clamp's 12 mm outside the panel's frame. */
function clampHoles(piece: Piece, spot: Spot, put: Put, end: boolean) {
  if (!CLAMPED.includes(piece.kind)) return;
  const out = end ? spot.side * END_CLAMP_OUT_M : 0;
  const on = along(piece, plus3(spot.at, times3(spot.way, out)), spot.reach);
  if (on !== null) put(on, { mm: boltMm(spot, 'clamp'), side: 'top', ...throughOf(piece) });
}

/** A bolt through a panel's own hole, in the top of the purlin or the short rail under it. */
function panelBoltHoles(piece: Piece, spot: Spot, put: Put) {
  const on = CLAMPED.includes(piece.kind) ? along(piece, spot.at, spot.reach) : null;
  if (on !== null) put(on, { mm: boltMm(spot, 'panel_bolt'), side: 'top', ...throughOf(piece) });
}

const SPOT_HOLES: Partial<Record<SteelSpotKind, (piece: Piece, spot: Spot, put: Put) => void>> = {
  bolt: boltHoles,
  cleat: cleatHoles,
  splice: spliceHoles,
  sleeve: spliceHoles,
  mid: (piece, spot, put) => clampHoles(piece, spot, put, false),
  end: (piece, spot, put) => clampHoles(piece, spot, put, true),
  panel_bolt: panelBoltHoles,
};

/** The holes a small part makes in a piece it touches. */
export function spotHoles(
  made: SteelMade,
  piece: Piece,
  table: { readonly frame: SteelFrame; readonly joints: SteelJointFacts },
  i: number,
  put: Put,
) {
  const kind = spotKindOf(made.spots.kind[i] as number);
  const holes = kind === null ? undefined : SPOT_HOLES[kind];
  const reach = kind === null ? undefined : REACH_M[kind];
  if (holes === undefined || reach === undefined) return;
  // A tent's second side has no part of the first's but the bolts of the plate at the ridge, which holds both rafters.
  const atRidge = kind === 'bolt' && made.spots.end[i] === TOP;
  if (made.spots.tentSide[i] !== piece.tentSide && !atRidge) return;
  const spot = {
    at: pointOf(made.spots.at, i),
    up: pointOf(made.spots.up, i),
    way: pointOf(made.spots.along, i),
    side: made.spots.side[i] as number,
    reach,
    frame: table.frame,
    bolt: boltAt(made, spotBoltKey(made.spots, i)),
    size: sizeAt(made, spotSizeKey(made.spots, i)),
    joints: table.joints,
  };
  holes(piece, spot, put);
}
