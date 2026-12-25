import type { TranslatedText } from '@raylinea/contracts';
import type { CleatSide, SteelJoint } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { studioSteelRowActsWords } from './studio-steel-row-acts';
import { STEEL_ROW_NUMBER } from './studio-steel-sizes';

type T = Translator['t'];

/**
 * The changes by hand to rows, joints and feet: a row's sheet, a joint's bolts, a leg's
 * feet and the slab, All steel, the floor's fall and a slab joint (`studio-steel-row-acts.ts`: a
 * part's own acts). Section and bolt names (C 70 × 40 × 15 × 2.0, M12 × 30), mm, kg, Nm and MNRE are
 * never translated; never a word that says strong, safe, enough or passed.
 */

const ROW = {
  title: /*i18n*/ { id: 'Row {number}' },
  picked: /*i18n*/ { id: '{count, plural, one {# row picked} other {# rows picked}}' },
  /** The sheet that changes them: only those on legs of the rows picked. */
  changes: /*i18n*/ { id: '{count, plural, one {Change # row} other {Change # rows}}' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  apart: /*i18n*/ {
    id: '{count, plural, one {# line of legs stands {apart} apart.} other {# lines of legs stand {apart} apart.}}',
  },
  /** The same number its mark opens, by the same name. */
  end: STEEL_ROW_NUMBER.end,
  brackets: /*i18n*/ {
    id: '{count, plural, one {# bracket, at its clamp point} other {# brackets, one at each clamp point}}',
  },
  seamClamps: /*i18n*/ {
    id: '{count, plural, one {# seam clamp, at its clamp point} other {# seam clamps, one at each clamp point}}',
  },
  screws: /*i18n*/ {
    id: '{count, plural, one {# screw in each bracket} other {# screws in each bracket}}',
  },
  long: /*i18n*/ {
    id: '{count, plural, one {# row is too long for one run of steel.} other {# rows are too long for one run of steel.}}',
  },
  byFrame: /*i18n*/ { id: 'This frame places its parts by itself.' },
  purlins: /*i18n*/ { id: 'Purlins under each panel' },
  bothSides: /*i18n*/ { id: '{first} and {second}' },
  braces: /*i18n*/ { id: 'Braces' },
  bracesNone: /*i18n*/ { id: 'None' },
  bracesRule: /*i18n*/ { id: 'Every third bay' },
  bracesEvery: /*i18n*/ { id: 'Every bay' },
  shield: /*i18n*/ { id: 'Wind shield at the top edge' },
  shieldWhy: /*i18n*/ { id: 'MNRE 3.7, a small gap for air' },
  handLegs: /*i18n*/ { id: 'You placed these legs by hand. A new spacing places them all again.' },
  again: /*i18n*/ { id: 'Space them again' },
  keep: /*i18n*/ { id: 'Keep my legs' },
  fewer: /*i18n*/ { id: 'Fewer purlins' },
  more: /*i18n*/ { id: 'More purlins' },
} as const;

const SCOPE = {
  joint: /*i18n*/ { id: 'This joint' },
  foot: /*i18n*/ { id: 'This foot' },
} as const;

/** What a joint holds together, as its bolt's line says it. */
const JOINT: Readonly<Record<SteelJoint, { id: string }>> = {
  leg_rafter: /*i18n*/ { id: 'Cleat plate, leg to rafter' },
  rafter_purlin: /*i18n*/ { id: 'Cleat angle, rafter to purlin' },
  brace: /*i18n*/ { id: 'Brace to leg' },
  clamp: /*i18n*/ { id: 'Clamp to purlin' },
  panel_bolt: /*i18n*/ { id: 'Panel to purlin' },
  bar_join: /*i18n*/ { id: 'Joint of two bars' },
  anchor: /*i18n*/ { id: 'Anchor into the floor' },
};

const BOLT = {
  title: /*i18n*/ { id: 'Bolts of this joint' },
  line: /*i18n*/ { id: '{joint}, {count, plural, one {# bolt} other {# bolts}}' },
  ss304: /*i18n*/ { id: 'stainless SS-304' },
  hdg88: /*i18n*/ { id: 'hot-dip zinc, grade 8.8' },
  clampNm: /*i18n*/ { id: 'Tighten the clamp to' },
  clampWhy: /*i18n*/ { id: 'this panel’s manual decides' },
  torque: /*i18n*/ { id: 'Tighten to {nm}' },
  torqueMaker: /*i18n*/ { id: 'Tighten to the maker’s value' },
  size: /*i18n*/ { id: 'Thickness' },
  long: /*i18n*/ { id: 'Length' },
  count: /*i18n*/ { id: 'How many' },
  back: /*i18n*/ { id: 'Back to the joint’s bolts' },
  change: /*i18n*/ { id: 'Change {bolt}' },
} as const;

/** A bolt of a leg's cleat plate by its side: through the plate and the leg, or the plate and the rafter. */
const SIDE: Readonly<Record<CleatSide, { id: string }>> = {
  leg: /*i18n*/ { id: '{bolt}, through the plate and the leg' },
  rafter: /*i18n*/ { id: '{bolt}, through the plate and the rafter' },
};

const FEET = {
  /** The sheet's name; its one branch keeps it apart from the length unit "Feet" (`studio-length.ts`). */
  title: /*i18n*/ { id: '{sheet, select, other {Feet}}' },
  block: /*i18n*/ { id: 'Blocks' },
  tied: /*i18n*/ { id: 'Tied blocks' },
  bolt: /*i18n*/ { id: 'Bolts' },
  blocksSay: /*i18n*/ { id: 'Stuck with bonding grout on bare concrete. No hole in the slab.' },
  tiedSay: /*i18n*/ {
    id: '{count, plural, one {Tied blocks also take # bar glued into the slab; the engineer sets it.} other {Tied blocks also take # bars glued into the slab; the engineer sets them.}}',
  },
  shared: /*i18n*/ { id: 'This leg shares one block with the leg beside it.' },
  depth: /*i18n*/ {
    id: 'The bolt goes {depth} deep here, {share} of the slab. Your engineer decides.',
  },
  slab: /*i18n*/ { id: 'The slab of this roof' },
  thickness: /*i18n*/ { id: 'Thickness' },
  notSaid: /*i18n*/ { id: 'Not said yet: {start} to start' },
  cables: /*i18n*/ { id: 'Cables or hollows in it?' },
  cablesWhy: /*i18n*/ { id: 'then blocks, never bolts' },
  useBlocks: /*i18n*/ { id: 'Use blocks' },
  cabled: /*i18n*/ { id: 'This slab has cables or hollows. Do not drill it. Use blocks.' },
  stone: /*i18n*/ { id: 'This slab is of stone. Do not drill it. Use blocks.' },
  blocksCount: /*i18n*/ {
    id: '{count, plural, one {# block, {kg} on the roof} other {# blocks, {kg} on the roof}}',
  },
  boltsCount: /*i18n*/ {
    id: '{count, plural, one {# foot on bolts, legs {longer} longer} other {# feet on bolts, legs {longer} longer}}',
  },
  slabPicture: /*i18n*/ { id: 'The slab {slab} thick, the bolt {depth} into it' },
  other: /*i18n*/ { id: 'This leg stands on its roof’s own foot.' },
  raised: /*i18n*/ {
    id: 'A raised block on the slab, {above} over the soil, the plate in the dry. No bolt goes through the garden’s waterproofing.',
  },
  cap: /*i18n*/ {
    id: 'A cap cast on the column stub, its J-bolts in it. An engineer checks the stub’s bars.',
  },
  stubLong: /*i18n*/ { id: 'Stub length' },
  stubWide: /*i18n*/ { id: 'Stub width' },
} as const;

const LIST = {
  title: /*i18n*/ { id: 'All steel' },
  rows: /*i18n*/ {
    id: '{count, plural, one {# row and its numbers} other {# rows and their numbers}}',
  },
  line: /*i18n*/ { id: '{panels, plural, one {# panel} other {# panels}}, {holds}' },
  changed: /*i18n*/ { id: '{line}, changed by you' },
  undo: /*i18n*/ { id: 'All automatic…' },
  ask: /*i18n*/ {
    id: '{count, plural, one {Take back # row you changed?} other {Take back # rows you changed?}}',
  },
  askWhy: /*i18n*/ { id: 'The app works their legs, bolts and feet out again.' },
  takeBack: /*i18n*/ { id: 'Take back' },
  keep: /*i18n*/ { id: 'Keep them' },
  pickMany: /*i18n*/ { id: 'Pick many' },
  pickAll: /*i18n*/ { id: 'Pick all' },
  change: /*i18n*/ { id: 'Change them' },
  open: /*i18n*/ { id: 'Its numbers' },
  pick: /*i18n*/ { id: 'Pick row {number}' },
  keepOwn: /*i18n*/ {
    id: '{count, plural, one {Keep the # row I changed} other {Keep the # rows I changed}}',
  },
  noSteel: /*i18n*/ { id: 'No steel' },
  noRoof: /*i18n*/ { id: 'Rows' },
  walkLater: /*i18n*/ { id: 'The walkways wait: you said Not now' },
  walkOffer: /*i18n*/ { id: 'Offer them' },
} as const;

const SLOPE = {
  title: /*i18n*/ { id: 'The floor slopes' },
  by: /*i18n*/ { id: 'It falls to the drain by' },
  oneIn: /*i18n*/ { id: '1 in {n}' },
  perMetre: /*i18n*/ { id: 'That is {cm} in each metre.' },
  legs: /*i18n*/ { id: 'Front legs here: {from} to {to}.' },
  string: /*i18n*/ { id: 'On the roof, level the tops with a string line.' },
  level: /*i18n*/ { id: 'Level' },
  isLevel: /*i18n*/ { id: 'Taken as level until you set a fall.' },
} as const;

const SPLIT = {
  title: /*i18n*/ { id: 'Split row {number} at the slab joint?' },
  why: /*i18n*/ {
    id: 'The two halves of the house move apart and back. No bar may cross. The two rows stand {apart} apart there.',
  },
  off: /*i18n*/ {
    id: '{count, plural, one {Then # panel no longer fits.} other {Then # panels no longer fit.}}',
  },
  notHere: /*i18n*/ { id: 'The joint is not here' },
  split: /*i18n*/ { id: 'Split it: {first} + {second}' },
} as const;

/** The words of the changes by hand to rows, joints and feet, one group of the Structure step's. */
export function studioSteelRowsWords(t: T) {
  return {
    row: {
      title: (number: number) => t(ROW.title, { number }),
      picked: (count: number) => t(ROW.picked, { count }),
      changes: (count: number) => t(ROW.changes, { count }),
      panels: (count: number) => t(ROW.panels, { count }),
      /** "5 lines of legs stand 1.58 m apart.": `apart` already in its unit. */
      apart: (count: number, apart: string) => t(ROW.apart, { count, apart }),
      end: t(ROW.end),
      /** What holds a rail-less row, and the line under a row with no number of its own to set. */
      bracketsEach: (count: number) => t(ROW.brackets, { count }),
      seamClampsEach: (count: number) => t(ROW.seamClamps, { count }),
      screwsEach: (count: number) => t(ROW.screws, { count }),
      byFrame: t(ROW.byFrame),
      /** A row, or rows, whose bars run past the longest run before a heat gap. */
      long: (count: number) => t(ROW.long, { count }),
      purlins: t(ROW.purlins),
      /** "2", or "2 and 3" where a tent's two sides differ. */
      purlinsEach: (each: readonly number[]) =>
        each.map(String).reduce((first, second) => t(ROW.bothSides, { first, second })),
      braces: t(ROW.braces),
      bracesWay: { none: t(ROW.bracesNone), rule: t(ROW.bracesRule), every: t(ROW.bracesEvery) },
      shield: t(ROW.shield),
      shieldWhy: t(ROW.shieldWhy),
      handLegs: t(ROW.handLegs),
      again: t(ROW.again),
      keep: t(ROW.keep),
      fewer: t(ROW.fewer),
      more: t(ROW.more),
    },
    scope: { joint: t(SCOPE.joint), foot: t(SCOPE.foot) },
    bolt: {
      title: t(BOLT.title),
      joint: (joint: SteelJoint) => t(JOINT[joint]),
      line: (joint: SteelJoint, count: number) => t(BOLT.line, { joint: t(JOINT[joint]), count }),
      finish: (finish: string): TranslatedText => t(finish === 'ss304' ? BOLT.ss304 : BOLT.hdg88),
      clampNm: t(BOLT.clampNm),
      clampWhy: t(BOLT.clampWhy),
      /** "Tighten to 40 Nm": `nm` already with its unit; `null`, the maker's value. */
      torque: (nm: string | null) => (nm === null ? t(BOLT.torqueMaker) : t(BOLT.torque, { nm })),
      size: t(BOLT.size),
      long: t(BOLT.long),
      count: t(BOLT.count),
      back: t(BOLT.back),
      change: (bolt: string) => t(BOLT.change, { bolt }),
      /** A bolt of leg to rafter by its side of the cleat plate; any other bolt by its name. */
      named: (bolt: string, side: CleatSide | undefined): TranslatedText | string =>
        side === undefined ? bolt : t(SIDE[side], { bolt }),
    },
    feet: {
      /** The sheet's title: "Feet", on *This foot* too, as *Legs* is on *This leg*. */
      title: t(FEET.title, { sheet: 'feet' }),
      kind: { block: t(FEET.block), tied: t(FEET.tied), bolt: t(FEET.bolt) },
      blocksSay: t(FEET.blocksSay),
      tiedSay: (count: number) => t(FEET.tiedSay, { count }),
      shared: t(FEET.shared),
      depth: (depth: string, share: string) => t(FEET.depth, { depth, share }),
      slab: t(FEET.slab),
      thickness: t(FEET.thickness),
      notSaid: (start: string) => t(FEET.notSaid, { start }),
      cables: t(FEET.cables),
      cablesWhy: t(FEET.cablesWhy),
      useBlocks: t(FEET.useBlocks),
      undrilled: { cabled: t(FEET.cabled), stone: t(FEET.stone) },
      blocksCount: (count: number, kg: string) => t(FEET.blocksCount, { count, kg }),
      boltsCount: (count: number, longer: string) => t(FEET.boltsCount, { count, longer }),
      slabPicture: (slab: string, depth: string) => t(FEET.slabPicture, { slab, depth }),
      other: t(FEET.other),
      /** "A raised block on the slab, 150 mm over the soil…": `above` already in the reader's format. */
      raised: (above: string) => t(FEET.raised, { above }),
      cap: t(FEET.cap),
      stubLong: t(FEET.stubLong),
      stubWide: t(FEET.stubWide),
    },
    list: {
      title: t(LIST.title),
      rows: (count: number) => t(LIST.rows, { count }),
      /** "3 panels, 17 rails": `holds` already in the reader's words, its legs, rails or brackets. */
      line: (panels: number, holds: TranslatedText, changed: boolean): TranslatedText => {
        const line = t(LIST.line, { panels, holds });
        return changed ? t(LIST.changed, { line }) : line;
      },
      undo: t(LIST.undo),
      ask: (count: number) => t(LIST.ask, { count }),
      askWhy: t(LIST.askWhy),
      takeBack: t(LIST.takeBack),
      keep: t(LIST.keep),
      pickMany: t(LIST.pickMany),
      pickAll: t(LIST.pickAll),
      change: t(LIST.change),
      open: t(LIST.open),
      pick: (number: number) => t(LIST.pick, { number }),
      keepOwn: (count: number) => t(LIST.keepOwn, { count }),
      noSteel: t(LIST.noSteel),
      noRoof: t(LIST.noRoof),
      walkLater: t(LIST.walkLater),
      walkOffer: t(LIST.walkOffer),
    },
    slope: {
      title: t(SLOPE.title),
      by: t(SLOPE.by),
      oneIn: (n: string) => t(SLOPE.oneIn, { n }),
      perMetre: (cm: string) => t(SLOPE.perMetre, { cm }),
      legs: (from: string, to: string) => t(SLOPE.legs, { from, to }),
      string: t(SLOPE.string),
      level: t(SLOPE.level),
      isLevel: t(SLOPE.isLevel),
    },
    split: {
      title: (number: number) => t(SPLIT.title, { number }),
      why: (apart: string) => t(SPLIT.why, { apart }),
      /** Panels that have no place once the row is split. */
      off: (count: number) => t(SPLIT.off, { count }),
      notHere: t(SPLIT.notHere),
      split: (first: number, second: number) => t(SPLIT.split, { first, second }),
    },
    act: studioSteelRowActsWords(t),
  };
}
