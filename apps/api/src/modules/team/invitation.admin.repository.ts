import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, invitation, membership, role } from '@raylinea/db';
import { and, eq, gt, isNull, lte } from 'drizzle-orm';
import type { EventActor, RequestTrace } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';
import { insertPerson, type NewPerson, type Person } from '../auth/auth.public';

const isOpen = and(isNull(invitation.acceptedAt), isNull(invitation.revokedAt));

/** The public side of an invite: who comes with its link is in no company yet. */
@Injectable()
export class InvitationAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async byToken(tokenHash: string, now: Date) {
    const [row] = await this.db
      .select({
        invitation,
        role,
        companyName: companyProfile.brandName,
        invitedByName: membership.name,
      })
      .from(invitation)
      .innerJoin(role, and(eq(role.tenantId, invitation.tenantId), eq(role.id, invitation.roleId)))
      .innerJoin(companyProfile, eq(companyProfile.tenantId, invitation.tenantId))
      .innerJoin(
        membership,
        and(eq(membership.tenantId, invitation.tenantId), eq(membership.id, invitation.invitedBy)),
      )
      .where(and(eq(invitation.tokenHash, tokenHash), isOpen, gt(invitation.expiresAt, now)));
    return row ?? null;
  }

  /**
   * Uses the link up and makes the person a member, in one step: `over` when somebody was faster,
   * `taken` when the new login was made by somebody in between.
   */
  async accept(
    tokenHash: string,
    joiner: Person | NewPerson,
    trace: RequestTrace,
  ): Promise<
    | 'over'
    | 'taken'
    | {
        readonly personId: string;
        readonly companyId: string;
        readonly outboxIds: readonly string[];
      }
  > {
    return this.db.transaction(async (tx) => {
      const now = new Date();
      const [invite] = await tx
        .select()
        .from(invitation)
        .where(and(eq(invitation.tokenHash, tokenHash), isOpen, gt(invitation.expiresAt, now)))
        .for('update');
      if (invite === undefined) return 'over';
      const person = 'id' in joiner ? joiner : await insertPerson(tx, joiner);
      if (person === null) return 'taken';
      const memberId = await this.join(tx, invite, person, now);
      await tx
        .update(invitation)
        .set({ acceptedAt: now, acceptedBy: memberId })
        .where(eq(invitation.id, invite.id));
      const actor: EventActor = {
        kind: 'person',
        companyId: invite.tenantId,
        memberId,
        name: person.name,
        roleName: null,
        acting: null,
        trace,
      };
      await recordEvent(tx, actor, {
        type: 'team.joined',
        subject: { id: memberId, label: person.name },
        facts: { invitedById: invite.invitedBy },
      });
      return { personId: person.id, companyId: invite.tenantId, outboxIds: outboxIdsOf(tx) };
    });
  }

  async withExpired(now: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ companyId: invitation.tenantId })
      .from(invitation)
      .where(and(isOpen, isNull(invitation.expiryToldAt), lte(invitation.expiresAt, now)));
    return rows.map(({ companyId }) => companyId);
  }

  /** A person who was switched off comes back to the same membership, with the role of the invite. */
  private async join(
    tx: AnyTx,
    invite: typeof invitation.$inferSelect,
    person: Person,
    now: Date,
  ): Promise<string> {
    const [before] = await tx
      .select()
      .from(membership)
      .where(and(eq(membership.tenantId, invite.tenantId), eq(membership.personId, person.id)))
      .for('update');
    if (before !== undefined) {
      if (before.offAt !== null) {
        await tx
          .update(membership)
          .set({
            offAt: null,
            roleId: invite.roleId,
            lastSeenAt: now,
            version: before.version + 1,
            updatedAt: now,
          })
          .where(eq(membership.id, before.id));
      }
      return before.id;
    }
    const [added] = await tx
      .insert(membership)
      .values({
        tenantId: invite.tenantId,
        personId: person.id,
        roleId: invite.roleId,
        isOwner: false,
        name: person.name,
        email: person.email,
        phoneE164: person.phoneE164,
        mutedNotices: [],
        joinedAt: now,
        lastSeenAt: now,
        version: 1,
        updatedAt: now,
      })
      .returning({ id: membership.id });
    if (added === undefined) throw new Error('a membership was not written');
    return added.id;
  }
}
