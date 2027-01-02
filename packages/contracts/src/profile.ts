import {
  LOOKS,
  MEASUREMENT_SYSTEMS,
  MENU_LOOKS,
  MUTABLE_NOTICE_KINDS,
  PUT_AWAY,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { phoneE164Schema, uuidSchema } from './common';
import { refusal, SEAT_MOVED, signedInRefusals } from './error';
import { uiLanguageSchema } from './locale';
import { meSchema, namesOf, personNameSchema, typedPasswordSchema } from './person';

const c = initContract();
const EMAIL_MAX = 254;
const noticeKindsSchema = z.array(z.enum(namesOf(MUTABLE_NOTICE_KINDS)));

export const profileChangeSchema = z.object({
  name: personNameSchema.optional(),
  language: uiLanguageSchema.optional(),
  look: z.enum(LOOKS).optional(),
  menuLook: z.enum(MENU_LOOKS).optional(),
  /** `null` follows the company. */
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS).nullable().optional(),
  /** The whole list of what the bell does not count in this company. */
  mutedNotices: noticeKindsSchema.optional(),
  /** The whole lists of what also comes by the browser, and by mail. */
  browserNotices: noticeKindsSchema.optional(),
  mailNotices: noticeKindsSchema.optional(),
  /** The whole list of what the person put away in this company. */
  putAway: z.array(z.enum(PUT_AWAY)).optional(),
});
export type ProfileChange = z.infer<typeof profileChangeSchema>;

/** What a person sets for themselves. */
export const profileRoutes = c.router(
  {
    change: {
      method: 'PATCH',
      path: '',
      body: profileChangeSchema,
      summary: 'Change the own name, language, look, units, notices or what is put away',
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
        409: refusal('LOGIN_TAKEN', SEAT_MOVED),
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
    makeRecoveryCode: {
      method: 'POST',
      path: '/recovery-code',
      body: z.object({ password: typedPasswordSchema }),
      summary: 'Make a recovery code for the own login; the last one ends. It is shown only here',
      responses: {
        200: z.object({ code: z.string() }),
        ...signedInRefusals,
        422: refusal('WRONG_PASSWORD', 'OWNER_ONLY'),
        429: refusal('RATE_LIMITED'),
      },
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
