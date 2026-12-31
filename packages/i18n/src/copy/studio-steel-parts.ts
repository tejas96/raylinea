import type { TranslatedText } from '@raylinea/contracts';
import type { SteelPartGroup, SteelPartName, WalkPartName } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { STRUCTURE_DISCLAIMER_SHORT } from './structure-disclaimer';
import { saidRowsOf } from './studio-steel-rows-named';

type T = Translator['t'];

/**
 * Parts in the Structure step: every part of the steel by its group, the kilos, the
 * whole bars to buy and their price for a reader who may see it. A section's name, mm, kg and a bolt's
 * size are never translated; nothing says strong, safe or enough.
 */

const GROUP: Readonly<Record<SteelPartGroup, { id: string }>> = {
  steel: /*i18n*/ { id: 'Steel' },
  buy: /*i18n*/ { id: 'Whole bars to buy' },
  feet: /*i18n*/ { id: 'Feet and blocks' },
  fixings: /*i18n*/ { id: 'Bolts and clamps' },
  more: /*i18n*/ { id: 'Shield, clips and earth' },
  civil: /*i18n*/ { id: 'Civil' },
};

/** One part named alone (`one`: a mark, a picked part) or as a kind in Parts (`other`). */
export type PartForm = 'one' | 'other';

/**
 * Each part's one name, on a mark, a picked part and in Parts alike, so a screen never calls one part
 * by two names. A part a mark or a pick can name says both forms; one Parts alone lists, its plural.
 */
