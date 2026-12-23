import {
  WEATHER_FAR_STATION_REACH_KM,
  WEATHER_FAR_STATIONS,
  WEATHER_LEAST_AIR_YEARS,
} from '@raylinea/domain';
import { hasLeastAir } from './weather-heat';
import {
  dayOf,
  type KeptAnswer,
  type KeptStation,
  type Place,
  pastPlace,
  type StationSkipped,
  stationsRead,
  type WeatherSource,
} from './weather-source';
import { type Dataset, dailyStations, stationRead, stationsFound } from './weather-source.noaa';

/** GHCN-Daily's air alone: a far station's rain, gusts and snow are another place's. */
const AIR: Dataset = { ...dailyStations, columns: 'TMAX,TMIN' };
const AIR_COLUMNS = 2;
/** The stations read before it is said that few hold a usable record. */
const READS_MOST = 8;

/**
 * The nearest stations that kept the air, for a place where NOAA holds none within
 * `WEATHER_STATION_REACH_KM` (`T-M05-006`): asked only then. GHCN-Daily alone: its search gives one
 * result a station, where GSOD's gives one a station-year, tens of thousands in a box this wide.
 */
export class NoaaFarWeather implements WeatherSource {
  readonly name = 'noaa_far';

  constructor(private readonly skipped: StationSkipped) {}

  async ask(place: Place, now: Date): Promise<KeptAnswer> {
    const today = dayOf(now);
    const found = await stationsFound(AIR, place, pastPlace(WEATHER_FAR_STATION_REACH_KM), today);
    const kept: KeptStation[] = [];
    const nearest = found
      .filter(({ columns, years }) => columns === AIR_COLUMNS && years >= WEATHER_LEAST_AIR_YEARS)
      .sort((a, b) => a.km - b.km);
    for (const station of nearest.slice(0, READS_MOST)) {
      if (kept.length === WEATHER_FAR_STATIONS) break;
      const { read } = await stationsRead(
        AIR.source,
        [station],
        1,
        (one) => stationRead(AIR, one, today),
        this.skipped,
      );
      kept.push(...read.filter(hasLeastAir));
    }
    return { fact: 'far_air', value: kept };
  }
}
