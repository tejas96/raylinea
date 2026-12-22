import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelBolt, SteelFrame, SteelJoint } from './steel';
import { crushSleeveOf, type SteelBoltMade } from './steel-bolt-fit';
import type { CleatSide } from './steel-foot';
import { boltKey, type Tally } from './steel-list-feet';
import {
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotBoltKey,
  spotCodeOf,
  spotKindOf,
} from './steel-maker';
import { BOLT_IN_LEG } from './steel-maker-legs';

/**
 * The bolts of the parts list (`T-M05-005`): each small part's own bolt as the maker fastened it — a
 * person's, where they set one for its place, as long as what it goes through — else its frame's for
 * the joint; and what goes on them: a crush sleeve in each closed tube a bolt crosses, a square plate
 * washer under each nut on a slot and over each cast J-bolt's wider hole.
 */

/** The joint whose bolts hold each small part, and how many of its bolt one part takes. */
const SPOT_JOINTS: Readonly<
  Partial<Record<SteelSpotKind, { joint: SteelJoint; each: (bolt: SteelBolt) => number }>>
> = {
  cleat: { joint: 'rafter_purlin', each: (bolt) => bolt.n },
  mid: { joint: 'clamp', each: (bolt) => bolt.n },
  end: { joint: 'clamp', each: (bolt) => bolt.n },
  splice: { joint: 'bar_join', each: (bolt) => bolt.n },
  sleeve: { joint: 'bar_join', each: (bolt) => bolt.n },
  brace_bolt: { joint: 'brace', each: (bolt) => bolt.n },
  // One spot is one bolt through a panel's hole, or one bolt of leg to rafter: a leg's cleat plate
  // takes the joint's `n` through the leg and `n` through the rafter, one spot each.
  panel_bolt: { joint: 'panel_bolt', each: () => 1 },
  bolt: { joint: 'leg_rafter', each: () => 1 },
};
/** More than there are kinds of small part: a part's kind and its bolt make one number. */
const KINDS = 64;
const LEG_BOLT = spotCodeOf('bolt');
const LEG_CLEAT = spotCodeOf('leg_cleat');

/** What the joints take: bolts by joint and size, crush sleeves by bolt and length, plate washers by size. */
export interface JointTallies {
  readonly bolts: Tally<{ bolt: SteelBolt; joint: SteelJoint; side?: CleatSide; sleeved: boolean }>;
  readonly sleeves: Tally<{ joint: SteelJoint; d: number; mm: number }>;
  readonly washers: Tally<{ joint: SteelJoint; d: number; mm: readonly [number, number] }>;
}

/** A table's frame, whose bolts a part with none of its own takes. */
interface Table {
  readonly frame: SteelFrame;
}

/**
 * `parts` parts' bolts of one joint, each part's as made: the bolts — leg to rafter by its side of the
 * cleat plate — their sleeves and washers.
 */
function addMade(
  tallies: JointTallies,
  { joint, side }: { readonly joint: SteelJoint; readonly side: CleatSide | undefined },
  made: SteelBolt & Partial<SteelBoltMade>,
  parts: number,
  each: number,
) {
  const sleevesMm = made.sleevesMm ?? [];
  const sleeved = sleevesMm.length > 0;
  tallies.bolts.add(
    `${boltKey(made, joint)}|${side}|${sleeved}`,
    { bolt: made, joint, ...(side !== undefined && { side }), sleeved },
    parts * each,
  );
  for (const mm of sleevesMm)
    tallies.sleeves.add(`${joint}|${made.d}|${mm}`, { joint, d: made.d, mm }, parts);
  addWashers(tallies, joint, made, parts);
}

/** The plate washers `parts` parts' bolts take. */
function addWashers(
  tallies: JointTallies,
  joint: SteelJoint,
  made: SteelBolt & Partial<SteelBoltMade>,
  parts: number,
) {
  const { washer } = made;
  if (washer === undefined || washer === null) return;
  const key = `${joint}|${made.d}|${washer.mm.join('x')}`;
  tallies.washers.add(key, { joint, d: made.d, mm: washer.mm }, parts * washer.n);
}

/** The bolts of one kind of small part made one way: how many, and a leg's by its side of the plate. */
interface Alike {
  readonly kind: SteelSpotKind;
  readonly own: SteelMade['bolts'][number] | undefined;
  readonly side: CleatSide | undefined;
  readonly n: number;
}

/** A table's small parts, counted by their kind, their own bolt and, on a cleat plate, a leg bolt's side. */
function alikeOf(made: SteelMade, row: SteelRowMade): Alike[] {
  const counts = new Map<number, number>();
  let cleats = false;
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = made.spots.kind[i] as number;
    if (kind === LEG_CLEAT) cleats = true;
    const inLeg = kind === LEG_BOLT && made.spots.side[i] === BOLT_IN_LEG;
    const key = (spotBoltKey(made.spots, i) * KINDS + kind) * 2 + Number(inLeg);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].flatMap(([key, n]): Alike[] => {
    const part = Math.floor(key / 2);
    const kind = spotKindOf(part % KINDS);
    if (kind === null) return [];
    const inLeg = key % 2 === 1 ? 'leg' : 'rafter';
    const own = made.bolts[Math.floor(part / KINDS)];
    return [{ kind, own, side: cleats && kind === 'bolt' ? inLeg : undefined, n }];
  });
}

/** The bolts one table's joints take, their crush sleeves and their plate washers. */
export function jointBolts(
  made: SteelMade,
  row: SteelRowMade,
  { frame }: Table,
  tallies: JointTallies,
) {
  for (const { kind, own, side, n } of alikeOf(made, row)) {
    // An anchor is counted with its foot (`feetOf`); a cast J-bolt's square washer, here.
    if (kind === 'anchor' && own?.washer) addWashers(tallies, 'anchor', own, n);
    const held = SPOT_JOINTS[kind];
    if (held === undefined) continue;
    const bolt = own ?? frame.bolts[held.joint];
    addMade(tallies, { joint: held.joint, side }, bolt, n, held.each(bolt));
  }
}

/** The joints' lines of the list: bolts, crush sleeves with their own section, and square plate washers. */
export const jointsListed = (
  tallies: JointTallies,
  joints: Pick<SteelJointFacts, 'crushWallMm'>,
) => ({
  bolts: tallies.bolts.list(),
  sleeves: tallies.sleeves.list().map((one) => ({ ...one, ...crushSleeveOf(one.d, joints) })),
  washers: tallies.washers.list(),
});
