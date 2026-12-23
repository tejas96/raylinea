import type { TranslatedText } from '@raylinea/contracts';
import type { WindWay } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { studioWeatherRainWords } from './studio-weather-rain';

type T = Translator['t'];

/**
 * The weather view of the Structure step: facts of the place, never a word
 * about the steel; never strong, safe, enough or passed. A figure comes in already in the reader's
 * format with its unit (km/h, mm, °C, km, cm), and a source's name (IMD, IS 875 Part 3) as it is.
 */

const CHIP = {
  wind: /*i18n*/ { id: 'Wind' },
  storms: /*i18n*/ { id: 'Storms' },
  edges: /*i18n*/ { id: 'Edges' },
  rain: /*i18n*/ { id: 'Rain' },
  heat: /*i18n*/ { id: 'Heat' },
  snow: /*i18n*/ { id: 'Snow' },
  all: /*i18n*/ { id: 'All facts' },
} as const;

const WAY: Readonly<Record<WindWay, { id: string }>> = {
  north: /*i18n*/ { id: 'the north' },
  north_east: /*i18n*/ { id: 'the north-east' },
  east: /*i18n*/ { id: 'the east' },
  south_east: /*i18n*/ { id: 'the south-east' },
  south: /*i18n*/ { id: 'the south' },
  south_west: /*i18n*/ { id: 'the south-west' },
  west: /*i18n*/ { id: 'the west' },
  north_west: /*i18n*/ { id: 'the north-west' },
};

const VIEW = {
  chips: /*i18n*/ { id: 'Weather facts' },
  close: /*i18n*/ { id: 'Close the weather' },
  /** × on All facts: back to the chips, the weather stays open. */
  closeFacts: /*i18n*/ { id: 'Close all facts' },
  getting: /*i18n*/ { id: 'Getting the weather for this place…' },
  failed: /*i18n*/ { id: 'Could not load the weather' },
  failedWhy: /*i18n*/ { id: 'Your steel is saved. The weather needs the internet.' },
  retry: /*i18n*/ { id: 'Try again' },
  asOf: /*i18n*/ { id: 'As of {day}' },
  oneSource: /*i18n*/ { id: 'One source only' },
  unknown: /*i18n*/ { id: 'Not known' },
  notRead: /*i18n*/ { id: 'Not read yet' },
  none: /*i18n*/ { id: 'None' },
  showSource: /*i18n*/ { id: 'Where {fact} comes from' },
} as const;

const WIND = {
  mostly: /*i18n*/ { id: 'Mostly from {way}' },
  from: /*i18n*/ { id: 'From {way}' },
  hours: /*i18n*/ {
    id: '{tenths, plural, =0 {Few hours} =5 {About half of all hours} =10 {Nearly all hours} one {About 1 hour in 10} other {About # hours in 10}}, from {way} or close beside it, at {speed}.',
  },
  second: /*i18n*/ { id: 'A smaller part comes from {way}.' },
  loose: /*i18n*/ { id: 'The wind here is not known well' },
  looseWhy: /*i18n*/ { id: 'Two weather models agree on only {agree} of 100 hours here.' },
  agree: /*i18n*/ { id: '{source}. Two sources agree on {agree} of 100 hours.' },
  unknown: /*i18n*/ { id: 'The wind here is not known' },
  play: /*i18n*/ { id: 'Play the wind round the compass' },
  stop: /*i18n*/ { id: 'Stop' },
  side: /*i18n*/ { id: 'The side the wind comes from' },
  north: /*i18n*/ { id: 'N' },
  east: /*i18n*/ { id: 'E' },
  south: /*i18n*/ { id: 'S' },
  westLetter: /*i18n*/ { id: 'W' },
} as const;

