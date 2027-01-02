import { WORK_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, paginated, phoneE164Schema, uuidSchema } from './common';
import { changeRefusals, recordRefusals, refusal, SEAT_MOVED, signedInRefusals } from './error';
import { listQuerySchema } from './list';
import { uiLanguageSchema } from './locale';
import {
  deviceSchema,
  linkTokenSchema,
  meSchema,
  namesOf,
  passwordSchema,
  personNameSchema,
  roleNameSchema,
  secretLinkSchema,
  typedPasswordSchema,
} from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const EMAIL_MAX = 254;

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
  joinedAt: z.string().datetime(),
  lastSeenAt: z.string().datetime().nullable(),
  /** Whether the reader is told at all. Without it `lastSeenAt` is `null` and means nothing. */
  showsLastSeen: z.boolean(),
  version: z.number().int(),
  /** What the reader may do with this person; the server decides again on each act. */
  may: z.object({ change: z.boolean(), actAs: z.boolean() }),
});
export type Member = z.infer<typeof memberSchema>;

export const invitationSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string().nullable(),
  phoneE164: z.string().nullable(),
  role: roleNameSchema,
  invitedByName: z.string(),
  sentAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  /** The time is over, or who sent it may not invite to this role any more. A renewal makes it good. */
  isExpired: z.boolean(),
});
export type Invitation = z.infer<typeof invitationSchema>;

const sentInvitationSchema = z.object({
  invitation: invitationSchema,
  /** Shown once: only its hash is kept. A renewal makes another. */
  secret: secretLinkSchema,
});
export type SentInvitation = z.infer<typeof sentInvitationSchema>;

const inviteSchema = z.object({
  name: personNameSchema,
  email: z.string().trim().email().max(EMAIL_MAX).optional(),
  phoneE164: phoneE164Schema.optional(),
  roleId: uuidSchema,
});
export type InviteRequest = z.infer<typeof inviteSchema>;

/** Open work of a person, for the question who takes it over. */
const workSchema = z.object({ kind: z.string(), count: z.number().int() });

/** Why somebody does not reach the login of another person. `OWN_SEAT`: it is their own. */
const REACH = ['OWNER_STAYS', 'BEYOND_OWN_RIGHTS', 'OWN_SEAT', 'NOT_ACTIVE'] as const;
const loginRefusal = refusal(...REACH);
/** The same for what opens it to somebody else. */
const openingRefusal = refusal(...REACH, 'IN_OTHER_COMPANIES');

/** The people of the company and the links that bring new ones in. */
export const teamRoutes = c.router({
  list: {
    method: 'GET',
    path: '/team',
    query: listQuerySchema(['name', 'joinedAt', 'lastSeenAt']).extend({
      state: z.enum(['on', 'off', 'all']).default('on'),
      /** Only those who can be given this kind of work. */
      takes: z.enum(namesOf(WORK_KINDS)).optional(),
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
      422: openingRefusal,
    },
  },
  setPassword: {
    method: 'PUT',
    path: '/team/members/:id/password',
    pathParams: byId,
    body: z.object({ password: passwordSchema }),
    summary: 'Choose a password for a person, who must choose their own at the next sign-in',
    responses: { 204: c.noBody(), ...recordRefusals, 422: openingRefusal },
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
  invitations: {
    method: 'GET',
    path: '/team/invitations',
    summary: 'The invites nobody has accepted yet, the newest first',
    responses: { 200: z.object({ items: z.array(invitationSchema) }), ...signedInRefusals },
  },
  invite: {
    method: 'POST',
    path: '/team/invitations',
    body: inviteSchema,
    summary: 'Invite a person; an open invite to the same address is made new',
    responses: {
      200: sentInvitationSchema,
      ...recordRefusals,
      409: refusal('ALREADY_MEMBER', SEAT_MOVED),
      422: refusal('NO_ADDRESS', 'BEYOND_OWN_RIGHTS', 'OWNER_STAYS'),
    },
  },
  renewInvitation: {
    method: 'POST',
    path: '/team/invitations/:id/renewal',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Make a new link for an invite; the old one ends',
    responses: {
      200: sentInvitationSchema,
      ...recordRefusals,
      422: refusal('BEYOND_OWN_RIGHTS'),
    },
  },
  revokeInvitation: {
    method: 'DELETE',
    path: '/team/invitations/:id',
    pathParams: byId,
    body: c.noBody(),
    summary: 'Take an invite back',
    responses: { 204: c.noBody(), ...recordRefusals },
  },
  readInvitation: {
    method: 'POST',
    path: '/invitation/read',
    body: z.object({ token: linkTokenSchema }),
    summary: 'What an invite link shows before it is accepted',
    responses: {
      200: z.object({
        companyName: z.string(),
        /** A link that runs out. `null` without a logo, or while the store is away. */
        companyLogoUrl: z.string().url().nullable(),
        invitedByName: z.string(),
        name: z.string(),
        email: z.string().nullable(),
        phoneE164: z.string().nullable(),
        role: roleNameSchema,
        /** `signIn`: the address has an account already, so its password opens the door. */
        next: extensibleEnum(['choosePassword', 'signIn', 'join']),
      }),
      410: refusal('LINK_OVER'),
    },
  },
  acceptInvitation: {
    method: 'POST',
    path: '/invitation/accept',
    body: z.object({
      token: linkTokenSchema,
      /** For a person without an account. Who is signed in needs neither. */
      name: personNameSchema.optional(),
      password: passwordSchema.optional(),
      language: uiLanguageSchema.optional(),
    }),
    summary: 'Join the company, as the signed-in person or with a new account',
    responses: {
      200: meSchema,
      409: refusal('LOGIN_TAKEN', SEAT_MOVED),
      410: refusal('LINK_OVER'),
      422: refusal('PASSWORD_MISSING'),
    },
  },
});
