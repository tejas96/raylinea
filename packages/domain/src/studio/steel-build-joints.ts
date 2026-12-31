import type { SteelJoint } from './steel';
import {
  STEEL_BUILD_JOINTS,
  STEEL_FASTENED,
  STEEL_FASTENED_STEP,
  type SteelBuildStep,
  type SteelBuildTight,
  type SteelBuildTightens,
  type SteelFastened,
} from './steel-build';
import type { SteelList } from './steel-list';
import { sleeveSize, washerSize } from './steel-list-lines';
import type { SteelPartLine, SteelPartName } from './steel-parts';
import { steelBoltKind, steelBoltName } from './steel-section-name';

/**
 * What a step of how it is built puts on its joints: the bolts, plate washers and crush
 * sleeves of the joints it tightens, each as Parts counts it; the legs' fixings and vents; each torque.
 */

/** The legs on base plates by their plate's fixing — J-bolts cast in a block, or anchors set in the slab — the more first. */
function fixingsOf(list: SteelList) {
  const cast = list.plates.reduce((sum, one) => sum + (one.cast ? one.n : 0), 0);
  const set = list.plates.reduce((sum, one) => sum + (one.cast ? 0 : one.n), 0);
  return [
    { cast: true, plates: cast },
    { cast: false, plates: set },
  ]
    .filter((one) => one.plates > 0)
    .sort((a, b) => b.plates - a.plates);
}

/** Which bar's cleats and joints a step puts up; `null` for a step with none. */
export function fastenedAt(step: SteelBuildStep): SteelFastened | null {
  return STEEL_FASTENED.find((bar) => STEEL_FASTENED_STEP[bar] === step) ?? null;
}

/** The bolts, sleeves or washers a step puts in: of the joints it tightens, on the bar it puts up. */
export function heldAt<One extends { readonly joint: string; readonly holds?: SteelFastened }>(
  list: readonly One[],
  step: SteelBuildStep,
): One[] {
  const joints: readonly string[] = STEEL_BUILD_JOINTS[step];
  const bar = fastenedAt(step);
  return list.filter(
    ({ joint, holds }) => joints.includes(joint) && (holds === undefined || holds === bar),
  );
}

/** A joint of a rail on a roof as its torque line names it: where two rails cross, or two pieces meet. */
function railTight(joint: SteelJoint, holds: SteelFastened | undefined): SteelBuildTight {
  if (holds === undefined || holds === 'purlin') return joint;
  return joint === 'bar_join' ? 'rail_join' : 'rail_cross';
}

const CLEAT_TIGHT = { leg: 'cleat_leg', rafter: 'cleat_rafter' } as const;

/**
 * Each joint a step tightens; an anchor as it is set: a J-bolt's nut, or an anchor in the slab. A bolt
 * through a closed tube says its crush sleeve: the table's torque holds with it.
 */
export function tightensOf(
  list: Pick<SteelList, 'bolts' | 'anchors'>,
  step: SteelBuildStep,
): readonly SteelBuildTightens[] {
  const seen = new Set<string>();
  // A leg's cleat plate takes one bolt on both its sides, or one of its own on each: then each says its side.
  const cleats = list.bolts.filter((one) => one.side !== undefined);
  const apart = new Set(cleats.map((one) => `${steelBoltName(one.bolt)}|${one.sleeved}`)).size > 1;
  return STEEL_BUILD_JOINTS[step].flatMap((joint) => {
    const held =
      joint === 'anchor'
        ? list.anchors.map((one) => ({
            joint: one.cast ? ('anchor' as const) : ('slab_anchor' as const),
            bolt: one.bolt,
            sleeved: false,
          }))
        : heldAt(list.bolts, step)
            .filter((one) => one.joint === joint)
            .map((one) => ({ ...one, joint: railTight(one.joint, one.holds) }));
    return held
      .map((one) => ({
        joint: apart && 'side' in one && one.side !== undefined ? CLEAT_TIGHT[one.side] : one.joint,
        bolt: steelBoltName(one.bolt),
        kind: steelBoltKind(one.bolt),
        nm: one.bolt.torqueNm,
        sleeved: one.sleeved,
      }))
      .filter((one) => {
        const key = `${one.joint}|${one.bolt}|${one.sleeved}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });
}

/** The lines of a step's bolts or of what goes on them, one for each as it is bought, however many joints take it. */
function jointLines<
  One extends { readonly joint: string; readonly holds?: SteelFastened; readonly n: number },
>(
  part: SteelPartName,
  list: readonly One[],
  step: SteelBuildStep,
  size: (one: One) => string,
): SteelPartLine[] {
  const by = new Map<string, number>();
  for (const one of heldAt(list, step)) by.set(size(one), (by.get(size(one)) ?? 0) + one.n);
  return [...by].map(([name, count]) => ({ part, size: name, count, unit: null }));
}

/** The lines of what a step puts on its joints, as Parts names and counts them. */
export const jointPartsOf = (
  list: Pick<SteelList, 'bolts' | 'washers' | 'sleeves'>,
  step: SteelBuildStep,
): SteelPartLine[] => [
  ...jointLines('bolt', list.bolts, step, (one) => steelBoltName(one.bolt)),
  ...jointLines('plate_washer', list.washers, step, washerSize),
  ...jointLines('crush_sleeve', list.sleeves, step, sleeveSize),
];

/** What one step of how it is built does at its joints. */
export const buildJointsOf = (list: SteelList, step: SteelBuildStep) => {
  return {
    slotted: step === 'rafters' && list.washers.some((one) => one.joint === 'leg_rafter'),
    vents: step === 'legs' ? list.vents : [],
    fixings: step === 'legs' ? fixingsOf(list) : [],
    tightens: tightensOf(list, step),
  };
};
