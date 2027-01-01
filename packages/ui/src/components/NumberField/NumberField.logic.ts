import type { TranslatedText } from '@raylinea/contracts';
import {
  decimalMarkOf,
  type FormatPack,
  formatNumber,
  readAmount,
  readFigure,
  westernDigits,
} from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { MarketFormat } from '../../utils/format';

/**
 * NumberField's commit rules, once.
 *
 * Empty or invalid NEVER commits: the field restores the last good value rather than writing a
 * broken one into a 3D model. Out of range has two answers and the caller picks one:
 * `clamp` announces the nearest legal value ("Rounded up to the 0.3 m minimum"), `refuse` writes
 * nothing and states the constraint — because an amount is a record of something
 * that happened, and a clamp puts a figure into a ledger that nobody typed.
 */

import type { OutOfRangeMode } from './NumberField.types';

/** What says how the company's market writes a figure. */
type Marks = Pick<FormatPack, 'locale'>;

/** A figure with no grouping and the market's own decimal mark: `405.5`, and `405,5` in Germany. */
const plainly = (pack: Marks, value: number) => String(value).replace('.', decimalMarkOf(pack));

/**
 * A money figure while its field rests: whole rupees grouped as the market writes them, paise kept
 * — to the minor unit — wherever the figure has them, so the field never reads a rounded amount.
 * No symbol: the field's adornment carries it (`CurrencyMark`), and a second read "₹ | ₹14,900".
 */
