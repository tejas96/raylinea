import type { TranslatedText } from '@raylinea/contracts';
import type {
  CompassWay,
  HeightFrom,
  LengthsMeasured,
  ParapetApart,
  ParapetBuild,
  RoofCrossing,
  RoofKind,
  RoofName,
  RoofNumber,
  RoofShape,
  SidesOwn,
  SideWallWhy,
  SlopeWay,
  WayAt,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofKindWord, roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/**
 * A roof's sheet and a side's sheet: one row per value,
 * the way a roof slopes in words, its floors, the shapes, the parapet's details, and the resets.
 * Each value sits inside its message, as Hindi and Marathi put their words after a figure.
 */
const SHEET = {
  kind: /*i18n*/ { id: 'What it is' },
  madeOf: /*i18n*/ { id: 'Made of' },
  shape: /*i18n*/ { id: 'Shape' },
  heightGround: /*i18n*/ { id: 'Height from ground' },
  heightAbove: /*i18n*/ { id: 'Height above {roof}' },
  heightLowEdge: /*i18n*/ { id: 'Height of low edge' },
  slope: /*i18n*/ { id: 'Slope' },
  lowerSlope: /*i18n*/ { id: 'Lower slope' },
  parapet: /*i18n*/ { id: 'Parapet' },
  parapetAllRound: /*i18n*/ { id: 'Parapet all round' },
  parapetRound: /*i18n*/ { id: 'All round' },
  parapetSides: /*i18n*/ { id: '{walled} of {sides} sides' },
  apartOneOff: /*i18n*/ { id: 'The side facing {way} has none. Tap a side in 3D to change it.' },
  apartOneOn: /*i18n*/ { id: 'Only the side facing {way} has one. Tap a side in 3D to change it.' },
  apartMany: /*i18n*/ { id: 'Some sides are set on their own. Tap a side in 3D to change it.' },
  parapetNone: /*i18n*/ { id: 'None' },
  setback: /*i18n*/ { id: 'Edge gap' },
  coveredBy: /*i18n*/ { id: 'Nothing of it shows: {roof} covers it. Make it higher.' },
  gapLeavesNone: /*i18n*/ { id: 'No panel fits inside this gap.' },
  thickness: /*i18n*/ { id: 'Thickness' },
  built: /*i18n*/ { id: 'Built as' },
  measuredTitle: /*i18n*/ { id: 'The lengths are measured' },
  measuredOutside: /*i18n*/ { id: 'Outside the parapet' },
  measuredInside: /*i18n*/ { id: 'Inside the parapet' },
  checkOnSite: /*i18n*/ { id: 'Check it on site.' },
  numberRight: /*i18n*/ { id: '{value} is right' },
  floorG: /*i18n*/ { id: 'G' },
  floorUp: /*i18n*/ { id: 'G+{floor}' },
  heightOnFloor: /*i18n*/ { id: '{height} · {floor}' },
  slopesDown: /*i18n*/ { id: 'Slopes down to the {way}' },
  /** A way with its exact bearing: "south-west (225°)". */
  wayAt: /*i18n*/ { id: '{way} ({degrees}°)' },
  facesTwo: /*i18n*/ { id: 'Faces {first} and {second}' },
  facesThree: /*i18n*/ { id: 'Faces {first}, {second} and {third}' },
  facesFour: /*i18n*/ { id: 'Faces {first}, {second}, {third} and {fourth}' },
  facesMany: /*i18n*/ { id: 'Faces {count} ways' },
  ridgeAbove: /*i18n*/ { id: '{way} · the ridge is {height} above the low edge' },
  highEdgeAbove: /*i18n*/ { id: '{way} · the high edge is {height} above the low edge' },
  valleyBelow: /*i18n*/ { id: '{way} · the high edge is {height} above the valley' },
  topAbove: /*i18n*/ { id: '{way} · the top is {height} above the low edge' },
  sideOwn: /*i18n*/ {
    id: 'The side facing {way} has its own: {value}. Tap a side in 3D to change it.',
  },
  sidesOwn: /*i18n*/ {
    id: '{count, plural, other {# sides have their own. Tap a side in 3D to change it.}}',
  },
  eaveOwn: /*i18n*/ {
    id: 'The eave facing {way} is {value} higher. Tap a side in 3D to change it.',
  },
  eavesOwn: /*i18n*/ {
    id: '{count, plural, other {The eave is higher on # sides. Tap a side in 3D to change it.}}',
  },
  builtAs: /*i18n*/ { id: 'Built as {value}: this roof has no room for more.' },
  upperSteeper: /*i18n*/ { id: 'The upper slope is steeper than the lower one.' },
  lowAgainst: /*i18n*/ { id: 'Low side against {roof}’s wall · rain runs into it' },
  reset: /*i18n*/ { id: 'Back to {value}' },
  resetSide: /*i18n*/ { id: 'Back to {value}, as the other sides' },
  resetFace: /*i18n*/ { id: 'Back to {value}, as the roof' },
  typeIt: /*i18n*/ { id: 'Type {name}' },
  slideIt: /*i18n*/ { id: 'Slide {name}' },
  moreShapes: /*i18n*/ { id: 'More shapes' },
  fewerShapes: /*i18n*/ { id: 'Fewer shapes' },
  back: /*i18n*/ { id: 'Back' },
  thisSide: /*i18n*/ { id: 'This side' },
  sideOf: /*i18n*/ { id: '{roof} · faces {way}' },
  sideOn: /*i18n*/ { id: 'Has a parapet' },
  sideOff: /*i18n*/ { id: 'No parapet' },
  parapetHeight: /*i18n*/ { id: 'Parapet height' },
  followRoof: /*i18n*/ { id: 'Back to the roof’s parapet' },
  sharedNoWall: /*i18n*/ { id: 'Shared with {roof} · no parapet' },
  underWall: /*i18n*/ { id: 'No parapet where {roof}’s wall stands' },
  lowSide: /*i18n*/ { id: 'Low side' },
  lowHere: /*i18n*/ { id: 'This is the low side' },
  makeLow: /*i18n*/ { id: 'Make this the low side' },
  glassSide: /*i18n*/ { id: 'Glass' },
  glassHere: /*i18n*/ { id: 'The glass faces this way' },
  makeGlass: /*i18n*/ { id: 'Make the glass face this way' },
  endTitle: /*i18n*/ { id: 'This end' },
  gableEnd: /*i18n*/ { id: 'Gable end' },
  hipEnd: /*i18n*/ { id: 'Hip' },
  crossWall: /*i18n*/ { id: 'Above {roof} · to check' },
  crossRidge: /*i18n*/ { id: 'Ridge through {roof} · to check' },
  crossSunk: /*i18n*/ { id: 'Below {roof}’s parapet · to check' },
  crossEdge: /*i18n*/ { id: 'Past {roof}’s edge · to check' },
  pickRoof: /*i18n*/ { id: 'Pick {roof}' },
} as const;

const NUMBER: Record<RoofNumber, (typeof SHEET)[keyof typeof SHEET] | { readonly id: string }> = {
  slope: SHEET.slope,
  upper_slope: /*i18n*/ { id: 'Upper slope' },
  break_in: /*i18n*/ { id: 'Where the slope breaks' },
  teeth: /*i18n*/ { id: 'Teeth' },
  raised_height: /*i18n*/ { id: 'Raised middle’s height' },
  raised_width: /*i18n*/ { id: 'Raised middle’s width' },
  valley: /*i18n*/ { id: 'Where the valley sits' },
  overhang: /*i18n*/ { id: 'Overhang' },
  eave: /*i18n*/ { id: 'Eave raised by' },
  parapet_height: SHEET.parapetHeight,
  setback: SHEET.setback,
  thickness: SHEET.thickness,
};

const CROSS: Record<RoofCrossing['kind'], { readonly id: string }> = {
  wall_above: SHEET.crossWall,
  ridge_through: SHEET.crossRidge,
  sunk: SHEET.crossSunk,
  past_edge: SHEET.crossEdge,
};

const SHAPE: Record<RoofShape, { readonly id: string }> = {
  flat: /*i18n*/ { id: 'Flat' },
  shed: /*i18n*/ { id: 'Shed' },
  gable: /*i18n*/ { id: 'Gable' },
  hip: /*i18n*/ { id: 'Hip' },
  any: /*i18n*/ { id: 'Any shape' },
  sawtooth: /*i18n*/ { id: 'Sawtooth' },
  monitor: /*i18n*/ { id: 'Monitor' },
  curved: /*i18n*/ { id: 'Curved' },
  butterfly: /*i18n*/ { id: 'Butterfly' },
  mansard: /*i18n*/ { id: 'Mansard' },
  gambrel: /*i18n*/ { id: 'Gambrel' },
  dome: /*i18n*/ { id: 'Dome' },
};

const WAY: Record<CompassWay, { readonly id: string }> = {
  north: /*i18n*/ { id: 'north' },
  north_east: /*i18n*/ { id: 'north-east' },
  east: /*i18n*/ { id: 'east' },
  south_east: /*i18n*/ { id: 'south-east' },
  south: /*i18n*/ { id: 'south' },
  south_west: /*i18n*/ { id: 'south-west' },
  west: /*i18n*/ { id: 'west' },
  north_west: /*i18n*/ { id: 'north-west' },
};

const BUILD: Record<ParapetBuild, { readonly id: string }> = {
  wall: /*i18n*/ { id: 'Wall' },
  railing: /*i18n*/ { id: 'Railing' },
};

/** What a shape's highest line is, where it is no ridge. */
const TOP: Partial<Record<RoofShape, { readonly id: string }>> = {
  shed: SHEET.highEdgeAbove,
  butterfly: SHEET.valleyBelow,
  sawtooth: SHEET.topAbove,
  curved: SHEET.topAbove,
  dome: SHEET.topAbove,
};

/** A roof's shape by its name. */
export const shapeWord = (t: T, shape: RoofShape): TranslatedText => t(SHAPE[shape]);

/** A compass way in words: "north-east". */
export const compassWord = (t: T, way: CompassWay): TranslatedText => t(WAY[way]);

function waysWord(t: T, way: SlopeWay): TranslatedText {
  const at = (each: WayAt) => t(SHEET.wayAt, { way: t(WAY[each.way]), degrees: each.bearing });
  if (way.kind === 'down') return t(SHEET.slopesDown, { way: at(way) });
  const [first, second, third, fourth] = way.ways.map(at);
  switch (way.ways.length) {
    case 2:
      return t(SHEET.facesTwo, { first, second });
    case 3:
      return t(SHEET.facesThree, { first, second, third });
    case 4:
      return t(SHEET.facesFour, { first, second, third, fourth });
    default:
      return t(SHEET.facesMany, { count: way.ways.length });
  }
}

/** The sheets' words, part of the studio canvas's (`studioCanvasWords`). */
export function studioSheetWords(t: T) {
  return {
    rowKind: t(SHEET.kind),
    /** What a roof is: "Stair room", "Open shed". */
    kindWord: (kind: RoofKind) => roofKindWord(t, kind),
    rowMadeOfTitle: t(SHEET.madeOf),
    rowShape: t(SHEET.shape),
    /** The height row's name: from the ground, above the roof it stands on, or of its low edge. */
    rowHeight: (from: HeightFrom) =>
      from.kind === 'above'
        ? t(SHEET.heightAbove, { roof: roofNameWord(t, from.roof) })
        : t(from.kind === 'low_edge' ? SHEET.heightLowEdge : SHEET.heightGround),
    /** A number's row name; a mansard's or a gambrel's slope is its lower one. */
    rowNumber: (key: RoofNumber, lower = false) =>
      lower && key === 'slope' ? t(SHEET.lowerSlope) : t(NUMBER[key]),
    /** A flat part no higher than the slope it stands in. */
    coveredBy: (roof: RoofName) => t(SHEET.coveredBy, { roof: roofNameWord(t, roof) }),
    gapLeavesNone: t(SHEET.gapLeavesNone),
    rowParapet: t(SHEET.parapet),
    parapetAllRound: t(SHEET.parapetAllRound),
    /** The parapet row's value: All round, None, or "3 of 4 sides" once a side is set apart. */
    parapetValue: (allRound: boolean, apart: ParapetApart | null) =>
      apart !== null
        ? t(SHEET.parapetSides, { walled: apart.walled, sides: apart.of })
        : t(allRound ? SHEET.parapetRound : SHEET.parapetNone),
    /** The line under the switch once a side is set apart: which one, where only one is. */
    parapetApart: (allRound: boolean, apart: ParapetApart) =>
      apart.only === null
        ? t(SHEET.apartMany)
        : t(allRound ? SHEET.apartOneOff : SHEET.apartOneOn, { way: t(WAY[apart.only]) }),
    builtTitle: t(SHEET.built),
    built: (build: ParapetBuild) => t(BUILD[build]),
    measuredTitle: t(SHEET.measuredTitle),
    measured: (to: LengthsMeasured) =>
      t(to === 'outside' ? SHEET.measuredOutside : SHEET.measuredInside),
    checkOnSite: t(SHEET.checkOnSite),
    /** The studio's guess for a number, said to be right as it stands: "1.00 m is right". */
    numberRight: (value: string) => t(SHEET.numberRight, { value }),
    /** A floor under the height slider: G, G+1, … */
    floor: (floor: number) => (floor === 0 ? t(SHEET.floorG) : t(SHEET.floorUp, { floor })),
    /** A height on a floor: "3.0 m · G"; the height already formatted. */
    heightOnFloor: (height: string, floor: string) => t(SHEET.heightOnFloor, { height, floor }),
    /**
     * Which way a roof slopes, and how high its top stands, called what its shape has: a ridge, a high
     * edge, a valley; the height already formatted.
     */
    slopeWay: (way: SlopeWay, ridge: string | null, shape: RoofShape) =>
      ridge === null
        ? waysWord(t, way)
        : t(TOP[shape] ?? SHEET.ridgeAbove, { way: waysWord(t, way), height: ridge }),
    /** Under a number's row: the sides that hold another, by the way it looks where it is one. */
    sidesOwn: (key: RoofNumber, own: SidesOwn, value: string | null) => {
      const eave = key === 'eave';
      return own.only === null || value === null
        ? t(eave ? SHEET.eavesOwn : SHEET.sidesOwn, { count: own.count })
        : t(eave ? SHEET.eaveOwn : SHEET.sideOwn, { way: t(WAY[own.only.way]), value });
    },
    builtAs: (value: string) => t(SHEET.builtAs, { value }),
    upperSteeper: t(SHEET.upperSteeper),
    lowAgainst: (roof: RoofName) => t(SHEET.lowAgainst, { roof: roofNameWord(t, roof) }),
    /** A reset: back to the studio's value, or on a side to the roof's; the value formatted. */
    reset: (value: string, onSide = false) => t(onSide ? SHEET.resetSide : SHEET.reset, { value }),
    /** A face drawn by hand's own slope: its reset brings the roof's back. */
    resetFace: (value: string) => t(SHEET.resetFace, { value }),
    /** The small switch beside a number, spoken: to the box, or back to the slider. */
    typeIt: (name: TranslatedText) => t(SHEET.typeIt, { name }),
    slideIt: (name: TranslatedText) => t(SHEET.slideIt, { name }),
    shape: (shape: RoofShape) => shapeWord(t, shape),
    moreShapes: t(SHEET.moreShapes),
    fewerShapes: t(SHEET.fewerShapes),
    sheetBack: t(SHEET.back),
    thisSide: t(SHEET.thisSide),
    /** A side's sheet's line: "Roof 1 · faces south-west". */
    sideOf: (roof: RoofName, way: CompassWay) =>
      t(SHEET.sideOf, { roof: roofNameWord(t, roof), way: t(WAY[way]) }),
    sideWall: (on: boolean) => t(on ? SHEET.sideOn : SHEET.sideOff),
    /** Why a side has no parapet where another roof takes it; `null` where nothing needs saying. */
    sideWallWhy: (why: SideWallWhy): TranslatedText | null => {
      if (why.kind === 'shared') return t(SHEET.sharedNoWall, { roof: roofNameWord(t, why.with) });
      if (why.kind === 'under') return t(SHEET.underWall, { roof: roofNameWord(t, why.with) });
      return null;
    },
    followRoof: t(SHEET.followRoof),
    lowSide: t(SHEET.lowSide),
    lowHere: t(SHEET.lowHere),
    makeLow: t(SHEET.makeLow),
    glassSide: t(SHEET.glassSide),
    glassHere: t(SHEET.glassHere),
    makeGlass: t(SHEET.makeGlass),
    endTitle: t(SHEET.endTitle),
    end: (end: 'gable' | 'hip') => t(end === 'gable' ? SHEET.gableEnd : SHEET.hipEnd),
    /** A roof's keyboard stop in the top view, spoken: Enter picks it. */
    pickRoof: (roof: RoofName) => t(SHEET.pickRoof, { roof: roofNameWord(t, roof) }),
    /** What a changed roof crosses, on the roof it crosses: allowed, and to check. */
    crossing: (crossing: RoofCrossing) =>
      t(CROSS[crossing.kind], { roof: roofNameWord(t, crossing.name) }),
  };
}
