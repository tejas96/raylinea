import type { WeatherFact } from '@raylinea/contracts';
import {
  type Coordinate,
  distanceKm,
  WEATHER_FAR_STATION_REACH_KM,
  WEATHER_FAR_STATIONS,
  WEATHER_LEAST_AIR_YEARS,
  WEATHER_STATION_REACH_KM,
} from '@raylinea/domain';
import type { StationRecords } from '@raylinea/domain/server';
import {
  heldBySources,
  type Near,
  noneNear,
  noneNearOn,
  officeRecords,
  type SiteKept,
  unknownBy,
} from './weather-facts';
import { type KeptHeights, siteHeightOf, stationHeightOf } from './weather-heights';
import { type KeptStation, placeOf, toTenth } from './weather-source';

/*
 * The lowest and highest air at a site (`T-M05-005`), and where no station near it kept the air, the
 * nearest ones farther off; each with its height and the site's, so the strings are cut for the site's
 * own coldest dawn (`T-M05-006`).
 */

const DAYS_A_YEAR = 365;
/** A record this long has the place's own extremes. */
const LONG_AIR_YEARS = 30;
const LONG_AIR_DAYS = LONG_AIR_YEARS * DAYS_A_YEAR;
const LEAST_AIR_DAYS = WEATHER_LEAST_AIR_YEARS * DAYS_A_YEAR;

/** Whether a station kept both ends of the air, for long enough to be shown. */
export const hasLeastAir = ({ low, high, airDays }: KeptStation): boolean =>
  low !== null && high !== null && airDays >= LEAST_AIR_DAYS;

/** One station's air as the fact names it, and where the station stands. */
interface AirAt {
  readonly where: Coordinate;
  readonly station: string;
  readonly lowC: number;
  readonly highC: number;
  readonly km: number;
  readonly source: string;
}

/** The stations a site's air is read from. */
export interface HeatRead {
  readonly near: (AirAt & { readonly at: string; readonly oneSource: boolean }) | null;
  /** The nearest farther off, where none near kept the air: those known so far. */
  readonly far: readonly AirAt[];
}

const officeAir = (records: StationRecords, km: number, source: string): AirAt => ({
  where: { latitude: records.latitude, longitude: records.longitude },
  station: records.station,
  lowC: records.low.c,
  highC: records.high.c,
  km: toTenth(km),
  source,
});

function stationAir(station: KeptStation, km: number): readonly AirAt[] {
  if (station.low === null || station.high === null) return [];
  return [
    {
      where: { latitude: station.latitude, longitude: station.longitude },
      station: station.name,
      lowC: toTenth(station.low.value),
      highC: toTenth(station.high.value),
      km: toTenth(km),
      source: station.source,
    },
  ];
}

/** The weather office's stations of every district, the nearest first. */
function officeAll(pin: Coordinate, tables: SiteKept['tables']): readonly AirAt[] {
  if (tables === null) return [];
  const { districts, source } = tables.records;
  return Object.values(districts.districts)
    .flatMap((area) => Object.values(area))
    .map((records) => officeAir(records, distanceKm(pin, records), source))
    .sort((a, b) => a.km - b.km);
}

/**
 * The office's station for the site: its district's, else the nearest one within
 * `WEATHER_STATION_REACH_KM`, as a site may name no district — unless one with a long record stands nearer.
 */
function officeNear({ pin, area, tables }: SiteKept, long: Near | undefined): AirAt | null {
  if (pin === null || tables === null) return null;
  const own = officeRecords(pin, tables, area);
  if (own !== null) return officeAir(own.records, own.km, own.table.source);
  const reachKm = Math.min(WEATHER_STATION_REACH_KM, long?.km ?? Number.POSITIVE_INFINITY);
  const [nearest] = officeAll(pin, tables);
  return nearest !== undefined && nearest.km <= reachKm ? nearest : null;
}

/**
 * The near station: the weather office's list — whose highest leaves May out at most of its stations
 * (`station-records-in.ts`) — else the nearest station with a long record, else the one that has kept
 * the air longest, if it has kept ten years.
 */
function nearOf(site: SiteKept): HeatRead['near'] {
  const { tables, near } = site;
  const withAir = near.filter((station) => station.low !== null && station.high !== null);
  const long = withAir.find((each) => each.airDays >= LONG_AIR_DAYS);
  const office = officeNear(site, long);
  if (office !== null && tables !== null) {
    return { ...office, at: tables.records.readOn, oneSource: withAir.length === 0 };
  }
  const [oldest] = withAir.filter(hasLeastAir).sort((a, b) => b.airDays - a.airDays);
  const station = long ?? oldest;
  if (station === undefined) return null;
  const [air] = stationAir(station, station.km);
  return air === undefined ? null : { ...air, at: station.at, oneSource: withAir.length === 1 };
}

/** Two stations this near each other measured the same air: the first one named speaks for both. */
const SAME_TOWN_KM = 10;

/** The nearest stations that kept the air, the nearest first; of two in one town the weather office's speaks. */
function farOf({ pin, tables }: SiteKept, kept: readonly KeptStation[]): readonly AirAt[] {
  if (pin === null) return [];
  const stations = kept
    .filter(hasLeastAir)
    .flatMap((station) => stationAir(station, distanceKm(pin, station)));
  const towns: AirAt[] = [];
  for (const air of [...officeAll(pin, tables), ...stations]) {
    if (air.km > WEATHER_FAR_STATION_REACH_KM) continue;
    if (!towns.some(({ where }) => distanceKm(where, air.where) <= SAME_TOWN_KM)) towns.push(air);
  }
  return towns.sort((a, b) => a.km - b.km).slice(0, WEATHER_FAR_STATIONS);
}

/** Where the site's air is read from; the far stations count once NOAA answered and holds none near. */
export function heatReadOf(site: SiteKept, farKept: readonly KeptStation[]): HeatRead {
  const near = nearOf(site);
  return { near, far: near === null && site.answered.has('noaa') ? farOf(site, farKept) : [] };
}

/** The stations whose height the fact needs. */
export const stationsNamed = ({ near, far }: HeatRead): readonly Coordinate[] =>
  (near === null ? far : [near]).map(({ where }) => where);

/** The lowest and highest air at a site, with the heights as far as they are known. */
export function heatFact(site: SiteKept, read: HeatRead, heights: KeptHeights | null): WeatherFact {
  const { pin, today } = site;
  const said = ({ where, station, lowC, highC, km }: AirAt) => ({
    ...{ lowC, highC, station, km },
    heightM: heights === null ? null : (stationHeightOf(heights, where) ?? null),
  });
  const siteM = heights === null || pin === null ? null : siteHeightOf(heights, placeOf(pin), pin);
  if (read.near !== null) {
    const { source, at, oneSource } = read.near;
    return { key: 'heat', value: said(read.near), siteM, source, at, oneSource };
  }
  const asked = noneNearOn(site, ['noaa']);
  // Sent once both searches answered: a list cut short may lack the coldest, and a string would be too long.
  const far = site.answered.has('noaa_far')
    ? read.far.map((air) => ({ ...said(air), source: air.source }))
    : undefined;
  return {
    key: 'heat',
    ...(asked === null
      ? { value: null, ...unknownBy(heldBySources.heat, today) }
      : { value: noneNear, source: heldBySources.heat, at: asked, oneSource: false }),
    siteM,
    ...(far === undefined ? {} : { far }),
  };
}
