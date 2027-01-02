import { Inject, Injectable } from '@nestjs/common';
import {
  type Db,
  event,
  invitation,
  membership,
  notice,
  passwordReset,
  person,
  recoveryCode,
  role,
  session,
} from '@raylinea/db';
import type { EventChanges } from '@raylinea/domain';
import {
  and,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  notExists,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { type EventActor, type RequestTrace, systemActor } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';
import { endOpenings, type Person } from '../auth/auth.public';

/** An open invite is a company's own question to an address, and can still bring somebody in. */
const isClosed = or(isNotNull(invitation.acceptedAt), isNotNull(invitation.revokedAt));

/** The invites that hold an address of the person: those they came by, and those to what they sign in with. */
function namesPerson(
  { email, phoneE164 }: Pick<Person, 'email' | 'phoneE164'>,
  seats: readonly { readonly id: string }[],
): SQL | undefined {
  return or(
    inArray(
      invitation.acceptedBy,
      seats.map(({ id }) => id),
    ),
    email === null ? undefined : eq(invitation.email, email),
    phoneE164 === null ? undefined : eq(invitation.phoneE164, phoneE164),
  );
}

/**
 * Takes each address and number that the person ever had out of the log and the bells of their companies:
 * what happened stays, and how to reach them does not.
 */
async function forgetAddresses(
  tx: AnyTx,
  found: Pick<Person, 'email' | 'phoneE164'>,
  seats: readonly (typeof membership.$inferSelect)[],
): Promise<void> {
  const companyIds = [...new Set(seats.map(({ tenantId }) => tenantId))];
  if (companyIds.length === 0) return;
  const changed = await tx
    .select({ changes: event.changes })
    .from(event)
    .where(
      and(
        inArray(event.tenantId, companyIds),
        eq(event.type, 'team.detailsChanged'),
        inArray(
          event.subjectId,
          seats.map(({ id }) => id),
        ),
      ),
    );
  const old = changed.flatMap(({ changes: { email, phoneE164 } }) => [
    email?.from,
    email?.to,
    phoneE164?.from,
    phoneE164?.to,
  ]);
  const own = [found, ...seats].flatMap(({ email, phoneE164 }) => [email, phoneE164]);
  const addresses = new Set([...old, ...own].filter((each) => typeof each === 'string'));
  for (const address of addresses) {
    const said = JSON.stringify(address);
    const without = (column: AnyPgColumn) => sql`replace(${column}::text, ${said}, 'null')::jsonb`;
    const names = (column: AnyPgColumn) => sql`strpos(${column}::text, ${said}) > 0`;
    await tx
      .update(event)
      .set({
        changes: without(event.changes),
        facts: without(event.facts),
        subjectLabel: sql`nullif(${event.subjectLabel}, ${address})`,
      })
      .where(
        and(
          inArray(event.tenantId, companyIds),
          or(names(event.changes), names(event.facts), eq(event.subjectLabel, address)),
        ),
      );
    await tx
      .update(notice)
      .set({
        facts: without(notice.facts),
        subjectLabel: sql`nullif(${notice.subjectLabel}, ${address})`,
      })
      .where(
        and(
          inArray(notice.tenantId, companyIds),
          or(names(notice.facts), eq(notice.subjectLabel, address)),
        ),
      );
  }
}

interface Details {
  readonly name?: string;
  readonly email?: string | null;
  readonly phoneE164?: string | null;
}

/** A person's own line stands in each of their companies, so a change goes through those they are in. */
@Injectable()
export class ProfileAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async changeDetails(
    personId: string,
    details: Details,
    changes: EventChanges,
    trace: RequestTrace,
  ): Promise<readonly string[]> {
    return this.db.transaction(async (tx) => {
      // The seats first, as everywhere: who holds a seat may go on to its login, never the other way.
      const isTheirs = eq(membership.personId, personId);
      await tx
        .select({ id: membership.id })
        .from(membership)
        .where(isTheirs)
        .orderBy(membership.id)
        .for('update');
      const seats = await tx
        .select({ member: membership, role })
        .from(membership)
        .innerJoin(
          role,
          and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)),
        )
        .where(isTheirs)
        .orderBy(membership.id);
      const isLogin = 'email' in details;
      await tx
        .update(person)
        .set({ ...details, ...(isLogin ? { loginChangedAt: new Date() } : {}) })
        .where(eq(person.id, personId));
      if (isLogin) await endOpenings(tx, [personId], null);
      for (const seat of seats) {
        const { id, tenantId, name, offAt } = seat.member;
        // A company that the person left learns nothing new of them.
        if (offAt !== null) continue;
        const actor: EventActor = {
          kind: 'person',
          companyId: tenantId,
          memberId: id,
          name: details.name ?? name,
          roleName: seat.role.name ?? seat.role.preset,
          acting: null,
          trace,
        };
        await tx
          .update(membership)
          .set({ ...details, ...nextVersion(seat.member, actor) })
          .where(eq(membership.id, id));
        await recordEvent(tx, actor, {
          type: 'team.detailsChanged',
          subject: { id, label: details.name ?? name },
          changes,
        });
      }
      return outboxIdsOf(tx);
    });
  }

  /** With a company, those who are in it and in no other: an erased login leaves every company. */
  async dueForDeletion(now: Date, companyId?: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: person.id })
      .from(person)
      .where(
        and(
          isNotNull(person.deleteAfter),
          lte(person.deleteAfter, now),
          isNull(person.deletedAt),
          companyId === undefined ? undefined : this.isOnlyIn(companyId),
        ),
      );
    return rows.map(({ id }) => id);
  }

  private isOnlyIn(companyId: string): SQL | undefined {
    const seats = (where: SQL) =>
      this.db
        .select({ id: membership.id })
        .from(membership)
        .where(and(eq(membership.personId, person.id), where));
    return and(
      exists(seats(eq(membership.tenantId, companyId))),
      notExists(seats(ne(membership.tenantId, companyId))),
    );
  }

  /**
   * Ends a login: nothing of it is left but the name on what the person did in a company, no address in the
   * log either. Somebody who
   * owns a company by now keeps the login, or nobody could open that company. Returns the photos to
   * remove from the store.
   */
  async erase(personId: string, now: Date): Promise<{ companyId: string; photoFileId: string }[]> {
    return this.db.transaction(async (tx) => {
      const members = await tx
        .select()
        .from(membership)
        .where(eq(membership.personId, personId))
        .orderBy(membership.id)
        .for('update');
      const [found] = await tx.select().from(person).where(eq(person.id, personId)).for('update');
      if (found?.deleteAfter == null || found.deleteAfter > now) return [];
      if (members.some(({ isOwner }) => isOwner)) return [];
      for (const member of members) {
        await tx
          .update(membership)
          .set({
            email: null,
            phoneE164: null,
            photoFileId: null,
            offAt: member.offAt ?? now,
            version: member.version + 1,
            updatedAt: now,
            updatedBy: null,
          })
          .where(eq(membership.id, member.id));
        if (member.offAt !== null) continue;
        await recordEvent(tx, systemActor(member.tenantId), {
          type: 'team.switchedOff',
          subject: { id: member.id, label: member.name },
          facts: { handedTo: null, isErased: true },
        });
      }
      await forgetAddresses(tx, found, members);
      await tx.delete(invitation).where(and(isClosed, namesPerson(found, members)));
      await tx.delete(session).where(eq(session.personId, personId));
      await tx.delete(passwordReset).where(eq(passwordReset.personId, personId));
      await tx.delete(recoveryCode).where(eq(recoveryCode.personId, personId));
      await tx
        .update(person)
        .set({
          name: '',
          email: null,
          phoneE164: null,
          passwordHash: null,
          temporaryPasswordBy: null,
          deleteAfter: null,
          deletedAt: now,
        })
        .where(eq(person.id, personId));
      return members.flatMap(({ tenantId, photoFileId }) =>
        photoFileId === null ? [] : [{ companyId: tenantId, photoFileId }],
      );
    });
  }

  /** Sessions and links whose time is over. */
  async clearOver(now: Date): Promise<void> {
    await this.db.delete(session).where(lte(session.expiresAt, now));
    await this.db.delete(passwordReset).where(lte(passwordReset.expiresAt, now));
  }
}
