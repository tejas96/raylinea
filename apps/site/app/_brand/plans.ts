import type { Tint } from '../_ui/tints';

/**
 * The plans and prices of the whole site. They are stand-ins until the owner decides them, so a new
 * price changes only this file. All prices are Indian rupees without tax. The messages take
 * the limit of the largest one as `{planLimit}` and the lowest price of a year as `{planFrom}`.
 */
export const plans = [
  { id: 'starter', upToKw: 50, month: 10_000, year: 60_000 },
  { id: 'growth', upToKw: 500, month: 15_000, year: 85_000 },
  { id: 'pro', upToKw: 5_000, month: 20_000, year: 120_000 },
] as const;

/** The largest system with a price. */
export const largestPlan = Math.max(...plans.map(({ upToKw }) => upToKw));

/** The price of a year in the smallest plan. */
export const lowestPrice = Math.min(...plans.map(({ year }) => year));

export type PaidPlan = (typeof plans)[number];
export type PlanId = PaidPlan['id'] | 'enterprise';

/** The colour of a plan, on the ruler and on its card. */
export const planTints = {
  starter: 'lead',
  growth: 'visit',
  pro: 'installation',
  enterprise: 'utility',
} as const satisfies Record<PlanId, Tint>;

/** The places of the ruler. The last one is larger than every plan with a price. */
export const stops = [
  { kw: 5 },
  { kw: 10 },
  { kw: 25 },
  { kw: 50 },
  { kw: 100 },
  { kw: 250 },
  { kw: 500 },
  { kw: 1_000 },
  { kw: 2_500 },
  { kw: 5_000 },
  { kw: 10_000 },
] as const;

const monthsInYear = 12;
const kwInMw = 1_000;

/** `undefined`: larger than every plan with a price. */
export function planFor(kw: number): PaidPlan | undefined {
  return plans.find(({ upToKw }) => kw <= upToKw);
}

/** Lakh and crore grouping in every language, as the tenant's currency asks. */
export function rupees(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function monthOfYear({ year }: PaidPlan) {
  return Math.round(year / monthsInYear);
}

/** kW and MW stay as they are in every language. */
export function sizeText(kw: number) {
  return kw < kwInMw ? `${kw} kW` : `${kw / kwInMw} MW`;
}
