import { DRAWING_READERS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, GROWING_BODY, uuidSchema } from '../common';
import {
  baseError,
  errorEnvelope,
  errorEnvelopeWithFacts,
  unauthenticatedEnvelope,
} from '../error';
import { designParamsSchema } from './design';
import {
  paperFileAnswers,
  paperHeadShape,
  paperIssueSchema,
  paperNotFound,
  paperParamsSchema,
} from './paper';

const c = initContract();

/*
 * The papers of a design that go to one reader together, as one PDF. Each is a paper of its own, made and kept by its
 * own route; a set names them in their order, and its PDF is theirs, one behind the other.
 */

/** More than the papers of any design: the roof certificates are one for each building. */
const SET_PAPERS_MAX = 100;
/** One paper alone has a PDF of its own. */
const SET_PAPERS_MIN = 2;

export const paperSetWriteSchema = z.object({
  /**
   * Who it is for: its drawings were made for this reader, and its BOM for the reader of a BOM that they get
   * (`bomReaderFor`). The other papers are the same for all.
   */
  reader: z.enum(DRAWING_READERS),
  /** The papers by their ids, as they stand one behind the other. */
  papers: z
    .array(uuidSchema)
    .min(SET_PAPERS_MIN)
    .max(SET_PAPERS_MAX)
    .refine((papers) => new Set(papers).size === papers.length, {
      message: 'A paper is named twice.',
    }),
});
export type PaperSetWrite = z.infer<typeof paperSetWriteSchema>;

/** A set as it is kept. A field added later is optional. */
export const paperSetContentSchema = z.object({
  kind: z.literal('set'),
  ...paperHeadShape,
  issue: paperIssueSchema,
  reader: extensibleEnum(DRAWING_READERS),
  papers: z.array(uuidSchema),
});
export type PaperSetContent = z.infer<typeof paperSetContentSchema>;

export const PAPERS_NOT_ONE_SET = 'PAPERS_NOT_ONE_SET';
export const PAPER_UNREADABLE = 'PAPER_UNREADABLE';
/** The paper whose file is locked or damaged: a certificate that was signed on paper and added again. */
export const paperUnreadableEnvelope = errorEnvelopeWithFacts(
  z.literal(PAPER_UNREADABLE),
  z.object({ paper: uuidSchema }),
);

export const paperSetContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/paper-sets',
    pathParams: designParamsSchema,
    body: paperSetWriteSchema,
    metadata: GROWING_BODY,
    /** The same papers for the same reader, named again by the same person on the same day, are the same set. */
    summary: 'Papers of a design that go to one reader together, as one PDF',
    responses: {
      200: z.object({ id: uuidSchema }),
      401: unauthenticatedEnvelope,
      /** Also where one of the papers is not of this design. */
      404: paperNotFound,
      /** The design was saved between two of them, or one is of no version. */
      409: errorEnvelope(baseError('CONFLICT')),
      /**
       * One of them was made for another reader, has rates that this reader may not see, is a second of its kind, or
       * is a set itself.
       */
      422: errorEnvelope(z.literal(PAPERS_NOT_ONE_SET)),
    },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/paper-sets/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'The PDF of all papers of a set: made on first ask, then kept; null while it is made',
    responses: {
      ...paperFileAnswers,
      /** No set goes out with one of its papers missing. */
      422: paperUnreadableEnvelope,
    },
  },
});
