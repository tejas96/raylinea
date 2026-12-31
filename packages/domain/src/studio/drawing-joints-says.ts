import { MM_PER_M } from '../format/measurement';
import type { JointMade, JointSeen } from './drawing-joints-kinds';
import { isBrace, type JointBar, type JointBolts } from './drawing-joints-near';
import type { FootOn, JointsWords } from './drawing-joints-words';
import type { SteelFoot } from './steel';
import { holeMmOf } from './steel-bolt-fit';
import { END_CLAMP_OUT_M } from './steel-holes-spots';
import { CAST_FEET } from './steel-list-feet';
import { BRACE_PAST_M } from './steel-maker-brace-places';
import { CLEAT_M, JOIN_PLATE_M } from './steel-maker-joins';
import { steelBoltName, steelSectionName } from './steel-section-name';

/** What stands in words beside the picture of a joint: its name, its bars, and what is cut, drilled and bolted. */

type Of<Kind extends JointSeen['of']> = Extract<JointSeen, { of: Kind }>;

const sizeMm = (mm: readonly number[]): string => mm.join(' × ');
const CLEAT_MM = Math.round(CLEAT_M * MM_PER_M);
const PIECE_MM = Math.round(JOIN_PLATE_M * MM_PER_M);

const footOn = ({ kind }: SteelFoot): FootOn => {
  if (kind === 'cap') return 'column';
  return CAST_FEET.includes(kind) ? 'block' : 'slab';
};

/** The bars that a joint holds together. */
function barsOfJoint(joint: JointSeen): readonly JointBar[] {
  switch (joint.of) {
    case 'foot':
      return joint.leg === null ? [] : [joint.leg];
    case 'leg_top':
      return [joint.leg, joint.on[0]];
    case 'cleat':
      return [joint.under, joint.held];
    case 'splice':
    case 'sleeve':
      return [joint.bar];
    case 'brace':
      return [joint.leg, joint.brace];
    default:
      return joint.on === null ? [] : [joint.on];
  }
}

/** The bolts of a joint, each kind of them once. */
export function boltsOfJoint(joint: JointMade): readonly JointBolts[] {
  if (joint.of === 'leg_top') return [joint.inLeg, joint.inBar];
  if (joint.of === 'cleat' && joint.brace !== null) return [joint.brace, joint.bolts];
  return joint.of === 'holder' ? [] : [joint.bolts];
}

export function jointNamed(joint: JointSeen, { name }: JointsWords): string {
  switch (joint.of) {
    case 'foot':
      return name.foot[footOn(joint.foot)];
    case 'leg_top':
      return name.pair(joint.leg.kind, joint.on[0].kind);
    case 'cleat':
      return name.pair(joint.under.kind, joint.held.kind);
    case 'splice':
    case 'sleeve':
      return name.pair(joint.bar.kind, joint.bar.kind);
    case 'brace':
      return name.pair(joint.leg.kind, joint.brace.kind);
    case 'holder':
      return name.holder(joint.kind);
    default:
      return name.clamp[joint.of];
  }
}

const sectionOf = ({ size }: JointBar): string =>
  size === undefined ? '' : steelSectionName(size);

/** The bars under a joint's name, each with its section. */
export const barsSaid = (joint: JointSeen, words: JointsWords): readonly string[] =>
  barsOfJoint(joint)
    .filter(({ size }) => size !== undefined)
    .map((bar) => words.bar(bar.kind, sectionOf(bar)));

function footSays(
  { foot, holes, bolts, frame }: Of<'foot'>,
  { says }: JointsWords,
  concrete: string,
) {
  const { bolt, n } = bolts;
  const cast = CAST_FEET.includes(foot.kind);
  const { bars, aboveSoilMm } = foot;
  return [
    says.plate(sizeMm(foot.plateMm), holes.length, holes[0]?.mm ?? 0),
    says.bolts(cast ? 'j_bolt' : 'anchor', n, steelBoltName(bolt), bolt.torqueNm),
    ...(bolt.washer === null ? [] : [says.washer(...bolt.washer.mm)]),
    says.weld[frame.coat],
    ...(foot.kind === 'tied' && bars !== undefined
      ? [says.tied(bars.n, bars.dMm, bars.deepMm)]
      : []),
    ...(foot.kind === 'raised' && aboveSoilMm !== undefined ? [says.soil(aboveSoilMm)] : []),
    cast ? says.block(sizeMm(foot.sizeMm), concrete) : says.grout,
  ];
}

function legTopSays({ plate, inLeg, inBar, leg, on, frame }: Of<'leg_top'>, { says }: JointsWords) {
  const [bar] = on;
  const washer = inLeg.bolt.washer;
  const crush = [inLeg, inBar].some(({ bolt }) => bolt.sleevesMm.length > 0);
  return [
    says.cleatPlate(sizeMm(plate.mm), plate.holes.length, plate.holes[0]?.mm ?? 0),
    says.boltsIn(leg.kind, inLeg.n, steelBoltName(inLeg.bolt), inLeg.bolt.torqueNm),
    says.boltsIn(bar.kind, inBar.n, steelBoltName(inBar.bolt), inBar.bolt.torqueNm),
    says.slots(leg.kind, ...frame.slots.legMm),
    ...(washer === null ? [] : [says.slotWasher(...washer.mm)]),
    says.holes(bar.kind, holeMmOf(inBar.bolt)),
    ...(crush ? [says.crush] : []),
  ];
}

