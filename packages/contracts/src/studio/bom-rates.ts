import {
  BOM_BAR_KG_MAX,
  BOM_COST_LINES_MAX,
  BOM_GROUPS,
  BOM_NAME_MAX,
  BOM_ORDER_MAX,
  BOUGHT_FIELDS,
  BOUGHT_KEY_MAX,
  type BoughtThing,
  PURCHASE_KINDS,
  SUPPLIER_NAME_MAX,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  amountSchema,
  currencyCodeSchema,
  extensibleEnum,
  GROWING_BODY,
  labelSchema,
  lineSchema,
  memberRefSchema,
  nonNegativeAmountSchema,
  percentSchema,
  uuidSchema,
} from '../common';
import {
  baseError,
  errorEnvelope,
  errorEnvelopeWithFacts,
  unauthenticatedEnvelope,
} from '../error';
import { bomOwnItemSchema, bomOwnSchema } from './bom';
import { designActRefusedEnvelope, designParamsSchema } from './design';

export { bomOwnSchema } from './bom';

const c = initContract();

/*
 * What a design's BOM costs to buy. The device sends what is counted and the server answers the money: no
 * device computes any. A rate is typed for one design, and saved for all of them where the person says so.
 * The company's price has one owner for each thing (steel: the price book; a catalog item: the catalog; all
 * else: `bom_rate`), and the server decides which one a rate goes to. The device names the thing, and with a
 * saved rate of steel the words of the price book's new version.
 */

export const boughtThingSchema: z.ZodType<BoughtThing, z.ZodTypeDef, unknown> =
  z.discriminatedUnion('of', [
    z.object({ of: z.literal('steel') }),
    z.object({ of: z.literal('item'), item: uuidSchema }),
    z.object({ of: z.literal('part'), key: z.string().min(1).max(BOUGHT_KEY_MAX) }),
  ]);

/** Pieces, metres, rolls, or the kilos of so many bars. */
export const bomQuantitySchema = z
  .number()
  .min(0)
  .max(BOM_ORDER_MAX * BOM_BAR_KG_MAX);

const supplierSchema = z.string().trim().min(1).max(SUPPLIER_NAME_MAX);

/** What is said of a thing (domain's `BoughtTerms`); `null`: nobody said it. */
const termsSchema = z.object({
  rate: nonNegativeAmountSchema.nullable(),
  taxPct: percentSchema.nullable(),
  supplier: supplierSchema.nullable(),
});
export const bomCostAskSchema = z.object({
  lines: z
    .array(
      z.object({
        group: z.enum(BOM_GROUPS),
        thing: boughtThingSchema,
        tax: z.enum(PURCHASE_KINDS),
        amount: bomQuantitySchema,
        /** Its tick is on; with it off the terms are answered, and no money. */
        counts: z.boolean(),
        /** What stands typed in a form and is saved nowhere yet: it counts before all that is. */
        typed: z
          .object({ rate: nonNegativeAmountSchema, taxPct: percentSchema })
          .partial()
          .optional(),
      }),
    )
    .max(BOM_COST_LINES_MAX),
  /** The design's own lines, as nobody changed them; `null` where nobody did. */
  design: z
    .array(z.object({ thing: boughtThingSchema, amount: bomQuantitySchema }))
    .max(BOM_COST_LINES_MAX)
    .nullable(),
});
export type BomCostAsk = z.infer<typeof bomCostAskSchema>;

const standingSchema = z.object({ design: termsSchema, saved: termsSchema });

const costSchema = z.object({
  amount: nonNegativeAmountSchema,
  tax: nonNegativeAmountSchema,
  total: nonNegativeAmountSchema,
});
/** `cost` is of the lines with a rate, `null` where none has one; `missing` counts those with none. */
export const bomSumSchema = z.object({
  cost: costSchema.nullable(),
  missing: z.number().int().nonnegative(),
});
export type BomSumWire = z.infer<typeof bomSumSchema>;

/** What one line costs; `null`: it has no rate, or its tick is off. `tax`: `null` where nobody knows it, and no total has it. */
export const bomLineCostSchema = costSchema
  .extend({ tax: nonNegativeAmountSchema.nullable() })
  .nullable();

export const bomMoneySchema = z.object({
  currencyCode: currencyCodeSchema,
  /** The tax by the market's own name, and the rates that things bought start on there, the lowest first. */
  tax: z.object({ name: z.string(), rates: z.array(percentSchema) }),
  /** The reader may type a rate here: the right to change prices, on a lead that is not closed. */
  mayType: z.boolean(),
  /** One for each line asked, in the same order. */
  lines: z.array(
    standingSchema.extend({
      /** The market's, which counts until somebody says another. */
      startTaxPct: percentSchema.nullable(),
      cost: bomLineCostSchema,
    }),
  ),
  groups: z.array(bomSumSchema.extend({ group: extensibleEnum(BOM_GROUPS) })),
  /** The balance of system: all but the panels, the inverters and the services. */
  bos: bomSumSchema.nullable(),
  all: bomSumSchema,
  /** Lines with an amount and no tax. */
  taxMissing: z.number().int().nonnegative(),
  /** The sum is past what an amount can be: what is known of each thing is answered, and no money. */
  tooLarge: z.boolean(),
  /** What the changes by hand add to the amount, or take off (under 0). */
  changes: amountSchema.nullable(),
  /** The suppliers the company named last, the newest first, `BOM_SUPPLIERS_MAX` at most. */
  suppliers: z.array(supplierSchema),
});
export type BomMoneyWire = z.infer<typeof bomMoneySchema>;
export type BomLineMoneyWire = BomMoneyWire['lines'][number];

