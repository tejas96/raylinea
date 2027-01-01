import { STUDIO_ACCESS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from '../common';
import { unauthenticatedEnvelope } from '../error';
import { actorSchema, sessionExpirySchema } from '../session';

const c = initContract();

/*
 * The separate studio's own session. A product signs its people in; it lends the studio's page a
 * token for one person, and the studio reads that person's rights from its own rows on every call.
 */

/** Who acts, and what they may do here: an editor does everything, a viewer looks and downloads. */
export const studioSessionSchema = z.object({
  /** As in Raylinea, but a product may send a person with no phone. */
  actor: actorSchema.extend({ phoneE164: z.string().nullable() }),
  membership: z.object({
    tenantId: uuidSchema,
    access: extensibleEnum(STUDIO_ACCESS),
    /** False: only the deals whose card names the person. */
    seesAll: z.boolean(),
    /** The company has not paid its product: it reads and downloads, and a change is refused. */
    paused: z.boolean(),
  }),
  expiry: sessionExpirySchema,
});
export type StudioSession = z.infer<typeof studioSessionSchema>;

/** What the token carries and nothing more: the person and the company they act in. */
export const studioClaimsSchema = z.object({ sub: uuidSchema, tenantId: uuidSchema });
export type StudioClaims = z.infer<typeof studioClaimsSchema>;

export const studioSessionContract = c.router({
  session: {
    method: 'GET',
    path: '/auth/session',
    summary: 'Who the token is for, and what they may do',
    responses: { 200: studioSessionSchema, 401: unauthenticatedEnvelope },
  },
});
