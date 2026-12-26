import {
  type BoltSize,
  type BoltTo,
  boltLongsFor,
  type CleatSide,
  cleatPathsOf,
  handOnSide,
  jointPathOf,
  PART_SCOPES,
  rafterLongOf,
  STEEL_BOLT_COUNT,
  type SteelBolt,
  type SteelFrame,
  type SteelJoint,
  type SteelPick,
  type StructureFoot,
  steelBoltOf,
} from '@raylinea/domain';
import {
  BOLT_IN_LEG,
  boltFor,
  length3,
  minus3,
  placeKeyOf,
  placeOf,
  plateAt,
  pointOf,
  type SteelMade,
  type SteelSpotKind,
  spotCodeOf,
  spotKindOf,
  spotPlateKey,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { CLAMP_NEAR_M } from './steel-joint-of';
import { steelRowAt } from './steel-number-of';
import { pickSideOf, steelPartAt } from './steel-pick';
import { type RowsSource, scopeOf, scopesOn } from './steel-rows-of';
import type { SteelBoltLine, SteelJointView } from './steel-rows-view';

/**
 * What the sheet of a joint's bolts shows: read off the steel the maker made at the part
 * picked — leg to rafter by each side of its cleat plate — and the lengths each bolt is offered in.
 */

/** The joint a small part's bolt fastens, by the part. */
export const SPOT_JOINT: Partial<Record<SteelSpotKind, SteelJoint>> = {
  bolt: 'leg_rafter',
  leg_cleat: 'leg_rafter',
  cleat: 'rafter_purlin',
  mid: 'clamp',
  end: 'clamp',
  panel_bolt: 'panel_bolt',
  brace_bolt: 'brace',
  splice: 'bar_join',
  sleeve: 'bar_join',
  anchor: 'anchor',
};
/** A leg's top: its bolts, its cleat and the clamp near it make one joint. */
const LEG_TOP: ReadonlySet<SteelJoint> = new Set(['leg_rafter', 'rafter_purlin', 'clamp']);
const CLAMPS = new Set([spotCodeOf('mid'), spotCodeOf('end')]);
const [BOLT, LEG_CLEAT] = [spotCodeOf('bolt'), spotCodeOf('leg_cleat')];
/** A clamp's or a panel's own bolt comes small; the frame's in these. */
const SMALL_BOLTS: readonly BoltSize[] = [8, 10];
const FRAME_BOLTS: readonly BoltSize[] = [10, 12, 16];

/** The joint a small part's bolt fastens; `undefined` for a part no joint's bolt holds. */
const jointOfSpot = (code: number): SteelJoint | undefined => {
  const kind = spotKindOf(code);
  return kind === null ? undefined : SPOT_JOINT[kind];
};

/** The clamp nearest a point within a joint's reach, by its place in the list; `null` with none. */
function clampNear(made: SteelMade, range: readonly [number, number], here: V3): number | null {
  let best: { readonly i: number; readonly far: number } | null = null;
  for (let i = range[0]; i < range[1]; i++) {
    if (!CLAMPS.has(made.spots.kind[i] as number)) continue;
    const far = length3(minus3(pointOf(made.spots.at, i), here));
    if (far < CLAMP_NEAR_M && (best === null || far < best.far)) best = { i, far };
  }
  return best?.i ?? null;
}

/** A leg's cleat plate's side a bolt of leg to rafter goes through, by the mark the maker gave it. */
const cleatSideOf = (made: SteelMade, i: number): CleatSide =>
  made.spots.side[i] === BOLT_IN_LEG ? 'leg' : 'rafter';

/**
 * The bolts at the joint of a picked part, each joint once — leg to rafter once a side of its cleat
 * plate — as the maker fastened them: a leg's top names its bolts, its cleat and the clamp nearest
 * it; any other part its own. `plateMm`: the leg's cleat plate there, its thickness.
 */
function boltsAt(made: SteelMade, pick: SteelPick) {
  const at = steelPartAt(made, pick);
  const row = made.rows[pick.row];
  if (at === null || row === undefined) return { bolts: [], plateMm: null };
  const { spots } = made;
  const own = jointOfSpot(spots.kind[at] as number);
  const top = own !== undefined && LEG_TOP.has(own);
  // At the picked part's own place: a tent's two sides share their lines' numbers and ends.
  const place = placeKeyOf(spots, at);
  const mine = (i: number) => placeKeyOf(spots, i) === place;
  const found = new Map<string, SteelBoltLine>();
  const add = (i: number, joint: SteelJoint) => {
    const bolt = made.bolts[spots.bolt[i] as number];
    const side = spots.kind[i] === BOLT ? { side: cleatSideOf(made, i) } : {};
    const key = `${joint}|${side.side ?? ''}`;
    if (bolt !== undefined && !found.has(key)) found.set(key, { joint, bolt, ...side });
  };
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const joint = jointOfSpot(spots.kind[i] as number);
    if (joint !== undefined && (i === at || (top && mine(i) && LEG_TOP.has(joint)))) add(i, joint);
  }
  const clamp = top ? clampNear(made, row.spots, pointOf(spots.at, at)) : null;
  if (clamp !== null) add(clamp, 'clamp');
  return { bolts: [...found.values()], plateMm: plateMmAt(made, row.spots, mine) };
}

