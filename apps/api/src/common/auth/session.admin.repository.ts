import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, membership, person, role, session, tenant } from '@raylinea/db';
import { and, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { ADMIN_DB } from '../db/admin.token';

const actingMember = alias(membership, 'acting_member');
const actingRole = alias(role, 'acting_role');
const lookingRole = alias(role, 'looking_role');

/**
 * The guard's one read: the session, its person, and the membership it works with now, each only while
 * it is valid. It runs on the admin pool because no company is known before it.
 */
@Injectable()
export class SessionAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async open(tokenHash: string, now: Date) {
    const [row] = await this.db
      .select({
        session: {
          id: session.id,
          lastSeenAt: session.lastSeenAt,
          isLooking: session.isLooking,
          actingEndedAt: session.actingEndedAt,
          worksAs: sql<
            string | null
          >`coalesce(${session.lookingMembershipId}, ${session.actingMembershipId}, ${session.lookingRoleId})`,
        },
        person: {
          id: person.id,
          name: person.name,
          language: person.language,
          temporaryPasswordBy: person.temporaryPasswordBy,
        },
        company: tenant,
        profile: {
          timeZone: companyProfile.timeZone,
          taxName: companyProfile.taxName,
          taxRate: companyProfile.taxRate,
          dateForm: companyProfile.dateForm,
        },
        member: membership,
        role,
        actingMember,
        actingRole,
        lookingRole,
      })
      .from(session)
      .innerJoin(person, and(eq(person.id, session.personId), isNull(person.deletedAt)))
      .leftJoin(
        membership,
        and(
          eq(membership.tenantId, session.activeTenantId),
          eq(membership.personId, person.id),
          isNull(membership.offAt),
          isNull(membership.closedAt),
        ),
      )
      .leftJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
      .leftJoin(tenant, eq(tenant.id, membership.tenantId))
      .leftJoin(companyProfile, eq(companyProfile.tenantId, membership.tenantId))
      .leftJoin(
        actingMember,
        and(
          eq(actingMember.tenantId, membership.tenantId),
          eq(
            actingMember.id,
            sql`coalesce(${session.lookingMembershipId}, ${session.actingMembershipId})`,
          ),
        ),
      )
      .leftJoin(
        actingRole,
        and(eq(actingRole.tenantId, actingMember.tenantId), eq(actingRole.id, actingMember.roleId)),
      )
      .leftJoin(
        lookingRole,
        and(
          eq(lookingRole.tenantId, membership.tenantId),
          eq(lookingRole.id, session.lookingRoleId),
        ),
      )
      .where(and(eq(session.tokenHash, tokenHash), gt(session.expiresAt, now)));
    return row ?? null;
  }

  /** Once for each time: `false` when another request was first. */
  async endActing(sessionId: string, now: Date): Promise<boolean> {
    const { count } = await this.db
      .update(session)
      .set({ actingEndedAt: now })
      .where(and(eq(session.id, sessionId), isNull(session.actingEndedAt)));
    return count > 0;
  }

  /** A used session lives on from now. Where it was used goes with the time, or the two tell a wrong story. */
  async markSeen(
    sessionId: string,
    memberId: string | null,
    now: Date,
    seen: Pick<typeof session.$inferSelect, 'expiresAt' | 'address' | 'region'>,
  ) {
    await this.db
      .update(session)
      .set({ lastSeenAt: now, ...seen })
      .where(and(eq(session.id, sessionId), lt(session.lastSeenAt, now)));
    if (memberId !== null) {
      await this.db.update(membership).set({ lastSeenAt: now }).where(eq(membership.id, memberId));
    }
  }
}

export type OpenSession = NonNullable<Awaited<ReturnType<SessionAdminRepository['open']>>>;
