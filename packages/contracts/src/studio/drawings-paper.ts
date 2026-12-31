import {
  CONNECTION_NUMBER_MAX,
  DESIGN_SIGN_KINDS,
  DRAWING_CODES,
  DRAWING_READERS,
  PICTURE_NAME,
  VIEWS_BARRED,
} from '@raylinea/domain';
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
import { designLookedAt } from './design-version';
import { drawingPageSchema, drawnSheetSchema } from './drawing-sheets';
import {
  paperFileAnswers,
  paperHeadShape,
  paperIssueSchema,
  paperNotFound,
  paperParamsSchema,
  paperPrintAsk,
  paperSignsSchema,
} from './paper';
import { designPictureFileRefusedEnvelope } from './picture';

const c = initContract();

/*
 * A design's drawings as a paper. The server draws the sheets itself, from the design as it is saved, and keeps them
 * with the version that design is; a sheet that a sign names is the one that was signed. The paper keeps whose set it is. The screen, the PDF, the CAD file and the
 * picture of one sheet all read that one record.
 */

/** The sheets that a sign names, as they were signed, with no frame. */
export const signedSheetsSchema = z.object({ sheets: z.array(drawingPageSchema) });
export type SignedSheets = z.infer<typeof signedSheetsSchema>;

const wiringFaultsSchema = z.number().int().nonnegative();
const connectionNumberSchema = z.string().trim().min(1).max(CONNECTION_NUMBER_MAX).nullable();

export const drawingsPaperWriteSchema = z
  .object({
    ...designLookedAt,
    /** No source knows what the place makes in a year. Absent: a year that `counted` does not say could not be read. */
    yearUnknown: z.literal(true).optional(),
    /**
     * The red faults of the Wiring step; its warnings are not in it. Absent: the design has no wiring, the device could
     * not work it out, or the app is older than this.
     */
    wiringFaults: wiringFaultsSchema.optional(),
    /** Who it is for: the set has the sheets of that reader, or those in `drawings`. Absent: every sheet. */
    reader: z.enum(DRAWING_READERS).optional(),
    /** The drawings that a person picked for that reader, by their numbers. Absent: those that this reader gets. */
    drawings: z.array(z.enum(DRAWING_CODES)).min(1).max(DRAWING_CODES.length).optional(),
    /** What the power company knows the site by, for the cover of its set. Absent: the cover has no such table. */
    connection: z
      .object({ consumer: connectionNumberSchema, application: connectionNumberSchema })
      .optional(),
    /**
     * The device draws the pictures of the 3D on a sheet. `wait`: it can also take them, where the version lacks one that
     * its sheets need and this person may keep them; `as_kept`: a version that lacks one has a paper without its 3D
     * views. Absent: an app that knows no pictures, whose paper has none.
     */
    pictures: z.enum(['wait', 'as_kept']).optional(),
  })
  .refine(({ reader, connection }) => connection === undefined || reader === 'discom', {
    message: 'Only a power company gets the numbers that it knows the site by.',
    path: ['connection'],
  });
export type DrawingsPaperWrite = z.infer<typeof drawingsPaperWriteSchema>;

/** A paper as it is kept: what the frame of its sheets says. A field added later is optional. */
export const drawingsPaperContentSchema = z.object({
  kind: z.literal('drawings'),
  ...paperHeadShape,
  issue: paperIssueSchema,
  /** The size of the design, in kW. */
  kw: z.number().nonnegative(),
  /** Who drew the design, where `madeBy` made the paper of it. */
  drawnBy: z.string().nullable(),
  signs: paperSignsSchema,
  /** As the device that made it counted them: the sheets of the wiring say it, also where it is absent. */
  wiringFaults: wiringFaultsSchema.optional(),
  /** The set of sheets it shows, as its version keeps it. */
  sheetsId: uuidSchema,
  /** Who it is for; absent: a paper of before it was said, with every sheet. */
  reader: extensibleEnum(DRAWING_READERS).optional(),
});
export type DrawingsPaperContent = z.infer<typeof drawingsPaperContentSchema>;

/** The paper as it is drawn: every sheet with its frame, which says whose the set is. */
export const drawingsPaperSchema = z.object({
  id: uuidSchema,
  /** Opens for some minutes. */
  logoUrl: z.string().url().nullable(),
  sheets: z.array(drawnSheetSchema),
  /** The pictures on its sheets by their names, each by an address that opens for some minutes. Absent: it has none. */
  pictures: z.record(z.string(), z.string().url()).optional(),
  /** Who it is for. An api that does not know readers leaves it out, and its set has every sheet. */
  reader: extensibleEnum(DRAWING_READERS).optional(),
  /** Why it has no 3D views where the device said it waits for them. Absent: it has them, or the design has none. */
  viewsBarred: extensibleEnum(VIEWS_BARRED).optional(),
});
export type DrawingsPaper = z.infer<typeof drawingsPaperSchema>;

