import { CONSENT_WAYS, DATA_REQUESTS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { daySchema, extensibleEnum, uuidSchema } from '../common';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from '../error';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const ANSWER_MAX = 2_000;
const NAME_MAX = 200;
const version = z.number().int();

export const dataRequestSchema = z.object({
  id: uuidSchema,
  customerId: uuidSchema,
  customerName: z.string(),
  kind: extensibleEnum(DATA_REQUESTS),
  way: extensibleEnum(CONSENT_WAYS),
  askedOn: z.string(),
  confirmBy: z.string().nullable(),
  confirmedAt: z.string().datetime().nullable(),
  answerBy: z.string().nullable(),
  answeredAt: z.string().datetime().nullable(),
  answeredByName: z.string().nullable(),
  answer: z.string().nullable(),
  version,
});
export type DataRequestCase = z.infer<typeof dataRequestSchema>;
const requestsSchema = z.object({ items: z.array(dataRequestSchema) });

/** What a company keeps of one person, by where it stands, and what the law does not let go. */
const keptSchema = z.object({
  items: z.array(
    z.object({
      what: extensibleEnum([
        'leads',
        'sites',
        'talks',
        'notes',
        'papers',
        'files',
        'tasks',
        'consents',
      ]),
      count: z.number().int(),
      stays: z.boolean(),
    }),
  ),
});
export type KeptData = z.infer<typeof keptSchema>;

export const dataRequestRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '/data-requests',
      query: z.object({
        customerId: uuidSchema.optional(),
        only: z.enum(['open', 'all']).default('open'),
      }),
      summary: 'What people asked about their data, the nearest day first',
      responses: { 200: requestsSchema, ...signedInRefusals },
    },
    ask: {
      method: 'POST',
      path: '/customers/:id/data-requests',
      pathParams: byId,
      body: z.object({
        kind: z.enum(DATA_REQUESTS),
        way: z.enum(CONSENT_WAYS),
        askedOn: daySchema.optional(),
      }),
      summary: 'Write down that a person asks about their data',
      responses: { 200: requestsSchema, ...recordRefusals },
    },
    change: {
      method: 'PATCH',
      path: '/data-requests/:id',
      pathParams: byId,
      body: z.object({
        isConfirmed: z.literal(true).optional(),
        answer: z.string().trim().max(ANSWER_MAX).optional(),
        version,
      }),
      summary: 'The question was confirmed, or answered',
      responses: { 200: requestsSchema, ...changeRefusals },
    },
    kept: {
      method: 'GET',
      path: '/customers/:id/data',
      pathParams: byId,
      summary: 'What is kept of a person, and what has to stay',
      responses: { 200: keptSchema, ...recordRefusals },
    },
    take: {
      method: 'GET',
      path: '/customers/:id/data/file',
      pathParams: byId,
      summary: 'All of it as one file for the person',
      responses: {
        200: c.otherResponse({ contentType: 'application/json; charset=utf-8', body: z.string() }),
        ...recordRefusals,
      },
    },
    clear: {
      method: 'POST',
      path: '/customers/:id/data/cleared',
      pathParams: byId,
      body: z.object({ name: z.string().max(NAME_MAX) }),
      summary: 'Take the person’s data away for good; the sums and the proofs stay',
      responses: { 204: c.noBody(), ...recordRefusals, 422: refusal('NAME_DIFFERS') },
    },
  },
  {},
);