/** The most suppliers offered: the ones named last. */
export const BOM_SUPPLIERS_MAX = 50;

const line = z.string().trim().min(1).max(BOM_NAME_MAX);

/**
 * What a person said of a thing. A key left out stays as it is; `null` takes the design's own away, so the
 * company's counts again.
 */
export const bomRateWriteSchema = z
  .object({
    thing: boughtThingSchema,
    /** What the person had before them: where a term they change moved since to another value than theirs, nothing is written. */
    seen: standingSchema,
    set: termsSchema.partial(),
    /** Saved for every design that has none of its own, too. */
    keep: z.boolean(),
    /** The words of a new version of the price book, which a rate of steel makes. */
    book: z.object({ rate: labelSchema, note: lineSchema }).optional(),
  })
  .refine(({ set }) => Object.values(set).some((value) => value !== undefined), {
    message: 'A change names at least one of rate, taxPct and supplier.',
  })
  .refine(
    ({ thing, set, keep, book }) =>
      book !== undefined || !keep || set.rate == null || thing.of !== 'steel',
    { message: 'A saved rate of steel names its version of the price book.' },
  );
export type BomRateWrite = z.infer<typeof bomRateWriteSchema>;

const changedSchema = z.object({
  on: z.enum(['design', 'saved']),
  field: z.enum(BOUGHT_FIELDS),
});
/** It was changed since: which term, who did it where that is known, and all that stands of the thing now. */
export const BOM_RATE_CHANGED = 'BOM_RATE_CHANGED' as const;
export const bomRateChangedEnvelope = errorEnvelopeWithFacts(
  z.literal(BOM_RATE_CHANGED),
  z.object({
    by: memberRefSchema.nullable(),
    now: standingSchema,
    changed: changedSchema,
  }),
);
/** Which term is no longer as the person saw it. */
export type BomRateChanged = z.infer<typeof changedSchema>;

/** The company's own items: those every new design has, and those a person typed before. No money. */
export const bomItemsSchema = z.object({
  every: z.array(bomOwnSchema),
  /** Of the designs saved last, the newest first; one of a name and a unit. */
  used: z.array(z.object({ name: line, unit: z.string(), group: z.string() })),
});
export type BomItemsWire = z.infer<typeof bomItemsSchema>;

/** `every`: new designs have it from now on, or no longer do. */
export const bomItemWriteSchema = z.object({ item: bomOwnItemSchema, every: z.boolean() });
export type BomItemWrite = z.infer<typeof bomItemWriteSchema>;

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const bomRatesContract = c.router({
  cost: {
    method: 'POST',
    path: '/designs/:id/bom/cost',
    pathParams: designParamsSchema,
    body: bomCostAskSchema,
    metadata: GROWING_BODY,
    summary: 'What the counted lines of a design’s BOM cost to buy, line by line and in all',
    responses: {
      200: bomMoneySchema,
      401: unauthenticatedEnvelope,
      404: notFound,
    },
  },
  setRate: {
    method: 'PUT',
    path: '/designs/:id/bom/rate',
    pathParams: designParamsSchema,
    body: bomRateWriteSchema,
    summary:
      'The rate, the tax or the supplier of a thing in one design, saved for new ones too if asked',
    responses: {
      204: c.noBody(),
      401: unauthenticatedEnvelope,
      404: notFound,
      409: bomRateChangedEnvelope,
      /** The lead is closed; or the price book has no room for a rate of steel (`DOMAIN_RULE_VIOLATION`). */
      422: z.union([designActRefusedEnvelope, errorEnvelope(baseError('DOMAIN_RULE_VIOLATION'))]),
    },
  },
  items: {
    method: 'GET',
    path: '/bom/items',
    summary: 'The items every new design has, and the ones typed before',
    responses: { 200: bomItemsSchema, 401: unauthenticatedEnvelope },
  },
  setItem: {
    method: 'PUT',
    path: '/bom/items',
    body: bomItemWriteSchema,
    summary: 'Give every new design an item, or no longer',
    responses: {
      204: c.noBody(),
      401: unauthenticatedEnvelope,
      /** The company has as many as a design can hold. */
      422: errorEnvelope(baseError('DOMAIN_RULE_VIOLATION')),
    },
  },
});
