import type { PaperNumberRule } from '../company/pack';
import type { NumberFormat } from './kinds';
import type { MoneyYear } from './money-year';

export const NUMBER_PATTERN_MAX = 40;
export const NUMBER_DIGITS_MAX = 8;
/** The most a running number can be: what the store counts to. */
export const RUNNING_NUMBER_MAX = 99_999_999;

const NUMBER = '{number}';
const YEAR = '{year}';
/** What a company may write round the parts. */
const LITERAL = /^[\p{L}\p{N}/_.&-]*$/u;

export type NumberFormatProblem =
  | 'noNumber'
  | 'wrongSign'
  | 'tooLong'
  /** More signs than the market's rule for a tax paper takes. */
  | 'longerThanAllowed'
  /** Numbers that start again each year need the year, or one would come twice. */
  | 'noYear'
  /** The market's rule for the number of a tax paper does not take it. */
  | 'notAllowed';

/** The whole number of a paper: `INV/26-27/0042`. */
export function paperNumber(format: NumberFormat, running: number, year: MoneyYear): string {
  return format.pattern
    .replace(YEAR, year.label)
    .replace(NUMBER, String(running).padStart(format.digits, '0'));
}

/** The period a number is counted in. A format that never starts again has one for all time. */
export function numberPeriod(format: NumberFormat, year: MoneyYear): string {
  return format.restarts === 'never' ? 'all' : String(year.startYear);
}

/**
 * What is wrong with a format, or `null`. `next` is the running number it goes on with, so that a market's
 * limit is held against a real number.
 */
export function numberFormatProblem(
  format: NumberFormat,
  next: { readonly running: number; readonly year: MoneyYear },
  rule: PaperNumberRule | null,
): NumberFormatProblem | null {
  const { pattern, restarts } = format;
  const literal = pattern.replace(NUMBER, '').replace(YEAR, '');
  if (!pattern.includes(NUMBER)) return 'noNumber';
  if (!LITERAL.test(literal)) return 'wrongSign';
  if (pattern.length > NUMBER_PATTERN_MAX) return 'tooLong';
  if (restarts === 'moneyYear' && !pattern.includes(YEAR)) return 'noYear';
  if (rule === null) return null;
  const written = paperNumber(format, next.running, next.year);
  if (written.length > rule.maxLength) return 'longerThanAllowed';
  return new RegExp(rule.pattern).test(written) ? null : 'notAllowed';
}

/** What may stand between the parts of a number. */
export const NUMBER_SIGNS = ['/', '-', ''] as const;
export type NumberSign = (typeof NUMBER_SIGNS)[number];

/** A pattern as a person sets it: its first letters, and the sign between its parts. */
export interface NumberLook {
  readonly letters: string;
  readonly sign: NumberSign;
}

export function numberLookOf({ pattern }: Pick<NumberFormat, 'pattern'>): NumberLook {
  const [ahead = ''] = pattern.split('{');
  const between = pattern
    .replace(/\{\w+\}/gu, ' ')
    .trim()
    .slice(-1);
  const sign = NUMBER_SIGNS.find((each) => each !== '' && each === (ahead.slice(-1) || between));
  return { letters: sign === undefined ? ahead : ahead.slice(0, -1), sign: sign ?? '' };
}

/** The year stands in it where the numbers start again each year, or one would come twice. */
export function numberPatternOf(
  { letters, sign }: NumberLook,
  restarts: NumberFormat['restarts'],
): string {
  const parts = [letters, restarts === 'moneyYear' ? YEAR : '', NUMBER];
  return parts.filter((part) => part !== '').join(sign);
}

/** Whether two kinds of paper could carry the same number: their letters and signs are the same. */
export function areNumbersAlike(one: NumberFormat, other: NumberFormat): boolean {
  return one.pattern.toUpperCase() === other.pattern.toUpperCase();
}
