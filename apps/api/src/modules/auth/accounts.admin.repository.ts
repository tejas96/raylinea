import { Inject, Injectable } from '@nestjs/common';
import {
  companyProfile,
  type Db,
  membership,
  passwordReset,
  person,
  role,
  session,
} from '@raylinea/db';
import type { Login, UiLanguage } from '@raylinea/domain';
import { and, desc, eq, gt, inArray, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';

export type Person = typeof person.$inferSelect;

export interface NewPerson {
  readonly name: string;
  readonly email: string | null;
  readonly phoneE164: string | null;
  readonly passwordHash: string;
  readonly language: UiLanguage;
  /** The membership of who chose the password for them. */
  readonly temporaryPasswordBy?: string;
}

/** `null` when somebody has the address or the number already. For a transaction that does more. */
export async function insertPerson(db: Db | AnyTx, values: NewPerson): Promise<Person | null> {
  const now = new Date();
  const [row] = await db
    .insert(person)
    .values({ ...values, look: 'device', menuLook: 'page', createdAt: now, passwordChangedAt: now })
    .onConflictDoNothing()
    .returning();
  return row ?? null;
}

/**
 * A reset link and a temporary password open a login to whoever holds them, and were made for the login
 * as it was. After a change of its address, its companies or its role nobody gets in by one any more, and
 * who got in by that password without choosing another is out. `changedBy` is the membership that made
 * the change: its own temporary password stays.
 */
export async function endOpenings(
  db: Db | AnyTx,
  personIds: readonly string[],
  changedBy: string | null,
): Promise<void> {
  const ids = [...personIds];
  if (ids.length === 0) return;
  const setter = person.temporaryPasswordBy;
  await db.delete(passwordReset).where(inArray(passwordReset.personId, ids));
  const ended = await db
    .update(person)
    .set({ passwordHash: null })
    .where(
      and(
        inArray(person.id, ids),
        isNotNull(setter),
        changedBy === null ? undefined : ne(setter, changedBy),
      ),
    )
    .returning({ id: person.id });
  if (ended.length === 0) return;
  await db.delete(session).where(
    inArray(
      session.personId,
      ended.map(({ id }) => id),
    ),
  );
}

/** Logins. They belong to no company, so they are read and written on the admin path alone. */
@Injectable()
export class AccountsAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async byLogin({ kind, value }: Login): Promise<Person | null> {
    const column = kind === 'email' ? person.email : person.phoneE164;
    const [row] = await this.db
      .select()
      .from(person)
      .where(and(eq(column, value), isNull(person.deletedAt)));
    return row ?? null;
  }

  async byId(personId: string): Promise<Person | null> {
    const [row] = await this.db
      .select()
      .from(person)
      .where(and(eq(person.id, personId), isNull(person.deletedAt)));
    return row ?? null;
  }

  /** Whether another account has one of the two. */
  async isTaken(
    login: { readonly email: string | null; readonly phoneE164: string | null },
    exceptId?: string,
  ): Promise<boolean> {
    const same = or(
      login.email === null ? undefined : eq(person.email, login.email),
      login.phoneE164 === null ? undefined : eq(person.phoneE164, login.phoneE164),
    );
    if (same === undefined) return false;
    const rows = await this.db
      .select({ id: person.id })
      .from(person)
      .where(and(same, exceptId === undefined ? undefined : ne(person.id, exceptId)))
      .limit(1);
    return rows.length > 0;
  }

  create(values: NewPerson): Promise<Person | null> {
    return insertPerson(this.db, values);
  }

  async change(personId: string, values: Partial<Omit<Person, 'id'>>): Promise<Person | null> {
    const [row] = await this.db
      .update(person)
      .set(values)
      .where(and(eq(person.id, personId), isNull(person.deletedAt)))
      .returning();
    return row ?? null;
  }

  /** `temporaryBy`: the membership of who chose it for the person. */
  async setPassword(
    personId: string,
    passwordHash: string,
    temporaryBy: string | null = null,
  ): Promise<void> {
    await this.change(personId, {
      passwordHash,
      passwordChangedAt: new Date(),
      temporaryPasswordBy: temporaryBy,
    });
    // A link that was asked for before the change must not undo it.
    await this.db.delete(passwordReset).where(eq(passwordReset.personId, personId));
  }

  /** The companies a person may enter, the last used first. */
  async companiesOf(personId: string) {
    return this.db
      .select({
        id: membership.tenantId,
        memberId: membership.id,
        isOwner: membership.isOwner,
        name: companyProfile.brandName,
        deviceLimit: companyProfile.deviceLimit,
        role: { id: role.id, name: role.name, preset: role.preset },
      })
      .from(membership)
      .innerJoin(companyProfile, eq(companyProfile.tenantId, membership.tenantId))
      .innerJoin(role, and(eq(role.tenantId, membership.tenantId), eq(role.id, membership.roleId)))
      .where(
        and(
          eq(membership.personId, personId),
          isNull(membership.offAt),
          isNull(membership.closedAt),
        ),
      )
      .orderBy(desc(membership.lastSeenAt), desc(membership.id));
  }

  /** The companies whose door is shut to them: who ended their access, and where their place waits. */
  async closedCompaniesOf(personId: string) {
    return this.db
      .select({
        id: membership.tenantId,
        memberId: membership.id,
        isOwner: membership.isOwner,
        name: companyProfile.brandName,
        offAt: membership.offAt,
        closedAt: membership.closedAt,
      })
      .from(membership)
      .innerJoin(companyProfile, eq(companyProfile.tenantId, membership.tenantId))
      .where(
        and(
          eq(membership.personId, personId),
          or(isNotNull(membership.offAt), isNotNull(membership.closedAt)),
        ),
      )
      .orderBy(companyProfile.brandName, membership.id);
  }

  /** Every other company the person was ever in: one that switched them off can let them in again. */
  async companiesBeside(personId: string, companyId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: membership.tenantId })
      .from(membership)
      .where(and(eq(membership.personId, personId), ne(membership.tenantId, companyId)));
    return rows.map(({ id }) => id);
  }

  endOpenings(personIds: readonly string[], changedBy: string): Promise<void> {
    return endOpenings(this.db, personIds, changedBy);
  }

  async endOpeningsInRole(companyId: string, roleId: string, changedBy: string): Promise<void> {
    const holders = await this.db
      .select({ personId: membership.personId })
      .from(membership)
      .where(and(eq(membership.tenantId, companyId), eq(membership.roleId, roleId)));
    await this.endOpenings(
      holders.map(({ personId }) => personId),
      changedBy,
    );
  }

  /** Only the newest link works. `madeIn`: the company that helped, or `null` for the person's own mail. */
  async addReset(
    personId: string,
    tokenHash: string,
    expiresAt: Date,
    madeIn: string | null,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(passwordReset).where(eq(passwordReset.personId, personId));
      await tx
        .insert(passwordReset)
        .values({ personId, tokenHash, createdAt: new Date(), expiresAt, madeIn });
    });
  }

  async isResetOpen(tokenHash: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: passwordReset.id })
      .from(passwordReset)
      .where(this.openReset(tokenHash));
    return rows.length > 0;
  }

  /** Uses the link up, once: of two at the same moment only one gets the person. */
  async useReset(
    tokenHash: string,
  ): Promise<{ readonly personId: string; readonly madeIn: string | null } | null> {
    const [row] = await this.db
      .update(passwordReset)
      .set({ usedAt: new Date() })
      .where(this.openReset(tokenHash))
      .returning({ personId: passwordReset.personId, madeIn: passwordReset.madeIn });
    return row ?? null;
  }

  private openReset(tokenHash: string) {
    return and(
      eq(passwordReset.tokenHash, tokenHash),
      isNull(passwordReset.usedAt),
      gt(passwordReset.expiresAt, new Date()),
    );
  }
}
