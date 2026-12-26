import type { TranslatedText } from '@raylinea/contracts';
import type {
  PurlinSides,
  SteelBuildDoes,
  SteelBuildStep,
  SteelBuildTight,
} from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The Structure step's views on the 3D: the leg plan, how it is built, the walk under
 * the panels, and their places under More. A view leaves by *Back*;
 * nothing here prints or sends. Never a word that says safe, strong or enough.
 */

const PLAN = {
  row: /*i18n*/ { id: 'Row {row}, from corner {letter}' },
  rowTaps: /*i18n*/ { id: 'Row {row}: tap two points where the tape starts' },
  rowTapped: /*i18n*/ { id: 'Row {row}: now tap the way the tape runs' },
  start: /*i18n*/ { id: 'Start here: {mm} high' },
  startHere: /*i18n*/ { id: 'Start here' },
  next: /*i18n*/ { id: 'Next row' },
  before: /*i18n*/ { id: 'Row before' },
  legs: /*i18n*/ { id: 'Leg plan of row {row}' },
  none: /*i18n*/ { id: 'This steel has no legs, so it has no leg plan.' },
  legless: /*i18n*/ { id: '{roof} has no legs: it is not in this plan.' },
  leglessMany: /*i18n*/ {
    id: '{count, plural, one {# roof has no legs: it is not in this plan.} other {# roofs have no legs: they are not in this plan.}}',
  },
} as const;

const STEP: Readonly<Record<SteelBuildStep, { id: string }>> = {
  blocks: /*i18n*/ { id: 'Blocks' },
  feet: /*i18n*/ { id: 'Feet on the roof' },
  base: /*i18n*/ { id: 'Base rails' },
  legs: /*i18n*/ { id: 'Legs' },
  rafters: /*i18n*/ { id: 'Rafters' },
  purlins: /*i18n*/ { id: 'Purlins' },
  cables: /*i18n*/ { id: 'Cable lines' },
  lower_rails: /*i18n*/ { id: 'Lower rails' },
  rails: /*i18n*/ { id: 'Rails' },
  braces: /*i18n*/ { id: 'Braces' },
  trays: /*i18n*/ { id: 'Trays' },
  clamps: /*i18n*/ { id: 'Clamps' },
  panels: /*i18n*/ { id: 'Panels' },
};

/** The step of the rafters where a pergola's beams go up in it, alone or beside another frame's rafters. */
const RAFTERS_WITH_BEAMS = {
  alone: /*i18n*/ { id: 'Beams' },
  both: /*i18n*/ { id: 'Rafters and beams' },
} as const;

/**
 * What a person does in each step, in one or two plain lines; the blocks say how long they cure, and
 * legs on base plates how many stand on each kind of fixing (`LEGS`).
 */
const DO: Readonly<Record<SteelBuildDoes, { id: string }>> = {
  weights: /*i18n*/ { id: 'Lay each mat at its mark, and bring the weight blocks beside its row.' },
  feet: /*i18n*/ { id: 'Fix each foot to the roof at its mark.' },
  short_rails: /*i18n*/ { id: 'Fix each short rail at its mark, across the ribs.' },
  base: /*i18n*/ { id: 'Lay each base rail on its mats, square to the row.' },
  legs: /*i18n*/ { id: 'Stand each leg at its place. Finger tight now.' },
  rafters: /*i18n*/ {
    id: 'Bolt a cleat plate to the top of each leg, then each rafter to its legs’ plates. Finger tight now.',
  },
  rafters_plain: /*i18n*/ { id: 'Bolt each rafter to its legs. Finger tight now.' },
  beams: /*i18n*/ { id: 'Set each beam on its posts and join it as your engineer says.' },
  purlins: /*i18n*/ { id: 'Lay the purlins on the rafters, straight along the row.' },
  purlins_on_beams: /*i18n*/ { id: 'Lay the purlins on the beams, straight along the row.' },
  cables: /*i18n*/ { id: 'Run each cable line between its anchors, as its maker says.' },
  lower_rails: /*i18n*/ { id: 'Bolt the lower rails to their feet.' },
  rails: /*i18n*/ { id: 'Bolt each rail to its feet, straight along the row.' },
  rails_across: /*i18n*/ {
    id: 'Lay the rails across the lower rails and bolt each crossing.',
  },
  braces: /*i18n*/ {
    id: 'Bolt the braces. Measure both diagonals of each row: they must be the same.',
  },
  trays: /*i18n*/ { id: 'Fix the trays and their edge flashings, as their maker says.' },
  clamps: /*i18n*/ { id: 'Set the clamps on the purlins where the panels will lie.' },
  clamps_on_rails: /*i18n*/ { id: 'Set the clamps on the rails where the panels will lie.' },
  clamps_on_rafters: /*i18n*/ { id: 'Set the clamps on the rafters where the panels will lie.' },
  clamps_on_brackets: /*i18n*/ { id: 'Set the clamps on the brackets where the panels will lie.' },
  clamps_on_seams: /*i18n*/ {
    id: 'Set the panel clamps on the seam clamps where the panels will lie.',
  },
  panels: /*i18n*/ {
    id: 'Lay each panel and clamp it. Tighten each bolt to its torque once the row is level and square.',
  },
};

