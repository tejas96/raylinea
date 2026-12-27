import {
  BOM_COST_LINES_MAX,
  BOM_GROUPS,
  FILE_CONTENT_TYPES,
  PAPER_NOTES_MAX,
  PAPER_READERS,
  PAPER_SIZES,
  PAPER_TEXT_MAX,
  PURCHASE_KINDS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  currencyCodeSchema,
  extensibleEnum,
  fileDownloadSchema,
  fileNameSchema,
  GROWING_BODY,
  nonNegativeAmountSchema,
  percentSchema,
  uuidSchema,
} from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { bomLineCostSchema, bomQuantitySchema, bomSumSchema, boughtThingSchema } from './bom-rates';
import { designParamsSchema } from './design';
import { signerSchema } from './design-sign';
import { designCountSchema } from './design-version';
import { siteSeenSchema } from './site';

const c = initContract();

/*
 * The BOM on paper: the device sends the words and the counts as its list shows them, in English, and the
 * server adds who, when and, where it is asked and allowed, the money. The paper is kept as it was made, and
 * its PDF, its Excel and the screen all read that one record. No amount is ever taken from a device.
 */

const said = z.string().trim().min(1).max(PAPER_TEXT_MAX);
const sentences = z.array(said).max(PAPER_NOTES_MAX);

const rowSchema = z.object({
  name: said,
  spec: said.nullable(),
  make: said.nullable(),
  note: said.nullable(),
  /** How it is not as the design has it: "+ 30 extra". */
  labels: sentences,
  /** What the drawing needs, and what is bought more; `null` where no drawing counts it, or its reader needs neither. */
  qty: bomQuantitySchema.nullable(),
  wastage: bomQuantitySchema.nullable(),
  /** What those two are counted in, where the order is in another: metres, for an order in rolls. */
  countedIn: said.nullable(),
  order: bomQuantitySchema,
  unit: said,
});

const sharedSchema = z.object({
  size: z.enum(PAPER_SIZES),
  /** The size of the design, in kW. */
  kw: z.number().nonnegative(),
  /** What the list has not, and what is wrong with the design under it. */
  notes: sentences,
  /** For the crew: what is bought and on no drawing. */
  notDrawn: z.array(z.object({ name: said, amount: said })).max(PAPER_NOTES_MAX),
  /** For the crew: what to ask before the work starts. */
  asks: sentences,
});

export const bomPaperWriteSchema = sharedSchema
  .extend({
    reader: z.enum(PAPER_READERS),
    /** The save of the design that the list was counted from. */
    version: z.number().int().nonnegative(),
    withRates: z.boolean(),
    /** What the design itself counts: the version the paper is of keeps it. A page of before versions sends none, and its paper has no version. */
    counted: designCountSchema.optional(),
    /** The site it was counted for. Absent from an older page, whose count is taken as before. */
    site: siteSeenSchema.optional(),
    /** What is bought, and nothing else. At least one: a paper with nothing on it is none. */
    groups: z
      .array(
        z.object({
          group: z.enum(BOM_GROUPS),
          name: said,
          rows: z
            .array(
              rowSchema.extend({
                /** What the server prices it by. */
                priced: z.object({
                  thing: boughtThingSchema,
                  tax: z.enum(PURCHASE_KINDS),
                  amount: bomQuantitySchema,
                  /** What the rate is for, where that is not what the order is counted in: a kilo of a bar. */
                  per: said.nullable(),
                }),
              }),
            )
            .min(1),
        }),
      )
      .min(1),
  })
  .refine(
    ({ groups }) => groups.reduce((sum, { rows }) => sum + rows.length, 0) <= BOM_COST_LINES_MAX,
    { message: `A paper holds ${BOM_COST_LINES_MAX} lines at most.`, path: ['groups'] },
  );
export type BomPaperWrite = z.infer<typeof bomPaperWriteSchema>;

/** What a line costs, as the server said it when the paper was made; `rate` `null`: it is missing. */
const rowMoneySchema = z.object({
  rate: nonNegativeAmountSchema.nullable(),
  per: said.nullable(),
  taxPct: percentSchema.nullable(),
  supplier: said.nullable(),
  cost: bomLineCostSchema,
});

