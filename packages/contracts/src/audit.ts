import { AUDIT_ACTOR_KINDS, AUDIT_EVENT_TYPES, SUBJECT_KINDS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  extensibleEnum,
  paginated,
  paginationQuerySchema,
  rolePresetSchema,
  uuidSchema,
} from './common';
import { unauthenticatedEnvelope } from './error';

const c = initContract();

/**
 * The act an entry records. Built from `AUDIT_EVENT_TYPES` in `@raylinea/domain`,
 * never restated: the migration mirrors the same tuple as a pgEnum (invariant `enum-parity`), so a
 * value on one side alone is a row the API can never return or a value the database rejects. This
 * closed form is the WRITE side and the mirror; the log's read carries the growing form below.
 */
export const auditEventTypeSchema = z.enum(AUDIT_EVENT_TYPES);
export type AuditEventType = z.infer<typeof auditEventTypeSchema>;

/** Who acted — a tenant's own person, or platform staff reading that tenant. */
export const auditActorKindSchema = z.enum(AUDIT_ACTOR_KINDS);
export type AuditActorKind = z.infer<typeof auditActorKindSchema>;

/**
 * The change one entry records: the presets a person held before and after a role change. An act
 * that changes nothing beyond what its own event name says carries null.
 */
export const auditRoleSetChangeSchema = z.object({
  from: z.array(rolePresetSchema),
  to: z.array(rolePresetSchema),
});
export type AuditRoleSetChange = z.infer<typeof auditRoleSetChangeSchema>;

/**
 * One line of the tenant's own append-only record: who, what, when — and whether the
 * act was refused. `actorRef` and `subjectRef` are ids with no foreign key: an entry outlives
 * the row it records and is never re-pointed, so attribution survives a deactivation forever.
 */
export const auditLogEntrySchema = z.object({
  id: uuidSchema,
  /** Grows with every module's slice (Law 9); a reader keeps a fallback for a value it does not know. */
  eventType: extensibleEnum(AUDIT_EVENT_TYPES),
  /** Who acted. Grows as a slice adds an actor, so a reader keeps a fallback. */
  actorKind: extensibleEnum(AUDIT_ACTOR_KINDS),
  /** A `user_account` id. */
  actorRef: uuidSchema,
  occurredAt: z.string().datetime(),
  /** True when the act was REFUSED: silence about a blocked act is how lockout disputes become unanswerable. */
  blocked: z.boolean(),
  /** Grows as modules land their subjects; the same fallback rule as `eventType`. */
  subjectKind: extensibleEnum(SUBJECT_KINDS),
  subjectRef: uuidSchema,
  changePayload: auditRoleSetChangeSchema.nullable(),
});
export type AuditLogEntry = z.infer<typeof auditLogEntrySchema>;

export const auditContract = c.router({
  entries: {
    method: 'GET',
    path: '/tenants/me/audit-log',
    query: paginationQuerySchema,
    summary: "The tenant's own entries, newest first — their data to export",
    responses: {
      200: paginated(auditLogEntrySchema),
      401: unauthenticatedEnvelope,
    },
  },
});
