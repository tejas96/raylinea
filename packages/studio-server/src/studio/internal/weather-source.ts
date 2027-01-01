import { type Coordinate, WEATHER_ROSE_SIDES } from '@raylinea/domain';
import { Agent } from 'undici';
import { z } from 'zod';
import { heightsSchema } from './weather-heights';

/**
 * The outside sources of a site's weather, all free and keyless. Each is asked for a
 * PLACE — the pin rounded to a tenth of a degree, the finest point that leaves us — answers one fact,
 * and REJECTS when it does not answer: the api keeps nothing new then, and the fact stays as it
 * stood — not known, or an answer kept before, shown with its day.
 */
export const WEATHER_SOURCE_NAMES = [
  'nasa_power',
  'noaa',
  'meteostat',
  'usgs',
  'noaa_far',
  'copernicus',
] as const;
export type WeatherSourceName = (typeof WEATHER_SOURCE_NAMES)[number];
export const isWeatherSourceName = (name: string): name is WeatherSourceName =>
  WEATHER_SOURCE_NAMES.some((known) => known === name);

/** Who keeps a station's record, as a fact names its source. */
export const STATION_SOURCES = ['NOAA GSOD', 'NOAA GHCN-Daily', 'Meteostat'] as const;
export type StationSource = (typeof STATION_SOURCES)[number];

declare const placeBrand: unique symbol;
/**
 * The pin rounded to a tenth of a degree, about 11 km: the only point a source is asked for, and
 * what its answer is kept by. Made by `placeOf` alone, so the exact pin cannot be sent by mistake.
 */
export type WeatherPlace = Coordinate & { readonly [placeBrand]: true };

const PLACE_STEPS = 10;
export function placeOf(pin: Coordinate): WeatherPlace {
  // `+ 0` turns -0 into 0, so a place has one key.
  return {
    latitude: Math.round(pin.latitude * PLACE_STEPS) / PLACE_STEPS + 0,
    longitude: Math.round(pin.longitude * PLACE_STEPS) / PLACE_STEPS + 0,
  } as WeatherPlace;
}

/** Half a place's diagonal: a pin lies at most this far from its place. */
const PLACE_SLACK_KM = 8;

/** How far round a place a source looks for a fact that counts `reachKm` round the exact pin. */
export const pastPlace = (reachKm: number) => reachKm + PLACE_SLACK_KM;

const day = z.string().date();
/** A record and its day. */
const record = z.object({ value: z.number(), day }).nullable();
export type DayRecord = z.infer<typeof record>;

/** One side of the wind rose: its share of the hours, %, and the mean speed from it, m/s. */
const roseSchema = z.object({
  sides: z
    .array(z.object({ deg: z.number(), share: z.number(), meanMs: z.number() }))
    .length(WEATHER_ROSE_SIDES),
});

/**
 * What one station measured, at its own point: each record with its day, or `null`. The gust in m/s,
 * the wettest day in mm, the air in °C, the snow in cm.
 */
const stationSchema = z.object({
  source: z.enum(STATION_SOURCES),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  /** The days it holds both a lowest and a highest air for: how long its record runs. */
  airDays: z.number().int().nonnegative(),
  gust: record,
  rainDay: record,
  low: record,
  high: record,
  snow: record,
});

/** A station found within reach and not read: where it stands, so a "none near" can be judged. */
const unreadSchema = z.object({ id: z.string(), latitude: z.number(), longitude: z.number() });

/**
 * The stations a source read near a place, and those it found within reach and did not read —
 * past the few it reads, or listed with no file — any of which may hold a record.
 */
const stationsSchema = z.object({ read: z.array(stationSchema), unread: z.array(unreadSchema) });

const quakeSchema = z.object({
  mag: z.number(),
  day,
  latitude: z.number(),
  longitude: z.number(),
});

/**
 * A source's answer as `site_weather` keeps it: the place's, never the pin's. A list is empty where
 * the source holds nothing near; a wind rose always has its sixteen sides.
 */
