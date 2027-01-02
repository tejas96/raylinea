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
        session: { id: session.id, lastSeenAt: session.lastSeenAt, isLooking: session.isLooking },
        person: {
          id: person.id,
          name: person.name,
          language: person.language,
          temporaryPasswordBy: person.temporaryPasswordBy,
        },
        company: tenant,
        timeZone: companyProfile.timeZone,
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
          isNull(actingMember.offAt),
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

  /** A used session lives on from now. */
  async markSeen(sessionId: string, memberId: string | null, now: Date, expiresAt: Date) {
    await this.db
      .update(session)
      .set({ lastSeenAt: now, expiresAt })
      .where(and(eq(session.id, sessionId), lt(session.lastSeenAt, now)));
    if (memberId !== null) {
      await this.db.update(membership).set({ lastSeenAt: now }).where(eq(membership.id, memberId));
    }
  }
}

export type OpenSession = NonNullable<Awaited<ReturnType<SessionAdminRepository['open']>>>;
