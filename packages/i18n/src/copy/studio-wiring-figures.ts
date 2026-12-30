import {
  type BreakerKind,
  type FormatPack,
  type MeasurementSystem,
  type NumberOptions,
  packLabel,
  type UiLanguage,
} from '@raylinea/domain';

/** What the market itself calls a thing, in the reader's language: its pack's words, never ours. */
export interface MarketNames {
  /** The box of a string's isolators and SPDs, and the one of the breakers: "DCDB" and "ACDB". */
  readonly dcBox: string;
  readonly acBox: string;
  readonly powerCompany: string;
}

export const marketNamesOf = ({ wiring }: FormatPack, language: UiLanguage): MarketNames => ({
  dcBox: packLabel(wiring.boxNames.dc, language),
  acBox: packLabel(wiring.boxNames.ac, language),
  powerCompany: packLabel(wiring.powerCompany.name, language),
});

/** The kinds of breaker, as the trade writes them in every language. */
export const BREAKER_NAME: Readonly<Record<BreakerKind, string>> = {
  mcb: 'MCB',
  mccb: 'MCCB',
  acb: 'ACB',
};

/**
 * How the Wiring step's lines get their figures: a page hands one of these, made from its reader's own format
 * (`wiringFiguresOf`), and the words only place what it gives. A unit (kW, A, mm², °C) is never translated.
 */
export interface WiringFigures {
  readonly names: MarketNames;
  readonly number: (value: number) => string;
  readonly kw: (value: number) => string;
  /** The size of panels: an inverter's is `kw`. */
  readonly kwp: (value: number) => string;
  readonly kwh: (value: number) => string;
  readonly amps: (value: number) => string;
  readonly percent: (value: number) => string;
  /** A percent that is only near: a whole number. */
  readonly about: (value: number) => string;
  readonly celsius: (value: number) => string;
  /** A cable's way, or how far a thing stands. */
  readonly metres: (value: number) => string;
  readonly km: (value: number) => string;
  readonly mm2: (value: number) => string;
  readonly ohm: (value: number) => string;
}

/** What prints a number, one with a unit, and a length in the reader's units, for the market. */
interface FiguresFormat {
  readonly number: (value: number, options?: NumberOptions) => string;
  readonly withUnit: (value: number, unit: string, options?: NumberOptions) => string;
  readonly length: (metres: number, units: MeasurementSystem, digits?: number) => string;
}

const ONE_DIGIT = { maximumFractionDigits: 1 } as const;
/** A percent keeps its place while it moves: `1.0 %`, never `1 %` between `0.9 %` and `1.1 %`. */
const TO_A_TENTH = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
/** From here a cable's way is said in whole metres. */
const WHOLE_FROM_M = 10;

export const wiringFiguresOf = (
  format: FiguresFormat,
  units: MeasurementSystem,
  names: MarketNames,
): WiringFigures => ({
  names,
  number: (value) => format.number(value, { maximumFractionDigits: value < WHOLE_FROM_M ? 2 : 0 }),
  kw: (value) => format.withUnit(value, 'kW', ONE_DIGIT),
  kwp: (value) => format.withUnit(value, 'kWp', ONE_DIGIT),
  kwh: (value) => format.withUnit(value, 'kWh', ONE_DIGIT),
  amps: (value) => format.withUnit(value, 'A', ONE_DIGIT),
  percent: (value) => format.withUnit(value, '%', TO_A_TENTH),
  about: (value) => format.withUnit(Math.max(1, Math.round(value)), '%'),
  celsius: (value) => format.withUnit(value, '°C', ONE_DIGIT),
  metres: (value) => format.length(value, units, value < WHOLE_FROM_M ? 1 : 0),
  km: (value) => format.withUnit(Math.round(value), 'km'),
  mm2: (value) => format.withUnit(value, 'mm²', ONE_DIGIT),
  ohm: (value) => format.withUnit(value, 'Ω', ONE_DIGIT),
});

/** The name of the box that a board is called by (`boardCalled`): a DCDB's own, and an AC box's for all others. */
export const boxNamed = (called: string, { names }: Pick<WiringFigures, 'names'>): string =>
  called === 'dcdb' ? names.dcBox : names.acBox;
