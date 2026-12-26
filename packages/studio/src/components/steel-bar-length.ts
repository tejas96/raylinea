import type { MeasurementSystem } from '@raylinea/domain';
import type { MarketFormat } from '@raylinea/ui';

/** A stock bar's length to the centimetre at most, so a whole one reads plainly. */
const STOCK_DIGITS = 2;

/**
 * The length of the bars to buy, as the bar and Parts say it under their count ("55 bars of 6 m"):
 * in metres with no trailing zeros, in feet as every other length of the steel reads (`19′ 8″`).
 */
export const stockLength = (
  format: MarketFormat,
  metres: number,
  units: MeasurementSystem,
): string =>
  units === 'imperial'
    ? format.steelLength(metres, units)
    : format.withUnit(metres, 'm', { maximumFractionDigits: STOCK_DIGITS });