const PART: Readonly<Record<SteelPartName, { id: string }>> = {
  leg: /*i18n*/ { id: '{form, select, one {Leg} other {Legs}}' },
  rafter: /*i18n*/ { id: '{form, select, one {Rafter} other {Rafters}}' },
  purlin: /*i18n*/ { id: '{form, select, one {Purlin} other {Purlins}}' },
  long: /*i18n*/ { id: '{form, select, one {Long bar} other {Long bars}}' },
  rail: /*i18n*/ { id: '{form, select, one {Rail up the tilt} other {Rails up the tilt}}' },
  brace: /*i18n*/ { id: '{form, select, one {Brace} other {Braces}}' },
  cross: /*i18n*/ { id: '{form, select, one {Front to back brace} other {Front to back braces}}' },
  knee: /*i18n*/ { id: '{form, select, one {Knee brace} other {Knee braces}}' },
  beam: /*i18n*/ { id: '{form, select, one {Beam} other {Beams}}' },
  base: /*i18n*/ { id: '{form, select, one {Base rail} other {Base rails}}' },
  post: /*i18n*/ { id: '{form, select, one {Post} other {Posts}}' },
  roof_rail: /*i18n*/ { id: '{form, select, one {Roof rail} other {Roof rails}}' },
  short_rail: /*i18n*/ { id: '{form, select, one {Short rail} other {Short rails}}' },
  under_rail: /*i18n*/ { id: '{form, select, one {Lower rail} other {Lower rails}}' },
  cable: /*i18n*/ { id: '{form, select, one {Cable} other {Cables}}' },
  leg_cleat: /*i18n*/ {
    id: '{form, select, one {Cleat plate, leg to rafter} other {Cleat plates, leg to rafter}}',
  },
  cleat: /*i18n*/ { id: 'Cleat angles' },
  joint_plate: /*i18n*/ { id: 'Splice plates' },
  sleeve: /*i18n*/ { id: 'Inner sleeves, tube to tube' },
  beam_joint: /*i18n*/ { id: 'Joints on the beams: post to beam, beam to purlin' },
  kit: /*i18n*/ { id: "From the maker's table" },
  stock: /*i18n*/ { id: 'Bars' },
  over: /*i18n*/ { id: 'Bought at its own length' },
  plate: /*i18n*/ { id: '{form, select, one {Base plate} other {Base plates}}' },
  weld: /*i18n*/ { id: 'Welds, leg to base plate' },
  block: /*i18n*/ { id: '{form, select, one {Block} other {Blocks}}' },
  ballast: /*i18n*/ { id: 'Weight blocks' },
  cap: /*i18n*/ { id: '{form, select, one {Cap on a column stub} other {Caps on column stubs}}' },
  mat: /*i18n*/ { id: '{form, select, one {Rubber mat} other {Rubber mats}}' },
  j_bolt: /*i18n*/ { id: 'J-bolts' },
  anchor: /*i18n*/ { id: '{form, select, one {Anchor} other {Anchors}}' },
  cast_plate: /*i18n*/ { id: 'Wooden plate to cast the J-bolts' },
  roof_foot: /*i18n*/ { id: 'Roof feet' },
  hook: /*i18n*/ { id: 'Roof hooks' },
  bracket: /*i18n*/ { id: 'Brackets' },
  seam_clamp: /*i18n*/ { id: 'Seam clamps' },
  screw: /*i18n*/ { id: 'Self-drilling screws, into the crest' },
  purlin_screw: /*i18n*/ { id: 'Self-drilling screws, into the purlins' },
  j_hook: /*i18n*/ { id: 'J-hook bolts, round the purlins' },
  coach_screw: /*i18n*/ { id: 'Coach screws, into the wood' },
  sealing_washer: /*i18n*/ { id: 'Sealing washers (EPDM)' },
  epdm_pad: /*i18n*/ { id: 'EPDM pads under the feet' },
  hanger: /*i18n*/ { id: 'Hanger bolts' },
  hanger_resin: /*i18n*/ { id: 'Hanger bolts, each set in a resin capsule' },
  line_anchor: /*i18n*/ { id: 'Cable anchors' },
  bolt: /*i18n*/ { id: '{form, select, one {Bolt} other {Bolts}}' },
  plate_washer: /*i18n*/ { id: 'Square plate washers' },
  crush_sleeve: /*i18n*/ { id: 'Crush sleeves, inside the tubes' },
  mid_clamp: /*i18n*/ { id: '{form, select, one {Mid clamp} other {Mid clamps}}' },
  end_clamp: /*i18n*/ { id: '{form, select, one {End clamp} other {End clamps, by frame height}}' },
  end_clamp_any: /*i18n*/ { id: 'End clamps, for your panel’s frame height' },
  nylon_washer: /*i18n*/ { id: 'Nylon washers, aluminium clamp on zinc steel' },
  shield: /*i18n*/ { id: 'Wind shield' },
  shield_screw: /*i18n*/ { id: 'Shield screws' },
  clip: /*i18n*/ { id: 'Cable clips' },
  earth: /*i18n*/ { id: 'Earth points' },
  rod: /*i18n*/ { id: '{form, select, one {Sag rod} other {Sag rods}}' },
  flashing: /*i18n*/ { id: 'Flashed feet' },
  edge_flashing: /*i18n*/ { id: 'Edge flashing' },
  tray: /*i18n*/ { id: 'Trays' },
  gutter: /*i18n*/ { id: 'Gutters' },
  downpipe: /*i18n*/ { id: 'Downpipes' },
  rain_sheet: /*i18n*/ { id: 'Rain sheet' },
  concrete: /*i18n*/ { id: 'Concrete' },
  bonding: /*i18n*/ { id: 'Bonding agent' },
  grout: /*i18n*/ { id: 'Grout under plates' },
  shuttering: /*i18n*/ { id: 'Shuttering' },
  tie_bars: /*i18n*/ { id: 'Bars to tie the blocks' },
};

/** A walkway's own parts, by the names its count carries (`WALK_PART_NAMES`). */
const WALK_PART: Readonly<Record<WalkPartName, { id: string }>> = {
  metres: /*i18n*/ { id: 'Length' },
  gratings: /*i18n*/ { id: 'Grating panels' },
  stringerBars: /*i18n*/ { id: 'Stringer bars' },
  brackets: /*i18n*/ { id: 'Brackets' },
  posts: /*i18n*/ { id: 'Posts' },
  hangers: /*i18n*/ { id: 'Hangers' },
  shortRails: /*i18n*/ { id: 'Short rails' },
  screws: /*i18n*/ { id: 'Self-drilling screws, with sealing washers' },
  clamps: /*i18n*/ { id: 'Clamps' },
  hookBolts: /*i18n*/ { id: 'Hook bolts' },
  clips: /*i18n*/ { id: 'Clips' },
  steps: /*i18n*/ { id: 'Steps between stretches' },
  railM: /*i18n*/ { id: 'Hand rail' },
  railPosts: /*i18n*/ { id: 'Hand rail posts' },
  toeM: /*i18n*/ { id: 'Toe board' },
  gates: /*i18n*/ { id: 'Gates' },
  ladders: /*i18n*/ { id: 'Ladders' },
  stairs: /*i18n*/ { id: 'Stairs' },
  bridges: /*i18n*/ { id: 'Bridge pieces' },
  kg: /*i18n*/ { id: 'Weight' },
};

