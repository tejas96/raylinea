import { PACK_KEYS, type PackKey } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { currencyCodeSchema } from './common';
import { baseError, errorEnvelope } from './error';

const c = initContract();

/**
 * ISO 3166-1 alpha-2, the segment a market's pack is read under. Never tenant identity: any
 * published pack may be read, because a pack is platform reference data with no tenant fact in it.
 */
export const marketCodeSchema = z.string().regex(/^[A-Z]{2}$/, 'two upper-case letters');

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
  dialCode: z.string(),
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
    summary: 'The current published version of one market pack',
    responses: {
      200: marketPackReadSchema,
      404: errorEnvelope(baseError('NOT_FOUND')),
    },
  },
});
