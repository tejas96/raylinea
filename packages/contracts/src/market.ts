import {
  DATE_FORMS,
  OWN_TAX_NAME_MAX,
  PACK_KEYS,
  type PackKey,
  WHOLE_RATE,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { currencyCodeSchema, extensibleEnum } from './common';
import { baseError, errorEnvelope } from './error';

const c = initContract();

/**
 * ISO 3166-1 alpha-2, the segment a market's pack is read under. Never tenant identity: any
 * published pack may be read, because a pack is platform reference data with no tenant fact in it.
 */
export const marketCodeSchema = z.string().regex(/^[A-Z]{2}$/, 'two upper-case letters');

const taxNameSchema = z.string().trim().min(1).max(OWN_TAX_NAME_MAX).nullable();
const taxRateSchema = z.number().int().min(0).max(WHOLE_RATE).nullable();

/** What a company under the general pack says itself (`OwnRules` of `domain`), as it is sent. */
export const ownRulesSchema = z.object({
  countryCode: marketCodeSchema,
  currencyCode: currencyCodeSchema,
  /** `null`: it gave none. */
  taxName: taxNameSchema,
  /** In basis points; `null`, which is not zero, while nobody said it. */
  taxRate: taxRateSchema,
  dateForm: z.enum(DATE_FORMS),
});

/** The same as it is answered. */
export const ownRulesReadSchema = ownRulesSchema.extend({ dateForm: extensibleEnum(DATE_FORMS) });

/**
 * One key as the wire carries it: an OPAQUE value. The interiors are validated
 * in `packages/domain`, never here; the contract fixes only WHICH keys travel.
 * Optional, because an unauthored key is absent rather than null.
 */
const opaqueKey = () => z.unknown().optional();

const keysShape = Object.fromEntries(PACK_KEYS.map((key) => [key, opaqueKey()])) as Record<
  PackKey,
  ReturnType<typeof opaqueKey>
>;

/**
 * The current version of one market's pack: the envelope and its keys. The shape is built from
 * `PACK_KEYS`, and `.strict()` turns any other key into a response-validation failure rather than a
 * silently stripped field.
 */
export const marketPackReadSchema = z
  .object({
    market: marketCodeSchema,
    /** The published ordinal, 1 first. */
    revision: z.number().int().min(1),
    publishedAt: z.string().datetime(),
    /** What an output pins: the market code and the revision as one identifier. */
    version: z.string(),
    ...keysShape,
  })
  .strict();
export type MarketPackRead = z.infer<typeof marketPackReadSchema>;

/** A country a company can be opened in: what the choice shows before its pack is read. */
const marketSchema = z.object({
  marketCode: marketCodeSchema,
  /** In English; the reader's word is `market.<code>.name`. */
  name: z.string(),
  currencyCode: currencyCodeSchema,
  /** Empty for the general pack: a number is then written with its `+`. */
  dialCode: z.string(),
  /** The pack for every country without one of its own. */
  isGeneral: z.boolean(),
  timeZone: z.string(),
  /** The languages its people are offered first, the usual one on top. */
  languages: z.array(z.string()),
});
export type Market = z.infer<typeof marketSchema>;

export const marketRoutes = c.router({
  list: {
    method: 'GET',
    path: '/market-packs',
    summary: 'The countries the product works in',
    responses: { 200: z.object({ items: z.array(marketSchema) }) },
  },
});

export const marketPackContract = c.router({
  current: {
    method: 'GET',
    path: '/market-packs/:marketCode',
    pathParams: z.object({ marketCode: marketCodeSchema }),
    /** Of the general pack, the countries without this one are left out: a company needs its own alone. */
    query: z.object({ country: marketCodeSchema.optional() }),
    summary: 'The current published version of one market pack',
    responses: {
      200: marketPackReadSchema,
      404: errorEnvelope(baseError('NOT_FOUND')),
    },
  },
});
