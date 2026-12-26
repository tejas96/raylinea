import {
  lengthTyped,
  type MeasurementSystem,
  type NumberTyped,
  type RowNumber,
  type RowNumberShown,
  type RowShade,
} from '@raylinea/domain';

/** Tilt and gaps of the row in hand, as the screen draws them. */

/** The sheet as the screen draws it. */
export interface RowNumbersView {
  readonly numbers: readonly RowNumberShown[];
  readonly forAll: boolean;
  /**
   * Whether a row in hand shades the next at midwinter, or stands in the shade of the one before it; `null`
   * where that has no meaning. `heater`: one stands on the sun side of a solar water heater, nearer than its own top edge's winter gap.
   */
  readonly shade: (RowShade & { readonly heater: boolean }) | null;
  /** The panels these numbers stand on a tall frame, and how high: an engineer signs it. */
  readonly tall: { readonly count: number; readonly lowM: number } | null;
  /** Too high for the blocks their roof's rows stand on: bolts hold them. */
  readonly tooHighForBlocks: boolean;
  /** The site lies south of the equator: its shortest day is in June. */
  readonly southern: boolean;
  /** It lies flat on a sloped side: its height is over the roof, and it has no tilt of its own. */
  readonly sloped: boolean;
}

export interface RowNumberMoves {
  readonly slideNumber: (key: RowNumber, value: number) => void;
  readonly keepNumber: () => void;
  readonly setNumber: (key: RowNumber, value: number) => void;
  readonly useForAll: (on: boolean) => void;
}

const MM_PER_M = 1_000;
const INCHES_PER_M = 1 / 0.0254;

/** A number as its box takes it: degrees, a length, and the small gap in millimetres or inches. */
export function rowNumberTyped(
  { key, value, min, max, step }: RowNumberShown,
  units: MeasurementSystem,
): NumberTyped {
  if (key === 'tilt') {
    return { of: 'figure', ...{ value, min, max, step }, unit: '°', back: (typed) => typed };
  }
  if (key !== 'gap') return lengthTyped(value, { min, max }, units);
  const per = units === 'imperial' ? INCHES_PER_M : MM_PER_M;
  const shown = (metres: number) => Math.round(metres * per * 10) / 10;
  return {
    of: 'figure',
    ...{ value: shown(value), min: shown(min), max: shown(max) },
    step: units === 'imperial' ? 0.1 : step * per,
    unit: units === 'imperial' ? 'in' : 'mm',
    back: (typed) => typed / per,
  };
}
