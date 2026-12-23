import type { BillingState } from './states';

/**
 * The trial contract — the product's only non-paying motion, and the only one
 * there will ever be (a time-boxed trial exists, a perpetually free tier does not).
 *
 * What lives here is the trial's SHAPE: how long it runs, and which states a tenant reaches
 * without ever having paid. What it may DO is `trialCapacity()`'s, because the caps are book data.
 * The transitions, the nudges, the expiry sweep and the support-grantable extension are
 * billing's mechanics, cited by every row here.
 *
 * Two of the promises are kept by ABSENCE rather than by code, and both are constraints on
 * what may be added later: an `expired` trial is terminal as a trial, so nothing may author a
 * route back to `trialing`; and no trial data is ever deleted for non-conversion, so no retention
 * clock may ever key on this state. `expired`'s capability column — read, export and customer
 * links still working — is the soft-block matrix's, not a second answer here.
 */

/**
 * Fourteen days, the whole product, no payment instrument to start it.
 *
 * DAYS, and no instant: this package holds no clock, and the rule puts every time comparison on
 * the TENANT's clock, which a caller holds and this does not. billing's expiry sweep turns this
 * number into a moment; turning it into one here would need a second day-in-milliseconds
 * constant, which `format/datetime.ts` already owns privately.
 */
export const TRIAL_DAYS = 14;

/**
 * Whether a tenant in this state has ever established a payment instrument: the mandate
 * or method is established at CONVERSION and never at signup, so the two states before one exists
 * are the trial and the trial that ran out.
 *
 * Read the other way this is the guarantee, and it is the same fact rather than a second
 * one: `false` appears exactly twice, so the only non-paying states are `trialing` and its
 * `expired` aftermath, and no path into a perpetual free tier can be authored without changing
 * this map. `past_due`, `halted` and `cancelled` all read `true` — each is reachable only THROUGH
 * a conversion, so each describes a tenant who paid, not one who never did.
 *
 * An exhaustive `Record`, so a seventh billing state is a compile error here rather than a quiet
 * `undefined` that would read as "never paid" and silently widen the free tier.
 */
const HAS_EVER_PAID: Record<BillingState, boolean> = {
  trialing: false,
  active: true,
  past_due: true,
  halted: true,
  expired: false,
  cancelled: true,
};

/** A tenant in this state has no payment instrument and has never paid. */
export function isNonPaying(state: BillingState): boolean {
  return !HAS_EVER_PAID[state];
}