/**
 * Purlins by their sections, said after where they lie: an open channel, Z or angle lies its open side up
 * the slope; a closed tube has no open side.
 */
const PURLINS: Readonly<Record<Exclude<PurlinSides, 'none'>, { id: string }>> = {
  all: /*i18n*/ { id: 'Turn the open side of each purlin up the slope.' },
  some: /*i18n*/ { id: 'Turn the open side of each C, Z or angle purlin up the slope.' },
};

/**
 * Legs on base plates: each comes with its plate welded on in the workshop, and stands over J-bolts
 * cast in its block, or has its anchors set in the slab through the plate's holes.
 */
const LEGS = {
  welded: /*i18n*/ { id: 'Each leg comes with its base plate welded on: {weld}.' },
  cast: /*i18n*/ {
    id: '{count, plural, one {Stand # leg over its J-bolts. Level it to the start block; its nuts finger tight now.} other {Stand # legs over their J-bolts. Level each to the start block; the nuts finger tight now.}}',
  },
  set: /*i18n*/ {
    id: '{count, plural, one {Stand # leg at its mark, then drill and set its anchors through the plate’s holes. Finger tight now.} other {Stand # legs at their marks, then drill and set their anchors through the plates’ holes. Finger tight now.}}',
  },
} as const;

const TIGHTEN: Readonly<Record<SteelBuildTight, { id: string }>> = {
  leg_rafter: /*i18n*/ { id: 'Tighten the cleat plate bolts, leg and rafter, {bolt}: {nm}' },
  cleat_leg: /*i18n*/ { id: 'Tighten the bolts through the cleat plate and the leg, {bolt}: {nm}' },
  cleat_rafter: /*i18n*/ {
    id: 'Tighten the bolts through the cleat plate and the rafter, {bolt}: {nm}',
  },
  rafter_purlin: /*i18n*/ { id: 'Tighten the purlin bolts, {bolt}: {nm}' },
  brace: /*i18n*/ { id: 'Tighten the brace bolts, {bolt}: {nm}' },
  clamp: /*i18n*/ { id: 'Tighten the clamp bolts, {bolt}: {nm}' },
  panel_bolt: /*i18n*/ { id: 'Tighten the bolts through the panels, {bolt}: {nm}' },
  bar_join: /*i18n*/ { id: 'Tighten the splice plate bolts, {bolt}: {nm}' },
  rail_cross: /*i18n*/ { id: 'Tighten the bolts where the rails cross, {bolt}: {nm}' },
  rail_join: /*i18n*/ { id: 'Join the rails, {bolt}: {nm}' },
  anchor: /*i18n*/ { id: 'Tighten the J-bolt nuts, {bolt}: {nm}' },
  slab_anchor: /*i18n*/ { id: 'Tighten each anchor, {bolt}: {nm}' },
};

/**
 * A bolt with no value in the table: its maker's; for a J-bolt the block maker's or the engineer's; for
 * an anchor in the slab its own maker's setting torque.
 */
