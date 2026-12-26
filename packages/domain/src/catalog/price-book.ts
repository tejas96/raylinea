import type { TransportFailure } from '../format/transport-failure';
import { type BasisPoints, basisPoints } from '../money/basis-points';

/**
 * The price book: a tenant's rates for everything that is not a catalog item, kept as
 * immutable versions. Contracts derives its `z.enum` from the tuple and the database mirrors it as
 * a pgEnum, so a basis added here is added to both in the same change.
 */

/**
 * How a rate applies to a job — what Quick mode and the money block multiply it by. A rate's name
 * is the tenant's own words; its basis is this closed set, because ₹1,450 per kW and ₹1,450 per
 * job are different businesses. `per_kg_steel` is a kg of the studio's steel:
 * the basis, not the name, is how the steel price is found, so a version holds at
 * most one rate with it.
 *
 * Every basis a stored rate may have, and so every basis a reader knows.
 */
export const PRICE_BOOK_RATE_BASES = [
  'per_job',
  'per_kw',
  'per_visit',
  'per_metre',
  'per_kg_steel',
] as const;
export type PriceBookRateBasis = (typeof PRICE_BOOK_RATE_BASES)[number];

/** Whether a basis read is one this build knows; a later release may add one. */
export function isPriceBookRateBasis(basis: string): basis is PriceBookRateBasis {
  return PRICE_BOOK_RATE_BASES.some((known) => known === basis);
}

/**
 * The bases read but not offered yet: a new basis is read one release before the rate picker offers
 * it and a publish takes it (`CLAUDE.md` §8). None waits now: `per_kg_steel` is read since #528 and
 * offered in #529. A phone build from before #528 refuses a version holding one; it is kept out
 * because the release ships a phone build from #528 or later with a version above 1.0 and sets the
 * api's `MOBILE_MIN_VERSION` environment value to it before #529 deploys
 * (`apps/api/src/common/client-version.ts`); a web tab from before reloads.
 */
const RATE_BASES_NOT_OFFERED_YET = [] as const satisfies readonly PriceBookRateBasis[];
export type OfferedRateBasis = Exclude<
  PriceBookRateBasis,
  (typeof RATE_BASES_NOT_OFFERED_YET)[number]
>;

/** Whether a publish takes a rate with this basis: one known and not waiting. */
export function isOfferedRateBasis(basis: string): basis is OfferedRateBasis {
  return (
    isPriceBookRateBasis(basis) && !RATE_BASES_NOT_OFFERED_YET.some((waits) => waits === basis)
  );
}

/** The bases the rate picker offers and a publish takes: every basis read, but those not offered yet. */
export const PRICE_BOOK_RATE_BASES_OFFERED: readonly OfferedRateBasis[] =
  PRICE_BOOK_RATE_BASES.filter(isOfferedRateBasis);

/** The basis a new rate starts on. */
export const RATE_BASIS_START = 'per_job' satisfies OfferedRateBasis;

/** The basis of the company's price for a kg of steel. */
export const STEEL_RATE_BASIS = 'per_kg_steel' satisfies PriceBookRateBasis;

/**
 * Why a publish did not land, as the editor says it: a second price for a kg of steel (the rates'
 * names), another version in force than the one it was written from, a rate this app cannot show refused, another refusal that would come back the same, or no
 * clear answer (`failed`) — the one a person may try again. `failed` carries why no readable answer
 * came (`failure`) or the server's own code, so the words never claim the version was not saved
 * when nobody knows.
 */
export type PriceBookPublishProblem =
  | { readonly kind: 'steel_twice'; readonly names: readonly string[] }
  | { readonly kind: 'newer' }
  | { readonly kind: 'unread' }
  | { readonly kind: 'refused' }
  | {
      readonly kind: 'failed';
      readonly failure: TransportFailure | null;
      readonly code: string | null;
    };

/**
 * The bases the picker offers one rate of a version, `others` the bases of its other rates: a version
 * holds one price for a kg of steel (the api refuses a second), so it is offered only while no other
 * rate has it.
 */
export function rateBasesOfferedBeside(
  others: readonly PriceBookRateBasis[],
): readonly OfferedRateBasis[] {
  if (!others.includes(STEEL_RATE_BASIS)) return PRICE_BOOK_RATE_BASES_OFFERED;
  return PRICE_BOOK_RATE_BASES_OFFERED.filter((basis) => basis !== STEEL_RATE_BASIS);
}

/**
 * The builder's starting margin for a company that has published no price-book version:
 * with no version, nothing else supplies one.
 */
export const PLATFORM_DEFAULT_MARGIN: BasisPoints = basisPoints(1800);

/**
 * The highest margin the builder accepts (editable 0–60). A version's default margin
 * above it would start every proposal at a margin the builder cannot hold.
 */
export const MAX_MARGIN: BasisPoints = basisPoints(6000);
