/**
 * The billing-state vocabulary — six names, fixed. This is the interface billing's
 * lifecycle machine implements and dashboards' reporting segments by. The transitions, the timers,
 * the dunning and the reactivation are billing's; none of them is here, and a seventh name invented
 * by a screen is a defect against this list.
 *
 * What each name carries, so a reader does not go hunting: `past_due` is a grace
 * window in two phases — full function behind a banner, then metered features paused; `expired`
 * is a trial that ended unconverted and behaves exactly as `halted`; `cancelled` runs to the end
 * of the paid period and then behaves as `halted`.
 *
 * Six names are ENOUGH because no state ever stops a tenant reading, exporting, opening a billing
 * screen, or their own customer opening a link — the soft-block law and its capability matrix.
 * The vocabulary is what a state is called; the matrix is what
 * it costs you.
 */
export const BILLING_STATES = [
  'trialing',
  'active',
  'past_due',
  'halted',
  'expired',
  'cancelled',
] as const;

export type BillingState = (typeof BILLING_STATES)[number];

/**
 * The states a company may hold at most one row in: the rest are final for their row,
 * which reactivation replaces with a new one. The database's one-live key mirrors this.
 */
export const LIVE_BILLING_STATES = [
  'trialing',
  'active',
  'past_due',
] as const satisfies readonly BillingState[];
