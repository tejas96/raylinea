import type { MinorUnits } from '../money/minor-units';
import { formatCompact, isRenderableNumber, type Numberish, numberFormatOf } from './number';
import type { FormatPack } from './pack';

/**
 * The ONE money implementation (`F3-19`). Every surface, document, export and spoken line
 * renders an amount through this — there is no second one, and a module growing its own is the
 * defect this file exists to make unnecessary.
 *
 * **The law it holds:** an amount renders through the tenant MARKET's symbol, grouping, compact
 * notation and minor unit — identically in every language (`F3-20`). The reader's language never
 * reaches this file. Only the words AROUND the amount change when they switch.
 *
 * Grouping and the compact ladder are `number.ts`'s, deliberately: a kWh figure and a rupee
 * figure group the same way in a market, and re-deriving that here is how they diverge.
 */

/** A sign-like symbol (₹, $) sits flush; a word-like one (KSh, kr) needs a space that never wraps. */
const WORD_LIKE = /[a-z]/i;
/** NON-BREAKING on purpose: a narrow card must never wrap "KSh" off its own amount (`F3-08`). */
const NBSP = ' ';

function attachSymbol(symbol: string, body: string, position: 'before' | 'after'): string {
  const trimmed = symbol.trim();
  const gap = WORD_LIKE.test(trimmed) ? NBSP : '';
  return position === 'after' ? `${body}${NBSP}${trimmed}` : `${trimmed}${gap}${body}`;
}

/**
 * The symbol on its own — a field EDITED as a plain number still has to say which currency it
 * is in. Derived here so no component ever owns a currency again. Falls back to Intl's symbol
 * for the market's grouping locale, then to the ISO code.
 */
export function moneySymbol(
  pack: Pick<FormatPack, 'locale' | 'currency' | 'currencySymbol'>,
): string {
  if (pack.currencySymbol !== null) return pack.currencySymbol.trim();
  try {
    const parts = numberFormatOf(pack.locale, {
      style: 'currency',
      currency: pack.currency,
    }).formatToParts(0);
    for (const part of parts) if (part.type === 'currency') return part.value;
  } catch {
    /* Hermes ships without `formatToParts` unless the polyfill loaded, and an invalid locale
       tag throws RangeError at construction. Neither is a reason to render nothing. */
  }
  return pack.currency;
}

export interface MoneyOptions {
  /**
   * Decimal places. Omit for the market's screen default; pass `pack.minorUnitDigits` on
   * anything that must reconcile — an invoice, a tranche, a payment (`F1-07`).
   */
  readonly digits?: number;
}

/** `452471` → `₹4,52,471` under the IN pack, in every language (`F1-46`, `F3-20`). */
export function formatMoney(pack: FormatPack, amount: Numberish, options?: MoneyOptions): string {
  if (!isRenderableNumber(amount)) return '';
  const digits = options?.digits ?? pack.currencyFractionDigits;
  const fractionDigits = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  if (pack.currencySymbol !== null) {
    const number = numberFormatOf(pack.locale, fractionDigits);
    const value = Number(amount);
    const body = number.format(Math.abs(value));
    // The sign leads the whole figure — `-₹45,000`, never `₹-45,000` — in the locale's own minus.
    const signed = number.format(value);
    const sign = value < 0 ? signed.slice(0, signed.length - body.length) : '';
    return sign + attachSymbol(pack.currencySymbol, body, pack.symbolPosition);
  }
  return numberFormatOf(pack.locale, {
    style: 'currency',
    currency: pack.currency,
    ...fractionDigits,
  }).format(Number(amount));
}

/**
 * A minor-unit amount as the reader sees it, printed TO the minor unit — `4527101` paise →
 * `₹45,271.01` under the IN pack. An amount that must reconcile (`F1-07`, `M11-08`) is never
 * rounded on the way out, so the digits are the pack's `minorUnitDigits`, not its screen default.
 */
export function formatMinorUnits(pack: FormatPack, amount: MinorUnits): string {
  const perMajorUnit = 10 ** pack.minorUnitDigits;
  return formatMoney(pack, amount / perMajorUnit, { digits: pack.minorUnitDigits });
}

/**
 * A minor-unit amount as a headline reads it (`T-M06-017`): printed to the minor unit, but a zero
 * fraction is left unsaid — `₹1,90,575`, `₹19,057.50`. NEVER rounded: an amount with a fraction
 * prints all of it, so the figure still reconciles (`F1-07`). `beside` names the other amounts of
 * the same column — a payment plan's parts — which share one form: all whole, or all to the minor
 * unit, so a column never reads ragged.
 */
export function formatMinorUnitsPlainly(
  pack: FormatPack,
  amount: MinorUnits,
  beside: readonly MinorUnits[] = [],
): string {
  const perMajorUnit = 10 ** pack.minorUnitDigits;
  const allWhole = [amount, ...beside].every((each) => each % perMajorUnit === 0);
  return formatMoney(pack, amount / perMajorUnit, {
    digits: allWhole ? 0 : pack.minorUnitDigits,
  });
}

/**
 * The same headline form for a figure held in MAJOR units — a `QualifiedAmount`'s `value`, which
 * the server already brought to the minor unit: its zero fraction is left unsaid, and a real
 * fraction is printed whole.
 */
export function formatMoneyPlainly(
  pack: FormatPack,
  value: Numberish,
  beside: readonly Numberish[] = [],
): string {
  if (!isRenderableNumber(value)) return '';
  const perMajorUnit = 10 ** pack.minorUnitDigits;
  const isWhole = (each: Numberish) => Math.round(Number(each) * perMajorUnit) % perMajorUnit === 0;
  /* `beside`: the other figures of the same column, which share one form (as `formatMinorUnitsPlainly`). */
  const allWhole = [value, ...beside].every(isWhole);
  return formatMoney(pack, value, { digits: allWhole ? 0 : pack.minorUnitDigits });
}

/** The compact figure with the currency on it — `₹92L`, `₹1.4 Cr` (`F1-46`). */
export function formatCompactMoney(pack: FormatPack, value: Numberish): string {
  if (!isRenderableNumber(value)) return '';
  if (pack.currencySymbol === null) return formatCompact(pack, value);
  const number = Number(value);
  const body = formatCompact(pack, Math.abs(number));
  const signed = formatCompact(pack, number);
  const sign = number < 0 ? signed.slice(0, signed.length - body.length) : '';
  return sign + attachSymbol(pack.currencySymbol, body, pack.symbolPosition);
}
