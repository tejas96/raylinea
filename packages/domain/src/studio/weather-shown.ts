/*
 * What the weather view of the Structure step works out from the facts of a place: the
 * wind in km/h and the side it mostly comes from, the code's wind bands, the litres a wet day brings to
 * a roof, and how much a bar grows from the coldest night to steel in the summer sun. Facts only:
 * never a word about the steel.
 */

/** A metre a second, in km/h: the view says every wind in km/h, one unit on the screen. */
const KMH_PER_MS = 3.6;
export const kmhOf = (ms: number): number => Math.round(ms * KMH_PER_MS);
/** A wind typed or said in km/h, as a frame's limits keep it. */
export const msOfKmh = (kmh: number): number => kmh / KMH_PER_MS;

/** Two sources that agree on fewer of 100 hours than this: the wind's sides are not drawn. */
export const WIND_AGREE_LEAST = 60;

/** The eight ways a wind is named by, clockwise from north. */
export const WIND_WAYS = [
  'north',
  'north_east',
  'east',
  'south_east',
  'south',
  'south_west',
  'west',
  'north_west',
] as const;
export type WindWay = (typeof WIND_WAYS)[number];

const FULL_TURN = 360;
const WAY_DEG = FULL_TURN / WIND_WAYS.length;

/** The way a compass bearing is named by, clockwise from north. */
export const windWayOf = (deg: number): WindWay =>
  WIND_WAYS[
    Math.round((((deg % FULL_TURN) + FULL_TURN) % FULL_TURN) / WAY_DEG) % WIND_WAYS.length
  ] as WindWay;

interface Side {
  readonly share: number;
}

/** The side most hours come from, by its place among the sides; -1 with none. */
export function windTopOf(sides: readonly Side[]): number {
  let top = -1;
  sides.forEach((side, at) => {
    if (top === -1 || side.share > (sides[top] as Side).share) top = at;
  });
  return top;
}

/** A side's share with the two beside it: "from the west or close beside it". */
export function windNearOf(sides: readonly Side[], at: number): number {
  const n = sides.length;
  if (n === 0) return 0;
  return [-1, 0, 1].reduce((sum, step) => sum + (sides[(at + step + n) % n]?.share ?? 0), 0);
}

/** A second wind is named where it brings at least this share of the hours the first one does. */
const SECOND_SHARE = 0.25;

/**
 * The second wind: the side at least a quarter turn from the first with the most hours near it; `null`
 * where it brings less than a quarter of what the first does, so a calm side is never named.
 */
export function windSecondOf(sides: readonly Side[], top: number): number | null {
  const n = sides.length;
  const apart = n / 4;
  const first = windNearOf(sides, top);
  let best: number | null = null;
  for (let at = 0; at < n; at += 1) {
    const turn = Math.min(Math.abs(at - top), n - Math.abs(at - top));
    if (turn < apart) continue;
    if (best === null || windNearOf(sides, at) > windNearOf(sides, best)) best = at;
  }
  return best !== null && windNearOf(sides, best) >= first * SECOND_SHARE ? best : null;
}

/** A band of the code's wind, in km/h: one speed, or the two the source joins, and its share. */
export interface CodeWindBand {
  readonly kmh: readonly number[];
  readonly share: number;
}

/** The least and the highest speed the code names for a district, km/h: one alone names both. */
export interface CodeWindRange {
  readonly lowKmh: number;
  readonly highKmh: number;
}

/** The code's wind of a district: its range, and each band, the band of most of the district first. */
export interface CodeWind extends CodeWindRange {
  readonly bands: readonly CodeWindBand[];
}

/**
 * The code's wind of a district as every screen says it; `null` where the code names no speed. The app
 * works with the highest (`highKmh`).
 */
export function codeWindOf(
  given: readonly { readonly ms: readonly number[]; readonly share: number }[],
): CodeWind | null {
  const bands = given
    .map((band) => ({
      kmh: [...new Set(band.ms.map(kmhOf))].sort((a, b) => a - b),
      share: band.share,
    }))
    .sort((a, b) => b.share - a.share);
  const speeds = bands.flatMap((band) => band.kmh);
  if (speeds.length === 0) return null;
  return { lowKmh: Math.min(...speeds), highKmh: Math.max(...speeds), bands };
}

/** A metre of steel grows this many mm for each degree it warms (IS 800: 12 millionths of its length). */
export const STEEL_GROWS_MM_A_METRE = 0.012;
/** Metal in the summer sun stands this far over the air, °C (EN 1991-1-5). */
export const SUN_ON_METAL_C = 30;

/** Steel in the summer sun, from the hottest air, °C. */
export const steelInSunC = (highC: number): number => highC + SUN_ON_METAL_C;

/** How much a bar grows, mm, from the coldest night to steel in the summer sun. */
export const barGrowthMm = (lengthM: number, lowC: number, highC: number): number =>
  lengthM * STEEL_GROWS_MM_A_METRE * (steelInSunC(highC) - lowC);

/** A litre a millimetre on each square metre; the sum is said with two figures, as a person says it. */
export function rainLitresOf(areaM2: number, mm: number): number {
  const litres = areaM2 * mm;
  if (!(litres > 0)) return 0;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(litres)) - 1);
  return Math.round(litres / step) * step;
}

/** What is told of a fact; `null`: read, and nobody knows it; `'unread'`: it is not read yet, or its read failed. */
export type FactTold<Value> = Value | null | 'unread';

/** What the weather of a site says, a fact by its key; `asking`: some are still on their way. */
interface WeatherSaid<Fact extends { readonly key: string; readonly value: unknown }> {
  readonly asking: boolean;
  readonly facts: readonly Fact[];
}

/** The code's facts come from the market's pack at once: one with no value is never one still coming. */
const FROM_THE_PACK: ReadonlySet<string> = new Set(['code_wind', 'quake_zone', 'rain_hour']);

/** One fact of the weather; `null`: nobody knows it, `'unread'`: it is still on its way. */
export function weatherTold<
  Fact extends { readonly key: string; readonly value: unknown },
  Key extends Fact['key'],
>(
  /** `null`: the weather is not read. */
  said: WeatherSaid<Fact> | null,
  key: Key,
): FactTold<NonNullable<Extract<Fact, { readonly key: Key }>['value']>> {
  type Mine = Extract<Fact, { readonly key: Key }>;
  if (said === null) return 'unread';
  const { asking, facts } = said;
  const fact = facts.find((each): each is Mine => each.key === key);
  if (fact?.value != null) return fact.value as NonNullable<Mine['value']>;
  return asking && (fact === undefined || !FROM_THE_PACK.has(key)) ? 'unread' : null;
}

/** Who printed one fact of the weather; `null`: it is not read. */
export const weatherSource = <
  Fact extends { readonly key: string; readonly value: unknown; readonly source: string },
>(
  said: WeatherSaid<Fact> | null,
  key: Fact['key'],
): string | null => said?.facts.find((each) => each.key === key)?.source ?? null;