export function restingMoney(format: Pick<MarketFormat, 'pack'>, figure: number): string {
  const digits = Number.isInteger(figure) ? 0 : format.pack.minorUnitDigits;
  return formatNumber(format.pack, figure, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * The figure as it is edited: a plain number, with no grouping; an unset field edits as nothing.
 * A field with a `precision` shows its figure to that many places: a figure the server worked out
 * (405.52799999999996 kWh) reads as the field would commit it (406), never as a float. Only shown —
 * the figure is sent again only when the person changes the text (`useNumberFieldDraft`).
 */
export function displayNumber(pack: Marks, value: number | undefined, precision?: number): string {
  if (value === undefined) return '';
  return plainly(pack, precision === undefined ? value : Number(value.toFixed(precision)));
}

/** The spoken representation of a bound: "0.3 m", "90°", "2500". A figure never parts from its unit. */
export function formatBound(pack: Marks, value: number, currency: boolean, unit?: string): string {
  const shown = plainly(pack, value);
  if (currency || unit === undefined) return shown;
  return unit === '°' ? `${shown}°` : `${shown}\u00a0${unit}`;
}

/** The constraint a refusal states, by the bounds the field has. An amount and any other value differ. */
const REFUSED = {
  amount: {
    between: 'number.amountBetween',
    atLeast: 'number.amountAtLeast',
    atMost: 'number.amountAtMost',
    outOfRange: 'number.amountOutOfRange',
  },
  value: {
    between: 'number.valueBetween',
    atLeast: 'number.valueAtLeast',
    atMost: 'number.valueAtMost',
    outOfRange: 'number.valueOutOfRange',
  },
} as const;

/** "12 can't be recorded — the amount has to be 1 or more": the component owns the constraint and stops there. */
function refusalOf(
  n: number,
  { pack, t, currency, unit, min, max }: NumberCommitInput,
): TranslatedText {
  const said = REFUSED[currency ? 'amount' : 'value'];
  const shown = (bound: number) => formatBound(pack, bound, currency, unit);
  const figure = shown(n);
  if (min !== undefined && max !== undefined) {
    return t(said.between, { figure, min: shown(min), max: shown(max) });
  }
  if (min !== undefined) return t(said.atLeast, { figure, min: shown(min) });
  if (max !== undefined) return t(said.atMost, { figure, max: shown(max) });
  return t(said.outOfRange, { figure });
}

export type NumberCommit =
  | { kind: 'restore' }
  | { kind: 'refuse'; constraint: TranslatedText }
  | { kind: 'accept'; value: number; correction: TranslatedText | null };

export interface NumberCommitInput {
  pack: Marks;
  draft: string;
  /** The last good value — what a restore returns to; none on an unset field. */
  value: number | undefined;
  min?: number;
  max?: number;
  precision?: number;
  currency: boolean;
  unit?: string;
  outOfRange: OutOfRangeMode;
  /** `NumberFieldProps.readAs`. */
  readAs?: (typed: number) => number;
  t: Translate;
}

function correctionFor(
  bound: number,
  kind: 'min' | 'max',
  input: NumberCommitInput,
): TranslatedText {
  const shown = { bound: formatBound(input.pack, bound, input.currency, input.unit) };
  return input.t(kind === 'min' ? 'number.roundedUp' : 'number.capped', shown);
}

/**
 * The figure a draft holds — the whole draft or nothing (`NaN`): grouping a person typed or kept
 * from the resting money text ("1,50,000", a space, a no-break space) is dropped first, and then
 * every character must be part of the number. `parseFloat` read "30,00,0000" as 30 and saved a
 * figure never typed. In a money field the market's grouping mark always groups; elsewhere it may be
 * the decimal mark (`readFigure`).
 */
export function draftFigureOf(pack: Marks, draft: string, currency: boolean): number {
  return (currency ? readAmount(pack, draft) : readFigure(pack, draft)) ?? Number.NaN;
}

/**
 * What a figure field keeps of what was typed: digits — those of a Hindi or Marathi keyboard too, as
 * 0 to 9 —, grouping, one decimal mark, and a leading minus. A letter or a second one is not taken. The
 * minus is, in every field: one that takes no figure below zero refuses −5, and never reads it as 5.
 */
export function typedFigureOf(pack: Marks, edited: string): string {
  const decimalMark = decimalMarkOf(pack);
  let markSeen = false;
  let kept = '';
  for (const character of westernDigits(edited)) {
    if (character === decimalMark) {
      if (!markSeen) kept += character;
      markSeen = true;
    } else if (/[0-9.,\s\u00a0\u202f]/.test(character)) kept += character;
    else if (character === '-' && kept === '') kept += character;
  }
  return kept;
}

/** The whole of blur/Enter, as a decision the field only has to render. */
export function commitDraft(input: NumberCommitInput): NumberCommit {
  const { pack, draft, min, max, precision, outOfRange, currency, readAs } = input;
  const typed = draftFigureOf(pack, draft, currency);
  if (draft.trim() === '' || !Number.isFinite(typed)) return { kind: 'restore' };
  const n = readAs === undefined ? typed : readAs(typed);

  const below = min !== undefined && n < min;
  const above = max !== undefined && n > max;

  /* REFUSE: the last good value returns, the constraint is stated in place, and nothing the
     person did not type is written. */
  if (outOfRange === 'refuse' && (below || above)) {
    return { kind: 'refuse', constraint: refusalOf(n, input) };
  }

  let v = n;
  let correction: TranslatedText | null = null;
  if (below && min !== undefined) {
    v = min;
    correction = correctionFor(min, 'min', input);
  }
  if (above && max !== undefined) {
    v = max;
    correction = correctionFor(max, 'max', input);
  }
  if (precision !== undefined) v = Number(v.toFixed(precision));
  return { kind: 'accept', value: v, correction };
}

/**
 * One press of +/− or ArrowUp/ArrowDown — always inside the bounds, never a refusal. From an unset
 * field a press is one step from 0, and the bounds then hold it: with a floor the first press lands
 * on the floor, the first figure a person would reach for.
 */
export function nudgeValue(opts: {
  pack: Marks;
  draft: string;
  value: number | undefined;
  direction: 1 | -1;
  step: number;
  min?: number;
  max?: number;
  precision?: number;
  currency: boolean;
}): number {
  const { pack, draft, value, direction, step, min, max, precision, currency } = opts;
  const base = draftFigureOf(pack, draft, currency);
  let v = (Number.isFinite(base) ? base : (value ?? 0)) + direction * step;
  if (min !== undefined) v = Math.max(min, v);
  if (max !== undefined) v = Math.min(max, v);
  if (precision !== undefined) v = Number(v.toFixed(precision));
  return v;
}