export const keptAnswerSchema = z.discriminatedUnion('fact', [
  z.object({ fact: z.literal('wind_rose'), value: roseSchema }),
  z.object({ fact: z.literal('stations'), value: stationsSchema }),
  z.object({ fact: z.literal('quakes'), value: z.array(quakeSchema) }),
  /** The nearest stations that kept the air, where none stands within `WEATHER_STATION_REACH_KM`. */
  z.object({ fact: z.literal('far_air'), value: z.array(stationSchema) }),
  z.object({ fact: z.literal('heights'), value: heightsSchema }),
]);
export type KeptAnswer = z.infer<typeof keptAnswerSchema>;
export type KeptRose = z.infer<typeof roseSchema>;
export type KeptStation = z.infer<typeof stationSchema>;
export type KeptStations = z.infer<typeof stationsSchema>;
export type KeptQuake = z.infer<typeof quakeSchema>;

export interface WeatherSource {
  readonly name: WeatherSourceName;
  /** What the source holds for a place; `stations`, whose heights are wanted, are the height map's. */
  ask(place: WeatherPlace, now: Date, stations: readonly Coordinate[]): Promise<KeptAnswer>;
}

/** The sources a place is asked of; none under TEST, where no suite may reach a third party. */
export const WEATHER_SOURCES = Symbol('WEATHER_SOURCES');

/** A station a source lists but holds no file for, left out of its answer: the service logs it. */
export type StationSkipped = (skipped: {
  readonly source: string;
  readonly station: string;
  readonly reason: string;
}) => void;

/**
 * A source that does not answer in this long is not waited for: the fact waits for a view after the
 * service's pause for a failed source.
 */
const ASK_TIMEOUT_MS = 30_000;

/** An answer of a weather source that was not a 2xx. */
export class SourceRefused extends Error {
  constructor(
    readonly host: string,
    readonly status: number,
  ) {
    super(`${host} answered ${status}`);
  }
}

const NOT_FOUND = 404;
/** The source holds no such file: an answer, not a failure. */
export const isNotFound = (error: unknown): boolean =>
  error instanceof SourceRefused && error.status === NOT_FOUND;

/**
 * How long each of a source's addresses is tried before the next. Node's own 250 ms is shorter
 * than a handshake with a far server — NOAA's, from India, takes about 570 ms — so every address
 * timed out in turn and the ask failed though the server was up. Only the weather sources' asks
 * wait this long: every other connection the api opens keeps Node's own wait.
 */
const CONNECT_ATTEMPT_MS = 2_500;

/**
 * The connections of the weather sources' asks. undici 6, the major Node 22's own `fetch` is built
 * on, so `fetch` takes it as its `dispatcher`; the wait applies only with `autoSelectFamily` set.
 */
const farSources = new Agent({
  autoSelectFamily: true,
  autoSelectFamilyAttemptTimeout: CONNECT_ATTEMPT_MS,
});

/**
 * One outbound ask of a weather source or one of its files; any answer but a 2xx rejects with
 * `SourceRefused`. `timeoutMs` holds the body too, so a file is given time to arrive whole.
 */
export async function askOf(
  address: string,
  timeoutMs = ASK_TIMEOUT_MS,
  headers: Record<string, string> = {},
): Promise<Response> {
  // biome-ignore lint/style/noRestrictedGlobals: an outbound call to a public weather service, not our wire; no typed client exists for it
  const answer = await fetch(address, {
    headers,
    signal: AbortSignal.timeout(timeoutMs),
    dispatcher: farSources,
  });
  if (!answer.ok) throw new SourceRefused(new URL(address).host, answer.status);
  return answer;
}

/** A station a source found within reach of a place. */
interface FoundStation {
  readonly id: string;
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
}

const unreadOf = ({ id, latitude, longitude }: FoundStation) => ({ id, latitude, longitude });

/**
 * The first `reads` of the stations found, best first, each read in turn, one ask at a time; the
 * rest are kept unread. One the source lists but holds no file for (404) is kept unread and told to
 * `skipped`; a timeout or any other failure fails the whole ask, so an answer missing a station that
 * could still answer is never kept for a year.
 */
