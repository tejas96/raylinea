import {
  ALL_NUMBER_KINDS,
  NUMBER_DIGITS_MAX,
  NUMBER_PATTERN_MAX,
  NUMBER_RESTARTS,
  RUNNING_NUMBER_MAX,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum } from './common';
import { changeRefusals, refusal, signedInRefusals } from './error';
import { namesOf } from './person';

const c = initContract();

/** How one kind of paper is numbered, and the number the next one gets. */
export const numberSeriesSchema = z.object({
  kind: extensibleEnum(namesOf(ALL_NUMBER_KINDS)),
  /** `INV/{year}/{number}` */
  pattern: z.string(),
  digits: z.number().int(),
  restarts: extensibleEnum(NUMBER_RESTARTS),
  /** The running number of the next paper. */
  next: z.number().int(),
  /** The lowest running number that `next` can be set to: one more than the highest given. */
  lowestNext: z.number().int(),
  /** The next number as it is printed. */
  preview: z.string(),
  /** 0 until somebody changes the format. */
  version: z.number().int(),
  updatedAt: z.string().datetime().nullable(),
  updatedByName: z.string().nullable(),
});
export type NumberSeries = z.infer<typeof numberSeriesSchema>;

/** What is not sent stays. */
const numberSeriesChangeSchema = z.object({
  version: z.number().int(),
  pattern: z.string().trim().min(1).max(NUMBER_PATTERN_MAX).optional(),
  digits: z.number().int().min(1).max(NUMBER_DIGITS_MAX).optional(),
  restarts: z.enum(NUMBER_RESTARTS).optional(),
  next: z.number().int().min(1).max(RUNNING_NUMBER_MAX).optional(),
});
export type NumberSeriesChange = z.infer<typeof numberSeriesChangeSchema>;

export const numberContract = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      summary: 'How the papers of the company are numbered',
      responses: { 200: z.object({ items: z.array(numberSeriesSchema) }), ...signedInRefusals },
    },
    change: {
      method: 'PATCH',
      path: '/:kind',
      pathParams: z.object({ kind: z.enum(namesOf(ALL_NUMBER_KINDS)) }),
      body: numberSeriesChangeSchema,
      summary: 'Change the format or the next number of one kind of paper; old papers keep theirs',
      responses: {
        200: numberSeriesSchema,
        ...changeRefusals,
        422: refusal('NUMBER_GIVEN'),
      },
    },
  },
  { pathPrefix: '/number-series' },
);
