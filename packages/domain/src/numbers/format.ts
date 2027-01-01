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
  const isTaken = written.length <= rule.maxLength && new RegExp(rule.pattern).test(written);
  return isTaken ? null : 'notAllowed';
}