const STORM = {
  cyclone: /*i18n*/ { id: 'Cyclone {name} passed {km} from here' },
  cycloneNoName: /*i18n*/ { id: 'A cyclone passed {km} from here' },
  cycloneDay: /*i18n*/ { id: '{day}: winds of {wind}, by {agency}.' },
  more: /*i18n*/ {
    id: '{count, plural, one {# more cyclone came} other {# more cyclones came}} within {km} since {year}.',
  },
  noCyclone: /*i18n*/ { id: 'No cyclone came within {km} since {year}.' },
  cyclonesUnknown: /*i18n*/ { id: 'Cyclones near here are not known yet.' },
  anySide: /*i18n*/ { id: '{wind}, from any side' },
  codeGust: /*i18n*/ {
    id: 'The gust to expect about once in {years} years, in {code}, on {share} of this district.',
  },
  codeBand: /*i18n*/ { id: '{share} of the district has {wind}.' },
  codeHere: /*i18n*/ { id: 'The code wind here: {wind}, from {code}.' },
  picks: /*i18n*/ { id: 'Your engineer picks.' },
  either: /*i18n*/ { id: '{low} or {high}' },
  district: /*i18n*/ { id: "Set the site's district" },
  districtWhy: /*i18n*/ { id: 'The code wind and the earthquake zone are read by district.' },
  toSite: /*i18n*/ { id: 'Site details' },
  districtUnknown: /*i18n*/ { id: 'Not known for this district: your engineer picks' },
  countryUnknown: /*i18n*/ { id: 'Not known for this country yet' },
  gust: /*i18n*/ { id: 'The strongest gust measured: {wind} at {station}, {km} away, {day}.' },
  noGust: /*i18n*/ { id: 'No station within {km} has measured gusts.' },
} as const;

const EDGE = {
  title: /*i18n*/ { id: 'Wind lifts hardest at the edges' },
  count: /*i18n*/ {
    id: '{panels, plural, one {In the strip: {inStrip} of # panel.} other {In the strip: {inStrip} of # panels.}}',
  },
  source: /*i18n*/ {
    id: 'Strips of {widths}, {source}. The code speaks of the roof, not of the panels.',
  },
  unknown: /*i18n*/ { id: "This country's code names no edge strip yet" },
} as const;

const HEAT = {
  grows: /*i18n*/ { id: 'The longest bar grows {mm} with heat' },
  air: /*i18n*/ { id: 'Coldest {low}, hottest {high}' },
  span: /*i18n*/ {
    id: 'From the coldest night, {low}, to steel in the summer sun, {sun}: the hottest air, {high}, and {more} more on metal.',
  },
  source: /*i18n*/ {
    id: '{source}, {station}, {km} away. EN 1991-1-5 for the sun; steel grows {grows} a metre for each degree.',
  },
  mark: /*i18n*/ { id: '{length} long, grows {mm}' },
  noStation: /*i18n*/ { id: 'No station within {km} has measured the air.' },
  unknown: /*i18n*/ { id: 'The heat here is not known' },
} as const;

const SNOW = {
  title: /*i18n*/ { id: '{cm} of snow' },
  day: /*i18n*/ { id: '{day}, the deepest measured near here.' },
  none: /*i18n*/ { id: 'No snow' },
  noneWhy: /*i18n*/ { id: 'The air here never fell under {c}.' },
  unknown: /*i18n*/ { id: 'Snow here is not known' },
} as const;

