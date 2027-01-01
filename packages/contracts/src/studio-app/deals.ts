import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { paginated, paginationQuerySchema, uuidSchema } from '../common';
import { dealSegmentSchema } from '../crm/vocabulary';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designActRefusedEnvelope } from '../studio/design';

const c = initContract();

/** A deal as the picker of *New proposal* and *Copy for another customer* lists it. */
export const dealRowSchema = z.object({
  id: uuidSchema,
  customerName: z.string(),
  siteName: z.string().nullable(),
  city: z.string().nullable(),
  segment: dealSegmentSchema.nullable(),
});
export type DealRow = z.infer<typeof dealRowSchema>;

export const dealsQuerySchema = paginationQuerySchema.extend({
  /** A part of the customer's name, the site's name or the phone. */
  q: z.string().trim().min(1).max(120).optional(),
});
export type DealsQuery = z.infer<typeof dealsQuerySchema>;

export const openedDesignSchema = z.object({
  designId: uuidSchema,
  /** The deal had none, and this call made it. */
  made: z.boolean(),
});
export type OpenedDesign = z.infer<typeof openedDesignSchema>;

export const studioDealsContract = c.router({
  list: {
    method: 'GET',
    path: '/deals',
    query: dealsQuerySchema,
    summary: 'The open deals that I may see, newest first',
    responses: { 200: paginated(dealRowSchema), 401: unauthenticatedEnvelope },
  },
  design: {
    method: 'POST',
    path: '/deals/:id/design',
    pathParams: z.object({ id: uuidSchema }),
    body: z.object({}).strict(),
    summary: 'The deal’s newest design, or its first one made now; two people at once get one',
    responses: {
      200: openedDesignSchema,
      401: unauthenticatedEnvelope,
      404: errorEnvelope(baseError('NOT_FOUND')),
      /** A closed deal with no design takes none. */
      422: designActRefusedEnvelope,
    },
  },
});
