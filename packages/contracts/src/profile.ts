import { LOOKS, MEASUREMENT_SYSTEMS, MENU_LOOKS, MUTABLE_NOTICE_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { phoneE164Schema, uuidSchema } from './common';
import { refusal, signedInRefusals } from './error';
import { uiLanguageSchema } from './locale';
import { meSchema, namesOf, personNameSchema, typedPasswordSchema } from './person';

const c = initContract();
const EMAIL_MAX = 254;

export const profileChangeSchema = z.object({
  name: personNameSchema.optional(),
  language: uiLanguageSchema.optional(),
  look: z.enum(LOOKS).optional(),
  menuLook: z.enum(MENU_LOOKS).optional(),
  /** `null` follows the company. */
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS).nullable().optional(),
  /** The whole list of what is switched off in this company. */
  mutedNotices: z.array(z.enum(namesOf(MUTABLE_NOTICE_KINDS))).optional(),
});
export type ProfileChange = z.infer<typeof profileChangeSchema>;

/** What a person sets for themselves. */
export const profileContract = c.router(
  {
    change: {
      method: 'PATCH',
      path: '',
      body: profileChangeSchema,
      summary: 'Change the own name, language, look, units or notices',
      responses: { 200: meSchema, ...signedInRefusals },
    },
    changeLogin: {
      method: 'PUT',
      path: '/login',
      body: z.object({
        email: z.string().trim().email().max(EMAIL_MAX).nullable(),
        phoneE164: phoneE164Schema.nullable(),
        password: typedPasswordSchema,
      }),
      summary: 'Change the address and the number that open the account',
      responses: {
        200: meSchema,
        ...signedInRefusals,
        409: refusal('LOGIN_TAKEN'),
        422: refusal('WRONG_PASSWORD', 'NO_ADDRESS'),
        429: refusal('RATE_LIMITED'),
      },
    },
    changePhoto: {
      method: 'PUT',
      path: '/photo',
      body: z.object({ fileId: uuidSchema.nullable() }),
      summary: 'Set or take away the own photo in this company',
      responses: { 200: meSchema, ...signedInRefusals, 422: refusal('FILE_UNUSABLE') },
    },
    askDeletion: {
      method: 'POST',
      path: '/deletion',
      body: z.object({ password: typedPasswordSchema }),
      summary: 'Delete the own account after the waiting time; records stay with the companies',
      responses: {
        200: z.object({ deletesAt: z.string().datetime() }),
        ...signedInRefusals,
        422: refusal('WRONG_PASSWORD', 'OWNS_COMPANY'),
        429: refusal('RATE_LIMITED'),
      },
    },
    cancelDeletion: {
      method: 'DELETE',
      path: '/deletion',
      body: c.noBody(),
      summary: 'Keep the account',
      responses: { 204: c.noBody(), ...signedInRefusals },
    },
  },
  { pathPrefix: '/profile' },
);
