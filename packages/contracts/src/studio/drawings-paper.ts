import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { GROWING_BODY, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { designLookedAt } from './design-version';
import { drawnSheetSchema } from './drawing-sheets';
import {
  paperFileAnswers,
  paperHeadShape,
  paperIssueSchema,
  paperNotFound,
  paperParamsSchema,
  paperPrintAsk,
  paperSignsSchema,
} from './paper';

const c = initContract();

/*
 * A design's drawings as a paper. The server draws the sheets itself, from the design as it is saved, and keeps them
 * with the version that design is; the paper keeps whose set it is. The screen, the PDF, the CAD file and the
 * picture of one sheet all read that one record.
 */

const wiringFaultsSchema = z.number().int().nonnegative();

export const drawingsPaperWriteSchema = z.object({
  ...designLookedAt,
  /** No source knows what the place makes in a year. Absent: a year that `counted` does not say could not be read. */
  yearUnknown: z.literal(true).optional(),
  /**
   * The red faults of the Wiring step; its warnings are not in it. Absent: the design has no wiring, the device could
   * not work it out, or the app is older than this.
   */
  wiringFaults: wiringFaultsSchema.optional(),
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
});
export type DrawingsPaperContent = z.infer<typeof drawingsPaperContentSchema>;

/** The paper as it is drawn: every sheet with its frame, which says whose the set is. */
export const drawingsPaperSchema = z.object({
  id: uuidSchema,
  /** Opens for some minutes. */
  logoUrl: z.string().url().nullable(),
  sheets: z.array(drawnSheetSchema),
});
export type DrawingsPaper = z.infer<typeof drawingsPaperSchema>;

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
      401: unauthenticatedEnvelope,
      404: paperNotFound,
      /** The design was saved since it was counted. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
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
