import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  createHeadersSchema,
  currencyCodeSchema,
  extensibleEnum,
  membershipStatusSchema,
  paginated,
  paginationQuerySchema,
  phoneE164Schema,
  uuidSchema,
} from './common';
import { baseError, errorEnvelope, IDEMPOTENCY_KEY_REUSED, unauthenticatedEnvelope } from './error';
import { uiLanguageResponseSchema } from './locale';
import { marketCodeSchema } from './market';
import { sessionProjectionSchema } from './session';

const c = initContract();

export const companyNameSchema = z.string().trim().min(1).max(120);
export const citySchema = z.string().trim().min(1).max(80);
export const personNameSchema = z.string().trim().min(1).max(120);

/** Company signup from a verified OTP: exactly these three, nothing else. */
export const createTenantSchema = z.object({
  companyName: companyNameSchema,
  ownerName: personNameSchema,
  city: citySchema,
});
export type CreateTenant = z.infer<typeof createTenantSchema>;

/** The tenant facts the shell and settings read (`GET /tenants/me`). */
export const tenantSchema = z.object({
  id: uuidSchema,
  companyName: companyNameSchema,
  city: citySchema,
  /** Fixed at creation from the owner's phone; never changes. */
  marketCode: marketCodeSchema,
  currencyCode: currencyCodeSchema,
  defaultLanguage: uiLanguageResponseSchema,
  /** IANA zone — the pack's default until the tenant sets its own. */
  timezone: z.string().min(1),
});
export type Tenant = z.infer<typeof tenantSchema>;

/** One row of the roster: who, whether they own the company, and whether they are still with us. */
export const memberSchema = z.object({
  membershipId: uuidSchema,
  userId: uuidSchema,
  name: z.string(),
  phoneE164: phoneE164Schema,
  isOwner: z.boolean(),
  status: membershipStatusSchema,
  lastActiveAt: z.string().datetime().nullable(),
});
export type Member = z.infer<typeof memberSchema>;

/**
 * The refusal only a deactivation raises. `LAST_OWNER`: the change would leave the company without
 * its owner, and so without anyone who can manage its people. A route code, so the wire carries the
 * reason and the screen the words.
 */
export const tenantErrorCodeSchema = z.enum(['LAST_OWNER']);
export type TenantErrorCode = z.infer<typeof tenantErrorCodeSchema>;

const memberParamsSchema = z.object({ membershipId: uuidSchema });

export const similarTenantsQuerySchema = z.object({
  companyName: companyNameSchema,
  city: citySchema,
});

/** A likely-existing workspace the signup steers to: enough to ask to join, no more. */
export const similarTenantSchema = z.object({
  tenantId: uuidSchema,
  companyName: companyNameSchema,
  city: citySchema,
});

/**
 * A request to be added to a company that already exists. It names no company id: the
 * api matches the typed name and city again, so a request reaches only a company whose exact name
 * and city the asker typed. `name` is the asker's name as typed on the company step, carried for
 * the owner's notice and stored nowhere else.
 */
export const joinRequestSchema = z.object({
  companyName: companyNameSchema,
  city: citySchema,
  name: personNameSchema,
});
export type JoinRequest = z.infer<typeof joinRequestSchema>;

/** The company the request went to, as it is stored — what the sent state names. */
export const requestedCompanySchema = similarTenantSchema.pick({ companyName: true, city: true });
export type RequestedCompany = z.infer<typeof requestedCompanySchema>;

const unauthenticated = unauthenticatedEnvelope;
const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const tenantContract = c.router({
  create: {
    method: 'POST',
    path: '/tenants',
    headers: createHeadersSchema,
    body: createTenantSchema,
    summary:
      'Company signup — the tenant and the owner’s membership in one transaction; the same retry key answers with the same company',
    responses: {
      201: sessionProjectionSchema,
      401: unauthenticated,
      /** No market is authored for the phone; or the retry key made a company for another request. */
      422: errorEnvelope(extensibleEnum(['DOMAIN_RULE_VIOLATION', IDEMPOTENCY_KEY_REUSED])),
    },
  },
  me: {
    method: 'GET',
    path: '/tenants/me',
    summary: 'The tenant the session acts under',
    responses: {
      200: tenantSchema,
      401: unauthenticated,
      404: notFound,
    },
  },
  members: {
    method: 'GET',
    path: '/tenants/me/members',
    query: paginationQuerySchema,
    summary: 'The roster: status and last-active, for the Team screen — read by the owner',
    responses: {
      200: paginated(memberSchema),
      401: unauthenticated,
      404: notFound,
    },
  },
  deactivateMember: {
    method: 'POST',
    path: '/tenants/me/members/:membershipId/deactivate',
    pathParams: memberParamsSchema,
    body: c.noBody(),
    summary: 'End a person’s access — deactivated, never deleted; refused for the owner',
    responses: {
      200: memberSchema,
      401: unauthenticated,
      404: notFound,
      409: errorEnvelope(baseError('CONFLICT')),
      422: errorEnvelope(tenantErrorCodeSchema),
    },
  },
  similar: {
    method: 'GET',
    path: '/tenants/similar',
    query: similarTenantsQuerySchema,
    summary:
      'Likely-existing workspaces by company name and city, oldest first — the request-to-join steer',
    responses: {
      200: z.object({ items: z.array(similarTenantSchema) }),
      401: unauthenticated,
    },
  },
  joinRequest: {
    method: 'POST',
    path: '/tenants/join-requests',
    body: joinRequestSchema,
    summary:
      'Ask the oldest company with this exact name and city to add me — a notice to its owner; a repeat sends nothing new',
    responses: {
      200: requestedCompanySchema,
      401: unauthenticated,
      /** No company has this name and city now. */
      404: notFound,
      /** The asker already belongs to a company: the steer exists only on signup. */
      409: errorEnvelope(baseError('CONFLICT')),
    },
  },
});