/** A sign as a paper says it: whose, and of which version; `counts` `false`: what was signed is not what this paper is of. */
const paperSignSchema = signerSchema.omit({ outside: true }).extend({
  version: z.number().int().positive(),
  counts: z.boolean(),
});
export type PaperSign = z.infer<typeof paperSignSchema>;

/**
 * A paper as it is kept. Every read of one goes through this shape, so a field added later is optional, a new
 * reader is still read, and no limit is lowered later.
 */
export const bomPaperContentSchema = sharedSchema.extend({
  reader: extensibleEnum(PAPER_READERS),
  /** The company's own calendar day. */
  day: z.string().date(),
  madeBy: z.string(),
  company: z.object({
    name: z.string(),
    address: z.string().nullable(),
    logoFileId: uuidSchema.nullable(),
  }),
  project: z.string().nullable(),
  site: z.string().nullable(),
  /** The number of the design on its site. */
  design: z.number().int().positive(),
  /** The company's number for this design, and which version of it the paper is of; a paper of before versions has none. */
  issue: z.object({ job: said, version: z.number().int().positive() }).optional(),
  /** The two signs as they stood that moment, `null`: not signed; a paper of before signs has neither. */
  signs: z
    .object({ steel: paperSignSchema.nullable(), electric: paperSignSchema.nullable() })
    .optional(),
  groups: z.array(
    z.object({
      name: said,
      rows: z.array(rowSchema.extend({ money: rowMoneySchema.nullable() })),
      sum: bomSumSchema.nullable(),
    }),
  ),
  /** `null`: counts only, and nothing on the paper is an amount. */
  money: z
    .object({
      currencyCode: currencyCodeSchema,
      /** The tax by the market's own name. */
      taxName: z.string(),
      bos: bomSumSchema.nullable(),
      all: bomSumSchema,
      /** Lines with an amount and no tax. */
      taxMissing: z.number().int().nonnegative(),
      /** The sum is past what an amount can be: no line and no sum has one. */
      tooLarge: z.boolean(),
    })
    .nullable(),
});
export type BomPaperContent = z.infer<typeof bomPaperContentSchema>;

/** The same paper as it is drawn: the logo by an address that opens for some minutes. */
export const bomPaperSchema = bomPaperContentSchema.extend({
  id: uuidSchema,
  company: bomPaperContentSchema.shape.company
    .omit({ logoFileId: true })
    .extend({ logoUrl: z.string().url().nullable() }),
});
export type BomPaper = z.infer<typeof bomPaperSchema>;

const notFound = errorEnvelope(baseError('NOT_FOUND'));
const paperParamsSchema = designParamsSchema.extend({ paperId: uuidSchema });

/** A paper's file, with the name it is saved under: a device that sends it on itself never sees the store's. */
export const paperFileSchema = fileDownloadSchema.extend({
  name: fileNameSchema,
  type: extensibleEnum(FILE_CONTENT_TYPES),
});
export type PaperFile = z.infer<typeof paperFileSchema>;

/** `null`: it is still being made. With rates and no right to them, the shared 403. */
const fileAnswers = {
  200: z.object({ download: paperFileSchema.nullable() }),
  401: unauthenticatedEnvelope,
  404: notFound,
};

export const bomPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/bom/papers',
    pathParams: designParamsSchema,
    body: bomPaperWriteSchema,
    metadata: GROWING_BODY,
    /** Sent again it makes no second one: the same list with the same signs on the same day is the same paper. */
    summary: 'A design’s BOM as a paper for one reader, counts only or with rates',
    responses: {
      201: bomPaperSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      /** The design was saved since the list was counted. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/bom/papers/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'A paper’s PDF: made on first ask, then kept; null while it is made',
    responses: fileAnswers,
  },
  excel: {
    method: 'GET',
    path: '/designs/:id/bom/papers/:paperId/excel',
    pathParams: paperParamsSchema,
    summary: 'A paper’s Excel: made on first ask, then kept',
    responses: fileAnswers,
  },
  print: {
    method: 'GET',
    path: '/paper-print/:paperId',
    pathParams: z.object({ paperId: uuidSchema }),
    query: z.object({ grant: z.string().min(16).max(200) }),
    summary:
      'A paper for the document renderer alone, behind a short-lived signed grant — exactly what the screen draws',
    responses: { 200: bomPaperSchema, 404: notFound },
  },
});
