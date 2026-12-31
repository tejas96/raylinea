import { MM_PER_M } from '../format/measurement';
import type { JointFound, JointMade, JointOf, JointSeen, PanelHeld } from './drawing-joints-kinds';
import {
  asItLies,
  boltsAt,
  boltsOf,
  faceOn,
  isBrace,
  isLeg,
  type JointBar,
  type JointView,
  type TableParts,
  tableParts,
} from './drawing-joints-near';
import { boltsOfJoint } from './drawing-joints-says';
import type { ShopSeen } from './drawing-shop';
import type { SteelFrame } from './steel';
import type { SmallFoot } from './steel-faults-feet';
import { drilledByMaker, type SteelHole } from './steel-holes';
import { plateHolesOf } from './steel-holes-plates';
import {
  barSizeKey,
  cross3,
  dot3,
  footAt,
  NO_KEY,
  placeKeyOf,
  placesIn,
  plateAt,
  pointOf,
  type SteelSpotKind,
  sizeAt,
  spotCodeOf,
  spotFootKey,
  spotKindOf,
  spotPlateKey,
  spotSizeKey,
  times3,
  UP,
  unit3,
} from './steel-maker';
import { askFor } from './steel-maker-input';
import { BOLT_IN_LEG } from './steel-maker-legs';
import type { SteelBarKind } from './steel-parts';
import { steelBoltName } from './steel-section-name';

/** Finds each way that two parts of the steel meet, once, by an example of it in the steel. */

/** A table with the holes of its flat plates, and its panels as its clamps hold them. */
interface Table extends TableParts {
  readonly holes: ReadonlyMap<number, readonly SteelHole[]>;
  readonly gapsMm: PanelHeld['gapsMm'];
}

/** One joint and what tells it from another. */
type Found = readonly [key: string, made: JointMade, view: JointView];

const [ANCHOR, BOLT] = [spotCodeOf('anchor'), spotCodeOf('bolt')];

function footJoint(table: Table, spot: number): Found | null {
  const { made, holes, barsAt } = table;
  const key = spotFootKey(made.spots, spot);
  const foot = footAt(made, key);
  const bolts = boltsAt(table, spot, (other) => made.spots.kind[other] === ANCHOR);
  if (foot === undefined || bolts === null) return null;
  const at = pointOf(made.spots.at, spot);
  const leg = barsAt(at).find(isLeg) ?? null;
  return [
    `${key} ${leg === null ? '' : barSizeKey(made.bars, leg.bar)}`,
    { of: 'foot', foot, bolts, leg, holes: holes.get(spot) ?? [] },
    faceOn(at, unit3(cross3(pointOf(made.spots.along, spot), UP)), UP),
  ];
}

function legTopJoint(table: Table, spot: number): Found | null {
  const { made, barsAt } = table;
  const { spots, bars } = made;
  const [key, place] = [spotPlateKey(spots, spot), placeKeyOf(spots, spot)];
  const plate = plateAt(made, key);
  const isBolt = (inLeg: boolean) => (other: number) =>
    spots.kind[other] === BOLT && (spots.side[other] === BOLT_IN_LEG) === inLeg;
  const [inLeg, inBar] = [boltsAt(table, spot, isBolt(true)), boltsAt(table, spot, isBolt(false))];
  const near = barsAt(pointOf(spots.at, spot));
  const leg = near.find((bar) => isLeg(bar) && placeKeyOf(bars, bar.bar) === place);
  const [on, ...more] = near.filter(({ kind }) => kind === 'rafter' || kind === 'long');
  if (!plate || !inLeg || !inBar || leg === undefined || on === undefined) return null;
  const sizes = [leg, on].map(({ bar }) => barSizeKey(bars, bar));
  // Of more bars there, only the plate of a tent's ridge holds two.
  const held = more.filter(({ kind }) => kind === on.kind && inBar.n > inLeg.n).slice(0, 1);
  return [
    `${key} ${on.kind} ${sizes.join(' ')}`,
    { of: 'leg_top', plate, inLeg, inBar, leg, on: [on, ...held] },
    // From the side of the plate: the leg and what lies on it are behind it.
    faceOn(pointOf(spots.at, spot), times3(pointOf(spots.up, spot), -1), UP),
  ];
}

