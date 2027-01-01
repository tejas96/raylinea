import { initContract } from '@ts-rest/core';
import { auditContract } from './audit';
import { authContract } from './auth';
import { sharedRefusals } from './error';
import { fileContract } from './file';
import { healthContract } from './health';
import { invitationContract } from './invitation';
import { marketPackContract } from './market';
import { notificationContract } from './notification';
import { tenantContract } from './tenant';
import { userContract } from './user';

// The tenant's own append-only record of what the product performed.
export * from './audit';
// The front door: a phone and a code, the session, the token life.
export * from './auth';
export * from './common';
export * from './error';
// The one files table: declare, confirm, and a short-lived download link.
export * from './file';
export * from './health';
// The team invite: the send, the Team list, the landing and the one-step accept.
export * from './invitation';
// UI language identity: its own file because non-contract consumers (packages/i18n, the
// Lingui CLI config) read it.
export * from './locale';
// The market pack read: the envelope and the tenant-readable keys.
export * from './market';
// The record of what a person was told, which is the truth.
export * from './notification';
// The platform message rail (the code and the invite), the file store, the session port.
export * from './ports/identity-provider';
export * from './ports/message-delivery';
export * from './ports/object-store';
export * from './ports/session';
export * from './session';
// The tenant: signup, the tenant facts, the roster, the request-to-join steer.
export * from './tenant';
// Words the product says, minted only by packages/i18n.
export type { TranslatedText } from './translated-text';
// The account's own profile write.
export * from './user';

const c = initContract();

/**
 * The root API contract. A module mounts its router here — contract FIRST,
 * then implementation; the contract diff is the API review surface (CLAUDE.md §2 Law 3).
 * Every route answers in the declared statuses only, and carries the shared 400, 403 and 500.
 */
export const apiContract = c.router(
  {
    audit: auditContract,
    auth: authContract,
    file: fileContract,
    health: healthContract,
    invitation: invitationContract,
    marketPack: marketPackContract,
    notification: notificationContract,
    tenant: tenantContract,
    user: userContract,
  },
  { strictStatusCodes: true, commonResponses: sharedRefusals },
);
export type ApiContract = typeof apiContract;
