import { SUBJECT_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from './common';
import { signedInRefusals } from './error';

const c = initContract();

const foundSchema = z.object({
  kind: extensibleEnum(SUBJECT_KINDS),
  id: uuidSchema,
  label: z.string(),
  /** One more fact that tells two alike apart: a role, a town, a day. */
  detail: z.string().nullable(),
});
export type Found = z.infer<typeof foundSchema>;

/** One box over every record the reader may see. Pages and acts are found in the app itself. */
export const searchContract = c.router({
  find: {
    method: 'GET',
    path: '/search',
    query: z.object({ text: z.string().trim().min(1).max(100) }),
    summary: 'Records whose name, number or address holds the text, a few of each kind',
    responses: { 200: z.object({ items: z.array(foundSchema) }), ...signedInRefusals },
  },
});
