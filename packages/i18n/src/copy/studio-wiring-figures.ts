import { type BreakerKind, type FormatPack, packLabel, type UiLanguage } from '@raylinea/domain';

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
 * How the Wiring step's lines get their figures: the page hands one of these, made from the
 * reader's own format, and the words only place what it gives. A unit (kW, A, mm², °C) is never translated.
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

/** The name of the box that a board is called by (`boardCalled`): a DCDB's own, and an AC box's for all others. */
export const boxNamed = (called: string, { names }: Pick<WiringFigures, 'names'>): string =>
  called === 'dcdb' ? names.dcBox : names.acBox;
