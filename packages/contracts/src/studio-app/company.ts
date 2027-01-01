import { initContract } from '@ts-rest/core';
import type { z } from 'zod';
import { phoneE164Schema } from '../common';
import { unauthenticatedEnvelope } from '../error';
import { tenantContract } from '../tenant';
import { updateUserProfileSchema, userContract, userProfileSchema } from '../user';

const c = initContract();

/** The company that a person acts in, as Raylinea's screens read it too. Its owners are its editors here. */
export const studioCompanyContract = c.router({
  me: tenantContract.me,
  myMembership: tenantContract.myMembership,
  updateMyMembership: tenantContract.updateMyMembership,
  owners: tenantContract.owners,
});

export const studioProfileSchema = userProfileSchema.extend({
  phoneE164: phoneE164Schema.nullable(),
});
export type StudioProfile = z.infer<typeof studioProfileSchema>;

export const studioUserContract = c.router({
  updateMe: {
    method: 'PATCH',
    path: userContract.updateMe.path,
    /** Their name is the product's: it comes with the card. */
    body: updateUserProfileSchema.omit({ name: true }).strict(),
    summary: 'My own language, units, studio helpers and number entry',
    responses: { 200: studioProfileSchema, 401: unauthenticatedEnvelope },
  },
});
