import { type MinorUnits, minorUnits } from './minor-units';

/**
 * A rate in basis points: `1800` is 18.00%. Whole numbers, so a rate applied to an amount is
 * exact arithmetic, and one-to-one with the wire's two-decimal percent (`percentSchema`). A
 * brand for the reason `MinorUnits` is one: `18` cannot be handed in where `1800` is due.
 */
declare const BASIS_POINTS: unique symbol;

export type BasisPoints = number & { readonly [BASIS_POINTS]: 'rate' };

/** 10 000 basis points is the whole amount. */
const WHOLE_RATE = 10_000;

/** 0 to 10 000 inclusive. A rate above 100% is an authoring error, not a tax. */
export function basisPoints(rate: number): BasisPoints {
  if (!Number.isInteger(rate) || rate < 0 || rate > WHOLE_RATE) {
    throw new RangeError(
      `a rate is a whole number of basis points, 0 to 10000, not ${String(rate)}`,
    );
  }
  return rate as BasisPoints;
}

/** The part of a line's rate one tax component takes: CGST takes 1 part of 2 under GST. */
export interface Share {
  readonly parts: number;
  readonly ofParts: number;
}

const WHOLE_SHARE: Share = { parts: 1, ofParts: 1 };

/**
 * `amount × rate × share`, rounded ONCE to the minor unit, half away from zero. This is the only
 * place money rounds: a second rounding, anywhere, is how a BOM and its proposal come to differ
 * by a paisa.
 *
 * BigInt, not float: `amount × rate` passes 2^53 well inside numeric(14,3)'s range, and a float
 * would then carry the wrong paisa without a word.
 */
export function applyRate(
  amount: MinorUnits,
  rate: BasisPoints,
  share: Share = WHOLE_SHARE,
): MinorUnits {
  const numerator = BigInt(Math.abs(amount)) * BigInt(rate) * BigInt(share.parts);
  const denominator = BigInt(WHOLE_RATE) * BigInt(share.ofParts);
  const rounded = (2n * numerator + denominator) / (2n * denominator);
  return minorUnits(Number(amount < 0 ? -rounded : rounded));
}

/**
 * The wire's two-decimal percent (`percentSchema`, `"18.00"`) as whole basis points — read from
 * the text, never through a float, so `10.00` is exactly 1000 and `33.33 × 3` still leaves 1.
 */
export function percentToBasisPoints(percent: string): BasisPoints {
  const match = /^(\d{1,3})\.(\d{2})$/.exec(percent);
  if (match === null) {
    throw new RangeError(`a percent is two-decimal text, 0.00 to 100.00, not ${percent}`);
  }
  const [, whole = '', fraction = ''] = match;
  return basisPoints(Number(whole) * 100 + Number(fraction));
}

/** Whole basis points as the wire's two-decimal percent: 1800 reads `"18.00"`. Any whole number: a remainder may exceed the whole. */
export function basisPointsToPercent(rate: number): string {
  return `${Math.floor(rate / 100)}.${String(rate % 100).padStart(2, '0')}`;
}

/** A share as a field holds it — `33.33` — as whole basis points (`3333`); float noise rounds away. */
export function basisPointsOfShare(share: number): number {
  return Math.round(share * 100);
}

/** Whole basis points as a field's share: `3333` is `33.33`. */
export function shareOfBasisPoints(rate: number): number {
  return rate / 100;
}

/** Whole basis points as a person reads a share, trailing zeros dropped: `1000` is `10`, `3333` is `33.33`. */
export function shareTextOf(rate: number): string {
  return String(shareOfBasisPoints(rate));
}

/** The most decimals of a percent a person types or reads: a basis point. */
export const PERCENT_DECIMALS = 2;

/**
 * A percent as a person typed it — `5`, `5.5` — as the wire's two-decimal text (`"5.00"`). Text
 * that is no percent of up to two decimals comes back as typed, so the server's refusal names it.
 */
export function percentWireOf(typed: string): string {
  const text = typed.trim();
  const match = /^(\d{1,3})(?:\.(\d{0,2}))?$/.exec(text);
  if (match === null) return text;
  const [, whole = '', fraction = ''] = match;
  return `${whole}.${fraction.padEnd(2, '0')}`;
}

/**
 * The part of an amount that `parts` is of `ofParts`, rounded ONCE as `applyRate` rounds: a
 * discount pro-rated across two lines by their value, a tax split across its components. The
 * caller gives the last share the remainder, so the shares add up to the amount exactly.
 */
export function proportionOf(amount: MinorUnits, share: Share): MinorUnits {
  return applyRate(amount, basisPoints(WHOLE_RATE), share);
}

/**
 * What an amount typed INCLUDING a rate is before it: `inclusive ÷ (1 + rate)`, rounded
 * once. The typed figure stays the authority — its tax is `inclusive − this`, so the two always
 * add up to what was typed.
 */
export function amountBeforeRate(inclusive: MinorUnits, rate: BasisPoints): MinorUnits {
  return proportionOf(inclusive, { parts: WHOLE_RATE, ofParts: WHOLE_RATE + rate });
}
