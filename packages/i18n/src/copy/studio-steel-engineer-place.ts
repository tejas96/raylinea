import type { SteelTiedWhy } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The facts of the place in the engineer's list: the code's wind, the
 * edge strip, cyclones, the sea beside the zinc, a factory, the land round the house, the quake zone,
 * each where it comes from. A fact still asked reads as not read yet, never as not known.
 */

const PLACE = {
  codeFrom: /*i18n*/ { id: '{code}, {source}, read {day}' },
  cyclones: /*i18n*/ {
    id: '{count, plural, =0 {No cyclone passed within 100 km} one {# cyclone passed within 100 km} other {# cyclones passed within 100 km}}',
  },
  nearest: /*i18n*/ { id: 'Nearest: {name}, {km} away, {day}' },
  sea: /*i18n*/ { id: 'The sea is {km} away; zinc on the steel: {zinc}' },
  seaFar: /*i18n*/ { id: 'More than {km} from the sea; zinc on the steel: {zinc}' },
  factory: /*i18n*/ { id: 'A factory, chemical or power plant within 1 km: {said}' },
  yes: /*i18n*/ { id: 'yes' },
  no: /*i18n*/ { id: 'no' },
  notSaid: /*i18n*/ { id: 'not said' },
  factoryFrom: /*i18n*/ { id: 'What you said in Weather' },
  quake: /*i18n*/ { id: 'Earthquake zone {zone}' },
  quakeLoose: /*i18n*/ { id: 'Earthquake zone {zone}: loose weights can slide' },
  quakeShares: /*i18n*/ { id: 'Earthquake zones of this district: {zones}' },
  quakeSharesLoose: /*i18n*/ {
    id: 'Earthquake zones of this district: {zones}. Loose weights can slide in zone {high}',
  },
  quakeLooseFrom: /*i18n*/ { id: '{code}; for loose weights, SEAOC PV1 with ASCE 7-16 13.6.12' },
  land: /*i18n*/ {
    id: '{hill, select, yes {The land round the house: {terrain}, on a hill} no {The land round the house: {terrain}, not on a hill} other {The land round the house: {terrain}}}',
  },
  landFrom: /*i18n*/ { id: '{code}: what you said in Weather' },
  landNotKnown: /*i18n*/ { id: 'not known' },
  storms: /*i18n*/ { id: 'Storm country: SELCO’s guide asks for low frames' },
  stormsFrom: /*i18n*/ { id: 'SELCO Foundation’s guide: cyclones passed near' },
  highWind: /*i18n*/ { id: 'High wind district: SELCO’s guide asks for low frames' },
  highWindFrom: /*i18n*/ { id: 'SELCO Foundation’s guide: the code’s wind is high' },
  codeKnown: /*i18n*/ { id: 'Not known for this place' },
  coming: /*i18n*/ { id: 'Not read yet' },
  weatherFailed: /*i18n*/ { id: 'The weather of the place could not be read.' },
  strip: /*i18n*/ {
    id: '{panels, plural, one {{inStrip} of # panel in an edge strip} other {{inStrip} of # panels in an edge strip}}',
  },
  unknownNamed: /*i18n*/ { id: '{name}: not known' },
  comingNamed: /*i18n*/ { id: '{name}: not read yet' },
} as const;

export function studioSteelEngineerPlaceWords(t: T) {
  return {
    /** "IS 875 Part 3: 2015, BMTPC, read 16 Dec 2026": the code, who printed its table, and the day it was read. */
    codeFrom: (code: string, source: string, day: string) =>
      t(PLACE.codeFrom, { code, source, day }),
    cyclones: (count: number) => t(PLACE.cyclones, { count }),
    nearest: (name: string, km: string, day: string) => t(PLACE.nearest, { name, km, day }),
    sea: (km: string, zinc: string, far: boolean) =>
      t(far ? PLACE.seaFar : PLACE.sea, { km, zinc }),
    factory: (said: boolean | null) =>
      t(PLACE.factory, {
        said: t(said === null ? PLACE.notSaid : said ? PLACE.yes : PLACE.no),
      }),
    factoryFrom: t(PLACE.factoryFrom),
    quake: (zone: string, loose: boolean) => t(loose ? PLACE.quakeLoose : PLACE.quake, { zone }),
    /**
     * A district the code puts in several zones, each already with its share ("III on 95 %, IV on 5 %");
     * `high`, the ones where loose weights can slide, `null` for none.
     */
    quakeShares: (zones: string, high: string | null) =>
      high === null ? t(PLACE.quakeShares, { zones }) : t(PLACE.quakeSharesLoose, { zones, high }),
    /** Where the quake zone comes from, and the method for loose weights where they can slide. */
    quakeFrom: (code: string, loose: boolean) => (loose ? t(PLACE.quakeLooseFrom, { code }) : code),
    /**
     * "The land round the house: Category 2, on a hill": `terrain` the class by the code's own name,
     * or not known; `hill` absent where it was not said.
     */
    land: (terrain: string | null, hill: boolean | null) =>
      t(PLACE.land, {
        terrain: terrain ?? t(PLACE.landNotKnown),
        hill: hill === null ? 'other' : hill ? 'yes' : 'no',
      }),
    landFrom: (code: string) => t(PLACE.landFrom, { code }),
    /** Low frames asked for, and why: cyclones passed near, or the code's wind alone. */
    storms: (why: SteelTiedWhy['kind']) => t(why === 'storms' ? PLACE.storms : PLACE.highWind),
    stormsFrom: (why: SteelTiedWhy['kind']) =>
      t(why === 'storms' ? PLACE.stormsFrom : PLACE.highWindFrom),
    notKnownHere: t(PLACE.codeKnown),
    /** A fact of the place still asked, or asked again after it could not be read. */
    coming: t(PLACE.coming),
    weatherFailed: t(PLACE.weatherFailed),
    strip: (inStrip: number, panels: number) => t(PLACE.strip, { inStrip, panels }),
    /** A fact of the place by its name, not known here or not read yet. */
    unknownNamed: (name: string) => t(PLACE.unknownNamed, { name }),
    comingNamed: (name: string) => t(PLACE.comingNamed, { name }),
  };
}
