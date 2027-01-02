import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { uuidSchema } from './common';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from './error';

const c = initContract();

const NAME_MAX = 60;
const NUMBER_MAX = 60;
const ISSUER_MAX = 120;
const daySchema = z.string().date();

/** A licence, a permit or an entry of the company, of a kind that the market's pack names. */
export const registrationSchema = z.object({
  id: uuidSchema,
  type: z.string(),
  number: z.string(),
  region: z.string().nullable(),
  issuer: z.string().nullable(),
  /** The last day it is good for. */
  validUntil: z.string().nullable(),
  version: z.number().int(),
});
export type CompanyRegistration = z.infer<typeof registrationSchema>;

const registrationFields = z.object({
  number: z.string().trim().min(1).max(NUMBER_MAX),
  region: z.string().max(NAME_MAX).nullable().optional(),
  issuer: z.string().trim().max(ISSUER_MAX).nullable().optional(),
  validUntil: daySchema.nullable().optional(),
});
export const newRegistrationSchema = registrationFields.extend({ type: z.string().max(NAME_MAX) });
export type NewRegistration = z.infer<typeof newRegistrationSchema>;
/** What is not sent stays. */
export const registrationChangeSchema = registrationFields
  .partial()
  .extend({ version: z.number().int() });
export type RegistrationChange = z.infer<typeof registrationChangeSchema>;

const one = z.object({ id: uuidSchema });

/** The licences and entries of the company: several of one kind, one for each region where it works. */
export const registrationRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      summary: 'The licences and entries of the company',
      responses: { 200: z.object({ items: z.array(registrationSchema) }), ...signedInRefusals },
    },
    add: {
      method: 'POST',
      path: '',
      body: newRegistrationSchema,
      summary: 'Add one; the same number sent twice is there once',
      responses: { 201: registrationSchema, ...signedInRefusals, 422: refusal('TOO_MANY') },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: one,
      body: registrationChangeSchema,
      summary: 'Change one',
      responses: { 200: registrationSchema, ...changeRefusals },
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: one,
      body: c.noBody(),
      summary: 'Take one away',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
  },
  { pathPrefix: '/company/registrations' },
);
