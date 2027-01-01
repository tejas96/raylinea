import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import {
  membershipRole,
  type TenantPool,
  type TenantScopedDb,
  tenant,
  tenantMembership,
} from '@raylinea/db';
import {
  type AuditChangePayload,
  type AuditEventType,
  acceptsAdministration,
  inMatrixOrder,
  keepsControl,
  keepsOwnAdmin,
  type MembershipStatus,
  type RolePreset,
} from '@raylinea/domain';
import { recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { type TenantRow, tenantColumns } from './tenant.admin.repository';
import { type MemberRow, memberQuery, withRoles } from './tenant.members.repository';

/**
 * How a guarded transition ended: the row as it now stands, or the one reason
 * it was refused — no such person in this company, a person who is not active, a change that
 * would leave the company without its last EPC Owner, or an owner taking away their own admin rights.
 */
export type TransitionOutcome =
  | { readonly outcome: 'done'; readonly member: MemberRow }
  | { readonly outcome: 'not-found' | 'not-active' | Refusal };

/** The guards a change can meet; each is recorded as a blocked attempt. */
type Refusal = 'last-owner' | 'own-admin';

/**
 * What the change did, and the old → new the log records for it — written whether it landed or was
 * refused. A change to what is already held changed nothing, and nothing records it.
 */
type ChangeOutcome =
  | { readonly outcome: 'done' | Refusal; readonly changePayload: AuditChangePayload | null }
  | { readonly outcome: 'unchanged' };

/**
 * The tenant-facing reads and the tenant-scoped writes, on the runtime pool inside the tenant
 * transaction: the tenant's own row through its policy, the roster through the membership
 * policy — which is also what lets `user_account` rows show for members and nobody else — and
 * the two guarded transitions of role administration.
 */
@Injectable()
export class TenantRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async me(tenantId: string): Promise<TenantRow | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select(tenantColumns())
        .from(tenant)
        .where(eq(tenant.id, tenantId))
        .limit(1);
      return row ?? null;
    });
  }

  /** The roster page, most recently active first; the count runs over the SAME where. */
  async members(
    tenantId: string,
    page: { limit: number; offset: number },
  ): Promise<{ items: MemberRow[]; totalCount: number }> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const where = eq(tenantMembership.tenantId, tenantId);
      const rows = await memberQuery(tx)
        .where(where)
        .orderBy(sql`${tenantMembership.lastActiveAt} desc nulls last`, desc(tenantMembership.id))
        .limit(page.limit)
        .offset(page.offset);
      const [total] = await tx.select({ n: count() }).from(tenantMembership).where(where);
      return { items: await withRoles(tx, tenantId, rows), totalCount: total?.n ?? 0 };
    });
  }

  /**
   * Replaces the presets one person holds — the whole set, old → new — provided the
   * company still keeps control afterwards.
   */
  async assignRoles(
    tenantId: string,
    membershipId: string,
    roles: readonly RolePreset[],
    act: Act,
  ): Promise<TransitionOutcome> {
    return this.transition(
      tenantId,
      membershipId,
      'team.roles_changed',
      act,
      null,
      async (tx, othersHold, subjectHolds, isSelf) => {
        // The wire carries a list; the table holds a SET (one row per preset), so a repeated
        // preset is written once rather than tripping the unique key. Both sides of the record
        // are put in matrix order, so two entries for the same set read as the same set.
        const to = inMatrixOrder(roles);
        const from = inMatrixOrder(subjectHolds);
        if (isDeepStrictEqual(to, from)) return { outcome: 'unchanged' };
        // Old → new, on the refusal as much as on the write: a blocked attempt records what was
        // attempted, because silence about it is how lockout disputes become unanswerable.
        const changePayload = { from, to };
        if (!keepsControl([...othersHold, ...roles]))
          return { outcome: 'last-owner', changePayload };
        if (!keepsOwnAdmin(isSelf, roles)) return { outcome: 'own-admin', changePayload };
        await tx
          .delete(membershipRole)
          .where(
            and(
              eq(membershipRole.tenantId, tenantId),
              eq(membershipRole.membershipId, membershipId),
            ),
          );
        await tx
          .insert(membershipRole)
          .values(to.map((rolePreset) => ({ tenantId, membershipId, rolePreset })));
        await tx
          .update(tenantMembership)
          .set({
            authorizationVersion: nextAuthorizationVersion(),
            // The credit line's person, in the same write as the roles.
            rolesSetByUserId: act.actorUserId,
          })
          .where(
            and(eq(tenantMembership.tenantId, tenantId), eq(tenantMembership.id, membershipId)),
          );
        return { outcome: 'done', changePayload };
      },
    );
  }

  /**
   * Ends a person's access — deactivated, never deleted — under the same guard. A person
   * already deactivated is the same act repeated — a retry — and answers the member, writing
   * nothing and recording nothing.
   */
  async deactivate(tenantId: string, membershipId: string, act: Act): Promise<TransitionOutcome> {
    return this.transition(
      tenantId,
      membershipId,
      'team.member_deactivated',
      act,
      'deactivated',
      async (tx, othersHold) => {
        // The event name IS the whole change: the person keeps every preset they held, as history.
        if (!keepsControl(othersHold)) return { outcome: 'last-owner', changePayload: null };
        await tx
          .update(tenantMembership)
          .set({ status: 'deactivated', authorizationVersion: nextAuthorizationVersion() })
          .where(
            and(eq(tenantMembership.tenantId, tenantId), eq(tenantMembership.id, membershipId)),
          );
        return { outcome: 'done', changePayload: null };
      },
    );
  }

  /**
   * One guarded transition, in ONE transaction: the tenant lock, the subject's standing, every
   * preset the OTHER active members hold, the change, and the row as it now stands. The lock
   * serialises role administration per tenant, so two concurrent removals cannot each see the
   * other owner and both pass. Its key is a hash, so two tenants can share one — which costs
   * one administrator a wait and can never cost a wrong answer.
   */
  private async transition(
    tenantId: string,
    membershipId: string,
    eventType: AuditEventType,
    act: Act,
    /** The standing this act leaves behind: a subject already there is answered, not changed. */
    settledAs: MembershipStatus | null,
    change: (
      tx: TenantScopedDb,
      othersHold: readonly RolePreset[],
      subjectHolds: readonly RolePreset[],
      /** The subject is the actor: their own admin rights are guarded too. */
      isSelf: boolean,
    ) => Promise<ChangeOutcome>,
  ): Promise<TransitionOutcome> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${tenantId}))`);
      const subjectWhere = and(
        eq(tenantMembership.tenantId, tenantId),
        eq(tenantMembership.id, membershipId),
      );
      const memberAt = async (): Promise<MemberRow> => {
        const [member] = await withRoles(tx, tenantId, await memberQuery(tx).where(subjectWhere));
        if (!member) throw new Error('the membership vanished inside its own transaction');
        return member;
      };
      const [subject] = await tx
        .select({ status: tenantMembership.status, userId: tenantMembership.userAccountId })
        .from(tenantMembership)
        .where(subjectWhere)
        .limit(1);
      // Neither refusal is one of the blocked attempts — that list names the last-Owner and
      // last-Manage-team guards — and there is no subject in this company to record either under.
      if (!subject) return { outcome: 'not-found' };
      if (subject.status === settledAs) return { outcome: 'done', member: await memberAt() };
      if (!acceptsAdministration(subject.status)) return { outcome: 'not-active' };
      const held = await tx
        .select({
          membershipId: membershipRole.membershipId,
          rolePreset: membershipRole.rolePreset,
        })
        .from(membershipRole)
        .innerJoin(tenantMembership, eq(tenantMembership.id, membershipRole.membershipId))
        .where(and(eq(membershipRole.tenantId, tenantId), eq(tenantMembership.status, 'active')));
      const presetsOf = (mine: boolean) =>
        held.filter((row) => (row.membershipId === membershipId) === mine).map((r) => r.rolePreset);
      const result = await change(
        tx,
        presetsOf(false),
        presetsOf(true),
        subject.userId === act.actorUserId,
      );
      if (result.outcome === 'unchanged') return { outcome: 'done', member: await memberAt() };
      // Written with the change that caused it and inside the same transaction: they
      // commit together, and a refusal — which wrote nothing else — still commits its record.
      await recordAuditEntry(tx, {
        tenantId,
        eventType,
        actorKind: 'tenant_user',
        actorRef: act.actorUserId,
        occurredAt: new Date(act.now),
        blocked: result.outcome !== 'done',
        subjectKind: 'tenant_membership',
        subjectRef: membershipId,
        changePayload: result.changePayload,
      });
      if (result.outcome !== 'done') return { outcome: result.outcome };
      return { outcome: 'done', member: await memberAt() };
    });
  }
}

/**
 * Every change to what a person may do moves the version on, so a token minted before it is
 * refused at its next request (`admit`) — compared, never trusted for its remaining life.
 */
function nextAuthorizationVersion() {
  return sql`${tenantMembership.authorizationVersion} + 1`;
}
