/**
 * An amount as a whole number of the document currency's minor unit — paise under INR.
 * The generic value the product computes with: a currency's own units are never
 * named on it, and the currency is stamped once, on the document root, never per amount.
 *
 * A brand, so a rupee figure cannot be handed in where paise are due: `minorUnits()` is the
 * only door in and it refuses a fraction. Everything downstream is integer arithmetic, which is
 * what makes sums reconcile to the minor unit by construction.
 */
declare const MINOR_UNITS: unique symbol;

export type MinorUnits = number & { readonly [MINOR_UNITS]: 'money' };

/**
 * The most whole digits an amount carries on the wire. The contract's amount pattern is built from
 * it and a form refuses a larger figure before it sends. Raise it and an amount at three fraction
 * digits can pass the safe-integer range of `minorUnits`, which then throws instead of refusing.
 */
export const AMOUNT_WHOLE_DIGITS_MAX = 12;

/** The most whole digits of one price: what a rate's own columns and the ledger's hold. */
export const PRICE_WHOLE_DIGITS_MAX = 11;

/** Why a typed amount is held on the device and never sent: it has more whole digits than the wire carries. */
export const AMOUNT_TOO_LARGE = 'amount_too_large';

/** Whether a typed major-unit figure fits the wire's whole digits — a form asks before it sends. */
export function amountFitsWire(figure: number): boolean {
  return Math.abs(figure) < 10 ** AMOUNT_WHOLE_DIGITS_MAX;
}

/** A whole number of minor units, negative for a credit. Anything else is an authoring error. */
export function minorUnits(amount: number): MinorUnits {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`an amount is a whole number of minor units, not ${String(amount)}`);
  }
  return amount as MinorUnits;
}

/** A total is the sum of its parts, and a total past the safe range is refused, never rounded. */
export function sumMinorUnits(amounts: readonly MinorUnits[]): MinorUnits {
  let total = 0;
  for (const amount of amounts) total += amount;
  return minorUnits(total);
}

/**
 * What a quantity costs at a per-unit amount, rounded ONCE to the minor unit, half away from
 * zero — `applyRate`'s law for the case a rate cannot express, because a quantity is not
 * a fraction of anything and runs past 100%. A subsidy ladder's `₹30,000 per kW × 2.5 kWp` is
 * this and not a rate.
 *
 * The quantity is read by its decimal digits, as a person wrote it (2.5 kWp), and the maths is exact: a
 * float would round 50 paise × 1.15 down to 57. An amount past the safe range is refused.
 */
export function amountForQuantity(perUnit: MinorUnits, quantity: number): MinorUnits {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError(`a quantity is a finite non-negative number, not ${String(quantity)}`);
  }
  const [whole = '0', fraction = ''] = decimalDigits(quantity).split('.');
  const scale = 10n ** BigInt(fraction.length);
  const exact = BigInt(Math.abs(perUnit)) * BigInt(`${whole}${fraction}`);
  const rounded = Number((2n * exact + scale) / (2n * scale));
  return minorUnits(perUnit < 0 && rounded > 0 ? -rounded : rounded);
}

/** A number as plain decimal text: `String` writes a very small or a very large one with an exponent. */
function decimalDigits(quantity: number): string {
  const text = String(quantity);
  if (!text.includes('e')) return text;
  return quantity < 1 ? quantity.toFixed(20) : BigInt(quantity).toString();
}

/**
 * An estimate to the whole major unit of its currency — the currency's own `minorUnitDigits`, never
 * a typed 100: a projected saving to the paisa claims a precision no estimate has. Half a major
 * unit rounds away from zero. Money owed — a tax, a part, an instalment, a price a person set — never comes
 * here; the price the app works out of a design does, for it is one it offers.
 */
export function wholeMajorUnits(amount: number, minorUnitDigits: number): MinorUnits {
  const perMajorUnit = 10 ** minorUnitDigits;
  return minorUnits(Math.sign(amount) * Math.round(Math.abs(amount) / perMajorUnit) * perMajorUnit);
}

const DECIMAL_TEXT = /^(-?)(\d+)(?:\.(\d+))?$/;

/**
 * Decimal text — the wire's `amountSchema`, or a `numeric(14,3)` column read back — as whole
 * minor units of a currency with `fractionDigits` (INR: 2). Digits past the currency's are
 * accepted only as zeros: the column keeps three, the rupee two, and a non-zero third digit is a
 * fraction of a paisa nobody can be charged — refused, never rounded.
 */
export function minorUnitsOfDecimal(text: string, fractionDigits: number): MinorUnits {
  const match = DECIMAL_TEXT.exec(text);
  if (match === null) throw new RangeError(`an amount is decimal text, not ${text}`);
  const [, sign, whole, fraction = ''] = match;
  const kept = fraction.slice(0, fractionDigits).padEnd(fractionDigits, '0');
  const dropped = fraction.slice(fractionDigits);
  if (/[^0]/.test(dropped)) {
    throw new RangeError(
      `${text} is not a whole number of minor units at ${fractionDigits} digits`,
    );
  }
  const amount = Number(`${sign}${whole}${kept}`);
  // `-0.00` is a zero: the wire admits the sign, and a negative zero breaks `Object.is` downstream.
  return minorUnits(amount === 0 ? 0 : amount);
}

/** Whole minor units as the wire's decimal text, scaled to the currency: `123450` at 2 reads `1234.50`. */
export function minorUnitsToDecimal(amount: MinorUnits, fractionDigits: number): string {
  const digits = String(Math.abs(amount)).padStart(fractionDigits + 1, '0');
  const whole = digits.slice(0, digits.length - fractionDigits);
  const fraction = digits.slice(digits.length - fractionDigits);
  const sign = amount < 0 ? '-' : '';
  return fractionDigits === 0 ? `${sign}${whole}` : `${sign}${whole}.${fraction}`;
}
