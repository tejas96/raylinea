import type { TranslatedText } from '@raylinea/contracts';
import type { PurlinSides, SteelBuildStep, SteelBuildTight } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The Structure step's views on the 3D (`T-M05-005`): the leg plan, how it is built, the walk under
 * the panels and what the customer sees, and their places under More. A view leaves by *Back*;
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
} as const;

const STEP: Readonly<Record<SteelBuildStep, { id: string }>> = {
  blocks: /*i18n*/ { id: 'Blocks' },
  feet: /*i18n*/ { id: 'Feet on the roof' },
  base: /*i18n*/ { id: 'Base rails' },
  legs: /*i18n*/ { id: 'Legs' },
  rafters: /*i18n*/ { id: 'Rafters' },
  purlins: /*i18n*/ { id: 'Purlins' },
  rails: /*i18n*/ { id: 'Rails' },
  braces: /*i18n*/ { id: 'Braces' },
  clamps: /*i18n*/ { id: 'Clamps' },
  panels: /*i18n*/ { id: 'Panels' },
};

/**
 * What a person does in each step, in one or two plain lines; the blocks say how long they cure, and
 * legs on base plates how many stand on each kind of fixing (`LEGS`).
 */
const DO: Readonly<Record<Exclude<SteelBuildStep, 'blocks'>, { id: string }>> = {
  feet: /*i18n*/ { id: 'Fix each foot to the roof at its mark.' },
  base: /*i18n*/ { id: 'Lay each base rail on its mats, square to the row.' },
  legs: /*i18n*/ { id: 'Stand each leg at its place. Finger tight now.' },
  rafters: /*i18n*/ {
    id: 'Bolt a cleat plate to the top of each leg, then each rafter to its legs’ plates. Finger tight now.',
  },
  purlins: /*i18n*/ { id: 'Lay the purlins on the rafters, straight along the row.' },
  rails: /*i18n*/ { id: 'Bolt each rail to its feet, straight along the row.' },
  braces: /*i18n*/ {
    id: 'Bolt the braces. Measure both diagonals of each row: they must be the same.',
  },
  clamps: /*i18n*/ { id: 'Set the clamps on the purlins where the panels will lie.' },
  panels: /*i18n*/ {
    id: 'Lay each panel and clamp it. Tighten each bolt to its torque once the row is level and square.',
  },
};

/**
 * Purlins by their sections: an open channel, Z or angle lies its open side up the slope; a closed tube
 * has no open side (`DO.purlins`).
 */
const PURLINS: Readonly<Record<Exclude<PurlinSides, 'none'>, { id: string }>> = {
  all: /*i18n*/ { id: 'Lay the purlins on the rafters, the open side up the slope.' },
  some: /*i18n*/ {
    id: 'Lay the purlins on the rafters: each C, Z or angle purlin with its open side up the slope.',
  },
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
  rafter_purlin: /*i18n*/ { id: 'Tighten the rafter to purlin bolts, {bolt}: {nm}' },
  brace: /*i18n*/ { id: 'Tighten the brace bolts, {bolt}: {nm}' },
  clamp: /*i18n*/ { id: 'Tighten the clamp bolts, {bolt}: {nm}' },
  panel_bolt: /*i18n*/ { id: 'Tighten the bolts through the panels, {bolt}: {nm}' },
  bar_join: /*i18n*/ { id: 'Tighten the joint plate bolts, {bolt}: {nm}' },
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
    id: "Tighten the rafter to purlin bolts, {bolt}, to the bolt maker's value",
  },
  brace: /*i18n*/ { id: "Tighten the brace bolts, {bolt}, to the bolt maker's value" },
  clamp: /*i18n*/ { id: "Tighten the clamp bolts, {bolt}, to the clamp maker's value" },
  panel_bolt: /*i18n*/ {
    id: "Tighten the bolts through the panels, {bolt}, to the panel maker's value",
  },
  bar_join: /*i18n*/ { id: "Tighten the joint plate bolts, {bolt}, to the bolt maker's value" },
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

const CUSTOMER = {
  title: /*i18n*/ { id: 'Your solar roof' },
  draft: /*i18n*/ { id: 'A draft. An engineer signs first.' },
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
    },
    build: {
      title: t(BUILD.title),
      step: (step: SteelBuildStep) => t(STEP[step]),
      of: (at: number, of: number) => t(BUILD.of, { at, of }),
      does: (step: Exclude<SteelBuildStep, 'blocks'>) => t(DO[step]),
      /** The purlins' step by how its purlins lie: a closed tube is never told to turn an open side. */
      purlins: (sides: PurlinSides) => t(sides === 'none' ? DO.purlins : PURLINS[sides]),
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
    customer: { title: t(CUSTOMER.title), draft: t(CUSTOMER.draft) },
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
