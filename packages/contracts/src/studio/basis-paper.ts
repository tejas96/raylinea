import type { BasisFact, BasisFacts } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { GROWING_BODY } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { designLookedAt } from './design-version';
import {
  designToldShape,
  paperFileAnswers,
  paperHeadShape,
  paperIssueSchema,
  paperNotFound,
  paperParamsSchema,
  paperPrintAsk,
  paperShownShape,
  paperSignsSchema,
  wiringFaultsSchema,
} from './paper';

const c = initContract();

/*
 * The design basis report: each value that a design was worked out from, and where it is from. The server works the
 * values out itself, from the design as it is saved, with the sums of its drawings. It never says that a value is
 * enough: the engineer does.
 */

export const basisPaperWriteSchema = z.object({
  ...designLookedAt,
  ...designToldShape,
});
export type BasisPaperWrite = z.infer<typeof basisPaperWriteSchema>;

const factsSchema: z.ZodType<BasisFacts, z.ZodTypeDef, unknown> = z.object({
  title: z.string(),
  facts: z.array(
    z.object({
      name: z.string(),
      says: z.string(),
      from: z.string().nullable(),
      warns: z.boolean(),
    } satisfies Record<keyof BasisFact, z.ZodTypeAny>),
  ),
});

/** A report as it is kept, in the words it was printed with. A field added later is optional. */
export const basisPaperContentSchema = z.object({
  kind: z.literal('basis'),
  ...paperHeadShape,
  issue: paperIssueSchema,
  signs: paperSignsSchema,
  /** 0 also where the design has no wiring; absent: nobody could count them. */
  wiringFaults: wiringFaultsSchema.optional(),
  groups: z.array(factsSchema),
  notes: z.array(z.string()),
});
export type BasisPaperContent = z.infer<typeof basisPaperContentSchema>;

/** The same as it is drawn. */
export const basisPaperSchema = basisPaperContentSchema
  .omit({ kind: true })
  .extend(paperShownShape);
export type BasisPaper = z.infer<typeof basisPaperSchema>;

export const basisPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/basis/papers',
    pathParams: designParamsSchema,
    body: basisPaperWriteSchema,
    metadata: GROWING_BODY,
    /**
     * Sent again it makes no second one: the same values of one version of the design, by one person on one day, are the
     * same paper.
     */
    summary:
      'The design basis report: each value that the design was worked out from, and its source',
    responses: {
      200: basisPaperSchema,
      401: unauthenticatedEnvelope,
      404: paperNotFound,
      /** The design was saved since the person looked. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/basis/papers/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'The report’s PDF: made on first ask, then kept; null while it is made',
    responses: paperFileAnswers,
  },
  print: {
    method: 'GET',
    path: '/basis-paper-print/:paperId',
    ...paperPrintAsk,
    summary:
      'The paper for the document renderer alone, behind a short-lived signed grant — exactly what the screen draws',
    responses: { 200: basisPaperSchema, 404: paperNotFound },
  },
});
