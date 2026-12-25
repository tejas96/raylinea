import type { CodeWindRange, MeasurementSystem } from '@raylinea/domain';
import type { CodeWindFigures, StudioWeatherWords } from '@raylinea/i18n';
import type { MarketFormat } from '@raylinea/ui';

/**
 * The weather's figures as a reader reads them: each in the reader's grouping with its
 * unit, km/h, km, mm, °C, %, one unit a screen; a length of the roof or the steel in the reader's m or ft.
 */

export interface Say {
  readonly words: StudioWeatherWords;
  readonly format: MarketFormat;
  readonly units: MeasurementSystem;
}

/** A length of the roof or the steel, as the steel's own marks say it: `2.40 m`, `7′ 10″`. */
export const length = ({ format, units }: Say, metres: number): string =>
  format.steelLength(metres, units);

/** A speed already in whole km/h: the one way every screen says a wind. */
export const speed = ({ format }: Pick<Say, 'format'>, value: number): string =>
  format.withUnit(value, 'km/h');

export const km = ({ format }: Say, value: number): string => format.withUnit(value, 'km');
export const mm = ({ format }: Say, value: number): string => format.withUnit(value, 'mm');
export const celsius = ({ format }: Say, value: number): string => format.withUnit(value, '°C');
export const percent = ({ format }: Say, value: number): string => format.withUnit(value, '%');

/** The code's wind of the district as its words take it: its lowest and its highest, or its one speed. */
export function codeWindFigures(
  format: MarketFormat,
  { lowKmh, highKmh }: CodeWindRange,
): CodeWindFigures {
  const high = speed({ format }, highKmh);
  return lowKmh === highKmh ? { high } : { low: format.number(lowKmh), high };
}

/** One speed of the code, or the two the source joins: "140 or 158 km/h". */
export function bandWind(say: Say, speeds: readonly number[]): string {
  const [low, high] = [speeds[0] ?? 0, speeds.at(-1) ?? 0];
  if (low === high) return speed(say, low);
  return say.words.storm.either(say.format.number(low), speed(say, high));
}

/** The wind's slowest to fastest hours from a side, or the one speed where both round alike: never "19 to 19 km/h". */
export function windSpeeds(say: Say, lowKmh: number, highKmh: number): string {
  if (lowKmh === highKmh) return speed(say, highKmh);
  return say.words.all.range(say.format.number(lowKmh), speed(say, highKmh));
}

/** A growth of a few millimetres keeps one decimal under 1 mm, so it never reads as none. */
export const growth = ({ format }: Say, value: number): string =>
  format.withUnit(value, 'mm', { maximumFractionDigits: value < 1 ? 1 : 0 });

/** A 3D mark's words: the longest bar's growth, the snow's depth. */
export const barMarkOf = (say: Say, lengthM: number, growthMm: number): string =>
  say.words.heat.mark(length(say, lengthM), growth(say, growthMm));
