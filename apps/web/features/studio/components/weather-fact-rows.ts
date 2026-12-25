import type {
  WeatherFacts,
  WeatherRead,
  WeatherSaid,
  WeatherScreen,
  WeatherValue,
} from '@raylinea/data/react';
import { WEATHER_CYCLONE_REACH_KM, WEATHER_QUAKE_REACH_KM, type WindWay } from '@raylinea/domain';
import type { StudioWeatherWords } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';
import { celsius, codeWindFigures, km, mm, type Say, speed, windSpeeds } from './weather-units';

/** One fact of the list: its glyph, its name, its source under it, its number at the end. */
export interface FactRow {
  readonly key: string;
  readonly glyph: ShellGlyphName;
  readonly name: string;
  /** Still being asked: a grey bar stands where its number goes. */
  readonly coming: boolean;
  readonly value: string;
  readonly under: string | null;
  readonly said: WeatherSaid | null;
}

/** A fact as a row reads it: still asked, or said by someone (`null`: no source names it). */
type Said =
  | { readonly kind: 'coming' }
  | { readonly kind: 'unknown' | 'known'; readonly said: WeatherSaid | null };

const row = (
  key: string,
  glyph: ShellGlyphName,
  name: string,
  read: Said,
  value: string,
  under: string | null = null,
): FactRow => {
  const said = read.kind === 'coming' ? null : read.said;
  return {
    key,
    glyph,
    name,
    coming: read.kind === 'coming',
    value,
    under: under ?? said?.source ?? null,
    said,
  };
};

/** Why the code's facts of the district are not here, in words. */
function codeAbsent(words: StudioWeatherWords, code: WeatherScreen['codeWind']): string | null {
  if (code.kind === 'district') return words.storm.district;
  if (code.kind === 'district_unknown') return words.storm.districtUnknown;
  if (code.kind === 'country_unknown') return words.storm.countryUnknown;
  return null;
}

/** Every fact of the place, the code's first (`W08`). */
export function rowsOf(
  say: Say,
  screen: WeatherScreen,
  toWay: (way: WindWay) => string,
): FactRow[] {
  const { words, format } = say;
  const { facts, codeWind, wind } = screen;
  const { unknown, none } = words;
  const known = <K extends keyof WeatherFacts>(
    read: WeatherRead<K>,
    show: (value: WeatherValue<K>) => string,
  ): string => (read.kind === 'known' ? show(read.value) : unknown);
  const code = codeWind.kind === 'bands' ? codeWindFigures(format, codeWind) : null;
  const absent = codeAbsent(words, codeWind);
  const zone = facts.quake_zone;
  const zoneValue = zone.kind === 'known' && 'zones' in zone.value ? zone.value : null;
  const zones =
    zoneValue === null
      ? unknown
      : zoneValue.zones
          .map((one) =>
            zoneValue.zones.length > 1
              ? words.all.zoneShare(one.zone, format.withUnit(one.share, '%'))
              : one.zone,
          )
          .join(', ');
  const { cyclones, quakes } = facts;
  const nearest = cyclones.kind === 'known' ? cyclones.value[0] : undefined;
  const strongest = quakes.kind === 'known' ? quakes.value[0] : undefined;
  const rows = [
    row(
      'code_wind',
      'wind',
      words.codeWind.name,
      facts.code_wind,
      code === null ? unknown : words.codeWind.wind(code),
      codeWind.kind === 'bands' && code !== null
        ? [codeWind.code, words.codeWind.uses(code)].filter((one) => one !== null).join('. ')
        : absent,
    ),
    row(
      'wind_rose',
      'wind',
      words.all.usualWind,
      facts.wind_rose,
      wind === null ? unknown : windSpeeds(say, wind.lowKmh, wind.highKmh),
      wind === null ? null : toWay(wind.way),
    ),
    row(
      'cyclones',
      'tornado',
      words.all.cyclones(km(say, WEATHER_CYCLONE_REACH_KM)),
      cyclones,
      known(cyclones, (list) => (list.length === 0 ? none : format.number(list.length))),
      nearest === undefined ? null : words.storm.cyclone(nearest.name, km(say, nearest.km)),
    ),
    row(
      'gust',
      'wind',
      words.all.gust,
      facts.gust,
      known(facts.gust, () =>
        screen.storms.gustKmh === null ? none : speed(say, screen.storms.gustKmh),
      ),
    ),
    row(
      'rain_day',
      'droplet',
      words.all.rainDay,
      facts.rain_day,
      known(facts.rain_day, (value) => ('mm' in value ? mm(say, value.mm) : none)),
    ),
    row(
      'rain_hour',
      'droplet',
      words.all.rainHour,
      facts.rain_hour,
      known(facts.rain_hour, (value) => mm(say, value.mm)),
    ),
    row(
      'heat',
      'thermometer',
      words.all.heat,
      facts.heat,
      known(facts.heat, (value) =>
        'highC' in value
          ? words.all.range(celsius(say, value.lowC), celsius(say, value.highC))
          : none,
      ),
    ),
    row(
      'snow',
      'snowflake',
      words.all.snow,
      facts.snow,
      known(facts.snow, (value) => ('cm' in value ? format.withUnit(value.cm, 'cm') : none)),
    ),
    row(
      'sea_km',
      'waves',
      words.all.sea,
      facts.sea_km,
      known(facts.sea_km, (value) =>
        'km' in value ? km(say, value.km) : words.all.seaFar(km(say, value.moreThanKm)),
      ),
    ),
    row(
      'quake_zone',
      'activity',
      words.all.quakeZone,
      zone,
      zones,
      zoneValue === null ? absent : zoneValue.code,
    ),
    row(
      'quakes',
      'activity',
      words.all.quakes(km(say, WEATHER_QUAKE_REACH_KM)),
      quakes,
      known(quakes, () =>
        strongest === undefined ? none : words.all.quake(format.number(strongest.mag)),
      ),
      strongest === undefined
        ? null
        : words.all.quakeSaid(km(say, strongest.km), format.date(strongest.day)),
    ),
  ];
  // An ask again failed: a fact it did not bring was not read, never still coming nor not known.
  return screen.failed === null
    ? rows
    : rows.map((one) => (one.coming ? { ...one, coming: false, value: words.notRead } : one));
}
