import type { SteelJoint, SteelShape } from './steel-frame';
import type { SteelPartName } from './steel-parts';

/**
 * How the steel is built: the order of work on the roof, one step at a time, each with
 * the parts it puts up and the joints it tightens. The blocks are cast with their J-bolts in them and
 * wait for their concrete to cure (the pack's `foot.cureDays`) before any steel stands on them. Each leg
 * comes with its base plate welded on in the workshop, before the zinc: it stands over its J-bolts, or
 * its anchors are set in the slab through the plate's holes. On a sloped roof the lower rails lie before
 * the rails across them. A step with no part on this roof is left out by the screen.
 */
export const STEEL_BUILD_STEPS = [
  'blocks',
  'feet',
  'base',
  'legs',
  'rafters',
  'purlins',
  'cables',
  'lower_rails',
  'rails',
  'braces',
  'trays',
  'clamps',
  'panels',
] as const;
export type SteelBuildStep = (typeof STEEL_BUILD_STEPS)[number];

/** The bar a cleat, a joint plate or an inner sleeve holds: it goes up, and is tightened, with that bar. */
export const STEEL_FASTENED = ['purlin', 'under_rail', 'roof_rail'] as const;
export type SteelFastened = (typeof STEEL_FASTENED)[number];

/** The step that puts up each of those bars, with what fastens them. */
export const STEEL_FASTENED_STEP = {
  purlin: 'purlins',
  under_rail: 'lower_rails',
  roof_rail: 'rails',
} as const satisfies Record<SteelFastened, SteelBuildStep>;

/** The parts that fasten bars, each counted in the step of the bar it holds. */
export const STEEL_FASTENERS = ['cleat', 'joint_plate', 'sleeve'] as const;

/**
 * The parts each step puts up, by the name Parts gives them, so a step counts what Parts counts and
 * never a sum of two kinds. The first is the part the step is named by; the panels, and the parts that
 * fasten bars (`STEEL_FASTENERS`), are counted apart. A short rail is its own foot: it is screwed to the
 * sheet, or to its brackets, as it is laid.
 */
export const STEEL_BUILD_PARTS: Readonly<
  Record<SteelBuildStep, readonly Exclude<SteelPartName, (typeof STEEL_FASTENERS)[number]>[]>
> = {
  blocks: ['block', 'cap', 'mat', 'ballast', 'j_bolt'],
  feet: [
    'short_rail',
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
  purlins: ['purlin', 'long', 'rail'],
  cables: ['cable'],
  lower_rails: ['under_rail'],
  rails: ['roof_rail'],
  braces: ['brace', 'cross', 'knee', 'rod'],
  trays: ['tray', 'edge_flashing'],
  clamps: [
    'mid_clamp',
    'end_clamp',
    'end_clamp_any',
    'nylon_washer',
    'earth',
    'clip',
    'rain_sheet',
    'gutter',
    'downpipe',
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
  cables: [],
  lower_rails: ['bar_join'],
  rails: ['rafter_purlin', 'bar_join'],
  braces: ['brace'],
  trays: [],
  clamps: ['clamp', 'panel_bolt'],
  panels: [],
};

/**
 * What a step tightens, as its words name it: a joint's bolts — `anchor` is the nut on a J-bolt cast
 * in its block — or an anchor set in the slab under a plate, tightened to its own maker's torque; the
 * two sides of a leg's cleat plate, where each takes a bolt of its own; and on a sloped roof where two
 * rails cross, and where two pieces of a rail meet.
 */
export type SteelBuildTight =
  | SteelJoint
  | 'slab_anchor'
  | 'cleat_leg'
  | 'cleat_rafter'
  | 'rail_cross'
  | 'rail_join';

/** A joint that a step tightens: its bolt, and how far. */
export interface SteelBuildTightens {
  readonly joint: SteelBuildTight;
  /** As it is bought: `M12 × 30, SS 304`. */
  readonly bolt: string;
  /** The same at any length: `M12 SS 304`. */
  readonly kind: string;
  /** The torque of the pack's table; `null`: the maker's value. */
  readonly nm: number | null;
  /** Through a closed tube: each over its crush sleeve. */
  readonly sleeved: boolean;
}

/**
 * What a person does in a step, where the steel under it differs: weights on mats where no block is cast,
 * short rails laid as feet, rails across
 * lower ones, legs with no cleat plate (a weights frame's), a pergola's beams and the purlins on them, and
 * clamps that stand on rails, rafters, brackets or seam clamps. A design with two kinds of frame hears both.
 */
export type SteelBuildDoes =
  | Exclude<SteelBuildStep, 'blocks'>
  | 'weights'
  | 'short_rails'
  | 'rails_across'
  | 'rafters_plain'
  | 'beams'
  | 'purlins_on_beams'
  | 'clamps_on_rails'
  | 'clamps_on_rafters'
  | 'clamps_on_brackets'
  | 'clamps_on_seams';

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
