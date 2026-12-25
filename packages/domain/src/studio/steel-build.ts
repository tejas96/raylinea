import type { SteelJoint, SteelShape } from './steel-frame';
import type { SteelPartName } from './steel-parts';

/**
 * How the steel is built: the order of work on the roof, one step at a time, each with
 * the parts it puts up and the joints it tightens. The blocks are cast with their J-bolts in them and
 * wait for their concrete to cure (the pack's `foot.cureDays`) before any steel stands on them. Each leg
 * comes with its base plate welded on in the workshop, before the zinc: it stands over its J-bolts, or
 * its anchors are set in the slab through the plate's holes. A step with no part on this roof is left
 * out by the screen.
 */
export const STEEL_BUILD_STEPS = [
  'blocks',
  'feet',
  'base',
  'legs',
  'rafters',
  'purlins',
  'rails',
  'braces',
  'clamps',
  'panels',
] as const;
export type SteelBuildStep = (typeof STEEL_BUILD_STEPS)[number];

/**
 * The parts each step puts up, by the name Parts gives them, so a step counts what Parts counts and
 * never a sum of two kinds. The first is the part the step is named by; the panels are counted apart.
 */
export const STEEL_BUILD_PARTS: Readonly<Record<SteelBuildStep, readonly SteelPartName[]>> = {
  blocks: ['block', 'cap', 'mat', 'ballast', 'j_bolt'],
  feet: [
    'roof_foot',
    'hook',
    'bracket',
    'seam_clamp',
    'screw',
    'purlin_screw',
    'j_hook',
    'coach_screw',
    'sealing_washer',
    'epdm_pad',
    'hanger',
    'hanger_resin',
    'line_anchor',
    'flashing',
  ],
  base: ['base'],
  legs: ['leg', 'post', 'plate', 'weld', 'anchor'],
  rafters: ['rafter', 'leg_cleat', 'beam', 'beam_joint'],
  purlins: ['purlin', 'long', 'rail', 'cable', 'cleat', 'joint_plate', 'sleeve'],
  rails: ['roof_rail', 'short_rail', 'under_rail'],
  braces: ['brace', 'cross', 'knee', 'rod'],
  clamps: [
    'mid_clamp',
    'end_clamp',
    'end_clamp_any',
    'nylon_washer',
    'earth',
    'tray',
    'rain_sheet',
    'gutter',
    'downpipe',
    'edge_flashing',
    'shield',
  ],
  panels: [],
};

/**
 * The joints each step tightens, in the order they are tightened; none for a step that tightens nothing.
 * A leg's J-bolt nuts or anchors are finger tight as it stands, and take their torque once it is square.
 */
export const STEEL_BUILD_JOINTS: Readonly<Record<SteelBuildStep, readonly SteelJoint[]>> = {
  blocks: [],
  feet: [],
  base: [],
  legs: ['anchor'],
  rafters: ['leg_rafter'],
  purlins: ['rafter_purlin', 'bar_join'],
  rails: [],
  braces: ['brace'],
  clamps: ['clamp', 'panel_bolt'],
  panels: [],
};

/**
 * What a step tightens, as its words name it: a joint's bolts — `anchor` is the nut on a J-bolt cast
 * in its block — or an anchor set in the slab under a plate, tightened to its own maker's torque; and
 * the two sides of a leg's cleat plate, where each takes a bolt of its own.
 */
export type SteelBuildTight = SteelJoint | 'slab_anchor' | 'cleat_leg' | 'cleat_rafter';

/** The open sections a purlin lies with its open side up the slope: channels, Z and angle. */
const OPEN_UP_SLOPE: readonly SteelShape[] = ['c', 'u', 'z', 'angle'];

/**
 * How the purlins put up lie: every one with its open side up the slope (`all`), some of them (`some`),
 * or none has such a side (`none`) — a closed tube has none, and is never told to turn one.
 */
export const PURLIN_SIDES = ['all', 'some', 'none'] as const;
export type PurlinSides = (typeof PURLIN_SIDES)[number];

/** How purlins of these sections lie; `null` with none. */
export function purlinSidesOf(shapes: readonly SteelShape[]): PurlinSides | null {
  if (shapes.length === 0) return null;
  const open = shapes.filter((shape) => OPEN_UP_SLOPE.includes(shape)).length;
  return open === shapes.length ? 'all' : open === 0 ? 'none' : 'some';
}
