import type { TranslatedText } from '@raylinea/contracts';
import {
  type CompassWay,
  FIGURE_SLOT,
  type KnownHold,
  type PanelLie,
  type PanelLineSaid,
  type RoofMaterial,
  type RoofName,
  type RoofTakesNone,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { nameInLine } from './in-line';
import {
  type LineFigures,
  panelLineWord,
  panelsShutWord,
  roofHeightOffWord,
} from './studio-panels-lines';
import { roofNameWord } from './studio-roof-kinds';
import { roofMaterialWord } from './studio-roof-list';

type T = Translator['t'];

/**
 * The card that offers a layout: its pictures, its numbers, what it says of them and its
 * yes. kW, kWp and kWh are never translated.
 */
const CARD = {
  title: /*i18n*/ { id: 'Place panels like this?' },
  placing: /*i18n*/ { id: 'Placing panels…' },
  how: /*i18n*/ { id: 'How the rows lie' },
  mostEnergy: /*i18n*/ { id: 'Most energy' },
  countOf: /*i18n*/ {
    id: '{count, plural, one {{shown} panel, room for {fits}} other {{shown} panels, room for {fits}}}',
  },
  kwhYear: /*i18n*/ { id: '{kwh}\u00a0kWh a year' },
  kwh: /*i18n*/ { id: '{kwh}\u00a0kWh' },
  holdsHow: /*i18n*/ { id: 'How the roof holds them' },
  wayHow: /*i18n*/ { id: 'Which way the panels lie' },
  best: /*i18n*/ { id: 'Best fit' },
  upright: /*i18n*/ { id: 'Upright' },
  sideways: /*i18n*/ { id: 'Sideways' },
  howMany: /*i18n*/ { id: 'How many' },
  typeSize: /*i18n*/ { id: 'Type the size' },
  slideSize: /*i18n*/ { id: 'Use the slider' },
  panelsBox: /*i18n*/ { id: 'Number of panels' },
  kwpBox: /*i18n*/ { id: 'Size in kWp' },
  panelsUnit: /*i18n*/ { id: 'panels' },
  bill: /*i18n*/ { id: 'Bill' },
  kw: /*i18n*/ { id: '{kw}\u00a0kW' },
  figures: /*i18n*/ { id: '{size}, about {kwh}\u00a0kWh a year' },
  energyComing: /*i18n*/ { id: '{size} · working out the energy…' },
  energyNone: /*i18n*/ { id: '{size} · energy is not known here' },
  coversBill: /*i18n*/ { id: 'Covers the units in a {bill} bill' },
  coversPart: /*i18n*/ { id: 'Covers {percent}\u00a0% of the units in a {bill} bill' },
  atTariff: /*i18n*/ { id: '{covers}, at about {tariff} a unit' },
  insideLoad: /*i18n*/ { id: 'Stays inside the {kw}\u00a0kW load' },
  overLoad: /*i18n*/ { id: 'Over the {kw}\u00a0kW load' },
  wholeRoof: /*i18n*/ { id: 'The whole roof' },
  place: /*i18n*/ { id: '{count, plural, one {Place # panel} other {Place # panels}}' },
  placeWait: /*i18n*/ { id: 'Place' },
  moreLines: /*i18n*/ {
    id: '{count, plural, one {# more thing to know} other {# more things to know}}',
  },
  lines: /*i18n*/ { id: '{count, plural, one {# thing to know} other {# things to know}}' },
  backToCard: /*i18n*/ { id: 'Back' },
  noneMaterial: /*i18n*/ { id: '{roof} is {material}. No panels go on it.' },
  noneShape: /*i18n*/ { id: '{roof} is a dome. No panel lies flat on it.' },
  changeRoof: /*i18n*/ { id: 'Change' },
  changeRoofType: /*i18n*/ { id: 'Change the roof type' },
  noRoof: /*i18n*/ { id: 'No roof here takes panels' },
  noFit: /*i18n*/ { id: 'No panel fits with these gaps' },
  noFitEdge: /*i18n*/ {
    id: 'The edge gap is {gap}, so only {left} is left. A panel needs {need}.',
  },
  noFitNone: /*i18n*/ { id: 'The edge gap is {gap}, so no room is left. A panel needs {need}.' },
  noFitThings: /*i18n*/ { id: 'What stands on the roof leaves no place for two panels.' },
  noFitShade: /*i18n*/ { id: 'This roof is in the shade' },
  noFitShadeWhy: /*i18n*/ { id: 'Every place on it gets less than {percent}\u00a0% of its sun.' },
  useShady: /*i18n*/ { id: 'Use shady places' },
  changeInRoof: /*i18n*/ { id: 'Change in Roof' },
  changeInObjects: /*i18n*/ { id: 'Change in Objects' },
  failed: /*i18n*/ { id: 'Could not place panels' },
  failedWhy: /*i18n*/ { id: 'Something went wrong while placing them.' },
  side: /*i18n*/ { id: '{roof} · {side}' },
  sideFits: /*i18n*/ { id: '{count, plural, one {# fits} other {# fit}}' },
  sideSun: /*i18n*/ { id: '{percent}\u00a0% sun' },
  sides: /*i18n*/ { id: 'Sides of the roof' },
  lieFlat: /*i18n*/ {
    id: '{count, plural, one {Panels lie flat on this roof, in only one way.} other {Panels lie flat on these roofs, in only one way.}}',
  },
} as const;

const LIES: Readonly<
  Record<PanelLie, { readonly long: { id: string }; readonly short: { id: string } }>
> = {
  house: {
    long: /*i18n*/ { id: 'Rows with the house' },
    short: /*i18n*/ { id: 'With the house' },
  },
  east_west: { long: /*i18n*/ { id: 'East and west' }, short: /*i18n*/ { id: 'East and west' } },
  sun: { long: /*i18n*/ { id: 'Rows to true south' }, short: /*i18n*/ { id: 'True south' } },
  block: {
    long: /*i18n*/ { id: 'Low rows, close together' },
    short: /*i18n*/ { id: 'Low and close' },
  },
};
/** Below the equator the sun stands in the north. */
const NORTH = { long: /*i18n*/ { id: 'Rows to true north' }, short: /*i18n*/ { id: 'True north' } };

const HOLDS: Readonly<Record<KnownHold, { id: string }>> = {
  blocks: /*i18n*/ { id: 'Blocks' },
  bolted: /*i18n*/ { id: 'Bolted' },
  walk_under: /*i18n*/ { id: 'Walk under' },
  weights: /*i18n*/ { id: 'Weights' },
  flat_on: /*i18n*/ { id: 'Flat on the roof' },
};

/** How a roof holds its panels. */
export const panelHoldWord = (t: T, hold: KnownHold): TranslatedText => t(HOLDS[hold]);

const SIDES: Readonly<Record<CompassWay, { id: string }>> = {
  north: /*i18n*/ { id: 'North side' },
  north_east: /*i18n*/ { id: 'North-east side' },
  east: /*i18n*/ { id: 'East side' },
  south_east: /*i18n*/ { id: 'South-east side' },
  south: /*i18n*/ { id: 'South side' },
  south_west: /*i18n*/ { id: 'South-west side' },
  west: /*i18n*/ { id: 'West side' },
  north_west: /*i18n*/ { id: 'North-west side' },
};
const TOP_SIDE = /*i18n*/ { id: 'The top' };

/** What a roof is made of, and how that holds the panels. */
const MADE = {
  sloped: /*i18n*/ { id: '{material}, {slope} slope. The panels lie flat on it.' },
  slopes: /*i18n*/ { id: '{material}. The panels lie flat on it.' },
  glass: /*i18n*/ { id: 'Factory roof. No panel covers the glass.' },
  weights: /*i18n*/ { id: '{material}. Low frames on weights make no holes in it.' },
  plants: /*i18n*/ { id: '{material}. The panels stand above the plants.' },
  raised: /*i18n*/ { id: '{material}. The panels stand on a tall frame.' },
} as const;

const WAY_UP = {
  title: /*i18n*/ { id: 'Where people come up' },
  why: /*i18n*/ { id: 'Nobody knows where people come up on {roof}.' },
  show: /*i18n*/ { id: 'Mark it' },
  tap: /*i18n*/ { id: 'Tap the roof where people come up.' },
  tapShort: /*i18n*/ { id: 'Tap where people come up' },
  looking: /*i18n*/ { id: 'Looking for the way to each panel…' },
  reached: /*i18n*/ { id: 'Every panel can be reached.' },
  move: /*i18n*/ { id: 'Tap again to move the place.' },
  done: /*i18n*/ { id: 'Done' },
} as const;

const PILL = {
  place: /*i18n*/ { id: 'Place' },
  roofEmpty: /*i18n*/ { id: '{roof} has no panels' },
  leaveEmpty: /*i18n*/ { id: 'Leave it empty' },
  about: /*i18n*/ { id: 'about {kwh}\u00a0kWh a year' },
  working: /*i18n*/ { id: 'Working out the energy…' },
  unknown: /*i18n*/ { id: 'Energy is not known here' },
} as const;

/** The card's words, beside the picker's (`studioPanelsWords`). */
export function studioPanelsCardWords(
  t: T,
  unmarked: (mark: string, date: string | null) => TranslatedText,
) {
  const material = (of: RoofMaterial, named: string | null): string =>
    named ?? roofMaterialWord(t, of);
  const roofNames = (roofs: readonly RoofName[]): TranslatedText =>
    assembled(roofs.map((roof) => roofNameWord(t, roof)).join(', '));
  return {
    cardTitle: t(CARD.title),
    placing: t(CARD.placing),
    howTheyLie: t(CARD.how),
    lie: (lie: PanelLie, north: boolean, short: boolean) => {
      const words = lie === 'sun' && north ? NORTH : LIES[lie];
      return t(short ? words.short : words.long);
    },
    mostEnergy: t(CARD.mostEnergy),
    /** "12 panels, room for 39", its count where the figure's slot falls. */
    countOf: (count: number, fits: string) => t(CARD.countOf, { count, shown: FIGURE_SLOT, fits }),
    energy: (kwh: string, short: boolean) => t(short ? CARD.kwh : CARD.kwhYear, { kwh }),
    holdsHow: t(CARD.holdsHow),
    hold: (hold: KnownHold) => panelHoldWord(t, hold),
    wayHow: t(CARD.wayHow),
    way: (way: 'best' | 'upright' | 'sideways') => t(CARD[way]),
    howMany: t(CARD.howMany),
    typeSize: t(CARD.typeSize),
    slideSize: t(CARD.slideSize),
    panelsBox: t(CARD.panelsBox),
    panelsUnit: t(CARD.panelsUnit),
    kwpBox: t(CARD.kwpBox),
    tick: (what: 'incentive' | 'bill' | 'load' | 'raise', kw: string) =>
      what === 'bill' ? t(CARD.bill) : t(CARD.kw, { kw }),
    /** "7 kWp, about 9,900 kWh a year", the size where the figure's slot falls. */
    figures: (kwh: string | null, coming: boolean) =>
      kwh !== null
        ? t(CARD.figures, { size: FIGURE_SLOT, kwh })
        : t(coming ? CARD.energyComing : CARD.energyNone, { size: FIGURE_SLOT }),
    coversBill: (percent: number, bill: string, tariff: string | null): TranslatedText => {
      const covers =
        percent >= 100 ? t(CARD.coversBill, { bill }) : t(CARD.coversPart, { percent, bill });
      return tariff === null ? covers : t(CARD.atTariff, { covers, tariff });
    },
    load: (kw: string, over: boolean) => t(over ? CARD.overLoad : CARD.insideLoad, { kw }),
    wholeRoof: t(CARD.wholeRoof),
    place: (count: number) => (count === 0 ? t(CARD.placeWait) : t(CARD.place, { count })),
    moreLines: (count: number) => t(CARD.moreLines, { count }),
    linesTitle: (count: number) => t(CARD.lines, { count }),
    backToCard: t(CARD.backToCard),
    takesNone: (
      roof: RoofName,
      why: RoofTakesNone,
      of: RoofMaterial,
      named: string | null,
    ): TranslatedText => {
      const name = roofNameWord(t, roof);
      return why === 'shape'
        ? t(CARD.noneShape, { roof: name })
        : t(CARD.noneMaterial, { roof: name, material: nameInLine(material(of, named)) });
    },
    changeRoof: t(CARD.changeRoof),
    changeRoofType: t(CARD.changeRoofType),
    noRoof: t(CARD.noRoof),
    noFit: t(CARD.noFit),
    noFitWhy: (why: 'edge' | 'things', gap: string, left: string | null, need: string) => {
      if (why === 'things') return t(CARD.noFitThings);
      return left === null
        ? t(CARD.noFitNone, { gap, need })
        : t(CARD.noFitEdge, { gap, left, need });
    },
    noFitShade: t(CARD.noFitShade),
    noFitShadeWhy: (percent: number) => t(CARD.noFitShadeWhy, { percent }),
    heightMayBeOff: roofHeightOffWord(t),
    useShady: t(CARD.useShady),
    changeInRoof: t(CARD.changeInRoof),
    changeInObjects: t(CARD.changeInObjects),
    placeFailed: t(CARD.failed),
    placeFailedWhy: t(CARD.failedWhy),
    sides: t(CARD.sides),
    side: (way: CompassWay | null, roof: RoofName | null): TranslatedText => {
      const side = t(way === null ? TOP_SIDE : SIDES[way]);
      return roof === null ? side : t(CARD.side, { roof: roofNameWord(t, roof), side });
    },
    roofNames,
    /** Why no picture is offered: on so many roofs the panels lie in one way alone. */
    lieFlat: (roofs: number): TranslatedText => t(CARD.lieFlat, { count: roofs }),
    sideFits: (count: number) => t(CARD.sideFits, { count }),
    sideSun: (percent: number) => t(CARD.sideSun, { percent }),
    made: (made: {
      readonly material: RoofMaterial;
      readonly named: string | null;
      readonly shape: string;
      readonly hold: KnownHold;
      readonly slope: string | null;
    }): TranslatedText => {
      const of = material(made.material, made.named);
      if (made.shape === 'sawtooth') return t(MADE.glass);
      if (made.hold === 'weights') return t(MADE.weights, { material: of });
      if (made.hold === 'walk_under') {
        return t(made.material === 'roof_garden' ? MADE.plants : MADE.raised, { material: of });
      }
      return made.slope === null
        ? t(MADE.slopes, { material: of })
        : t(MADE.sloped, { material: of, slope: made.slope });
    },
    line: (line: PanelLineSaid, figures: LineFigures, short: boolean) =>
      panelLineWord(t, unmarked, line, figures, short),
    wayUpTitle: t(WAY_UP.title),
    wayUpWhy: (roofs: readonly RoofName[]) => t(WAY_UP.why, { roof: roofNames(roofs) }),
    wayUpShow: t(WAY_UP.show),
    wayUpTap: (short: boolean) => t(short ? WAY_UP.tapShort : WAY_UP.tap),
    wayUpLooking: t(WAY_UP.looking),
    wayUpReached: t(WAY_UP.reached),
    wayUpShut: (count: number) => panelsShutWord(t, count),
    wayUpMove: t(WAY_UP.move),
    wayUpDone: t(WAY_UP.done),
    pillPlace: t(PILL.place),
    roofEmpty: (roof: RoofName) => t(PILL.roofEmpty, { roof: roofNameWord(t, roof) }),
    leaveEmpty: t(PILL.leaveEmpty),
    pillEnergy: (kwh: string) => t(PILL.about, { kwh }),
    pillWorking: t(PILL.working),
    pillUnknown: t(PILL.unknown),
  };
}