export async function stationsRead<S extends FoundStation>(
  source: StationSource,
  found: readonly S[],
  reads: number,
  read: (station: S) => Promise<KeptStation>,
  skipped: StationSkipped,
): Promise<KeptStations> {
  const kept: KeptStations = { read: [], unread: found.slice(reads).map(unreadOf) };
  for (const station of found.slice(0, reads)) {
    try {
      kept.read.push(await read(station));
    } catch (error) {
      if (!(error instanceof SourceRefused) || !isNotFound(error)) throw error;
      skipped({ source, station: station.name, reason: error.message });
      kept.unread.push(unreadOf(station));
    }
  }
  return kept;
}

/** `YYYY-MM-DD`. */
const DATE_LENGTH = 10;
/** The day of a moment, `YYYY-MM-DD`, as every weather fact names one. */
export const dayOf = (at: Date) => at.toISOString().slice(0, DATE_LENGTH);

const TENTHS = 10;
/** A figure to its tenth: as fine as a station prints one. */
export const toTenth = (value: number) => Math.round(value * TENTHS) / TENTHS;

const KNOT_MS = 0.514444;
export const knotsToMs = (knots: number) => knots * KNOT_MS;
export const msToKnots = (ms: number) => ms / KNOT_MS;

const MM_A_CM = 10;
export const mmToCm = (mm: number) => mm / MM_A_CM;
export const cmToMm = (cm: number) => cm * MM_A_CM;

/** A value as a source prints it, or `null` for none, its "missing" mark, or one past what can be. */
export function measured(text: string | undefined, most: number, missing?: number): number | null {
  if (text === undefined || text.trim() === '') return null;
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value) || value === missing || Math.abs(value) > most) return null;
  return value;
}

/**
 * Snow lies for days: a depth is not a record unless the reading before or after it — the day
 * before or after where none is missing — held half of it.
 */
export const steadySnow = (value: number, neighbour: number) => 2 * neighbour >= value;

/**
 * The record in a station's days: the most, or the least, with its day. With `steady`, a value
 * counts only when the reading before or after it agrees with it, so one broken row is no record.
 */
export function recordOf(
  days: readonly { readonly day: string; readonly value: number | null }[],
  pick: 'most' | 'least',
  steady?: (value: number, neighbour: number) => boolean,
): DayRecord {
  const read = days.flatMap(({ day: on, value }) => (value === null ? [] : [{ value, day: on }]));
  let best: DayRecord = null;
  for (const [at, reading] of read.entries()) {
    const { value } = reading;
    if (best !== null && (pick === 'most' ? value <= best.value : value >= best.value)) continue;
    const before = read[at - 1]?.value;
    const after = read[at + 1]?.value;
    const backed =
      steady === undefined ||
      (before !== undefined && steady(value, before)) ||
      (after !== undefined && steady(value, after));
    if (backed) best = reading;
  }
  return best;
}

/** How a station's record is backed by its own next record on another day. */
export type BackedBy = (record: number, next: number) => boolean;

/**
 * A gust or a wettest day stands alone by nature, so no neighbouring day can back it: a record whose
 * next record on another day is under this share of it is a broken reading (Yokosuka's 99.7 m/s
 * beside its 49.3).
 */
const RUNNER_UP_SHARE = 0.6;
export const backedHigh: BackedBy = (record, next) => next >= RUNNER_UP_SHARE * record;

/** The air's record is backed when the station's next record on another day is this close, °C. */
const AIR_RUNNER_UP_C = 3;
export const backedAir: BackedBy = (record, next) => Math.abs(record - next) <= AIR_RUNNER_UP_C;

/**
 * The most, or the least, of a station's days that its next record on another day backs, with
 * its day; `null` where no reading is backed.
 */
export function backedRecordOf(
  days: readonly { readonly day: string; readonly value: number | null }[],
  pick: 'most' | 'least',
  backed: BackedBy,
): DayRecord {
  const read = days
    .flatMap(({ day: on, value }) => (value === null ? [] : [{ value, day: on }]))
    .sort((a, b) => (pick === 'most' ? b.value - a.value : a.value - b.value));
  for (const [at, reading] of read.entries()) {
    const next = read.slice(at + 1).find((other) => other.day !== reading.day);
    if (next !== undefined && backed(reading.value, next.value)) return reading;
  }
  return null;
}
