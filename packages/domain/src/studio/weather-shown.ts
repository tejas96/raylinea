/*
 * What the weather view of the Structure step works out from the facts of a place (`T-M05-005`): the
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

/** The code's wind bands in km/h, the band that covers most of the district first. */
export function codeWindBandsOf(
  bands: readonly { readonly ms: readonly number[]; readonly share: number }[],
): CodeWindBand[] {
  return bands
    .map((band) => ({
      kmh: [...new Set(band.ms.map(kmhOf))].sort((a, b) => a - b),
      share: band.share,
    }))
    .sort((a, b) => b.share - a.share);
}

/** Every speed of the code's wind bands in km/h, once each, the least first: one line says them all. */
export const codeWindKmhOf = (bands: readonly { readonly ms: readonly number[] }[]): number[] =>
  [...new Set(bands.flatMap((band) => band.ms).map(kmhOf))].sort((a, b) => a - b);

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