/** The thickness of the leg's cleat plate at a leg's top, mm; `null` with none there. */
function plateMmAt(
  made: SteelMade,
  range: readonly [number, number],
  mine: (i: number) => boolean,
) {
  for (let i = range[0]; i < range[1]; i++)
    if (made.spots.kind[i] === LEG_CLEAT && mine(i))
      return plateAt(made, spotPlateKey(made.spots, i))?.mm[2] ?? null;
  return null;
}

/**
 * The lengths a bolt is offered in: none too short for what it goes through, by the frame's own
 * sections — leg to rafter by its side of the cleat plate (`cleatPathsOf`), its plate as made.
 */
function longsOf(
  frame: SteelFrame,
  line: SteelBoltLine,
  plateMm: number | null,
  joints: RowsSource['facts']['joints'],
) {
  const { leg, rafter, purlin, brace } = frame.parts;
  if (leg === null || rafter === null || purlin === null || brace === null)
    return boltLongsFor(line.bolt.d, { plies: [] }, line.bolt.long, joints);
  const parts = { leg, rafter, purlin, brace, plateMm: plateMm ?? 0, slots: frame.slots };
  const path =
    line.side === undefined ? jointPathOf(line.joint, parts) : cleatPathsOf(parts)[line.side];
  return boltLongsFor(line.bolt.d, path, line.bolt.long, joints);
}

/**
 * The bolt a person's choice starts from at the picked joint: theirs where they set one there, else the
 * frame's — leg to rafter, its length through the rafter too.
 */
function storedAt(document: RowsSource['document'], made: SteelMade, foot: JointFoot) {
  const at = steelRowAt(document, made, foot.pick.row);
  const joint = foot.bolt;
  if (at === null || joint === null) return null;
  const hand = at.own.hand ? handOnSide(at.own.hand, pickSideOf(made, foot.pick)) : null;
  const id = foot.pick.line === null ? null : (hand?.lines?.[foot.pick.line]?.id ?? null);
  const end = foot.pick.end ?? undefined;
  const place = placeOf(id, end, end === 'middle' ? foot.pick.mid : undefined);
  return { frame: at.frame, bolt: boltFor(at.frame, hand, joint, place) };
}

type JointFoot = Extract<StructureFoot, { kind: 'joint' }>;

/** The bolts of a joint and the one open. */
export function jointOf(
  { document, made, facts }: RowsSource,
  foot: StructureFoot | null,
): SteelJointView | null {
  if (foot?.kind !== 'joint' || made === null) return null;
  const { bolts, plateMm } = boltsAt(made, foot.pick);
  if (bolts.length === 0) return null;
  const clamp = bolts.find((one) => one.joint === 'clamp');
  const line = bolts.find((one) => one.joint === foot.bolt && one.side === foot.side);
  const small = foot.bolt === 'clamp' || foot.bolt === 'panel_bolt';
  const stored = storedAt(document, made, foot);
  const open =
    line === undefined || stored === null
      ? null
      : {
          ...line,
          stored: stored.bolt,
          rafterSide: rafterLongOf(stored.bolt),
          sizes: small ? SMALL_BOLTS : FRAME_BOLTS,
          longs: longsOf(stored.frame, line, plateMm, facts.joints),
          most: STEEL_BOLT_COUNT.max,
        };
  return {
    bolts,
    clampNm: clamp?.bolt.torqueNm ?? null,
    open,
    scope: scopeOf(
      document,
      scopesOn(made, foot.pick.row, PART_SCOPES),
      foot.scope,
      (hand) => (hand.bolts ?? []).some((one) => one.joint === (foot.bolt ?? one.joint)),
      made.rows[foot.pick.row]?.rows[0],
    ),
  };
}

/**
 * The bolt a person chose for a joint, in the frame's finish: a count is whole (a typed 2.5 is kept
 * as the nearest whole count); leg to rafter keeps its length through the rafter. Its torque is the
 * table's — a clamp's the value the panel makers share, an anchor's its maker's, never the table's.
 */
export function boltChosen(
  facts: RowsSource['facts'],
  joint: SteelJoint,
  frame: SteelFrame,
  size: Pick<SteelBolt, 'd' | 'long' | 'n' | 'rafterLong'>,
): SteelBolt {
  const { rafterLong, ...start } = size;
  const bolt = steelBoltOf(facts, joint, {
    ...start,
    n: Math.round(size.n),
    finish: frame.bolts[joint].finish,
    ...(joint === 'leg_rafter' && rafterLong !== undefined ? { rafterLong } : {}),
  });
  const torqueNm =
    joint === 'clamp' ? facts.clamp.torqueNm : joint === 'anchor' ? null : bolt.torqueNm;
  return { ...bolt, torqueNm };
}

/** The joints whose bolt a leg's end names; a cleat's, a bar's and a brace's by their line; the rest by the side. */
const AT_END: ReadonlySet<SteelJoint> = new Set(['leg_rafter', 'anchor']);
const ON_LINE: ReadonlySet<SteelJoint> = new Set(['rafter_purlin', 'bar_join', 'brace']);

/** *This joint* as the maker reads a joint's bolt: at a leg's end, on a line, or for its whole side. */
export function boltTo(to: BoltTo | null, joint: SteelJoint): BoltTo | null {
  if (to === null || to === 'all' || !('at' in to) || AT_END.has(joint)) return to;
  if (ON_LINE.has(joint)) return { at: { ...to.at, end: null, mid: 0 } };
  return { rows: [to.at.row], side: to.at.side };
}
