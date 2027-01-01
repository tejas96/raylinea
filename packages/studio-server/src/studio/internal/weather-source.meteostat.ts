import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, gunzipSync } from 'node:zlib';
import {
  distanceKm,
  msOfKmh,
  WEATHER_MOST_GUST_MS,
  WEATHER_MOST_SNOW_CM,
  WEATHER_STATION_REACH_KM,
} from '@raylinea/domain';
import { z } from 'zod';
import {
  askOf,
  backedHigh,
  backedRecordOf,
  cmToMm,
  type KeptAnswer,
  type KeptStation,
  measured,
  mmToCm,
  pastPlace,
  recordOf,
  type StationSkipped,
  stationsRead,
  steadySnow,
  type WeatherPlace,
  type WeatherSource,
} from './weather-source';

const BULK = 'https://bulk.meteostat.net/v2';
/** The station list is 800 KB and changes slowly: one read a day per api process. */
const LIST_KEPT_MS = 86_400_000;
const STATIONS_READ = 2;
/** A station's hours since the 1930s are up to 6 MB packed. */
const READ_TIMEOUT_MS = 120_000;
/** The strongest gust in the file's own km/h. */
const MOST_GUST_KMH = WEATHER_MOST_GUST_MS / msOfKmh(1);
const MOST_SNOW_MM = cmToMm(WEATHER_MOST_SNOW_CM);

const listSchema = z.array(
  z.object({
    id: z.string(),
    name: z.object({ en: z.string() }),
    location: z.object({ latitude: z.number(), longitude: z.number() }),
    inventory: z.object({ hourly: z.object({ start: z.string().nullable() }) }),
  }),
);
type Listed = z.infer<typeof listSchema>[number];

/** The columns of an hourly file, which has no header row: the date, then the hour, then values. */
const COLUMN = { date: 0, snow: 6, gust: 9 } as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The larger of two readings, either of which may be missing. */
const larger = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : Math.max(a, b);

/** The lines of a stream of text, as they arrive. */
async function* linesOf(chunks: AsyncIterable<Buffer>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let carry = '';
  for await (const chunk of chunks) {
    const lines = (carry + decoder.decode(chunk, { stream: true })).split('\n');
    carry = lines.pop() ?? '';
    yield* lines;
  }
  carry += decoder.decode();
  if (carry !== '') yield carry;
}

/**
 * Meteostat's measured hours (`bulk.meteostat.net`, CC BY): the `obs` files only, since the others
 * fill gaps from a model. Read for the strongest gust and the deepest snow of the nearest stations,
 * the others within reach kept unread; the air is NOAA's, whose days hold each day's true lowest
 * and highest, which hours miss.
 */
export class MeteostatWeather implements WeatherSource {
  readonly name = 'meteostat';
  private list: { readonly read: number; readonly stations: readonly Listed[] } | null = null;

  constructor(private readonly skipped: StationSkipped) {}

  async ask(place: WeatherPlace, now: Date): Promise<KeptAnswer> {
    const near = (await this.stations(now.getTime()))
      .filter((station) => station.inventory.hourly.start !== null)
      .map((station) => ({
        station,
        id: station.id,
        name: station.name.en,
        ...station.location,
        km: distanceKm(place, station.location),
      }))
      .filter(({ km }) => km <= pastPlace(WEATHER_STATION_REACH_KM))
      .sort((a, b) => a.km - b.km);
    // One ask at a time: the service holds the process to five outside asks at once.
    const read = ({ station }: (typeof near)[number]) => this.read(station);
    const value = await stationsRead('Meteostat', near, STATIONS_READ, read, this.skipped);
    return { fact: 'stations', value };
  }

  private async stations(now: number): Promise<readonly Listed[]> {
    if (this.list !== null && now - this.list.read < LIST_KEPT_MS) return this.list.stations;
    const zipped = Buffer.from(await (await askOf(`${BULK}/stations/lite.json.gz`)).arrayBuffer());
    const stations = listSchema.parse(JSON.parse(gunzipSync(zipped).toString('utf8')));
    this.list = { read: now, stations };
    return stations;
  }

  /**
   * One station's hours, unpacked and read as they arrive, never held whole: only the date, the
   * snow and the gust are read, each day's highest kept, so a long record costs a few thousand days.
   */
  private async read(station: Listed): Promise<KeptStation> {
    const address = `${BULK}/hourly/obs/${encodeURIComponent(station.id)}.csv.gz`;
    const answer = await askOf(address, READ_TIMEOUT_MS);
    if (answer.body === null) throw new Error('Meteostat answered with no body');
    const days = new Map<string, { gust: number | null; snow: number | null }>();
    await pipeline(Readable.fromWeb(answer.body), createGunzip(), async (unzipped) => {
      for await (const line of linesOf(unzipped)) {
        const cells = line.split(',', COLUMN.gust + 1);
        const on = cells[COLUMN.date];
        if (on === undefined || !DAY.test(on)) continue;
        const gust = measured(cells[COLUMN.gust], MOST_GUST_KMH);
        const snow = measured(cells[COLUMN.snow], MOST_SNOW_MM);
        const held = days.get(on);
        days.set(on, {
          gust: larger(held?.gust ?? null, gust),
          snow: larger(held?.snow ?? null, snow),
        });
      }
    });
    const of = (kind: 'gust' | 'snow', change: (value: number) => number) =>
      [...days].map(([on, read]) => {
        const value = read[kind];
        return { day: on, value: value === null ? null : change(value) };
      });
    return {
      source: 'Meteostat',
      name: station.name.en,
      latitude: station.location.latitude,
      longitude: station.location.longitude,
      airDays: 0,
      gust: backedRecordOf(of('gust', msOfKmh), 'most', backedHigh),
      // Hours alone hold no day's total: the wettest day is read from NOAA's daily records.
      rainDay: null,
      low: null,
      high: null,
      snow: recordOf(of('snow', mmToCm), 'most', steadySnow),
    };
  }
}