/**
 * No paper yet: the version lacks a picture that its sheets need, and the reader may keep it. Their device keeps them
 * (`PUT /designs/{id}/versions/{versionId}/views`) and asks again, or asks for the paper as the version is kept.
 */
export const drawingsViewsWantedSchema = z.object({ versionId: uuidSchema });
/** What an ask for the paper gives. */
export type DrawingsPaperAnswer =
  | { readonly answer: 'made'; readonly paper: DrawingsPaper }
  | ({ readonly answer: 'views_wanted' } & Readonly<z.infer<typeof drawingsViewsWantedSchema>>);

/** More than the sheets of any design have room for. */
const VIEWS_MAX = 64;

/** Pictures of the 3D of a design's version, each a stored JPEG of this design (`subjectKind: 'design'`). */
export const keepViewsSchema = z
  .object({
    views: z
      .array(z.object({ view: z.string().regex(PICTURE_NAME), fileId: uuidSchema }).strict())
      .min(1)
      .max(VIEWS_MAX)
      .refine((views) => new Set(views.map(({ view }) => view)).size === views.length, {
        message: 'A view is named twice.',
      }),
  })
  .strict();
export type KeepViews = z.infer<typeof keepViewsSchema>;

export const DRAWINGS_NOT_SIGNED = 'DRAWINGS_NOT_SIGNED';
/** The signs that the set of this reader still waits for. */
export const drawingsNotSignedEnvelope = errorEnvelopeWithFacts(
  z.literal(DRAWINGS_NOT_SIGNED),
  z.object({ missing: z.array(extensibleEnum(DESIGN_SIGN_KINDS)) }),
);

export const drawingsPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/drawings/papers',
    pathParams: designParamsSchema,
    body: drawingsPaperWriteSchema,
    metadata: GROWING_BODY,
    /** The same sheets with the same frame, made again by the same person on the same day, are the same paper. */
    summary: 'A design’s drawings as a paper: its sheets, kept with the version of the design',
    responses: {
      200: drawingsPaperSchema,
      /** Only to a device that said it waits. */
      202: drawingsViewsWantedSchema,
      401: unauthenticatedEnvelope,
      /** Also where the design has none of the drawings that were asked for. */
      404: paperNotFound,
      /** The design was saved since it was counted. */
      409: errorEnvelope(baseError('CONFLICT')),
      /** A customer gets no drawing before both signs are given to the design as it stands. */
      422: drawingsNotSignedEnvelope,
    },
  },
  keepViews: {
    method: 'PUT',
    path: '/designs/:id/versions/:versionId/views',
    pathParams: designParamsSchema.extend({ versionId: uuidSchema }),
    body: keepViewsSchema,
    metadata: GROWING_BODY,
    summary:
      'Keep the pictures of a design version’s 3D for its drawings; one that it has already stays',
    responses: {
      /** `kept: false`: it had them all. */
      200: z.object({ kept: z.boolean() }),
      401: unauthenticatedEnvelope,
      404: paperNotFound,
      422: designPictureFileRefusedEnvelope,
    },
  },
  signedSheets: {
    method: 'GET',
    path: '/designs/:id/signs/:signId/sheets',
    pathParams: designParamsSchema.extend({ signId: uuidSchema }),
    summary:
      'The sheets that a sign of a design names, as they were signed: a screen shows what a paper does',
    responses: { 200: signedSheetsSchema, 401: unauthenticatedEnvelope, 404: paperNotFound },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/drawings/papers/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'The PDF of all sheets: made on first ask, then kept; null while it is made',
    responses: paperFileAnswers,
  },
  dxf: {
    method: 'GET',
    path: '/designs/:id/drawings/papers/:paperId/dxf',
    pathParams: paperParamsSchema,
    summary: 'All sheets as one CAD file, in metres with north up: made on first ask, then kept',
    responses: paperFileAnswers,
  },
  sheetPng: {
    method: 'GET',
    path: '/designs/:id/drawings/papers/:paperId/sheets/:sheet/png',
    pathParams: paperParamsSchema.extend({
      /** Its place in the set, from 1. */
      sheet: z.coerce.number().int().positive(),
    }),
    summary: 'The picture of one sheet: made on first ask, then kept; null while it is made',
    responses: paperFileAnswers,
  },
  print: {
    method: 'GET',
    path: '/drawings-paper-print/:paperId',
    ...paperPrintAsk,
    summary:
      'The paper for the document renderer alone, behind a short-lived signed grant: every sheet, or the one that the grant is for',
    responses: { 200: drawingsPaperSchema, 404: paperNotFound },
  },
});
