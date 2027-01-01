import { SUBJECT_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { uuidSchema } from './common';
import { recordRefusals } from './error';

const c = initContract();

const knownFactSchema = z.object({
  /** An amount is decimal text in the company's currency; a day is `YYYY-MM-DD`; `null` is no value. */
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]),
  /** The record and the field it stands in. */
  source: z.object({ kind: z.string(), id: z.string(), field: z.string() }),
  /** When that record was last changed. */
  at: z.string().datetime(),
});

/** By the fact's permanent name. One that the reader may not know is not in it. */
export const factBookSchema = z.record(knownFactSchema);
export type FactBookRead = z.infer<typeof factBookSchema>;

export const factContract = c.router(
  {
    read: {
      method: 'GET',
      path: '/:subjectKind/:subjectId',
      pathParams: z.object({ subjectKind: z.enum(SUBJECT_KINDS), subjectId: uuidSchema }),
      summary: 'All that is known of a record, for a condition, a price or a template',
      responses: { 200: z.object({ facts: factBookSchema }), ...recordRefusals },
    },
  },
  { pathPrefix: '/facts' },
);
