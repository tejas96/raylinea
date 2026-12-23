/**
 * How the Wiring step's lines get their figures (`T-M05-006`): the page hands one of these, made from the
 * reader's own format, and the words only place what it gives. A unit (kW, A, mm², °C) is never translated.
 */
export interface WiringFigures {
  readonly number: (value: number) => string;
  readonly kw: (value: number) => string;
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