const ALL = {
  title: /*i18n*/ { id: 'Weather here' },
  sub: /*i18n*/ { id: 'Facts, not a check of the steel. As of {day}' },
  codeWind: /*i18n*/ { id: 'The code wind here' },
  usualWind: /*i18n*/ { id: 'Usual wind' },
  cyclones: /*i18n*/ { id: 'Cyclones within {km}' },
  gust: /*i18n*/ { id: 'Strongest gust' },
  rainDay: /*i18n*/ { id: 'Wettest day' },
  rainHour: /*i18n*/ { id: 'Worst hour of rain' },
  heat: /*i18n*/ { id: 'Coldest, hottest air' },
  snow: /*i18n*/ { id: 'Snow' },
  sea: /*i18n*/ { id: 'To the sea' },
  quakeZone: /*i18n*/ { id: 'Earthquake zone' },
  quakes: /*i18n*/ { id: 'Strongest quake within {km}' },
  seaFar: /*i18n*/ { id: 'More than {km}' },
  zoneShare: /*i18n*/ { id: '{zone} on {share}' },
  quake: /*i18n*/ { id: 'M {mag}' },
  quakeSaid: /*i18n*/ { id: '{km} away, {day}' },
  range: /*i18n*/ { id: '{low} to {high}' },
  factory: /*i18n*/ { id: 'Is there a factory, a chemical plant or a power plant within 1 km?' },
  yes: /*i18n*/ { id: 'Yes' },
  no: /*i18n*/ { id: 'No' },
  kept: /*i18n*/ { id: "Kept for the engineer's list" },
  engineer: /*i18n*/ { id: "Engineer's list" },
  land: /*i18n*/ { id: 'What is the land round the house like? {code}' },
  hill: /*i18n*/ { id: 'Is the house on a hill or a ridge?' },
  notKnown: /*i18n*/ { id: 'Not known' },
} as const;

