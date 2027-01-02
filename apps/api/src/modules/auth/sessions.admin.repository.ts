import { Inject, Injectable } from '@nestjs/common';
import { type Db, session } from '@raylinea/db';
import { SESSION_LIFE_MS } from '@raylinea/domain';
import { and, desc, eq, gt, ne } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';

export type Session = typeof session.$inferSelect;

/** Where a person is signed in. Like the login itself, a session belongs to no company. */
@Injectable()
export class SessionsAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async open(values: {
    readonly personId: string;
    readonly tokenHash: string;
    readonly companyId: string | null;
    readonly device: string;
    readonly address: string | null;
    readonly region: string | null;
  }): Promise<void> {
    const now = new Date();
    const { companyId, ...rest } = values;
    await this.db.insert(session).values({
      ...rest,
      activeTenantId: companyId,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + SESSION_LIFE_MS),
    });
  }

  /** The open ones, the last used first. */
  async of(personId: string): Promise<Session[]> {
    return this.db
      .select()
      .from(session)
      .where(and(eq(session.personId, personId), gt(session.expiresAt, new Date())))
      .orderBy(desc(session.lastSeenAt), desc(session.id));
  }

  /** The device it was on, or `null` when it was not this person's. */
  async end(personId: string, sessionId: string): Promise<string | null> {
    const [row] = await this.db
      .delete(session)
      .where(and(eq(session.id, sessionId), eq(session.personId, personId)))
      .returning({ device: session.device });
    return row?.device ?? null;
  }

  async endAll(personId: string, exceptId?: string): Promise<void> {
    await this.db
      .delete(session)
      .where(
        and(
          eq(session.personId, personId),
          exceptId === undefined ? undefined : ne(session.id, exceptId),
        ),
      );
  }

  /** Those that work in one company now, or one of them; one in another company goes on. */
  async endIn(personId: string, companyId: string, sessionId?: string): Promise<number> {
    const { count } = await this.db
      .delete(session)
      .where(
        and(
          eq(session.personId, personId),
          eq(session.activeTenantId, companyId),
          sessionId === undefined ? undefined : eq(session.id, sessionId),
        ),
      );
    return count;
  }

  async enter(sessionId: string, companyId: string): Promise<void> {
    await this.db
      .update(session)
      .set({
        activeTenantId: companyId,
        actingMembershipId: null,
        lookingMembershipId: null,
        lookingRoleId: null,
        isLooking: false,
        actingEndedAt: null,
      })
      .where(eq(session.id, sessionId));
  }

  /** As whom the session goes on: a teammate, a role to look at, or the person themselves. */
  async actAs(
    sessionId: string,
    {
      memberId = null,
      roleId = null,
      isLooking = false,
    }: {
      readonly memberId?: string | null;
      readonly roleId?: string | null;
      readonly isLooking?: boolean;
    },
  ): Promise<void> {
    await this.db
      .update(session)
      .set({
        actingMembershipId: isLooking ? null : memberId,
        lookingMembershipId: isLooking ? memberId : null,
        lookingRoleId: roleId,
        isLooking,
        actingEndedAt: null,
      })
      .where(eq(session.id, sessionId));
  }
}
