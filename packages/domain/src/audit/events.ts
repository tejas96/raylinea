import type { RolePreset } from '../authz/roles';

/**
 * What the append-only log records. The vocabulary is CLOSED to acts a person answers for — no
 * analytics event is ever a value here — and it GROWS with the slice that performs the act (Law 9):
 * a module appends its own value, and its own pgEnum step, when its transition lands. A readonly
 * tuple, so contracts derives its `z.enum` and the migration mirrors the pgEnum from this one list.
 */
export const AUDIT_EVENT_TYPES = [
  'auth.signed_in',
  'auth.signed_out',
  'auth.signed_out_everywhere',
  'team.roles_changed',
  'team.member_deactivated',
  'team.invite_sent',
  'team.invite_revoked',
  'team.invite_accepted',
] as const;
export type AuditEventType = (typeof AUDIT_EVENT_TYPES)[number];

/**
 * Who acted. Both kinds are a `user_account` — the one identity table for every human — so platform
 * staff are simply an account holding no membership in the tenant whose log the entry sits in, and
 * the entry's own tenant says whose log that is.
 */
export const AUDIT_ACTOR_KINDS = ['tenant_user', 'platform_staff'] as const;
export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number];

/**
 * The presets a person held before and after a role change. An act that changes nothing beyond what
 * its own event name says carries null.
 */
export interface AuditRoleSetChange {
  readonly from: readonly RolePreset[];
  readonly to: readonly RolePreset[];
}
