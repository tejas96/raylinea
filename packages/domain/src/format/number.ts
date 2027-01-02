import { decimalPoints, westernDigits } from './digits';
import type { FormatPack } from './pack';

/**
 * The ONE non-money number implementation — a kWh figure, a panel count, a percentage.
 *
 * It renders through the MARKET's grouping, not the reader's language, in Latin digits
 * always. Money shares this grouping and this compact ladder and adds a currency on
 * top; it never re-derives either.
 */

/** Everything a caller can hand a formatter at runtime, including from untyped code. */
export type Numberish = number | string | null | undefined;

/** A blank, a null or a non-number renders as nothing — never as `NaN` on a screen. */
export function isRenderableNumber(value: Numberish): value is number | string {
  return value !== null && value !== undefined && value !== '' && !Number.isNaN(Number(value));
}

const GROUPING = /[,\s\u00a0\u202f]/g;

type Locale = Pick<FormatPack, 'locale'>;

/** What the market writes between a whole part and its fraction: a point or a comma. */
export function decimalMarkOf(pack: Locale): string {
  return numberFormatOf(pack.locale, { minimumFractionDigits: 1 }).format(1.1).charAt(1);
}

/** A typed text with its marks as a market of the decimal point writes them: `1.234,5` is `1,234.5`. */
function pointMarked(pack: Locale, text: string): string {
  if (decimalMarkOf(pack) === '.') return text;
  return text.replace(/[.,]/g, (mark) => (mark === '.' ? ',' : '.'));
}

/** A grouping mark behind the decimal mark: `1,234.5` typed in Germany. It is never read as 1.2345. */
const MIXED_MARKS = /\..*,/;

function figureOf(marked: string): number | null {
  const plain = marked.replace(GROUPING, '');
  const figure = Number(plain);
  return plain === '' || MIXED_MARKS.test(marked) || !Number.isFinite(figure) ? null : figure;
}

/**
 * A figure as a person types it, money left out: the digits of any keyboard the app speaks, and the marks
 * of the market. The market's grouping mark alone counts as the decimal mark where it can group nothing
 * (`decimalPoints`: `4,5` is 4.5 in India, and `4.5` in Germany); every other one is grouping. The whole
 * text is the figure, or it is `null`: nothing is read out of its middle.
 */
export function readFigure(pack: Locale, typed: string): number | null {
  const marked = pointMarked(pack, westernDigits(typed).trim());
  return figureOf(decimalPoints(marked));
}

/** An amount of money as a person types it: the market's grouping mark always groups. */
export function readAmount(pack: Locale, typed: string): number | null {
  return figureOf(pointMarked(pack, westernDigits(typed).trim()));
}

export interface NumberOptions {
  readonly minimumFractionDigits?: number;
  readonly maximumFractionDigits?: number;
}

const formatters = new Map<string, Intl.NumberFormat>();

/**
 * The one formatter of a locale and its options, made once: making one costs far more than a figure
 * printed with it, and a screen of parts prints hundreds.
 */
export function numberFormatOf(
  locale: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = JSON.stringify([locale, options]);
  const made = formatters.get(key) ?? new Intl.NumberFormat(locale, options);
  formatters.set(key, made);
  return made;
}

/** The default ceiling on decimals. A caller that asks for more, or for a floor, overrides it. */
const DEFAULT_MAX_FRACTION_DIGITS = 1;

/** From here on a market groups the digits. */
const FIRST_GROUPED = 1_000;

/**
 * `452471` → `4,52,471` under the IN pack, in every language.
 *
 * The maximum is RAISED to meet a caller's minimum rather than spread over it. Spreading the
 * default let `{ minimumFractionDigits: 2 }` produce min 2 / max 1, and `Intl` throws
 * `RangeError` on that — a formatter that throws mid-render blanks the screen it was called on.
 */
export function formatNumber(pack: Locale, value: Numberish, options?: NumberOptions): string {
  if (!isRenderableNumber(value)) return '';
  // Every market writes a small whole number alike, and the first formatter of a page is slow to make.
  const isSmall = Number.isInteger(value) && Number(value) >= 0 && Number(value) < FIRST_GROUPED;
  if (isSmall && options === undefined) return String(value);
  const minimumFractionDigits = options?.minimumFractionDigits;
  const maximumFractionDigits =
    options?.maximumFractionDigits ??
    Math.max(DEFAULT_MAX_FRACTION_DIGITS, minimumFractionDigits ?? 0);
  return numberFormatOf(pack.locale, { minimumFractionDigits, maximumFractionDigits }).format(
    Number(value),
  );
}

/** Hundredths of a percent, as a rate is kept: `890` is `8.9%`, and `8,9 %` where the market writes it so. */
export function formatPercent(pack: Locale, rate: number): string {
  return numberFormatOf(pack.locale, { style: 'percent', maximumFractionDigits: 2 }).format(
    rate / 10_000,
  );
}

/**
 * `9200000` → `92L`; `14000000` → `1.4 Cr`, with at most one decimal and never a bare `.0`.
 *
 * The suffix is the PACK's, so it is identical in every language — the rule puts a unit in the
 * never-translated set and forbids separating it from its value. Below the smallest rung there
 * is nothing to compact, so the number keeps the market's grouping rather than falling out raw.
 */
export function formatCompact(pack: FormatPack, value: Numberish): string {
  if (!isRenderableNumber(value)) return '';
  const numeric = Number(value);
  const magnitude = Math.abs(numeric);
  for (const step of pack.compactSteps) {
    if (magnitude >= step.from) {
      return `${formatNumber(pack, numeric / step.divisor)}${step.suffix}`;
    }
  }
  return formatNumber(pack, numeric);
}
