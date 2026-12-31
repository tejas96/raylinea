import { SHEET_FROMS, WIRED_LOSSES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, GROWING_BODY, hexColourSchema, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { designCountSchema, designLookedAt, designYearSchema } from './design-version';
import { keptSunSchema, shownSunSchema } from './house-sun';
import {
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
 * A design's year on paper: the sun and the shade on its panels, and what they give. The device sends the figures
 * as its window shows them; the server adds who and when, and the pictures that the version of the design keeps.
 * The paper is kept as it was made, and its PDF and the screen read that one record.
 */

const kwh = z.number().int().nonnegative();

const figuresShape = {
  /** The panels, in kW. */
  kw: z.number().positive(),
  panels: z.number().int().positive(),
  /** `null` before there is wiring, or where an inverter does not say it. */
  inverterKw: z.number().positive().nullable(),
  /** The roofs that hold panels, as seen from above; `null`: none stands on a roof. */
  roofM2: z.number().positive().nullable(),
  kwhPerKw: kwh,
  /** The hours at full power, in percent of the year (CUF). */
  loadPercent: z.number().nonnegative(),
  /** What the source says of the sun; `null`: it told only what the panels give with no losses. */
  sun: z
    .object({
      kwhM2: kwh,
      /** What is left of the sun after all losses (PR). */
      performancePercent: z.number().nonnegative(),
      /** Nine of ten years give this or more (P90); `null`: how its years spread is not known. */
      ninetyKwh: kwh.nullable(),
    })
    .nullable(),
  /** The year comes from the district's table, not from the energy source of record. */
  guessed: z.boolean(),
  /** An inverter does not say its power: nothing is counted above its limit. */
  limitUnknown: z.boolean(),
};
const lastShape = {
  year: z.number().int().positive(),
  kwh,
  fallPercent: z.number().min(0).max(100),
};

export const energyPaperWriteSchema = z
  .object({
    ...designLookedAt,
    /** With no year there is no report. */
    counted: designCountSchema.extend({ energy: designYearSchema }),
    ...figuresShape,
    /** The last year that the design is counted for; `null`: the market says none. */
    last: z.object({ ...lastShape, from: z.enum(SHEET_FROMS) }).nullable(),
    /** The losses of the wiring that are usual values. */
    usual: z.array(z.enum(WIRED_LOSSES)).max(WIRED_LOSSES.length),
    /** The page of the shade is left out where its version has no pictures yet: this device cannot make them. */
    withoutShade: z.boolean(),
  })
  .refine(
    ({ sun, counted: { energy } }) =>
      energy.losses === undefined || energy.losses.fromSun === (sun !== null),
    { message: 'The losses start at the sun where the source says it.', path: ['sun'] },
  )
  .refine(
    ({ last, counted: { energy } }) =>
      last === null ||
      energy.yearlyFallPercent === undefined ||
      energy.yearlyFallPercent === last.fallPercent,
    { message: 'The last year falls as the year says.', path: ['last'] },
  );
export type EnergyPaperWrite = z.infer<typeof energyPaperWriteSchema>;

/** A paper as it is kept. Every read of one goes through this shape, so a field added later is optional. */
export const energyPaperContentSchema = z.object({
  /** What tells it from a design's other papers: a BOM has none. */
  kind: z.literal('energy'),
  ...paperHeadShape,
  issue: paperIssueSchema,
  ...figuresShape,
  last: z.object({ ...lastShape, from: extensibleEnum(SHEET_FROMS) }).nullable(),
  usual: z.array(extensibleEnum(WIRED_LOSSES)),
  year: designYearSchema,
  /** The company's own colour as it was that day; `null`: it picked none. */
  brandColour: hexColourSchema.nullable(),
  /** The sun on the panels, as the version keeps it; `null`: it has none, and the paper has no such page. */
  shade: keptSunSchema.nullable(),
});
export type EnergyPaperContent = z.infer<typeof energyPaperContentSchema>;

/** The same paper as it is drawn. */
export const energyPaperSchema = energyPaperContentSchema
  .omit({ kind: true })
  .extend({ ...paperShownShape, shade: shownSunSchema.nullable() });
export type EnergyPaper = z.infer<typeof energyPaperSchema>;

export const energyPaperAnswerSchema = z.discriminatedUnion('answer', [
  z.object({ answer: z.literal('made'), paper: energyPaperSchema }),
  /**
   * No paper yet: this version has no pictures of its shade, and the reader may keep them. Their device keeps them
   * (`PUT /designs/{id}/versions/{versionId}/sun`) and asks again, or asks for a paper without that page.
   */
  z.object({ answer: z.literal('shade_wanted'), versionId: uuidSchema }),
]);
export type EnergyPaperAnswer = z.infer<typeof energyPaperAnswerSchema>;

export const energyPaperContract = c.router({
  make: {
    method: 'POST',
    path: '/designs/:id/energy/papers',
    pathParams: designParamsSchema,
    body: energyPaperWriteSchema,
    metadata: GROWING_BODY,
    /** Sent again it makes no second one: the same figures of one version with the same page of the shade, by one person on one day, are the same paper. */
    summary: 'A design’s year as a paper: the shade on its panels, its months and its losses',
    responses: {
      200: energyPaperAnswerSchema,
      401: unauthenticatedEnvelope,
      404: paperNotFound,
      /** The design was saved since the year was counted. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
  },
  pdf: {
    method: 'GET',
    path: '/designs/:id/energy/papers/:paperId/pdf',
    pathParams: paperParamsSchema,
    summary: 'The paper’s PDF: made on first ask, then kept; null while it is made',
    responses: paperFileAnswers,
  },
  print: {
    method: 'GET',
    path: '/energy-paper-print/:paperId',
    ...paperPrintAsk,
    summary:
      'The paper for the document renderer alone, behind a short-lived signed grant — exactly what the screen draws',
    responses: { 200: energyPaperSchema, 404: paperNotFound },
  },
});
