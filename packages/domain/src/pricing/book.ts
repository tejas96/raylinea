import type { Meter } from '../commerce/meters';
import { TIERS, type Tier, type TierCapacity, type TierLimit } from '../commerce/tiers';
import { amountForQuantity, type MinorUnits } from '../money/minor-units';
import type { BillingCycle } from '../rails/pack';
import type { PriceBookPack, TierBookRow } from './pack';

/**
 * The reads of a market's price book. Every number a surface renders comes through one of these,
 * so no screen, invoice or entitlement check reaches into the book's shape for itself.
 */

/** The book's row for this tier, or `null` where the market does not sell that rung. */
export function tierRow(book: PriceBookPack, tier: Tier): TierBookRow | null {
  return book.tiers[tier];
}

/**
 * What this tier costs on this cycle, or `null` where there is no price to render — the market
 * does not sell the rung, or the rung is sales-assisted and has an anchor rather than a price.
 * A caller that wants the anchor asks for the row and reads it, deliberately: an
 * anchor rendered as a price would be a number no one can actually transact on.
 */
export function listedPrice(
  book: PriceBookPack,
  tier: Tier,
  cycle: BillingCycle,
): MinorUnits | null {
  const row = tierRow(book, tier);
  if (row === null || row.price.kind !== 'listed') return null;
  return row.price.perCycle[cycle];
}

/**
 * Whether this meter's rate may be sold today. A rate the owner has set but not yet
 * verified against worst-case unit COGS is DRAFT, and a draft meter is not sellable however
 * complete the book looks; rate-card verification is what lifts the draft.
 *
 * A ceiling meter is sellable: it has no rate to be draft, because a tenant at the ceiling stops
 * rather than overruns.
 */
export function isSellable(book: PriceBookPack, meter: Meter): boolean {
  const overage = book.overage[meter];
  return overage.kind === 'ceiling' || !overage.draft;
}

/**
 * What a TRIAL may do. Every tier capability, bounded by the book's caps and by nothing
 * else: the thing being evaluated is the thing being bought, so a trial is never a smaller
 * product. The rule settles the tension out loud — the caps bound the platform's spend, and
 * capability is never withdrawn to bound it.
 *
 * The design ceiling is the highest sold tier's, read from the book on every call, so it moves
 * with that tier: the pricing page publishes it, and a published cap the gate does not hold would
 * be a surprise (owner ruling 2026-10-29). `unlimited` on both counts is the law above.
 *
 * Returns a `TierCapacity` so an entitlement check reads ONE shape whether the tenant is trialing
 * or paying, and so a third counted creation must be given a trial answer here before
 * this compiles.
 */
export function trialCapacity(book: PriceBookPack): TierCapacity {
  return {
    designCeilingKw: topSoldCeiling(book),
    creationsPerCycle: { proposals: 'unlimited', active_projects: 'unlimited' },
    meterBundles: book.trialCaps.meterBundles,
    storageGb: book.trialCaps.storageGb,
  };
}

/**
 * The design ceiling of the highest tier this book sells. A negotiated (`custom`) ceiling is no
 * trial's — a trial has no contract — so the next tier down answers; with none, `unlimited`.
 */
function topSoldCeiling(book: PriceBookPack): TierLimit {
  const ceilings = [...TIERS]
    .reverse()
    .flatMap((tier) => {
      const row = book.tiers[tier];
      return row === null ? [] : [row.capacity.designCeilingKw];
    })
    .filter((ceiling) => ceiling !== 'custom');
  return ceilings[0] ?? 'unlimited';
}

/**
 * What a year costs at the pay-for-ten-get-twelve principle. This is the SIZING rule a
 * book is authored against, never the price: where an authored yearly row differs, the row wins
 * and this says by how much. The IN book's Pro year is ₹9 above it and is carried as-is.
 */
export function tenMonthYearly(monthly: MinorUnits): MinorUnits {
  return amountForQuantity(monthly, MONTHS_BILLED_IN_A_YEAR);
}

/** Pay for ten months, get twelve. Two months free, one collection a year. */
const MONTHS_BILLED_IN_A_YEAR = 10;