const TIGHTEN_MAKER: Readonly<Record<SteelBuildTight, { id: string }>> = {
  leg_rafter: /*i18n*/ {
    id: "Tighten the cleat plate bolts, leg and rafter, {bolt}, to the bolt maker's value",
  },
  cleat_leg: /*i18n*/ {
    id: "Tighten the bolts through the cleat plate and the leg, {bolt}, to the bolt maker's value",
  },
  cleat_rafter: /*i18n*/ {
    id: "Tighten the bolts through the cleat plate and the rafter, {bolt}, to the bolt maker's value",
  },
  rafter_purlin: /*i18n*/ {
    id: "Tighten the purlin bolts, {bolt}, to the bolt maker's value",
  },
  brace: /*i18n*/ { id: "Tighten the brace bolts, {bolt}, to the bolt maker's value" },
  clamp: /*i18n*/ { id: "Tighten the clamp bolts, {bolt}, to the clamp maker's value" },
  panel_bolt: /*i18n*/ {
    id: "Tighten the bolts through the panels, {bolt}, to the panel maker's value",
  },
  bar_join: /*i18n*/ { id: "Tighten the splice plate bolts, {bolt}, to the bolt maker's value" },
  rail_cross: /*i18n*/ {
    id: "Tighten the bolts where the rails cross, {bolt}, to the bolt maker's value",
  },
  rail_join: /*i18n*/ { id: "Join the rails, {bolt}, to the bolt maker's value" },
  anchor: /*i18n*/ {
    id: "Tighten the J-bolt nuts, {bolt}, to the block maker's or your engineer's value",
  },
  slab_anchor: /*i18n*/ { id: "Tighten each anchor, {bolt}, to the anchor maker's setting torque" },
};

const BUILD = {
  title: /*i18n*/ { id: 'How it is built' },
  of: /*i18n*/ { id: '{at} of {of}' },
  cure: /*i18n*/ {
    id: 'Cast the blocks. Wait {days, plural, one {# day} other {# days}} before any steel stands on them.',
  },
  coat: /*i18n*/ {
    id: 'The blocks cut the waterproof coat in {count, plural, one {# place} other {# places}}. Restoring it is by others.',
  },
  sleeved: /*i18n*/ { id: '{bolt}, each over its crush sleeve' },
  slotted: /*i18n*/ {
    id: 'Each leg’s height rests on the clamp of the bolts in its slots alone: a plate washer under each nut, each bolt tightened to the table’s value.',
  },
  vents: /*i18n*/ {
    id: '{count, plural, one {Before the zinc: # tube leg takes a {mm} vent and drain hole through both walls, near its plate.} other {Before the zinc: # tube legs each take a {mm} vent and drain hole through both walls, near the plate.}}',
  },
  before: /*i18n*/ { id: 'Step before' },
  next: /*i18n*/ { id: 'Next step' },
  play: /*i18n*/ { id: 'Play every step' },
  pause: /*i18n*/ { id: 'Pause' },
} as const;

const WALK = {
  asked: /*i18n*/ {
    id: 'The subsidy asks {asked} free at the lowest steel. Tap the floor to walk, pull to look round.',
  },
  askedShort: /*i18n*/ { id: 'The subsidy asks {asked} free. Tap the floor to walk.' },
  free: /*i18n*/ {
    id: '{free} free to the lowest steel. Tap the floor to walk, pull to look round.',
  },
  freeShort: /*i18n*/ { id: '{free} free. Tap the floor to walk.' },
  walk: /*i18n*/ { id: 'Tap the floor to walk, pull to look round.' },
  mark: /*i18n*/ { id: '{free} free' },
  raise: /*i18n*/ { id: 'Raise this row {by}' },
} as const;

const MORE = {
  customer: /*i18n*/ { id: 'Show the customer' },
  customerWhat: /*i18n*/ { id: 'no kilos, no price, no buttons' },
  build: /*i18n*/ { id: 'How it is built' },
  buildWhat: /*i18n*/ { id: 'step by step, for the installer' },
  walk: /*i18n*/ { id: 'Walk under the panels' },
  walkWhat: /*i18n*/ { id: 'at eye height' },
} as const;

