import type { TranslatedText } from '@raylinea/contracts';
import type { DrawingWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { drawingBasisWords } from './drawing-basis-words';
import { drawingBoxNames } from './drawing-box-names';
import { drawingCoverWords } from './drawing-cover-words';
import { drawingElectricWords } from './drawing-electric-words';
import type { DrawingFigures } from './drawing-figures';
import { NOT_SAID } from './drawing-head';
import { drawingLayoutWords } from './drawing-layout-words';
import { drawingSteelWords } from './drawing-steel-words';
import { drawingViewsWords } from './drawing-views-words';
import { objectKindName } from './studio-objects';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/** The words of a design's drawings, in the papers' own language: the frame, and what every sheet says alike. */
const FRAME = {
  project: /*i18n*/ { id: 'Project' },
  site: /*i18n*/ { id: 'Site' },
  scale: /*i18n*/ { id: 'Scale at A3' },
  drawn: /*i18n*/ { id: 'Drawn' },
  approved: /*i18n*/ { id: 'Approved: name, licence no., date' },
  drawing: /*i18n*/ { id: 'Drawing' },
  status: /*i18n*/ { id: 'Status' },
  number: /*i18n*/ { id: 'Number' },
  date: /*i18n*/ { id: 'Date' },
  version: /*i18n*/ { id: 'Version' },
  sheet: /*i18n*/ { id: 'Sheet' },
} as const;

/** What each drawing is called. */
const TITLE = {
  'G-01': /*i18n*/ { id: 'Cover and drawing list' },
  'G-02': /*i18n*/ { id: 'Site plan' },
  'G-03': /*i18n*/ { id: 'Array layout' },
  'G-04': /*i18n*/ { id: 'Sections' },
  'G-05': /*i18n*/ { id: '3D views' },
  'G-06': /*i18n*/ { id: 'Setting-out plan' },
  'E-01': /*i18n*/ { id: 'Client SLD' },
  'E-02': /*i18n*/ { id: 'Single line diagram (SLD)' },
  'E-03': /*i18n*/ { id: 'String drawing' },
  'E-04': /*i18n*/ { id: 'Equipment layout' },
  'E-05': /*i18n*/ { id: 'Earthing drawing' },
  'E-06': /*i18n*/ { id: 'Lightning arrestor (LA) drawing' },
  'E-07': /*i18n*/ { id: 'Cable schedule' },
  'E-08': /*i18n*/ { id: 'Warning labels' },
  'S-01': /*i18n*/ { id: 'MMS GA drawing' },
  'S-02': /*i18n*/ { id: 'Foundation layout' },
  'S-03': /*i18n*/ { id: 'Connection details' },
  'S-04': /*i18n*/ { id: 'Cutting list' },
  'S-05': /*i18n*/ { id: 'Fabrication drawing' },
  'S-06': /*i18n*/ { id: 'Loads' },
  'S-07': /*i18n*/ { id: 'Assembly steps' },
} as const;

const SHEET = {
  warns: /*i18n*/ { id: 'Drawn from the 3D design. Do not measure on the paper.' },
  madeWith: /*i18n*/ { id: 'Made with Raylinea' },
  forApproval: /*i18n*/ { id: 'For approval' },
  of: /*i18n*/ { id: '{nth, number} of {count, number}' },
  north: /*i18n*/ { id: 'N' },
  legend: /*i18n*/ { id: 'Legend' },
  notes: /*i18n*/ { id: 'Notes' },
  unknown: /*i18n*/ { id: 'Not known' },
  andMore: /*i18n*/ { id: '{names} and {count, number} more' },
  noPower: /*i18n*/ { id: 'Power not known' },
  metres: /*i18n*/ { id: 'All lengths are in metres.' },
  feet: /*i18n*/ { id: 'All lengths are in feet and inches.' },
  offNorth: /*i18n*/ { id: 'The top of the sheet is {degrees} away from north.' },
  numbered: /*i18n*/ { id: '{thing} {number}' },
  asShown: /*i18n*/ { id: 'As shown' },
  inverter: /*i18n*/ { id: 'Inverter' },
  inverterNth: /*i18n*/ { id: 'Inverter {nth}' },
  battery: /*i18n*/ { id: 'Battery' },
} as const;

const SITE = {
  size: /*i18n*/ { id: '{wide} × {deep}' },
  building: /*i18n*/ { id: 'Building' },
  buildingNth: /*i18n*/ { id: 'Building {nth}' },
  over: /*i18n*/ { id: '+{height}' },
  overSlope: /*i18n*/ { id: '+{low} to +{height}' },
  overGuess: /*i18n*/ { id: '{heights}, not measured' },
  solar: /*i18n*/ { id: 'Solar panels' },
  equipment: /*i18n*/ { id: 'Equipment' },
  height: /*i18n*/ { id: 'Height over the ground' },
  meter: /*i18n*/ { id: 'Meter, solar joins here' },
  solarMeter: /*i18n*/ { id: 'Generation meter' },
  lock: /*i18n*/ { id: 'AC isolator (lockable)' },
  backup: /*i18n*/ { id: 'Changeover switch' },
  controller: /*i18n*/ { id: 'Zero-export device' },
  noPlot: /*i18n*/ { id: 'The plot line is not in this design. Check it on site.' },
  notMeasured: /*i18n*/ {
    id: 'A height that says “not measured” is a start value. Measure it on site.',
  },
  keepFree: /*i18n*/ { id: 'Keep the stairs free.' },
  apart: /*i18n*/ { id: '{thing}, {length} off' },
  further: /*i18n*/ { id: 'Not drawn, too far from the house: {things}.' },
  furtherMany: /*i18n*/ {
    id: '{count, plural, one {# thing is} other {# things are}} not drawn, too far from the house. The nearest: {thing}.',
  },
  unnamed: /*i18n*/ { id: 'On the plan with no room for the name: {things}.' },
  unnamedMany: /*i18n*/ {
    id: 'On the plan with no room for the name: {things} and {count, number} more.',
  },
  noWiring: /*i18n*/ {
    id: 'The wiring is not made. The meter and the boards have no place yet.',
  },
} as const;

/** A note of the site plan names so many things at the most. */
const NAMED_MAX = 4;

/** The equipment on a site plan, by the numbers of those that stand together; `null`: the only one. */
function placeWords(t: T, say: DrawingFigures): DrawingWords['place'] {
  const { dcdb, acdb, main } = drawingBoxNames(t, say.names);
  const { length, lengthUnit } = say;
  return {
    site: t(FRAME.site),
    size: (wide, deep) => t(SITE.size, { wide, deep }),
    building: (nth) => (nth === null ? t(SITE.building) : t(SITE.buildingNth, { nth: `${nth}` })),
    level: (metres) => (metres === 0 ? `±${length(0)}` : `+${length(metres)}`),
    over: ({ lowM, topM }, known) => {
      const height = lengthUnit(topM);
      const heights =
        topM === lowM ? t(SITE.over, { height }) : t(SITE.overSlope, { low: length(lowM), height });
      return known ? heights : t(SITE.overGuess, { heights });
    },
    ...{ solar: t(SITE.solar), equipment: t(SITE.equipment), height: t(SITE.height) },
    inverters: (nth) => inverterWord(t, nth),
    ...{ dcdb, acdb, main, meter: t(SITE.meter) },
    company: (kind) =>
      ({
        solar_meter: t(SITE.solarMeter),
        lock_switch: t(SITE.lock),
        backup: t(SITE.backup),
        controller: t(SITE.controller),
      })[kind],
    ...{ noPlot: t(SITE.noPlot), notMeasured: t(SITE.notMeasured) },
    ...{ keepFree: t(SITE.keepFree), noWiring: t(SITE.noWiring) },
    further: (things) => {
      const said = things.map(({ says, apartM }) =>
        t(SITE.apart, { thing: says, length: lengthUnit(apartM) }),
      );
      return said.length > NAMED_MAX
        ? t(SITE.furtherMany, { count: said.length, thing: said[0] ?? '' })
        : t(SITE.further, { things: said.join('; ') });
    },
    unnamed: (names) => {
      const count = names.length - NAMED_MAX;
      return count > 1
        ? t(SITE.unnamedMany, { things: names.slice(0, NAMED_MAX).join(', '), count })
        : t(SITE.unnamed, { things: names.join(', ') });
    },
  };
}

const inverterWord = (t: T, nth: string | null): TranslatedText =>
  nth === null ? t(SHEET.inverter) : t(SHEET.inverterNth, { nth });

export function drawingWords(t: T, say: DrawingFigures): DrawingWords {
  const { length, lengthUnit, oneM, area, kw, kwp, number, degrees } = say;
  const place = placeWords(t, say);
  return {
    names: {
      ...{ project: t(FRAME.project), site: t(FRAME.site), scale: t(FRAME.scale) },
      ...{ drawn: t(FRAME.drawn), approved: t(FRAME.approved), drawing: t(FRAME.drawing) },
      ...{ status: t(FRAME.status), number: t(FRAME.number), date: t(FRAME.date) },
      ...{ version: t(FRAME.version), sheet: t(FRAME.sheet) },
    },
    title: (code) => t(TITLE[code]),
    ...{ warns: t(SHEET.warns), madeWith: t(SHEET.madeWith), north: t(SHEET.north) },
    ...{ legend: t(SHEET.legend), notes: t(SHEET.notes), unknown: t(SHEET.unknown) },
    andMore: (names, count) => t(SHEET.andMore, { names, count }),
    noPower: t(SHEET.noPower),
    ...{ none: NOT_SAID, status: t(SHEET.forApproval) },
    sheetOf: (nth, count) => t(SHEET.of, { nth, count }),
    ratio: (scale) => `1:${scale}`,
    asShown: t(SHEET.asShown),
    ...{ length, lengthUnit, oneM, area, kw, kwp, count: number },
    roof: (name) => roofNameWord(t, name),
    thing: (kind, nth) => {
      const thing = objectKindName(t, kind);
      return nth === null ? thing : t(SHEET.numbered, { thing, number: `${nth}` });
    },
    inverter: (nth) => inverterWord(t, nth === null ? null : `${nth}`),
    battery: t(SHEET.battery),
    unit: t(say.units === 'imperial' ? SHEET.feet : SHEET.metres),
    offNorth: (off) => t(SHEET.offNorth, { degrees: degrees(off) }),
    degrees,
    layout: drawingLayoutWords(t, say),
    ...{ place, electric: drawingElectricWords(t, say, place.company) },
    ...{ cover: drawingCoverWords(t, say), basis: drawingBasisWords(t, say) },
    views: drawingViewsWords(t),
    steel: drawingSteelWords(t, say),
  };
}
