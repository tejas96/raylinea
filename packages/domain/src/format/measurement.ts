import { formatNumber, type Numberish, type NumberOptions } from './number';
import type { FormatPack, MeasurementSystem } from './pack';

/**
 * The ONE measurement implementation.
 *
 * The unit symbol is never translated and never separates from its value — `4.2 m`
 * reads `4.2 m` in Marathi, joined by a non-breaking space so a narrow card cannot split it.
 */

export const METRES_PER_FOOT = 0.3048;
/** NON-BREAKING: the rule forbids a value and its unit separating across a line. */
const NBSP = '\u00a0';

/** A figure whose unit is the same for every reader — `585 W`, `24 kWp`, `34.5 kg` — kept on one line. */
export const formatWithUnit = (
  pack: FormatPack,
  value: Numberish,
  unit: string,
  options?: NumberOptions,
): string => `${formatNumber(pack, value, options)}${NBSP}${unit}`;

/**
 * A length held in METRES, rendered in the reader's system. Storage stays metric always, so
 * the preference is a rendering decision and never reaches a stored value.
 */
export function formatLength(
  pack: FormatPack,
  metres: number,
  system: MeasurementSystem = pack.measurementSystem,
  digits = 1,
): string {
  const imperial = system === 'imperial';
  const value = imperial ? metres / METRES_PER_FOOT : metres;
  return `${formatNumber(pack, value, { maximumFractionDigits: digits })}${NBSP}${imperial ? 'ft' : 'm'}`;
}

const SQUARE_FEET_PER_SQUARE_METRE = 1 / (METRES_PER_FOOT * METRES_PER_FOOT);
/**
 * An area held in square metres, in the reader's system, whole unless `digits` asks for more places:
 * `66 m²`, `706 sq ft`.
 */
export function formatArea(
  pack: FormatPack,
  squareMetres: number,
  system: MeasurementSystem = pack.measurementSystem,
  digits = 0,
): string {
  if (system === 'imperial') {
    const feet = formatNumber(pack, squareMetres * SQUARE_FEET_PER_SQUARE_METRE, {
      maximumFractionDigits: digits,
    });
    return `${feet}${NBSP}sq${NBSP}ft`;
  }
  return `${formatNumber(pack, squareMetres, { maximumFractionDigits: digits })}${NBSP}m²`;
}

/** A temperature held in degrees Celsius, in the reader's system: `21 °C`, `70 °F`. */
export function formatTemperature(
  pack: FormatPack,
  celsius: number,
  system: MeasurementSystem = pack.measurementSystem,
  digits = 0,
): string {
  const isImperial = system === 'imperial';
  const value = isImperial ? celsius * 1.8 + 32 : celsius;
  return formatWithUnit(pack, value, isImperial ? '°F' : '°C', { maximumFractionDigits: digits });
}