/** The words of the steel's views, a group of the Structure step's words. */
export function studioSteelViewsWords(t: T) {
  return {
    plan: {
      /** "Row 6, from corner A". */
      row: (row: number, letter: string) => t(PLAN.row, { row, letter }),
      rowTaps: (row: number, tapped: boolean) => t(tapped ? PLAN.rowTapped : PLAN.rowTaps, { row }),
      /** "Start here: 300 mm high": `mm` already in the reader's format; `null` with no block. */
      start: (mm: string | null): TranslatedText =>
        mm === null ? t(PLAN.startHere) : t(PLAN.start, { mm }),
      next: t(PLAN.next),
      before: t(PLAN.before),
      legs: (row: number) => t(PLAN.legs, { row }),
      none: t(PLAN.none),
      /** Under the plan: the one roof with no legs by its name, or how many have none. */
      legless: (roof: string) => t(PLAN.legless, { roof }),
      leglessMany: (count: number) => t(PLAN.leglessMany, { count }),
    },
    build: {
      title: t(BUILD.title),
      step: (step: SteelBuildStep) => t(STEP[step]),
      /** A step's title by what is done in it: a pergola's beams go up in the step of the rafters. */
      titled: (step: SteelBuildStep, does: readonly SteelBuildDoes[]) => {
        if (step !== 'rafters' || !does.includes('beams')) return t(STEP[step]);
        return t(does.length > 1 ? RAFTERS_WITH_BEAMS.both : RAFTERS_WITH_BEAMS.alone);
      },
      of: (at: number, of: number) => t(BUILD.of, { at, of }),
      does: (does: SteelBuildDoes) => t(DO[does]),
      /** How purlins with an open side lie; `null` for a closed tube, never told to turn one. */
      purlins: (sides: PurlinSides): TranslatedText | null =>
        sides === 'none' ? null : t(PURLINS[sides]),
      /** "Each leg comes with its base plate welded on: ER70S-6, all round.": the pack's weld, as written. */
      welded: (weld: string) => t(LEGS.welded, { weld }),
      /** "Stand 42 legs over their J-bolts…": the legs on one kind of fixing. */
      legs: (cast: boolean, count: number) => t(cast ? LEGS.cast : LEGS.set, { count }),
      cure: (days: number) => t(BUILD.cure, { days }),
      coat: (count: number) => t(BUILD.coat, { count }),
      /** One joint's torque, `nm` already says its unit; `null`: the maker's value. */
      tighten: (joint: SteelBuildTight, bolt: string, nm: string | null): TranslatedText =>
        nm === null ? t(TIGHTEN_MAKER[joint], { bolt }) : t(TIGHTEN[joint], { bolt, nm }),
      /** A bolt through a closed tube, as a torque line names it: "M12 × 90, each over its crush sleeve". */
      sleeved: (bolt: string) => t(BUILD.sleeved, { bolt }),
      slotted: t(BUILD.slotted),
      /** "Before the zinc: 60 tube legs each take a 16 mm vent…": `mm` already with its unit. */
      vents: (count: number, mm: string) => t(BUILD.vents, { count, mm }),
      before: t(BUILD.before),
      next: t(BUILD.next),
      play: t(BUILD.play),
      pause: t(BUILD.pause),
    },
    walk: {
      /** The one line at the top: the subsidy's height where it asks one, else the free height. */
      said: (free: string | null, asked: string | null, short: boolean): TranslatedText => {
        if (asked !== null) return t(short ? WALK.askedShort : WALK.asked, { asked });
        if (free !== null) return t(short ? WALK.freeShort : WALK.free, { free });
        return t(WALK.walk);
      },
      mark: (free: string) => t(WALK.mark, { free }),
      raise: (by: string) => t(WALK.raise, { by }),
    },
    more: {
      customer: t(MORE.customer),
      customerWhat: t(MORE.customerWhat),
      build: t(MORE.build),
      buildWhat: t(MORE.buildWhat),
      walk: t(MORE.walk),
      walkWhat: t(MORE.walkWhat),
    },
  };
}
