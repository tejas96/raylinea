import { type FormatPack, INVITATION_STATUSES, phoneDigitsMismatch } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  createHeadersSchema,
  extensibleEnum,
  paginated,
  paginationQuerySchema,
  phoneE164Schema,
  roleSetSchema,
  uuidSchema,
} from './common';
import { baseError, errorEnvelope, IDEMPOTENCY_KEY_REUSED, unauthenticatedEnvelope } from './error';
import { sessionProjectionSchema } from './session';

const c = initContract();

/**
 * Where an invitation stands. Built from `INVITATION_STATUSES` in `@raylinea/domain`,
 * never restated; the migration mirrors the same tuple as a pgEnum (invariant `enum-parity`).
 * `expired` is a reading of a pending invitation past its expiry — the server derives it, the store
 * never writes it.
 */
export const invitationStatusSchema = z.enum(INVITATION_STATUSES);
export type InvitationStatus = z.infer<typeof invitationStatusSchema>;

const inviteeNameSchema = z.string().trim().min(1).max(120);

/**
 * The invite: a name, a phone and the presets the person will hold — at least one
 * (`roleSetSchema`). Nothing else is asked; the person adds their own photo on first run.
 */
export const createInvitationSchema = z.object({
  inviteeName: inviteeNameSchema,
  phoneE164: phoneE164Schema,
  roles: roleSetSchema,
});
export type CreateInvitation = z.infer<typeof createInvitationSchema>;

/**
 * Invite Teammate's form: the invite, with the number held to this market's digit
 * count — the door's rule — so a short number is answered on its field and never sent. The api
 * reads the market itself (`deliverablePack`); this is the screens' and their spec's one build.
 */
export function inviteFormSchema(pack: FormatPack) {
  return createInvitationSchema.extend({
    phoneE164: createInvitationSchema.shape.phoneE164.refine(
      (phone) => phoneDigitsMismatch(pack, phone) === null,
    ),
  });
}

/** One invitation as the Team screen lists it: who was asked, for what, and where it stands. */
export const invitationSchema = z.object({
  id: uuidSchema,
  inviteeName: inviteeNameSchema,
  phoneE164: phoneE164Schema,
  roles: roleSetSchema,
  status: invitationStatusSchema,
  /** A `user_account` id; attribution survives the inviter's deactivation. */
  inviterUserId: uuidSchema,
  sentAt: z.string().datetime(),
  /** Derived from the send and the policy window. A date, so it carries no provenance tier. */
  expiresAt: z.string().datetime(),
});
export type Invitation = z.infer<typeof invitationSchema>;

/**
 * What the invited person sees on the landing: who invited them, to which company,
 * the phone the invite is keyed to, and the role names. Only a live or an expired invitation
 * lands; every other state answers not-found. No id, no tenant: the link's token is the key.
 */
export const invitationLandingSchema = z.object({
  inviterName: z.string(),
  companyName: z.string(),
  phoneE164: phoneE164Schema,
  roles: roleSetSchema,
  status: invitationStatusSchema.extract(['pending', 'expired']),
});
export type InvitationLanding = z.infer<typeof invitationLandingSchema>;

/**
 * The refusals only the invite flow raises, each a state the surface renders in its own words
 * (`packages/i18n` keeps copy as a `Record` over this enum): the phone is already on this team,
 * a live invite already went to it, the day's cap is reached, the link ran out.
 */
export const invitationErrorCodes = [
  'ALREADY_MEMBER',
  'ALREADY_INVITED',
  'INVITE_CAP_REACHED',
  'INVITE_EXPIRED',
] as const;
export const invitationErrorCodeSchema = z.enum(invitationErrorCodes);
export type InvitationErrorCode = z.infer<typeof invitationErrorCodeSchema>;

export const listInvitationsQuerySchema = paginationQuerySchema.extend({
  status: invitationStatusSchema.optional(),
});
export type ListInvitationsQuery = z.infer<typeof listInvitationsQuerySchema>;

