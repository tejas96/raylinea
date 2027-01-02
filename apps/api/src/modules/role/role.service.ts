import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { Role, RoleChange } from '@raylinea/contracts';
import {
  brokenNeed,
  changesBetween,
  type EventChanges,
  type EventType,
  isPage,
  isRight,
  isRoleOpen,
  pagesShown,
  type Right,
  rightBeyond,
  type StoredRole,
  startHiddenPagesOf,
  startRightsOf,
} from '@raylinea/domain';
import { type Actor, ownIdOf } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { unlessTaken } from '../../common/db/duplicate';
import { firstVersion, memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { Subjects } from '../../common/subjects/subjects';
import { AccountsAdminRepository } from '../auth/auth.public';
import {
  addRole,
  changeRole,
  countPeople,
  deleteRole,
  isInUse,
  isNameTaken,
  lockRole,
  moveToRole,
  type RoleRow,
  readRoles,
} from './role.repository';

/** The name a log line and a mail show: the company's own, or the preset of a ready role. */
export const roleLabel = (row: Pick<RoleRow, 'name' | 'preset'>) => row.name ?? row.preset;

/** Nobody hands out, and nobody touches, a role that can do more than they can. */
export function refuseBeyond(actor: Actor, rights: readonly string[]): void {
  const right = rightBeyond(actor.grants.rights, rights.filter(isRight));
  if (right !== null)
    refuse('BEYOND_OWN_RIGHTS', 'You do not have this right yourself.', { right });
}

/** Nor does anybody bring back a page that their own role hides, to themselves or to others. */
function refuseShown(actor: Actor, before: StoredRole, after: StoredRole): void {
  const page = pagesShown(before.hiddenPages, after.hiddenPages).find((each) =>
    actor.grants.hiddenPages.has(each),
  );
  if (page !== undefined) {
    refuse('BEYOND_OWN_RIGHTS', 'You do not see this page yourself.', { right: `page.${page}` });
  }
}

@Injectable()
export class RoleService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'role',
      read: async (tx, actor, ids) =>
        (await readRoles(tx, actor.companyId))
          .filter(({ id }) => ids.includes(id))
          .map((row) => ({ id: row.id, label: roleLabel(row) })),
    });
  }

  list(actor: Actor): Promise<Role[]> {
    return this.db.read(actor.companyId, async (tx) =>
      this.wire(tx, actor, await readRoles(tx, actor.companyId)),
    );
  }

  copy(actor: Actor, fromId: string, name: string): Promise<Role> {
    return this.db.write(actor.companyId, async (tx) => {
      const from = await lockRole(tx, actor.companyId, fromId);
      if (!isRoleOpen(from.preset)) return refuseClosed();
      refuseBeyond(actor, from.rights);
      const added = await addRole(tx, {
        tenantId: actor.companyId,
        preset: from.preset,
        isReady: false,
        name,
        rights: from.rights,
        hiddenPages: from.hiddenPages,
        ...firstVersion(actor),
      });
      if (added === null) return refuseName();
      await recordEvent(tx, actor, {
        type: 'role.created',
        subject: { id: added.id, label: name },
        facts: { from: roleLabel(from) },
      });
      return this.one(tx, actor, added);
    });
  }

  change(actor: Actor, id: string, change: RoleChange): Promise<Role> {
    const changed = this.write(actor, id, 'role.changed', change.version, async (tx, row) => {
      const { name = row.name, rights: turned, pages } = change;
      if ((turned !== undefined || pages !== undefined) && !isRoleOpen(row.preset)) {
        return refuseClosed();
      }
      const rights = withTurned(row.rights, turned?.on, turned?.off);
      if (name === null && !row.isReady) {
        return refuse('NAME_MISSING', 'A role of your own needs a name.');
      }
      if (name !== null && (await isNameTaken(tx, actor.companyId, name, id))) return refuseName();
      if (turned !== undefined) refuseBroken(rights.filter(isRight));
      refuseBeyond(actor, [...row.rights, ...rights]);
      return {
        name,
        rights,
        hiddenPages: withTurned(row.hiddenPages, pages?.hidden, pages?.shown),
      };
    });
    return unlessTaken(changed, refuseName);
  }

  reset(actor: Actor, id: string, version: number): Promise<Role> {
    return this.write(actor, id, 'role.reset', version, async (_tx, row) => {
      if (!isRoleOpen(row.preset)) return refuseClosed();
      const rights = startRightsOf(row.preset);
      refuseBeyond(actor, [...row.rights, ...rights]);
      return { name: row.name, rights, hiddenPages: startHiddenPagesOf(row.preset) };
    });
  }

  remove(actor: Actor, id: string, moveToId: string | undefined): Promise<void> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockRole(tx, companyId, id);
      if (row.isReady) return refuse('ROLE_READY', 'A ready role cannot be deleted.');
      refuseBeyond(actor, row.rights);
      const people = (await countPeople(tx, companyId)).get(id) ?? 0;
      let movedTo: string | null = null;
      if (moveToId !== undefined && moveToId !== id) {
        const next = await lockRole(tx, companyId, moveToId);
        // There is one owner, and only the owner hands that over.
        if (next.preset === 'owner') return refuseClosed();
        refuseBeyond(actor, next.rights);
        refuseShown(actor, row, next);
        await this.endOpenings(actor, row, next);
        await moveToRole(tx, companyId, id, moveToId);
        movedTo = roleLabel(next);
      } else if (await isInUse(tx, companyId, id)) {
        return refuse('ROLE_IN_USE', 'People still have this role.', { people });
      }
      await deleteRole(tx, companyId, id);
      await recordEvent(tx, actor, {
        type: 'role.deleted',
        subject: { id, label: roleLabel(row) },
        facts: { people, movedTo },
      });
    });
  }

  /** One change of one role: nobody else's in between, and its event beside it. */
  private write(
    actor: Actor,
    id: string,
    type: Extract<EventType, `role.${string}`>,
    version: number,
    next: (
      tx: CompanyTx,
      row: RoleRow,
    ) => Promise<{
      name: string | null;
      rights: readonly string[];
      hiddenPages: readonly string[];
    }>,
  ): Promise<Role> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockRole(tx, companyId, id);
      await refuseStale(tx, companyId, row, version);
      const { name, rights, hiddenPages } = await next(tx, row);
      refuseShown(actor, row, { rights, hiddenPages });
      await this.endOpenings(actor, row, { rights, hiddenPages });
      const changes: EventChanges = changesBetween(
        {
          name: row.name,
          rights: [...row.rights].sort(),
          hiddenPages: [...row.hiddenPages].sort(),
        },
        { name, rights: [...rights].sort(), hiddenPages: [...hiddenPages].sort() },
      );
      if (Object.keys(changes).length === 0) return this.one(tx, actor, row);
      const changed = await changeRole(tx, companyId, id, {
        name,
        rights: [...new Set(rights)],
        hiddenPages: [...new Set(hiddenPages)],
        ...nextVersion(row, actor),
      });
      await recordEvent(tx, actor, { type, subject: { id, label: roleLabel(changed) }, changes });
      return this.one(tx, actor, changed);
    });
  }

  /** Whoever made a way into one of these logins was allowed to for what the role could do until now. */
  private async endOpenings(actor: Actor, row: RoleRow, next: StoredRole): Promise<void> {
    if (next.rights.every((right) => row.rights.includes(right))) return;
    await this.accounts.endOpeningsInRole(actor.companyId, row.id, ownIdOf(actor));
  }

  private async one(tx: CompanyTx, actor: Actor, row: RoleRow): Promise<Role> {
    const [role] = await this.wire(tx, actor, [row]);
    if (role === undefined) throw new Error('a role was not written out');
    return role;
  }

  private async wire(tx: CompanyTx, actor: Actor, rows: readonly RoleRow[]): Promise<Role[]> {
    const people = await countPeople(tx, actor.companyId);
    const names = await memberNames(
      tx,
      actor.companyId,
      rows.map((row) => row.updatedBy),
    );
    // Who gives no roles reads their names, for the faces of the team; what each may do is not theirs to know.
    const seesAll = actor.rights.has('role.manage') || actor.rights.has('team.manage');
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      preset: row.preset,
      isReady: row.isReady,
      isOpen: isRoleOpen(row.preset),
      rights: seesAll ? row.rights.filter(isRight) : [],
      hiddenPages: seesAll ? row.hiddenPages.filter(isPage) : [],
      peopleCount: seesAll ? (people.get(row.id) ?? 0) : 0,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      updatedByName: names.get(row.updatedBy ?? '') ?? null,
    }));
  }
}

/** The stored names with these on and those off. */
const withTurned = (
  stored: readonly string[],
  on: readonly string[] = [],
  off: readonly string[] = [],
) => [...new Set([...stored.filter((each) => !off.includes(each)), ...on])];

function refuseBroken(rights: readonly Right[]): void {
  const broken = brokenNeed(rights);
  if (broken !== null) {
    refuse('NEEDS_RIGHT', 'This right does nothing without another one.', { ...broken });
  }
}

function refuseClosed(): never {
  return refuse('ROLE_CLOSED', 'The rights of this role cannot change.');
}

function refuseName(): never {
  return refuseConflict('NAME_TAKEN', 'There is a role with this name already.');
}
