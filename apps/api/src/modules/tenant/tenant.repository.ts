import { Inject, Injectable } from '@nestjs/common';
import {
  type TenantPool,
  type TenantScopedDb,
  tenant,
  tenantMembership,
  userAccount,
} from '@raylinea/db';
import { judgeDeactivation, type MembershipStatus } from '@raylinea/domain';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import { memberAct, recordAuditEntry } from '../audit/audit.public';
import { type TenantRow, tenantColumns } from './tenant.admin.repository';

export interface MemberRow {
  readonly membershipId: string;
  readonly userId: string;
  readonly name: string | null;
  readonly phoneE164: string;
  readonly isOwner: boolean;
  readonly status: MembershipStatus;
  readonly lastActiveAt: Date | null;
}

/**
 * How a deactivation ended: the row as it now stands, or the one reason it was refused — no such
 * person in this company, a person who is not active, or the company's owner.
 */
export type DeactivateOutcome =
  | { readonly outcome: 'done'; readonly member: MemberRow }
  | { readonly outcome: 'not-found' | 'not-active' | 'last-owner' };

/**
 * The tenant-facing reads and the tenant-scoped writes, on the runtime pool inside the tenant
 * transaction: the tenant's own row through its policy, the roster through the membership
 * policy — which is also what lets `user_account` rows show for members and nobody else — and
 * the end of a person's access.
 */
@Injectable()
export class TenantRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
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
      const items = await memberQuery(tx)
        .where(where)
        .orderBy(sql`${tenantMembership.lastActiveAt} desc nulls last`, desc(tenantMembership.id))
        .limit(page.limit)
        .offset(page.offset);
      const [total] = await tx.select({ n: count() }).from(tenantMembership).where(where);
      return { items, totalCount: total?.n ?? 0 };
    });
  }

  /**
   * Ends a person's access — deactivated, never deleted. A person already deactivated is the same
   * act repeated — a retry — and answers the member, writing nothing and recording nothing.
   */
  async deactivate(tenantId: string, membershipId: string, act: Act): Promise<DeactivateOutcome> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const where = and(
        eq(tenantMembership.tenantId, tenantId),
        eq(tenantMembership.id, membershipId),
      );
      // Locked, so the same act sent twice at once waits here and finds the access already ended.
      const [subject] = await tx
        .select({ status: tenantMembership.status, isOwner: tenantMembership.isOwner })
        .from(tenantMembership)
        .where(where)
        .limit(1)
        .for('update');
      if (!subject) return { outcome: 'not-found' };
      const verdict = judgeDeactivation(subject);
      if (verdict === 'not-active') return { outcome: verdict };
      if (verdict !== 'ended') {
        // Inside the same transaction as the change. A refusal wrote nothing else and still commits
        // its record, because silence about a blocked act makes a dispute unanswerable.
        const subjectOf = { kind: 'tenant_membership', ref: membershipId } as const;
        await recordAuditEntry(tx, {
          ...memberAct('team.member_deactivated', tenantId, subjectOf, act),
          blocked: verdict === 'last-owner',
        });
      }
      if (verdict === 'last-owner') return { outcome: verdict };
      if (verdict === 'end') {
        // The version moves on, so a token minted before this is refused at its next request (`admit`).
        await tx
          .update(tenantMembership)
          .set({
            status: 'deactivated',
            authorizationVersion: sql`${tenantMembership.authorizationVersion} + 1`,
          })
          .where(where);
      }
      const [member] = await memberQuery(tx).where(where);
      if (!member) throw new Error('the membership vanished inside its own transaction');
      return { outcome: 'done', member };
    });
  }
}

/** The roster's columns, joined to the account under its own policy. */
function memberQuery(tx: TenantScopedDb) {
  return tx
    .select({
      membershipId: tenantMembership.id,
      userId: userAccount.id,
      name: userAccount.name,
      phoneE164: userAccount.phoneE164,
      isOwner: tenantMembership.isOwner,
      status: tenantMembership.status,
      lastActiveAt: tenantMembership.lastActiveAt,
    })
    .from(tenantMembership)
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId));
}
