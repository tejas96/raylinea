import { RECOVERY_CODE_MAX } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { uuidSchema } from './common';
import { baseError, errorEnvelope, recordRefusals, refusal, signedInRefusals } from './error';
import { uiLanguageSchema } from './locale';
import {
  deviceSchema,
  linkTokenSchema,
  loginFieldsSchema,
  meSchema,
  passwordSchema,
  personNameSchema,
  typedPasswordSchema,
} from './person';

const c = initContract();

const tooMany = errorEnvelope(baseError('RATE_LIMITED'));

/** The door: accounts, sessions and passwords. A session is a cookie that the api sets and reads alone. */
const signInHelpSchema = z.object({
  /** Whether a link can be mailed. Without it a colleague who manages the team is told. */
  isMailSet: z.boolean(),
  /** Where to write when nobody in the company can help. */
  supportEmail: z.string().nullable(),
});
export type SignInHelp = z.infer<typeof signInHelpSchema>;

export const authRoutes = c.router(
  {
    signUp: {
      method: 'POST',
      path: '/sign-up',
      body: loginFieldsSchema.extend({
        name: personNameSchema,
        password: passwordSchema,
        /** The language the page is read in now. */
        language: uiLanguageSchema.optional(),
      }),
      summary: 'Make an account and sign in',
      responses: { 200: meSchema, 409: refusal('LOGIN_TAKEN'), 429: tooMany },
    },
    signIn: {
      method: 'POST',
      path: '/sign-in',
      body: loginFieldsSchema.extend({
        password: typedPasswordSchema,
        /** The device to sign out first, after an answer `deviceLimit`. */
        signOutDeviceId: uuidSchema.optional(),
      }),
      summary: 'Sign in',
      responses: {
        200: z.discriminatedUnion('kind', [
          z.object({ kind: z.literal('signedIn'), me: meSchema }),
          z.object({ kind: z.literal('deviceLimit'), devices: z.array(deviceSchema) }),
        ]),
        401: refusal('WRONG_LOGIN'),
        429: tooMany,
      },
    },
    me: {
      method: 'GET',
      path: '/me',
      summary: 'Who is signed in, or null for a visitor',
      responses: { 200: z.object({ me: meSchema.nullable() }) },
    },
    signOut: {
      method: 'POST',
      path: '/sign-out',
      body: c.noBody(),
      summary: 'Sign out on this device',
      responses: { 204: c.noBody() },
    },
    signOutEverywhere: {
      method: 'POST',
      path: '/sign-out-everywhere',
      body: c.noBody(),
      summary: 'Sign out on every device',
      responses: { 204: c.noBody(), ...signedInRefusals },
    },
    devices: {
      method: 'GET',
      path: '/devices',
      summary: 'The devices the person is signed in on, the last used first',
      responses: { 200: z.object({ items: z.array(deviceSchema) }), ...signedInRefusals },
    },
    signOutDevice: {
      method: 'DELETE',
      path: '/devices/:id',
      pathParams: z.object({ id: uuidSchema }),
      body: c.noBody(),
      summary: 'Sign one device out',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
    switchCompany: {
      method: 'PUT',
      path: '/company',
      body: z.object({ companyId: uuidSchema }),
      summary: 'Work in another company',
      responses: { 200: meSchema, ...recordRefusals },
    },
    readHelp: {
      method: 'GET',
      path: '/help',
      summary: 'What a person who cannot sign in can do in this installation',
      responses: { 200: signInHelpSchema },
    },
    forgot: {
      method: 'POST',
      path: '/forgot',
      body: loginFieldsSchema,
      summary: 'Ask for a reset link, or a colleague for one; the same answer for every login',
      responses: { 200: signInHelpSchema, 429: tooMany },
    },
    readReset: {
      method: 'POST',
      path: '/reset/read',
      body: z.object({ token: linkTokenSchema }),
      summary: 'Whether a reset link still works',
      responses: { 200: z.object({ isOpen: z.boolean() }) },
    },
    reset: {
      method: 'POST',
      path: '/reset',
      body: z.object({ token: linkTokenSchema, password: passwordSchema }),
      summary: 'Choose a new password by a link; every other device is signed out',
      responses: { 200: meSchema, 410: refusal('LINK_OVER') },
    },
    recover: {
      method: 'POST',
      path: '/recover',
      body: loginFieldsSchema.extend({
        code: z.string().trim().min(1).max(RECOVERY_CODE_MAX),
        password: passwordSchema,
      }),
      summary: 'Choose a new password by the recovery code, which works once',
      responses: { 200: meSchema, 422: refusal('WRONG_CODE'), 429: tooMany },
    },
    changePassword: {
      method: 'PUT',
      path: '/password',
      body: z.object({
        /** Only somebody who signed in with a temporary password leaves it out. */
        current: typedPasswordSchema.optional(),
        next: passwordSchema,
      }),
      summary: 'Change the password; the other devices are signed out',
      responses: {
        204: c.noBody(),
        ...signedInRefusals,
        422: refusal('WRONG_PASSWORD', 'SAME_PASSWORD'),
        429: tooMany,
      },
    },
    actAs: {
      method: 'PUT',
      path: '/acting',
      body: z.object({ memberId: uuidSchema }),
      summary: 'Work as a teammate; the log names both',
      responses: { 200: meSchema, ...recordRefusals, 422: refusal('CANNOT_ACT_AS') },
    },
    lookAs: {
      method: 'PUT',
      path: '/looking',
      body: z.object({ kind: z.enum(['member', 'role']), id: uuidSchema }),
      summary: 'See the app as a teammate or a role sees it; nothing can be written meanwhile',
      responses: { 200: meSchema, ...recordRefusals, 422: refusal('CANNOT_ACT_AS') },
    },
    stopActing: {
      method: 'DELETE',
      path: '/acting',
      body: c.noBody(),
      summary: 'Work as oneself again',
      responses: { 200: meSchema, ...signedInRefusals },
    },
  },
  { pathPrefix: '/auth' },
);
