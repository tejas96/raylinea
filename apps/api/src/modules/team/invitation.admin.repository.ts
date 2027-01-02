import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { type Db, invitation, membership, role } from '@raylinea/db';
import { and, eq, gt, isNull, lte } from 'drizzle-orm';
import type { Actor, EventActor, RequestTrace } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';
import { endOpenings, insertPerson, type NewPerson, type Person } from '../auth/auth.public';
import { type RoleRow, roleLabel } from '../role/role.public';
import {
  holdInvitation,
  type InvitationRow,
  isOpen,
  readInvitations,
} from './invitation.repository';
import { detailsOf, isVouched } from './team.rules';

const isGood = (tokenHash: string, now: Date) =>
  and(eq(invitation.tokenHash, tokenHash), isOpen, gt(invitation.expiresAt, now));

type NewMember = Omit<
  typeof membership.$inferInsert,
  'isOwner' | 'mutedNotices' | 'version' | 'updatedAt'
>;

async function addMember(tx: AnyTx, values: NewMember): Promise<string> {
  const [added] = await tx
    .insert(membership)
    .values({ ...values, isOwner: false, mutedNotices: [], version: 1, updatedAt: new Date() })
    .returning({ id: membership.id });
  if (added === undefined) throw new Error('a membership was not written');
  return added.id;
}

/** The ways into a company for somebody who is in none of ours yet. */
@Injectable()
export class InvitationAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async byToken(tokenHash: string, now: Date): Promise<InvitationRow | null> {
    const [found] = await readInvitations(this.db).where(isGood(tokenHash, now));
    return found !== undefined && isVouched(found) ? found : null;
  }

  async worksIn(companyId: string, personId: string): Promise<boolean> {
    const [seat] = await this.db
      .select({ offAt: membership.offAt })
      .from(membership)
      .where(and(eq(membership.tenantId, companyId), eq(membership.personId, personId)));
    return seat !== undefined && seat.offAt === null;
  }

  /**
   * Uses the link up and makes the person a member, in one step: `over` when somebody was faster,
   * `taken` when the new login was made by somebody in between, `member` when the person works there
   * already: the link then stays for the one it was made for.
   */
  async accept(
    tokenHash: string,
    joiner: Person | NewPerson,
    trace: RequestTrace,
  ): Promise<
    | 'over'
    | 'taken'
    | 'member'
    | {
        readonly personId: string;
        readonly companyId: string;
        readonly outboxIds: readonly string[];
      }
  > {
    return this.db.transaction(async (tx) => {
      const now = new Date();
      const [found] = await holdInvitation(tx, isGood(tokenHash, now));
      if (found === undefined || !isVouched(found)) return 'over';
      const invite = found.invitation;
      const person = 'id' in joiner ? joiner : await insertPerson(tx, joiner);
      if (person === null) return 'taken';
      const joined = await this.join(tx, invite, person, now);
      if (typeof joined === 'string') return joined;
      const { memberId } = joined;
      await endOpenings(tx, [person.id], null);
      await tx
        .update(invitation)
        .set({ acceptedAt: now, acceptedBy: memberId })
        .where(eq(invitation.id, invite.id));
      const actor: EventActor = {
        kind: 'person',
        companyId: invite.tenantId,
        memberId,
        name: person.name,
        roleName: roleLabel(found.role),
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

  /**
   * A person who was switched off comes back to the same membership, with the role of the invite. An
   * invite from before that day is no way back.
   */
  private async join(
    tx: AnyTx,
    invite: typeof invitation.$inferSelect,
    person: Person,
    now: Date,
  ): Promise<'over' | 'member' | { readonly memberId: string }> {
    const [before] = await tx
      .select()
      .from(membership)
      .where(and(eq(membership.tenantId, invite.tenantId), eq(membership.personId, person.id)))
      .for('update');
    if (before === undefined) {
      const memberId = await addMember(tx, {
        tenantId: invite.tenantId,
        personId: person.id,
        roleId: invite.roleId,
        ...detailsOf(person),
        joinedAt: now,
        lastSeenAt: now,
      });
      return { memberId };
    }
    if (before.offAt === null) return 'member';
    if (invite.renewedAt <= before.offAt) return 'over';
    await tx
      .update(membership)
      .set({
        ...detailsOf(person),
        offAt: null,
        roleId: invite.roleId,
        lastSeenAt: now,
        version: before.version + 1,
        updatedAt: now,
      })
      .where(eq(membership.id, before.id));
    return { memberId: before.id };
  }

  /**
   * A new person with a password that somebody of the team chose, put into the company at once. `null` when
   * there is an account with the address already: that person joins by an invite, and keeps their own.
   */
  async add(
    actor: Actor,
    joiner: NewPerson,
    roleId: string,
    check: (role: RoleRow) => void,
  ): Promise<{ readonly id: string; readonly outboxIds: readonly string[] } | null> {
    const { companyId } = actor;
    return this.db.transaction(async (tx) => {
      const [given] = await tx
        .select()
        .from(role)
        .where(and(eq(role.tenantId, companyId), eq(role.id, roleId)))
        .for('share');
      if (given === undefined) throw new NotFoundException('There is no such role.');
      check(given);
      const person = await insertPerson(tx, joiner);
      if (person === null) return null;
      const id = await addMember(tx, {
        tenantId: companyId,
        personId: person.id,
        roleId,
        ...detailsOf(person),
        joinedAt: new Date(),
        lastSeenAt: null,
      });
      await recordEvent(tx, actor, {
        type: 'team.added',
        subject: { id, label: person.name },
        facts: { role: roleLabel(given) },
      });
      return { id, outboxIds: outboxIdsOf(tx) };
    });
  }
}