/** The way up is up on the paper: what holds a bar from under it hangs there. */
const topUp = (view: JointView): JointView =>
  view.up[2] < 0 ? { at: view.at, right: times3(view.right, -1), up: times3(view.up, -1) } : view;

function cleatJoint(table: Table, spot: number): Found | null {
  const { made, barsAt, braceAt } = table;
  const { spots, bars } = made;
  const angle = sizeAt(made, spotSizeKey(spots, spot));
  const bolts = boltsOf(table, spot);
  const [at, up] = [pointOf(spots.at, spot), pointOf(spots.up, spot)];
  // It lies on the lower of the two bars, seen its own way up, and stands against the other.
  const [under, held] = barsAt(at)
    .filter((bar) => !isLeg(bar))
    .slice(0, 2)
    .sort((a, b) => dot3(a.off, up) - dot3(b.off, up));
  if (angle === undefined || bolts === null || under === undefined || held === undefined)
    return null;
  const knee = isBrace(under) || isBrace(held);
  const keyOf = ({ bar, kind }: JointBar) => `${kind}${barSizeKey(bars, bar)}`;
  return [
    `${spotSizeKey(spots, spot)} ${keyOf(under)} ${keyOf(held)}`,
    { of: 'cleat', angle, bolts, brace: knee ? braceAt(at) : null, under, held },
    topUp(asItLies(made, spot)),
  ];
}

const joinJoint =
  (of: 'splice' | 'sleeve') =>
  (table: Table, spot: number): Found | null => {
    const { made, barsAt } = table;
    const by = sizeAt(made, spotSizeKey(made.spots, spot));
    const bolts = boltsOf(table, spot);
    const [bar] = barsAt(pointOf(made.spots.at, spot));
    if (by === undefined || bolts === null || bar === undefined) return null;
    const sizes = `${spotSizeKey(made.spots, spot)} ${barSizeKey(made.bars, bar.bar)}`;
    return [`${sizes} ${bar.kind}`, { of, by, bolts, bar }, asItLies(made, spot)];
  };

/** The bars that a clamp or a bolt through a panel stands on. */
const CLAMPED: readonly SteelBarKind[] = [
  ...(['purlin', 'rail', 'long', 'rafter'] as const),
  ...(['roof_rail', 'short_rail'] as const),
];

/** From the other side: the panel of an end clamp is always to the left of it. */
const turnedRound = ({ right, ...view }: JointView): JointView => ({
  ...view,
  right: times3(right, -1),
});

const topJoint =
  (of: 'mid' | 'end' | 'panel_bolt') =>
  (table: Table, spot: number): Found | null => {
    const { made, barsAt, gapsMm } = table;
    const key = made.spots.key[spot] as number;
    const held = { gapsMm, frameMm: of === 'end' && key !== NO_KEY ? key : null };
    const bolts = boltsOf(table, spot);
    const on = barsAt(pointOf(made.spots.at, spot)).find(({ kind }) => CLAMPED.includes(kind));
    if (bolts === null) return null;
    const bar = on === undefined ? '' : `${on.kind} ${barSizeKey(made.bars, on.bar)}`;
    return [
      `${gapsMm.join()} ${held.frameMm} ${bar}`,
      { of, bolts, on: on ?? null, held },
      made.spots.side[spot] === -1 ? turnedRound(asItLies(made, spot)) : asItLies(made, spot),
    ];
  };

function braceJoint(table: Table, spot: number): Found | null {
  const { made, barsAt } = table;
  const { spots, bars } = made;
  const bolts = boltsOf(table, spot);
  const at = pointOf(spots.at, spot);
  const near = barsAt(at);
  const brace = near.find(isBrace);
  const leg = near.find((bar) => !isBrace(bar));
  // An end that meets another bar than a leg stands in a cleat, which has its bolt.
  if (bolts === null || leg === undefined || !isLeg(leg) || brace === undefined) return null;
  const sizes = [leg, brace].map(({ bar }) => barSizeKey(bars, bar));
  return [
    `${brace.kind} ${sizes.join(' ')}`,
    { of: 'brace', bolts, leg, brace },
    faceOn(at, unit3(pointOf(bars.up, brace.bar)), UP),
  ];
}

type Finder = (table: Table, spot: number) => Found;

