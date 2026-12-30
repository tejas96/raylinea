import type { HouseFacts } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { GROWING_BODY, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { designSignRefusedEnvelope, signerSchema } from './design-sign';
import { designLookedAt } from './design-version';
import {
  paperFileAnswers,
  paperHeadShape,
  paperIssueSchema,
  paperNotFound,
  paperParamsSchema,
  paperPrintAsk,
  paperShownShape,
  paperText,
} from './paper';

const c = initContract();

/*
 * A roof certificate: what one building of a design carries, for the engineer who says if it can. The server works
 * the facts out itself, from the design as it is saved, with the sums of the loads sheet; the words are the
 * engineer's own, and no app writes or offers any. The newest of a building is the one that stands.
 */

/** Who says it; each may stay empty, for a pen. */
const roofSignerSchema = signerSchema
  .pick({ qualification: true, licence: true })
  .extend({ name: signerSchema.shape.name.nullable() });

const engineerShape = {
  words: paperText.nullable(),
  signer: roofSignerSchema,
  /** The certificate that was signed on paper: it is what is saved and sent in the place of this one. */
  signedFileId: uuidSchema.nullable(),
  /** The newest of this building on the person's screen; `null`: they saw none. */
  replaces: uuidSchema.nullable(),
};

export const roofPaperWriteSchema = z.object({
  ...designLookedAt,
  /** A roof of the building it is for. */
  roof: uuidSchema,
  /** The mark of the building as the person saw it: their words and their signed file are of that. */
  mark: z.string(),
  ...engineerShape,
});
export type RoofPaperWrite = z.infer<typeof roofPaperWriteSchema>;

const factsSchema: z.ZodType<HouseFacts, z.ZodTypeDef, unknown> = z.object({
  title: z.string().nullable(),
  facts: z.array(z.object({ name: z.string(), says: z.string(), warns: z.boolean() })),
});

/** A certificate as it is kept, in the words it was printed with. A field added later is optional. */
export const roofPaperContentSchema = z.object({
  kind: z.literal('roof'),
  ...paperHeadShape,
  issue: paperIssueSchema,
  roof: uuidSchema,
  /** Which building it is, from 1, and of how many: of those with tables on them. */
  house: z.object({ number: z.number().int().positive(), of: z.number().int().positive() }),
  groups: z.array(factsSchema),
  notes: z.array(z.string()),
  /** What the roofs are and carry, with no words: another one now says that the design changed since. */
  mark: z.string(),
  ...engineerShape,
});
export type RoofPaperContent = z.infer<typeof roofPaperContentSchema>;

/** The same as it is drawn. */
export const roofPaperSchema = roofPaperContentSchema
  .omit({ kind: true, replaces: true })
  .extend(paperShownShape);
export type RoofPaper = z.infer<typeof roofPaperSchema>;

export const roofPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/roof/papers',
    pathParams: designParamsSchema,
    body: roofPaperWriteSchema,
    metadata: GROWING_BODY,
    /** One that says what the newest of the building says makes no second one: it answers that one. */
    summary: 'The roof certificate of one building, by a person who may sign designs',
    responses: {
      200: roofPaperSchema,
      401: unauthenticatedEnvelope,
      404: paperNotFound,
      /**
       * The design was saved since the person looked, the building is or carries something else than they saw, or
       * another certificate of it was made.
       */
      409: errorEnvelope(baseError('CONFLICT')),
      /**
       * `paper`: the signed file is not of this design. `nothing`: the building has no table on it, the design has no
       * steel, or it stands on the ground.
       */
      422: designSignRefusedEnvelope,
    },
  },
  list: {
    method: 'GET',
    path: '/designs/:id/roof/papers',
    pathParams: designParamsSchema,
    summary: 'The roof certificates of a design: the newest made for each roof, the newest first',
    responses: {
      200: z.object({ papers: z.array(roofPaperSchema) }),
      401: unauthenticatedEnvelope,
      404: paperNotFound,
    },
  },
  file: {
    method: 'GET',
    path: '/designs/:id/roof/papers/:paperId/file',
    pathParams: paperParamsSchema,
    summary:
      'The certificate to save and to send: the signed one where it was added, else its PDF, made on first ask; null while it is made',
    responses: paperFileAnswers,
  },
  print: {
    method: 'GET',
    path: '/roof-paper-print/:paperId',
    ...paperPrintAsk,
    summary:
      'The paper for the document renderer alone, behind a short-lived signed grant — exactly what the screen draws',
    responses: { 200: roofPaperSchema, 404: paperNotFound },
  },
});
