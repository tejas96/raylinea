import {
  type FormatPack,
  formatArea,
  formatLength,
  formatNumber,
  formatRoofLength,
  formatSteelLength,
  formatWithUnit,
  kmhOf,
  kwpShown,
  METRES_PER_FOOT,
  type MeasurementSystem,
  type UiLanguage,
} from '@raylinea/domain';
import { marketNamesOf, wiringFiguresOf } from './studio-wiring-figures';

/** A length on a drawing is written to the centimetre. */
const TO_THE_CM = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
/** A place on the earth, to about a metre. */
const PLACE = { minimumFractionDigits: 5, maximumFractionDigits: 5 };
const TENTHS = { maximumFractionDigits: 1 };
const ONE_TENTH = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
const HUNDREDTHS = { maximumFractionDigits: 2 };

/** The figures the drawings' words place, in the market's own format and units. */
export const drawingFiguresOf = (
  pack: FormatPack,
  language: UiLanguage,
  units: MeasurementSystem,
) => {
  const names = marketNamesOf(pack, language);
  const number = (value: number) => formatNumber(pack, value);
  const wholeBearing = (degrees: number) => number(Math.round(degrees) % 360);
  /** With no unit in metres: a note of the sheet names it. */
  const length = (metres: number) =>
    units === 'imperial'
      ? formatSteelLength(pack, metres, units)
      : formatNumber(pack, metres, TO_THE_CM);
  return {
    ...{ pack, units, number, length },
    /** Feet and inches name themselves. */
    lengthUnit: (metres: number) =>
      units === 'imperial' ? length(metres) : formatRoofLength(pack, metres, units, false),
    /** A scale bar counts in whole ones of it. */
    oneM: units === 'imperial' ? METRES_PER_FOOT : 1,
    area: (squareMetres: number) => formatArea(pack, squareMetres, units, 1),
    unit: (value: number, unit: string, digits: { readonly maximumFractionDigits: number }) =>
      formatWithUnit(pack, value, unit, digits),
    kwp: (kw: number) => formatWithUnit(pack, kwpShown(kw), 'kWp', TENTHS),
    kw: (kw: number) => formatWithUnit(pack, kw, 'kW', HUNDREDTHS),
    kwhTenths: (kwh: number) => formatWithUnit(pack, kwh, 'kWh', TENTHS),
    volts: (volts: number, digits = 0) =>
      formatWithUnit(pack, volts, 'V', { maximumFractionDigits: digits }),
    amps: (amps: number, digits = 0) =>
      formatWithUnit(pack, amps, 'A', { maximumFractionDigits: digits }),
    times: (value: number) =>
      formatNumber(pack, value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    percent: (percent: number) => `${formatNumber(pack, percent, ONE_TENTH)} %`,
    metres: (metres: number) =>
      units === 'imperial'
        ? length(metres)
        : formatWithUnit(pack, metres, 'm', { maximumFractionDigits: metres < 10 ? 1 : 0 }),
    kwh: (kwh: number) => formatWithUnit(pack, kwh, 'kWh'),
    watt: (watt: number) => formatWithUnit(pack, watt, 'W', TENTHS),
    degrees: (degrees: number) => `${formatNumber(pack, degrees, TENTHS)}°`,
    /** A bearing, whole; `wholeBearing`: for a message that has the sign itself. */
    bearing: (degrees: number) => `${wholeBearing(degrees)}°`,
    wholeBearing,
    /** The market's code gives metres a second, a person reads kilometres an hour. */
    wind: (ms: number) => `${formatWithUnit(pack, ms, 'm/s', TENTHS)} (${number(kmhOf(ms))} km/h)`,
    celsius: (degrees: number) => formatWithUnit(pack, degrees, '°C', { maximumFractionDigits: 0 }),
    place: (degrees: number) => formatNumber(pack, degrees, PLACE),
    names,
    /** What the words of the Wiring step place: as its own screen has it. */
    wiring: wiringFiguresOf(
      {
        number: (value, options) => formatNumber(pack, value, options),
        withUnit: (value, unit, options) => formatWithUnit(pack, value, unit, options),
        length: (metres, system, digits) => formatLength(pack, metres, system, digits),
      },
      units,
      names,
    ),
  };
};
export type DrawingFigures = ReturnType<typeof drawingFiguresOf>;
