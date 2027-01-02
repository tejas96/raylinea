import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, phoneE164Schema, uuidSchema } from './common';
import { recordRefusals, refusal, SEAT_MOVED, signedInRefusals } from './error';
import { uiLanguageSchema } from './locale';
import {
  linkTokenSchema,
  meSchema,
  passwordSchema,
  personNameSchema,
  roleNameSchema,
  secretLinkSchema,
} from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const EMAIL_MAX = 254;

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

const invitationListSchema = z.object({
  items: z.array(invitationSchema),
  /** The role that the reader gave last, for the start of the next invite. */
  lastRoleId: uuidSchema.nullable(),
});
export type InvitationList = z.infer<typeof invitationListSchema>;

const sentInvitationSchema = z.object({
  invitation: invitationSchema,
  /** Shown once: only its hash is kept. A renewal makes another. */
  secret: secretLinkSchema,
});
export type SentInvitation = z.infer<typeof sentInvitationSchema>;

export const inviteSchema = z.object({
  name: personNameSchema,
  email: z.string().trim().email().max(EMAIL_MAX).optional(),
  phoneE164: phoneE164Schema.optional(),
  roleId: uuidSchema,
});
export type InviteRequest = z.infer<typeof inviteSchema>;

/** The links that bring new people in. */
export const invitationRoutes = c.router({
  invitations: {
    method: 'GET',
    path: '/team/invitations',
    summary: 'The invites nobody has accepted yet, the newest first',
    responses: {
      200: invitationListSchema,
      ...signedInRefusals,
    },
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
        /**
         * `signIn`: the address has an account already, so its password opens the door. `member`: who is
         * signed in works in the company already, so the invite is not theirs to use.
         */
        next: extensibleEnum(['choosePassword', 'signIn', 'join', 'member']),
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
      409: refusal('LOGIN_TAKEN', 'ALREADY_MEMBER', SEAT_MOVED),
      410: refusal('LINK_OVER'),
      422: refusal('PASSWORD_MISSING'),
    },
  },
});
