import type { TranslatedText } from '@raylinea/contracts';
import {
  type CABLE_ANCHORS,
  compassOf,
  type FLOOR_COATS,
  type FLOOR_PURLINS,
  type MakerPartPer,
  type PergolaRain,
  type TAKES_WEIGHTS,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { compassFacing } from './studio-panels-row';
import { studioSteelKitsWords } from './studio-steel-kits';

type T = Translator['t'];

/**
 * The sheets the Structure step's card opens: each question's own numbers and choices,
 * the floor, *Add a maker*, the legs that met a thing, a pergola's posts and rain, and the rail-less
 * points with no rib. mm, kg, m², ° and MNRE are never translated.
 */

const PURLIN: Readonly<Record<(typeof FLOOR_PURLINS)[number], { id: string }>> = {
  cold: /*i18n*/ { id: 'Z or C' },
  angle: /*i18n*/ { id: 'Angle' },
  channel: /*i18n*/ { id: 'Channel' },
  wood: /*i18n*/ { id: 'Wood' },
};

const PULL: Readonly<Record<(typeof CABLE_ANCHORS)[number], { id: string }>> = {
  edge_beam: /*i18n*/ { id: 'Edge beam' },
  parapet_rcc: /*i18n*/ { id: 'RCC parapet' },
  purlins: /*i18n*/ { id: 'Purlins' },
  brick: /*i18n*/ { id: 'Brick parapet' },
  unknown: /*i18n*/ { id: 'Not known' },
};

const WEIGHTS: Readonly<Record<(typeof TAKES_WEIGHTS)[number], { id: string }>> = {
  yes: /*i18n*/ { id: 'Yes' },
  no: /*i18n*/ { id: 'No' },
  unknown: /*i18n*/ { id: 'Not known' },
};

const COAT: Readonly<Record<(typeof FLOOR_COATS)[number], { id: string }>> = {
  paint: /*i18n*/ { id: 'Paint' },
  waterproof: /*i18n*/ { id: 'Waterproof coat' },
  bare: /*i18n*/ { id: 'Bare concrete' },
};

const RAIN: Readonly<Record<PergolaRain, { id: string }>> = {
  gaps: /*i18n*/ { id: 'Gaps' },
  gutter: /*i18n*/ { id: 'Gutter' },
  sheet: /*i18n*/ { id: 'Sheet' },
};

const PER: Readonly<Record<string, { id: string }>> = {
  panel: /*i18n*/ { id: 'a panel' },
  row: /*i18n*/ { id: 'a row' },
  row_m: /*i18n*/ { id: 'a metre of row' },
  top_m: /*i18n*/ { id: 'a metre of top edge' },
  side_m: /*i18n*/ { id: 'a metre of side edge' },
  bottom_m: /*i18n*/ { id: 'a metre of bottom edge' },
  edge_m: /*i18n*/ { id: 'a metre of roof edge' },
  anchor: /*i18n*/ { id: 'an anchor' },
  roof: /*i18n*/ { id: 'a roof' },
};

const ASK = {
  purlinsTitle: /*i18n*/ { id: 'Purlins {value} apart?' },
  purlinWhat: /*i18n*/ { id: 'A purlin is the bar below the screws.' },
  purlinsApart: /*i18n*/ { id: 'Purlins apart' },
  purlinKind: /*i18n*/ { id: 'What are they? The screw follows from it.' },
  purlinMm: /*i18n*/ { id: 'Thickness' },
  rafters: /*i18n*/ { id: 'Rafters apart' },
  ribs: /*i18n*/ { id: 'Ribs apart' },
  seams: /*i18n*/ { id: 'Seams apart' },
  ribWide: /*i18n*/ { id: 'Rib width at the top' },
  ribMost: /*i18n*/ { id: 'Bracket’s most' },
  sheetMm: /*i18n*/ { id: 'Sheet thickness' },
  laps: /*i18n*/ {
    id: 'Laps not marked: the installer’s paper says to move a bracket off a lap rib.',
  },
  beams: /*i18n*/ { id: 'Beams apart' },
  stone: /*i18n*/ {
    id: 'Never drill a stone slab: stone bends little before it breaks (IS 2792).',
  },
  beamsLook: /*i18n*/ { id: 'Look from the room below.' },
  beamsUnknown: /*i18n*/ { id: 'I do not know' },
  slab: /*i18n*/ { id: 'Slab thickness' },
  slabHas: /*i18n*/ { id: 'Cables or hollows in it' },
  tile: /*i18n*/ { id: 'Tile and screed' },
  coba: /*i18n*/ { id: 'Coba' },
  soil: /*i18n*/ { id: 'Soil depth' },
  clampFrom: /*i18n*/ { id: 'From' },
  clampTo: /*i18n*/ { id: 'To' },
  clampWhere: /*i18n*/ { id: 'From the panel’s corner, as its manual gives it.' },
  clampCrossed: /*i18n*/ { id: 'To must be more than From.' },
  clampAlone: /*i18n*/ { id: 'Type both ends: From and To.' },
  clampPastMiddle: /*i18n*/ {
    id: 'Past the middle of the panel, {length} from its corner. Check the manual.',
  },
  frame: /*i18n*/ { id: 'Frame height' },
  frameClamp: /*i18n*/ { id: 'End clamp {clamp}, bolt {bolt}' },
  unusual: /*i18n*/ { id: 'Unusual here. Check it on site.' },
  frameWhere: /*i18n*/ {
    id: 'From the panel’s datasheet: its end clamps and their bolts follow it.',
  },
  lab: /*i18n*/ { id: 'Lab paper number' },
  labWhy: /*i18n*/ { id: 'The roof is then read as fibre cement with no asbestos.' },
  tilesHold: /*i18n*/ { id: 'Blocks stand on bare concrete, or an engineer says the tiles hold.' },
  solidBoard: /*i18n*/ { id: 'A hanger bolt is set only into a solid board or concrete.' },
  makerLetter: /*i18n*/ { id: 'Rails on the skin alone only with the panel maker’s paper.' },
  likeWhy: /*i18n*/ { id: 'The steel follows the roof it is most like.' },
  weightsWhy: /*i18n*/ { id: 'The app never judges what a roof can carry.' },
} as const;

const FLOOR = {
  title: /*i18n*/ { id: 'The floor' },
  of: /*i18n*/ { id: '{roof}, {material}' },
  fall: /*i18n*/ { id: 'Fall' },
  level: /*i18n*/ { id: 'level, until you set it' },
  fallIn: /*i18n*/ { id: '1 in {n}' },
  setLevel: /*i18n*/ { id: 'Make it level' },
  toward: /*i18n*/ { id: 'Falls toward' },
  towardDrains: /*i18n*/ { id: 'The drains' },
  towardArrow: /*i18n*/ { id: 'An arrow' },
  way: /*i18n*/ { id: 'Way it falls' },
  drains: /*i18n*/ {
    id: '{count, plural, =0 {No drain marked} one {# drain marked} other {# drains marked}}',
  },
  joints: /*i18n*/ {
    id: '{count, plural, =0 {No slab joint drawn} one {# slab joint drawn} other {# slab joints drawn}}',
  },
  ends: /*i18n*/ {
    id: '{count, plural, =0 {The house below ends at the walls} one {# line where the house below ends} other {# lines where the house below ends}}',
  },
  coat: /*i18n*/ { id: 'Paint or a waterproof coat' },
  ourScope: /*i18n*/ { id: 'In our scope' },
  byOthers: /*i18n*/ { id: 'by others' },
  coatScope: /*i18n*/ { id: 'Restoring the coat round the blocks' },
} as const;

export function studioSteelSheetsWords(t: T) {
  return {
    purlin: (kind: (typeof FLOOR_PURLINS)[number]) => t(PURLIN[kind]),
    pull: (anchor: (typeof CABLE_ANCHORS)[number]) => t(PULL[anchor]),
    weights: (answer: (typeof TAKES_WEIGHTS)[number]) => t(WEIGHTS[answer]),
    coat: (coat: (typeof FLOOR_COATS)[number]) => t(COAT[coat]),
    rain: (rain: PergolaRain) => t(RAIN[rain]),
    /** What a maker's part is counted by; a way a later studio adds reads as its own name. */
    per: (per: MakerPartPer) => {
      const word = PER[per];
      return word === undefined ? (per as TranslatedText) : t(word);
    },
    purlinsTitle: (value: string) => t(ASK.purlinsTitle, { value }),
    purlinWhat: t(ASK.purlinWhat),
    purlinsApart: t(ASK.purlinsApart),
    purlinKind: t(ASK.purlinKind),
    purlinMm: t(ASK.purlinMm),
    rafters: t(ASK.rafters),
    ribs: t(ASK.ribs),
    seams: t(ASK.seams),
    ribWide: t(ASK.ribWide),
    ribMost: t(ASK.ribMost),
    sheetMm: t(ASK.sheetMm),
    laps: t(ASK.laps),
    beams: t(ASK.beams),
    stone: t(ASK.stone),
    beamsLook: t(ASK.beamsLook),
    beamsUnknown: t(ASK.beamsUnknown),
    slab: t(ASK.slab),
    slabHas: t(ASK.slabHas),
    tile: t(ASK.tile),
    coba: t(ASK.coba),
    soil: t(ASK.soil),
    clampFrom: t(ASK.clampFrom),
    clampTo: t(ASK.clampTo),
    clampWhere: t(ASK.clampWhere),
    clampCrossed: t(ASK.clampCrossed),
    clampAlone: t(ASK.clampAlone),
    clampPastMiddle: (length: string) => t(ASK.clampPastMiddle, { length }),
    frame: t(ASK.frame),
    frameWhere: t(ASK.frameWhere),
    /** What a frame height makes of the steel: "End clamp 40 mm, bolt 70 mm". */
    frameClamp: (clamp: string, bolt: string) => t(ASK.frameClamp, { clamp, bolt }),
    unusual: t(ASK.unusual),
    lab: t(ASK.lab),
    labWhy: t(ASK.labWhy),
    tilesHold: t(ASK.tilesHold),
    solidBoard: t(ASK.solidBoard),
    makerLetter: t(ASK.makerLetter),
    likeWhy: t(ASK.likeWhy),
    weightsWhy: t(ASK.weightsWhy),
    floor: {
      title: t(FLOOR.title),
      /** "Roof 1, RCC": both already in the reader's words. */
      of: (roof: TranslatedText, material: TranslatedText) => t(FLOOR.of, { roof, material }),
      fall: t(FLOOR.fall),
      level: t(FLOOR.level),
      fallIn: (n: number) => t(FLOOR.fallIn, { n }),
      setLevel: t(FLOOR.setLevel),
      toward: t(FLOOR.toward),
      towardDrains: t(FLOOR.towardDrains),
      towardArrow: t(FLOOR.towardArrow),
      way: t(FLOOR.way),
      /** "90° E": the way the floor falls, to the whole degree, with its compass way. */
      wayFacing: (deg: number) => compassFacing(t, String(Math.round(deg)), compassOf(deg)),
      drains: (count: number) => t(FLOOR.drains, { count }),
      joints: (count: number) => t(FLOOR.joints, { count }),
      ends: (count: number) => t(FLOOR.ends, { count }),
      coat: t(FLOOR.coat),
      ourScope: t(FLOOR.ourScope),
      byOthers: t(FLOOR.byOthers),
      coatScope: t(FLOOR.coatScope),
    },
    ...studioSteelKitsWords(t),
  };
}
