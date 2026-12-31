import {
  HANDOVER_LOOKS,
  HANDOVER_PAPERS,
  HANDOVER_WRITES,
  type HandoverCell,
  type HandoverTable,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, GROWING_BODY } from '../common';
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
} from './paper';

const c = initContract();

/*
 * The papers that go with a plant once it is built: the O&M manual, the test report and the work completion report.
 * The server makes each from the design as it is saved. What only the site knows has a box to write in by hand.
 */

export const handoverPaperWriteSchema = z.object({
  ...designLookedAt,
  yearUnknown: designToldShape.yearUnknown,
  what: z.enum(HANDOVER_PAPERS),
});
export type HandoverPaperWrite = z.infer<typeof handoverPaperWriteSchema>;

const cellSchema = z.object({
  says: z.string(),
  write: extensibleEnum(HANDOVER_WRITES).nullable(),
} satisfies Record<keyof HandoverCell, z.ZodTypeAny>);

const tableSchema = z.object({
  look: extensibleEnum(HANDOVER_LOOKS),
  title: z.string(),
  note: z.string().nullable(),
  heads: z.array(z.string()),
  rows: z.array(z.array(cellSchema)),
} satisfies Record<keyof HandoverTable, z.ZodTypeAny>);

/** A paper as it is kept, in the words it was printed with. A field added later is optional. */
export const handoverPaperContentSchema = z.object({
  kind: z.literal('handover'),
  what: extensibleEnum(HANDOVER_PAPERS),
  ...paperHeadShape,
  issue: paperIssueSchema,
  /** What the design had not yet, so the paper lacks it. */
  lacks: z.array(z.string()),
  tables: z.array(tableSchema),
  notes: z.array(z.string()),
});
export type HandoverPaperContent = z.infer<typeof handoverPaperContentSchema>;

/** The same as it is drawn. */
export const handoverPaperSchema = handoverPaperContentSchema
  .omit({ kind: true })
  .extend(paperShownShape);
export type HandoverPaper = z.infer<typeof handoverPaperSchema>;

export const handoverPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/handover/papers',
    pathParams: designParamsSchema,
    body: handoverPaperWriteSchema,
    metadata: GROWING_BODY,
    /**
     * Sent again it makes no second one: the same words of one version of the design, by one person on one day, are the
     * same paper.
     */
    summary: 'The O&M manual, the test report or the work completion report of a design',
    responses: {
      200: handoverPaperSchema,
      401: unauthenticatedEnvelope,
      /** Also for a design with no panel: nothing is built from it. */
      404: paperNotFound,
      /** The design was saved since the person looked. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/handover/papers/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'The paper’s PDF: made on first ask, then kept; null while it is made',
    responses: paperFileAnswers,
  },
  print: {
    method: 'GET',
    path: '/handover-paper-print/:paperId',
    ...paperPrintAsk,
    summary:
      'The paper for the document renderer alone, behind a short-lived signed grant — exactly what the screen draws',
    responses: { 200: handoverPaperSchema, 404: paperNotFound },
  },
});