/** The secret in the link: 32 random bytes, base64url. The store holds its hash, never the value. */
export const invitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

const invitationParamsSchema = z.object({ id: uuidSchema });
const landingParamsSchema = z.object({ token: invitationTokenSchema });

const unauthenticated = unauthenticatedEnvelope;
const notFound = errorEnvelope(baseError('NOT_FOUND'));
const conflict = errorEnvelope(baseError('CONFLICT'));

export const invitationContract = c.router({
  create: {
    method: 'POST',
    path: '/invitations',
    headers: createHeadersSchema,
    body: createInvitationSchema,
    summary:
      'Invite a person by name and phone with the presets they will hold — the message leaves on the platform rail once the invite is stored',
    responses: {
      201: invitationSchema,
      401: unauthenticated,
      /** Already on this team, in any status; or a live invite already went to this phone. */
      409: errorEnvelope(invitationErrorCodeSchema.extract(['ALREADY_MEMBER', 'ALREADY_INVITED'])),
      /** A number no authored market's allowlist covers; or the retry key made an invite for another request. */
      422: errorEnvelope(extensibleEnum(['DOMAIN_RULE_VIOLATION', IDEMPOTENCY_KEY_REUSED])),
      429: errorEnvelope(invitationErrorCodeSchema.extract(['INVITE_CAP_REACHED'])),
    },
  },
  list: {
    method: 'GET',
    path: '/invitations',
    query: listInvitationsQuerySchema,
    summary: "The tenant's invitations by state, newest first — the Team screen's pending list",
    responses: {
      200: paginated(invitationSchema),
      401: unauthenticated,
    },
  },
  revoke: {
    method: 'POST',
    path: '/invitations/:id/revoke',
    pathParams: invitationParamsSchema,
    body: c.noBody(),
    summary: 'Withdraw a pending invitation — the link stops landing; the record stays',
    responses: {
      200: invitationSchema,
      401: unauthenticated,
      404: notFound,
      /** Already accepted, declined or revoked: nothing left to withdraw. */
      409: conflict,
    },
  },
  landing: {
    method: 'GET',
    path: '/invitations/landing/:token',
    pathParams: landingParamsSchema,
    summary: 'The invite as the invited person opens it — public: the link is the key',
    responses: {
      200: invitationLandingSchema,
      404: notFound,
    },
  },
  accept: {
    method: 'POST',
    path: '/invitations/landing/:token/accept',
    pathParams: landingParamsSchema,
    body: c.noBody(),
    summary:
      'Join: the membership and its roles in one transaction, on the session the invite’s own phone opened',
    responses: {
      200: sessionProjectionSchema,
      401: unauthenticated,
      // The shared 403: the session belongs to a different phone than the invite is keyed to.
      404: notFound,
      /** `INVITE_EXPIRED`: ask to be invited again. `CONFLICT`: already on this team. */
      409: errorEnvelope(
        z.enum([invitationErrorCodeSchema.enum.INVITE_EXPIRED, baseError('CONFLICT').value]),
      ),
    },
  },
  decline: {
    method: 'POST',
    path: '/invitations/landing/:token/decline',
    pathParams: landingParamsSchema,
    body: c.noBody(),
    summary: 'The wrong person got the invite: void it — public, confirmed on the landing',
    responses: {
      204: c.noBody(),
      404: notFound,
      /** Not live any more — expired, or already answered. */
      409: conflict,
    },
  },
  requestReinvite: {
    method: 'POST',
    path: '/invitations/landing/:token/request-reinvite',
    pathParams: landingParamsSchema,
    body: c.noBody(),
    summary:
      'The link ran out: one tap asks the inviter to send it again — public, once per invite',
    responses: {
      204: c.noBody(),
      404: notFound,
      /** Still live: nothing to ask for. */
      409: conflict,
    },
  },
});
