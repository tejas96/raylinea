import { ROLE_PRESETS, WORK_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, paginated, uuidSchema } from './common';
import { changeRefusals, recordRefusals, refusal, SEAT_MOVED, signedInRefusals } from './error';
import { invitationRoutes, inviteSchema } from './invitation';
import { listQuerySchema } from './list';
import {
  deviceSchema,
  meSchema,
  namesOf,
  passwordSchema,
  roleNameSchema,
  secretLinkSchema,
  typedPasswordSchema,
} from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const ID_LIST = /^[0-9a-f-]{36}(,[0-9a-f-]{36}){0,49}$/;

export const memberSchema = z.object({
  /** The id every other record names this person by. */
  id: uuidSchema,
  name: z.string(),
  email: z.string().nullable(),
  phoneE164: z.string().nullable(),
  photoFileId: uuidSchema.nullable(),
  role: roleNameSchema,
  isOwner: z.boolean(),
  isMe: z.boolean(),
  isOn: z.boolean(),
  /** They deleted their own account: nobody can switch it on again, only a new invite brings them back. */
  isErased: z.boolean(),
  /**
   * Since when their place waits: another company helped with a new password, and somebody here has to let
   * them in again. `null` while it is open.
   */
  waitsSince: z.string().datetime().nullable(),
  joinedAt: z.string().datetime(),
  lastSeenAt: z.string().datetime().nullable(),
  /** Whether the reader is told at all. Without it `lastSeenAt` is `null` and means nothing. */
  showsLastSeen: z.boolean(),
  version: z.number().int(),
  /** What the reader may do with this person; the server decides again on each act. */
  may: z.object({ change: z.boolean(), actAs: z.boolean(), letIn: z.boolean() }),
});
export type Member = z.infer<typeof memberSchema>;

/** Open work of a person, for the question who takes it over. */
const workSchema = z.object({ kind: extensibleEnum(namesOf(WORK_KINDS)), count: z.number().int() });

/** Why somebody does not reach the login of another person. `OWN_SEAT`: it is their own. */
const REACH = ['OWNER_STAYS', 'BEYOND_OWN_RIGHTS', 'OWN_SEAT', 'NOT_ACTIVE'] as const;
const loginRefusal = refusal(...REACH);

/** The people of the company and the links that bring new ones in. */
export const teamRoutes = c.router({
  list: {
    method: 'GET',
    path: '/team',
    query: listQuerySchema(['name', 'joinedAt', 'lastSeenAt']).extend({
      state: z.enum(['on', 'off', 'all']).default('on'),
      /** Only those whom the reader may give this kind of work, and who can do it. */
      takes: z.enum(namesOf(WORK_KINDS)).optional(),
      /** Only those with whom the reader may do this, or who bring leads from outside. */
      may: z.enum(['actAs', 'bringLeads']).optional(),
      /** Besides the search: people of these roles, whose names only the reader's app knows. */
      roleIds: z.string().regex(ID_LIST).optional(),
      /** People with a role that began as this one stand above the others. */
      first: z.enum(ROLE_PRESETS).optional(),
    }),
    summary: 'The people of the company',
    responses: { 200: paginated(memberSchema), ...signedInRefusals },
  },
  read: {
    method: 'GET',
    path: '/team/members/:id',
    pathParams: byId,
    summary: 'One person',
    responses: { 200: memberSchema, ...recordRefusals },
  },
  giveRole: {
    method: 'PUT',
    path: '/team/members/:id/role',
    pathParams: byId,
    body: z.object({ roleId: uuidSchema, version: z.number().int() }),
    summary: 'Give a person another role; it counts at once',
    responses: {
      200: memberSchema,
      ...changeRefusals,
      422: refusal('BEYOND_OWN_RIGHTS', 'OWNER_STAYS', 'OWN_SEAT'),
    },
  },
  work: {
    method: 'GET',
    path: '/team/members/:id/work',
    pathParams: byId,
    summary: 'The open work of a person, by kind',
    responses: { 200: z.object({ items: z.array(workSchema) }), ...recordRefusals },
  },
  switchOff: {
    method: 'POST',
    path: '/team/members/:id/off',
    pathParams: byId,
    body: z.object({
      /** Who takes the open work over; without one it stays where it is. */
      handOverToId: uuidSchema.optional(),
    }),
    summary: 'End a person’s access at once; their records stay',
    responses: {
      200: memberSchema,
      ...recordRefusals,
      422: refusal(...REACH, 'CANNOT_TAKE'),
    },
  },
  letIn: {
    method: 'POST',
    path: '/team/members/:id/let-in',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Open the place of a person again that waits since another company helped them',
    responses: {
      200: memberSchema,
      ...recordRefusals,
      422: refusal('OWNER_STAYS', 'BEYOND_OWN_RIGHTS', 'OWN_SEAT'),
    },
  },
  add: {
    method: 'POST',
    path: '/team/members',
    body: inviteSchema.extend({ password: passwordSchema }),
    summary:
      'Put a new person into the company with a password that they change at the first sign-in',
    responses: {
      201: memberSchema,
      ...recordRefusals,
      409: refusal('ALREADY_MEMBER', 'LOGIN_TAKEN', SEAT_MOVED),
      422: refusal('NO_ADDRESS', 'BEYOND_OWN_RIGHTS', 'OWNER_STAYS'),
    },
  },
  switchOn: {
    method: 'POST',
    path: '/team/members/:id/on',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Let a person in again',
    responses: {
      200: memberSchema,
      ...recordRefusals,
      422: refusal('OWNER_STAYS', 'BEYOND_OWN_RIGHTS', 'OWN_SEAT', 'NOT_ACTIVE'),
    },
  },
  makeResetLink: {
    method: 'POST',
    path: '/team/members/:id/reset-link',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Make a one-time link with which a person chooses a new password',
    responses: {
      200: secretLinkSchema,
      ...recordRefusals,
      422: loginRefusal,
    },
  },
  setPassword: {
    method: 'PUT',
    path: '/team/members/:id/password',
    pathParams: byId,
    body: z.object({ password: passwordSchema }),
    summary: 'Choose a password for a person, who must choose their own at the next sign-in',
    responses: { 204: c.noBody(), ...recordRefusals, 422: loginRefusal },
  },
  devices: {
    method: 'GET',
    path: '/team/members/:id/devices',
    pathParams: byId,
    summary: 'The devices a person is signed in on',
    responses: {
      200: z.object({ items: z.array(deviceSchema) }),
      ...recordRefusals,
      422: loginRefusal,
    },
  },
  signOut: {
    method: 'POST',
    path: '/team/members/:id/sign-out',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Sign a person out of this company on every device',
    responses: {
      204: c.noBody(),
      ...recordRefusals,
      422: loginRefusal,
    },
  },
  signOutDevice: {
    method: 'DELETE',
    path: '/team/members/:id/devices/:deviceId',
    pathParams: byId.extend({ deviceId: uuidSchema }),
    body: c.noBody(),
    summary: 'Sign a person out on one device',
    responses: {
      204: c.noBody(),
      ...recordRefusals,
      422: loginRefusal,
    },
  },
  handOverOwnership: {
    method: 'PUT',
    path: '/team/owner',
    body: z.object({ memberId: uuidSchema, password: typedPasswordSchema }),
    summary: 'Make another person the owner; the old one becomes an admin',
    responses: {
      200: meSchema,
      ...recordRefusals,
      422: refusal('WRONG_PASSWORD', 'NOT_ACTIVE'),
      429: refusal('RATE_LIMITED'),
    },
  },
  ...invitationRoutes,
});
