import {
  isPriceBookRateBasis,
  MAX_MARGIN,
  type OfferedRateBasis,
  PRICE_BOOK_RATE_BASES,
  PRICE_BOOK_RATE_BASES_OFFERED,
  type PriceBookRateBasis,
  percentToBasisPoints,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { priceSchema } from './catalog';
import {
  createHeadersSchema,
  currencyCodeSchema,
  extensibleEnum,
  labelSchema,
  lineSchema,
  paginated,
  paginationQuerySchema,
  percentSchema,
  uuidSchema,
} from './common';
import { baseError, errorEnvelope, IDEMPOTENCY_KEY_REUSED, unauthenticatedEnvelope } from './error';

const c = initContract();

/**
 * The price book: a tenant's rates for everything that is not a catalog
 * item, kept as immutable versions; the newest is the one in force. Every route is the catalog's
 * money grant's: a rate and a margin are money, so a reader without it gets 403 rather
 * than a list of names.
 */

/** Every basis a stored rate may have: the closed set the database mirrors. */
export const priceBookRateBasisSchema = z.enum(PRICE_BOOK_RATE_BASES);

/** A request-size bound on one version's rates; the drawn rates panel holds eleven. */
export const MAX_RATES_PER_VERSION = 100;

/**
 * A version's default margin: the builder's starting margin, so never above what it accepts. Zod
 * runs this refine even when `percentSchema` already failed, and the parse throws on such text — so
 * malformed text answers false here, keeping the refusal a 400 and never a 500.
 */
const defaultMarginPctSchema = percentSchema.refine((pct) => {
  try {
    return percentToBasisPoints(pct) <= MAX_MARGIN;
  } catch {
    return false;
  }
}, 'a default margin is at most the builder’s highest margin');

/**
 * One rate: the tenant's name for it — one value, as written — how it applies, and its
 * amount. The basis is a set that grows (`per_kg_steel` came with the studio's steel), so a read
 * carries it open: a build from this release on leaves a basis a later release added out of every
 * list (`priceBookRatesSplit`) and sends it back as read. A build from before #528 reads the closed
 * four and refuses a version holding a steel rate. What keeps it out: the release ships a phone build
 * made from #528 or later with a version above 1.0, and the api's `MOBILE_MIN_VERSION` (an
 * environment value) is set to that version before #529 deploys; a web tab from before reloads.
 */
export const priceBookRateSchema = z.object({
  name: labelSchema,
  basis: extensibleEnum(PRICE_BOOK_RATE_BASES),
  amount: priceSchema,
});
export type PriceBookRateWire = z.infer<typeof priceBookRateSchema>;
/** A rate whose basis this build knows: what a screen lists. */
export type PriceBookRateKnown = PriceBookRateWire & { readonly basis: PriceBookRateBasis };

declare const UNREAD_RATE: unique symbol;
/**
 * A rate read whose basis this build does not know (a later release added it): never shown, and sent
 * back by a publish exactly as it was read. Only `priceBookRatesSplit` makes one.
 */
export type PriceBookRateUnread = PriceBookRateWire & { readonly [UNREAD_RATE]: true };

/** A version's rates parted: those whose basis this build knows, and those it can only send back. */
export function priceBookRatesSplit(rates: readonly PriceBookRateWire[]): {
  readonly rates: readonly PriceBookRateKnown[];
  readonly unread: readonly PriceBookRateUnread[];
} {
  const known: PriceBookRateKnown[] = [];
  const unread: PriceBookRateUnread[] = [];
  for (const rate of rates) {
    if (isPriceBookRateBasis(rate.basis)) known.push({ ...rate, basis: rate.basis });
    else unread.push(rate as PriceBookRateUnread);
  }
  return { rates: known, unread };
}

/** Who published a version, as the version browse names them; an account may hold no name. */
const publisherSchema = z.object({ id: uuidSchema, name: z.string().nullable() });

/** A version's head: its number, when and by whom, and the publisher's sentence on what changed. */
export const priceBookVersionHeadSchema = z.object({
  id: uuidSchema,
  number: z.number().int().positive(),
  publishedAt: z.string().datetime(),
  publishedBy: publisherSchema,
  note: z.string(),
});
export type PriceBookVersionHeadWire = z.infer<typeof priceBookVersionHeadSchema>;

/** One row of the version list: the head, its margin, how many rates, and whether it is in force. */
export const priceBookVersionSummarySchema = priceBookVersionHeadSchema.extend({
  defaultMarginPct: percentSchema,
  rateCount: z.number().int().nonnegative(),
  active: z.boolean(),
});
export type PriceBookVersionSummaryWire = z.infer<typeof priceBookVersionSummarySchema>;

/** One version in full, read-only. */
export const priceBookVersionSchema = priceBookVersionSummarySchema.extend({
  currencyCode: currencyCodeSchema,
  rates: z.array(priceBookRateSchema),
});
export type PriceBookVersionWire = z.infer<typeof priceBookVersionSchema>;

/**
 * The rate card in force: the newest version, or — before a company's first publish — no version,
 * no rates and the platform default margin (owner ruling 1A).
 */
export const priceBookActiveSchema = z.object({
  version: priceBookVersionHeadSchema.nullable(),
  defaultMarginPct: percentSchema,
  currencyCode: currencyCodeSchema,
  rates: z.array(priceBookRateSchema),
});
export type PriceBookActiveWire = z.infer<typeof priceBookActiveSchema>;

/**
 * A rate as a publish sends it. On the wire its basis is any text, so a page sends back a rate it
 * could not read; the spec names the bases the api takes now (`PRICE_BOOK_RATE_BASES_OFFERED`), and
 * the api refuses any other — a 400 at that rate's `basis` that never repeats the text. No length
 * bound: oasdiff reads a new request bound as breaking, and the closed set refuses any other text.
 * In a page's hands it is a rate of an offered basis, or one it could not read, as read
 * (`PriceBookRateSent`).
 */
const sentRateSchema = priceBookRateSchema.extend({
  basis: z.string().openapi({ enum: [...PRICE_BOOK_RATE_BASES_OFFERED] }),
});

/** A rate a page sends: one of a basis the picker offers, or one it could not read, as read. */
export type PriceBookRateSent =
  | (PriceBookRateWire & { readonly basis: OfferedRateBasis })
  | PriceBookRateUnread;

/**
 * The publish act: the whole rate set, its default margin and the publisher's note. A rate the page
 * did not change goes back as it was read, whatever its basis — one the page does not know
 * included —, so an app releases behind still publishes a version that keeps it; the api refuses a
 * basis the picker does not offer (`PRICE_BOOK_RATE_BASES_OFFERED`) or does not know.
 */
export const priceBookPublishSchema = z.object({
  /**
   * The number of the version this one was written from, 0 before the first. Where another is in force by
   * now nothing is written: the rates of that one would go back. An app of before does not send it.
   */
  from: z.number().int().nonnegative().optional(),
  note: lineSchema,
  defaultMarginPct: defaultMarginPctSchema,
  rates: z.array(sentRateSchema).max(MAX_RATES_PER_VERSION),
});
/** A publish as the api reads it off the wire. */
export type PriceBookPublishWire = z.infer<typeof priceBookPublishSchema>;
/** A publish as a page sends it: its rates offered or sent back as read (`PriceBookRateSent`). */
export type PriceBookPublish = Omit<PriceBookPublishWire, 'rates'> & {
  rates: PriceBookRateSent[];
};

const guarded = {
  401: unauthenticatedEnvelope,
} as const;

export const priceBookContract = c.router({
  active: {
    method: 'GET',
    path: '/price-book/active',
    summary: 'The rate card in force: the newest version, or the platform default before the first',
    responses: { 200: priceBookActiveSchema, ...guarded },
  },
  versions: {
    method: 'GET',
    path: '/price-book/versions',
    query: paginationQuerySchema,
    summary: 'Every price-book version, newest first, with the one in force marked',
    responses: { 200: paginated(priceBookVersionSummarySchema), ...guarded },
  },
  version: {
    method: 'GET',
    path: '/price-book/versions/:id',
    pathParams: z.object({ id: uuidSchema }),
    summary: 'One price-book version and its rates, read-only',
    responses: {
      200: priceBookVersionSchema,
      ...guarded,
      404: errorEnvelope(baseError('NOT_FOUND')),
    },
  },
  publish: {
    method: 'POST',
    path: '/price-book/versions',
    headers: createHeadersSchema,
    body: priceBookPublishSchema,
    summary:
      'Publish a new price-book version — the whole rate set, its default margin and a note; it is now the one in force',
    responses: {
      201: priceBookVersionHeadSchema,
      ...guarded,
      /**
       * Two rates for a kg of steel in one version: each after the first is named in `details`. Or another
       * version is in force than the one this was written from: `details` names `from`.
       */
      409: errorEnvelope(baseError('CONFLICT')),
      422: errorEnvelope(z.enum([IDEMPOTENCY_KEY_REUSED])),
    },
  },
});