/** The weather view's words, one group of the studio canvas's (`studioCanvasWords`). */
export function studioWeatherWords(t: T) {
  const way = (side: WindWay): TranslatedText => t(WAY[side]);
  return {
    chip: {
      wind: t(CHIP.wind),
      storms: t(CHIP.storms),
      edges: t(CHIP.edges),
      rain: t(CHIP.rain),
      heat: t(CHIP.heat),
      snow: t(CHIP.snow),
      all: t(CHIP.all),
    },
    chips: t(VIEW.chips),
    close: t(VIEW.close),
    closeFacts: t(VIEW.closeFacts),
    getting: t(VIEW.getting),
    failed: t(VIEW.failed),
    failedWhy: t(VIEW.failedWhy),
    retry: t(VIEW.retry),
    asOf: (day: string) => t(VIEW.asOf, { day }),
    oneSource: t(VIEW.oneSource),
    unknown: t(VIEW.unknown),
    /** A fact an ask that failed did not bring, after others came: never not known. */
    notRead: t(VIEW.notRead),
    none: t(VIEW.none),
    showSource: (fact: string) => t(VIEW.showSource, { fact }),
    wind: {
      mostly: (side: WindWay) => t(WIND.mostly, { way: way(side) }),
      from: (side: WindWay) => t(WIND.from, { way: way(side) }),
      /** `speed` already says km/h: one speed, or the side's slowest to fastest (`all.range`). */
      hours: (tenths: number, side: WindWay, speed: string) =>
        t(WIND.hours, { tenths, way: way(side), speed }),
      second: (side: WindWay) => t(WIND.second, { way: way(side) }),
      loose: t(WIND.loose),
      looseWhy: (agree: string) => t(WIND.looseWhy, { agree }),
      agree: (source: string, agree: string) => t(WIND.agree, { source, agree }),
      unknown: t(WIND.unknown),
      play: t(WIND.play),
      stop: t(WIND.stop),
      side: t(WIND.side),
      /** The compass's four letters, north first, clockwise. */
      letters: [t(WIND.north), t(WIND.east), t(WIND.south), t(WIND.westLetter)] as const,
    },
    storm: {
      cyclone: (name: string | null, km: string) =>
        name === null ? t(STORM.cycloneNoName, { km }) : t(STORM.cyclone, { name, km }),
      /** The day alone where the agency gave no wind. */
      cycloneDay: (day: string, wind: string | null, agency: string | null): string =>
        wind === null || agency === null ? day : t(STORM.cycloneDay, { day, wind, agency }),
      more: (count: number, km: string, year: number) => t(STORM.more, { count, km, year }),
      noCyclone: (km: string, year: number) => t(STORM.noCyclone, { km, year }),
      cyclonesUnknown: t(STORM.cyclonesUnknown),
      anySide: (wind: string) => t(STORM.anySide, { wind }),
      codeGust: (years: number, code: string, share: string) =>
        t(STORM.codeGust, { years, code, share }),
      codeBand: (share: string, wind: string) => t(STORM.codeBand, { share, wind }),
      codeHere: (code: string, wind: string) => t(STORM.codeHere, { code, wind }),
      picks: t(STORM.picks),
      either: (low: string, high: string) => t(STORM.either, { low, high }),
      district: t(STORM.district),
      districtWhy: t(STORM.districtWhy),
      toSite: t(STORM.toSite),
      districtUnknown: t(STORM.districtUnknown),
      countryUnknown: t(STORM.countryUnknown),
      gust: (wind: string, station: string, km: string, day: string) =>
        t(STORM.gust, { wind, station, km, day }),
      noGust: (km: string) => t(STORM.noGust, { km }),
    },
    edge: {
      title: t(EDGE.title),
      count: (inStrip: number, panels: number) => t(EDGE.count, { inStrip, panels }),
      source: (widths: string, source: string) => t(EDGE.source, { widths, source }),
      unknown: t(EDGE.unknown),
    },
    rain: studioWeatherRainWords(t),
    heat: {
      grows: (mm: string) => t(HEAT.grows, { mm }),
      air: (low: string, high: string) => t(HEAT.air, { low, high }),
      /** `more`: how far metal in the sun stands over the air, already with its unit. */
      span: (low: string, sun: string, high: string, more: string) =>
        t(HEAT.span, { low, sun, high, more }),
      /** `grows`: what a metre of steel grows for each degree, already with its unit. */
      source: (source: string, station: string, km: string, grows: string) =>
        t(HEAT.source, { source, station, km, grows }),
      mark: (length: string, mm: string) => t(HEAT.mark, { length, mm }),
      noStation: (km: string) => t(HEAT.noStation, { km }),
      unknown: t(HEAT.unknown),
    },
    snow: {
      title: (cm: string) => t(SNOW.title, { cm }),
      day: (day: string) => t(SNOW.day, { day }),
      none: t(SNOW.none),
      noneWhy: (c: string) => t(SNOW.noneWhy, { c }),
      unknown: t(SNOW.unknown),
    },
    all: {
      title: t(ALL.title),
      sub: (day: string) => t(ALL.sub, { day }),
      codeWind: t(ALL.codeWind),
      usualWind: t(ALL.usualWind),
      cyclones: (km: string) => t(ALL.cyclones, { km }),
      gust: t(ALL.gust),
      rainDay: t(ALL.rainDay),
      rainHour: t(ALL.rainHour),
      heat: t(ALL.heat),
      snow: t(ALL.snow),
      sea: t(ALL.sea),
      quakeZone: t(ALL.quakeZone),
      quakes: (km: string) => t(ALL.quakes, { km }),
      seaFar: (km: string) => t(ALL.seaFar, { km }),
      zoneShare: (zone: string, share: string) => t(ALL.zoneShare, { zone, share }),
      quake: (mag: string) => t(ALL.quake, { mag }),
      quakeSaid: (km: string, day: string) => t(ALL.quakeSaid, { km, day }),
      range: (low: string, high: string) => t(ALL.range, { low, high }),
      factory: t(ALL.factory),
      yes: t(ALL.yes),
      no: t(ALL.no),
      kept: t(ALL.kept),
      engineer: t(ALL.engineer),
      /** The land's question, with the code that sorts it, as written. */
      land: (code: string) => t(ALL.land, { code }),
      hill: t(ALL.hill),
      notKnown: t(ALL.notKnown),
    },
  };
}

export type StudioWeatherWords = ReturnType<typeof studioWeatherWords>;
