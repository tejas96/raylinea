import {
  DRAWING_CODES,
  DRAWING_STAGES,
  SITE_CHANGE_TEXT_MAX,
  SITE_CHANGES_MAX,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, GROWING_BODY, memberRefSchema, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { signedCodesSchema } from './design-sign';
import { designLookedAt } from './design-version';

const c = initContract();

/*
 * What the drawings of a design say they are: for approval, for construction, or as built. The version that was for
 * construction is what the drawings as built are compared with; a person adds what the design cannot show.
 */

/**
 * The changes on the site that a person wrote, in their order, each with the drawings it is about. A later release may
 * let them be longer, so a read holds them to no limit.
 */
export const siteChangesSchema = z.array(z.object({ text: z.string(), codes: signedCodesSchema }));

export const designStageSchema = z.object({
  /** The save it was read against; 0: nothing is saved. */
  version: z.number().int().min(0),
  /** The version that has the drawings as they stand: the one for construction, else the newest. `null`: neither is. */
  asVersion: z.number().int().positive().nullable(),
  /** The line that says it, and who wrote it; a write names it. `null`: nobody said anything yet. */
  line: z.object({ id: uuidSchema, by: memberRefSchema }).nullable(),
  /** With no line: for approval. */
  stage: extensibleEnum(DRAWING_STAGES),
  /** The version that was last for construction; `null`: none was. */
  construction: z
    .object({
      version: z.number().int().positive(),
      at: z.string().datetime(),
      /** The drawings are not as that version has them. */
      changed: z.boolean(),
    })
    .nullable(),
  changes: siteChangesSchema,
  /** The reader may say it, and write the changes. */
  mayChange: z.boolean(),
});
export type DesignStage = z.infer<typeof designStageSchema>;

/** The line on the person's screen: one that somebody wrote meanwhile is not written over unseen. */
const seen = { seen: uuidSchema.nullable() };

/** The closed list, for a write and for the database. */
export const drawingStageSchema = z.enum(DRAWING_STAGES);

export const designStageWriteSchema = z.discriminatedUnion('stage', [
  z.object({ stage: z.literal(drawingStageSchema.enum.approval), ...seen }),
  z.object({
    stage: z.literal(drawingStageSchema.enum.construction),
    ...seen,
    /**
     * The design as the person looked at it: from now on it is what the crew builds from, and the written changes go.
     * Absent: the version that was for construction stays the one.
     */
    now: z.object(designLookedAt).optional(),
  }),
  z.object({ stage: z.literal(drawingStageSchema.enum.as_built), ...seen }),
]);
export type DesignStageWrite = z.infer<typeof designStageWriteSchema>;

export const siteChangesWriteSchema = z.object({
  ...seen,
  /**
   * The whole list. On the wire a drawing is any text, so a page sends back a change it could not wholly read; the api
   * takes only the drawings it knows.
   */
  changes: z
    .array(
      z.object({
        text: z.string().trim().min(1).max(SITE_CHANGE_TEXT_MAX),
        codes: z.array(z.string().openapi({ enum: [...DRAWING_CODES] })),
      }),
    )
    .max(SITE_CHANGES_MAX),
});
export type SiteChangesWrite = z.infer<typeof siteChangesWriteSchema>;

const notFound = errorEnvelope(baseError('NOT_FOUND'));
const written = {
  200: designStageSchema,
  401: unauthenticatedEnvelope,
  404: notFound,
  /** Somebody else wrote since the person looked, or the design was saved, or no version was for construction yet. */
  409: errorEnvelope(baseError('CONFLICT')),
};

export const designStageContract = c.router({
  read: {
    method: 'GET',
    path: '/designs/:id/stage',
    pathParams: designParamsSchema,
    summary:
      'What the drawings of a design are for, and the changes on the site that a person wrote',
    responses: { 200: designStageSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  say: {
    method: 'POST',
    path: '/designs/:id/stage',
    pathParams: designParamsSchema,
    body: designStageWriteSchema,
    metadata: GROWING_BODY,
    summary: 'Say what the drawings of a design are for',
    responses: written,
  },
  siteChanges: {
    method: 'PUT',
    path: '/designs/:id/site-changes',
    pathParams: designParamsSchema,
    body: siteChangesWriteSchema,
    summary: 'The changes on the site that the design cannot show: the whole list',
    responses: written,
  },
});