function cleatSays(
  { angle, bolts, brace, under, held, frame }: Of<'cleat'>,
  { says }: JointsWords,
) {
  const { bolt, n } = bolts;
  const mm = holeMmOf(bolt);
  const said = says.bolts('bolt', n, steelBoltName(bolt), bolt.torqueNm);
  // Under an aluminium rail the maker knows no angle: the rail's own maker gives the part that holds it.
  if (angle.mat === 'aluminium') return [says.byMaker, said];
  return [
    says.angle(steelSectionName(angle), CLEAT_MM),
    says.angleHoles(mm),
    ...(brace === null
      ? [said]
      : [under, held].map((bar) => {
          const own = isBrace(bar) ? brace : bolts;
          return says.boltsIn(bar.kind, own.n, steelBoltName(own.bolt), own.bolt.torqueNm);
        })),
    // Only a bolt over a slot has a plate washer.
    ...(bolt.washer === null
      ? [says.holes(held.kind, mm)]
      : [says.slots(held.kind, ...frame.slots.cleatMm), says.slotWasher(...bolt.washer.mm)]),
    says.holes(under.kind, mm),
    ...(bolt.sleevesMm.length === 0 ? [] : [says.crush]),
  ];
}

function joinSays({ of, by, bolts, bar }: Of<'splice' | 'sleeve'>, { says }: JointsWords) {
  const { bolt, n } = bolts;
  const said = says.bolts('bolt', n, steelBoltName(bolt), bolt.torqueNm);
  if (by.mat === 'aluminium') return [says.byMaker, said];
  return [
    says[of](steelSectionName(by), PIECE_MM),
    says.holes(bar.kind, holeMmOf(bolt)),
    said,
    ...(bolt.sleevesMm.length === 0 ? [] : [says.crush]),
  ];
}

function clampSays({ of, bolts, on, held }: Of<'mid' | 'end' | 'panel_bolt'>, words: JointsWords) {
  const { says } = words;
  const { bolt, n } = bolts;
  const drilled = on !== null && on.size?.mat !== 'aluminium';
  const place = {
    mid: held.gapsMm.map(says.gap),
    end: [says.out(Math.round(END_CLAMP_OUT_M * MM_PER_M)), says.frame(held.frameMm)],
    panel_bolt: [],
  }[of];
  return [
    says.bolts('bolt', n, steelBoltName(bolt), bolt.torqueNm),
    ...(drilled ? [says.holes(on.kind, holeMmOf(bolt))] : []),
    ...place,
    ...(bolt.sleevesMm.length === 0 ? [] : [says.crush]),
  ];
}

/** What is cut, drilled and bolted at a joint, a line each. */
export function jointSays(
  joint: JointSeen,
  words: JointsWords,
  concrete: string,
): readonly string[] {
  const { says } = words;
  switch (joint.of) {
    case 'foot':
      return footSays(joint, words, concrete);
    case 'leg_top':
      return legTopSays(joint, words);
    case 'cleat':
      return cleatSays(joint, words);
    case 'splice':
    case 'sleeve':
      return joinSays(joint, words);
    case 'brace': {
      const { bolt, n } = joint.bolts;
      const mm = holeMmOf(bolt);
      return [
        says.bolts('bolt', n, steelBoltName(bolt), bolt.torqueNm),
        ...[says.holes(joint.leg.kind, mm), says.holes(joint.brace.kind, mm)],
        says.braceEnd(joint.brace.kind, Math.round(BRACE_PAST_M * MM_PER_M)),
        ...(bolt.sleevesMm.length === 0 ? [] : [says.crush]),
      ];
    }
    case 'holder':
      return [says.byMaker];
    default:
      return clampSays(joint, words);
  }
}

export interface PieceToMake {
  readonly of: keyof JointsWords['plates']['name'];
  readonly size: string;
  readonly many: number;
}

/** The flat plates and the short pieces that a workshop makes for a joint; none where a maker sells them. */
export function pieceOfJoint(joint: JointSeen): PieceToMake | null {
  const { many } = joint;
  switch (joint.of) {
    case 'foot':
      return { of: 'plate', size: sizeMm(joint.foot.plateMm), many };
    case 'leg_top':
      return { of: 'cleatPlate', size: sizeMm(joint.plate.mm), many };
    case 'cleat':
      if (joint.angle.mat === 'aluminium') return null;
      return { of: 'angle', size: `${steelSectionName(joint.angle)}, ${CLEAT_MM}`, many };
    case 'splice':
    case 'sleeve':
      if (joint.by.mat === 'aluminium') return null;
      return { of: joint.of, size: `${steelSectionName(joint.by)}, ${PIECE_MM}`, many };
    default:
      return null;
  }
}