const holderJoint =
  (kind: SmallFoot): Finder =>
  ({ made, barsAt }, spot) => {
    const on = barsAt(pointOf(made.spots.at, spot))[0] ?? null;
    const bar = on === null ? '' : `${on.kind} ${barSizeKey(made.bars, on.bar)}`;
    return [`${kind} ${bar}`, { of: 'holder', kind, on }, asItLies(made, spot)];
  };

const HOLDERS: Readonly<Record<SmallFoot, Finder>> = {
  ...{ hook: holderJoint('hook'), bracket: holderJoint('bracket') },
  ...{ roof_foot: holderJoint('roof_foot'), seam_clamp: holderJoint('seam_clamp') },
  ...{ flashing: holderJoint('flashing'), hanger: holderJoint('hanger') },
  line_anchor: holderJoint('line_anchor'),
};

const FINDERS: Readonly<
  Partial<Record<SteelSpotKind, (table: Table, spot: number) => Found | null>>
> = {
  ...HOLDERS,
  ...{ plate: footJoint, leg_cleat: legTopJoint, cleat: cleatJoint, brace_bolt: braceJoint },
  ...{ splice: joinJoint('splice'), sleeve: joinJoint('sleeve') },
  ...{ mid: topJoint('mid'), end: topJoint('end'), panel_bolt: topJoint('panel_bolt') },
};

/** From the floor up, as a table is built. */
const ORDER: readonly JointOf[] = [
  ...(['foot', 'holder', 'leg_top', 'brace', 'cleat', 'splice', 'sleeve'] as const),
  ...(['mid', 'end', 'panel_bolt'] as const),
];
/** What a frame that comes as a kit leaves to be shown: its other joints are in its maker's own paper. */
const OF_KITS: readonly SteelSpotKind[] = ['mid', 'end'];

interface JointKeyed {
  readonly key: string;
  readonly joint: JointFound;
}

/** What tells the bolts of two joints apart: their size, how many, and how far each is turned. */
const boltsKey = (joint: JointMade): string =>
  boltsOfJoint(joint)
    .map(({ bolt, n }) => [n, steelBoltName(bolt), bolt.torqueNm].join(' '))
    .join(' ');

/** Each joint of one table, by the small part that makes it. */
function jointsOfTable(table: Table, frame: SteelFrame): readonly JointKeyed[] {
  const { made, row } = table;
  const isKit = drilledByMaker(frame);
  const leans = row.notes.some((note) => note.kind === 'engineer' && note.why === 'tilted');
  return placesIn(row.spots).flatMap((spot) => {
    const kind = spotKindOf(made.spots.kind[spot] as number);
    if (kind === null || (isKit && !OF_KITS.includes(kind))) return [];
    const found = FINDERS[kind]?.(table, spot) ?? null;
    if (found === null) return [];
    const [own, joint, view] = found;
    const waits = leans && joint.of === 'leg_top';
    const slots = Object.values(frame.slots);
    const key = [joint.of, waits, frame.coat, ...slots, own, boltsKey(joint)].join(' ');
    return [{ key, joint: { ...joint, frame, spot, view, waits } }];
  });
}

/** Every different joint of the steel. */
export function jointsSeen({ made, frames, asks, joints }: ShopSeen): readonly JointSeen[] {
  const holes = plateHolesOf(made, joints);
  const seen = new Map<string, { joint: JointFound; many: number }>();
  for (const row of made.rows) {
    const frame = frames.find(({ id }) => id === row.frame);
    if (frame === undefined) continue;
    const bands = askFor(asks, row)?.sides.flatMap((side) => side.bands) ?? [];
    const gapsMm = [...new Set(bands.map(({ gapM }) => Math.round(gapM * MM_PER_M)))];
    for (const { key, joint } of jointsOfTable(
      { ...tableParts(made, row), holes, gapsMm },
      frame,
    )) {
      const same = seen.get(key);
      if (same === undefined) seen.set(key, { joint, many: 1 });
      else same.many += 1;
    }
  }
  return [...seen.values()]
    .map(({ joint, many }): JointSeen => ({ ...joint, many }))
    .sort((a, b) => ORDER.indexOf(a.of) - ORDER.indexOf(b.of) || b.many - a.many);
}