const PARTS = {
  title: /*i18n*/ { id: 'Parts' },
  inFrames: /*i18n*/ { id: 'in the frames' },
  barsOf: /*i18n*/ { id: '{count, plural, one {bar of {bar}} other {bars of {bar}}}' },
  leftOver: /*i18n*/ { id: 'left over' },
  price: /*i18n*/ { id: '{kg} to buy, {rate} a kg, steel only' },
  addPrice: /*i18n*/ { id: 'Add your steel price' },
  addPriceWhere: /*i18n*/ { id: 'In Catalog, Rates: per kg of steel' },
  offline: /*i18n*/ { id: 'Prices need the internet' },
  failed: /*i18n*/ { id: 'Could not get the price' },
  mixed: /*i18n*/ { id: 'Steel and aluminium' },
  notPriced: /*i18n*/ { id: 'Aluminium, {kg}: not in this price' },
  notTyped: /*i18n*/ { id: "From your frame maker's table or your engineer" },
  byEngineer: /*i18n*/ { id: '{rows}: from your engineer' },
  making: /*i18n*/ { id: 'Counting the parts…' },
  walks: /*i18n*/ { id: 'Walkways' },
  walk: /*i18n*/ { id: 'Walkway {number}' },
} as const;

/** A part's name by the maker's name of its kind; `null` for a kind a later maker brings. */
export function steelPartWord(t: T, part: string, form: PartForm): TranslatedText | null {
  const own = (PART as Readonly<Record<string, { id: string }>>)[part];
  return own === undefined ? null : t(own, { form });
}

/** A part's name inside a sentence: with a small letter first, but for a name such as J-bolt. */
export const inSentence = (name: string): string =>
  /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

/** The words of Parts, a group of the Structure step's words. */
export function studioSteelPartsWords(t: T) {
  return {
    title: t(PARTS.title),
    /** `aluminium`: some of its bars are, so the group of the bars says so. */
    group: (group: SteelPartGroup, aluminium: boolean) =>
      t(group === 'steel' && aluminium ? PARTS.mixed : GROUP[group]),
    part: (part: SteelPartName) => t(PART[part], { form: 'other' }),
    inFrames: t(PARTS.inFrames),
    /** "bars of 6 m", under the count: `bar` already says its unit. */
    barsOf: (count: number, bar: string) => t(PARTS.barsOf, { count, bar }),
    leftOver: t(PARTS.leftOver),
    /** "842 kg to buy, ₹92 a kg, steel only": each figure already in the reader's format. */
    price: (kg: string, rate: string): TranslatedText => t(PARTS.price, { kg, rate }),
    /** The price is of the steel alone: what stands beside it and is not in it. */
    notPriced: (kg: string) => t(PARTS.notPriced, { kg }),
    addPrice: t(PARTS.addPrice),
    addPriceWhere: t(PARTS.addPriceWhere),
    offline: t(PARTS.offline),
    failed: t(PARTS.failed),
    notTyped: t(PARTS.notTyped),
    /** "Rows 3 and 5: from your engineer": rows an engineer draws the frame for, no kg and no price. */
    byEngineer: (rows: readonly number[]) => t(PARTS.byEngineer, { rows: saidRowsOf(t, rows) }),
    disclaimer: t(STRUCTURE_DISCLAIMER_SHORT),
    making: t(PARTS.making),
    walks: t(PARTS.walks),
    walk: (number: number) => t(PARTS.walk, { number }),
    walkPart: (part: WalkPartName) => t(WALK_PART[part]),
  };
}
