import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { ListQuery, Member, Paginated } from '@raylinea/contracts';
import { changesBetween, type WorkKindName } from '@raylinea/domain';
import { type Actor, ownIdOf, type SignedIn } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { FactSources } from '../../common/facts/fact-sources';
import { NoticeRules } from '../../common/notices/notice-rules';
import { SearchSources } from '../../common/search/search-sources';
import { Subjects } from '../../common/subjects/subjects';
import { OpenWork } from '../../common/work/open-work';
import { refuseNoTaker } from '../../common/work/work-taker';
import {
  AccountsAdminRepository,
  PasswordsService,
  SessionsAdminRepository,
} from '../auth/auth.public';
import { lockRole, readyRole, refuseBeyond, roleLabel } from '../role/role.public';
import { revokeInvitationsOf } from './invitation.repository';
import { memberFacts, personFacts } from './team.facts';
import {
  changeMember,
  findMembers,
  listMembers,
  lockMember,
  readMembers,
  type Seat,
} from './team.repository';
import { detailsOf, memberWire, refuseOwnSeat, refuseUntouchable } from './team.rules';

/** The people of a company and what an admin does for them. */
@Injectable()
export class TeamService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(OpenWork) private readonly openWork: OpenWork,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(FactSources) private readonly facts: FactSources,
    @Inject(SearchSources) private readonly search: SearchSources,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'member',
      read: async (tx, actor, ids) =>
        (await readMembers(tx, actor, ids)).map(({ member }) => ({
          id: member.id,
          label: member.name,
          memberId: member.id,
        })),
    });
    this.facts.register({ name: 'person', read: personFacts });
    this.facts.register({ name: 'member', read: memberFacts });
    this.search.register({
      name: 'member',
      find: async (tx, actor, text, limit) =>
        (await findMembers(tx, actor, text, limit)).map(({ member }) => ({
          kind: 'member',
          id: member.id,
          label: member.name,
          detail: member.email ?? member.phoneE164,
          day: null,
        })),
    });
    this.notices.register({
      name: 'team.roleGiven',
      kind: 'team.roleGiven',
      types: ['team.roleGiven', 'team.ownerChanged'],
      to: async ({ subjectId }) => [subjectId],
    });
    this.notices.register({
      name: 'team.workHandedOver',
      kind: 'team.workHandedOver',
      types: ['team.workHandedOver'],
      to: async ({ facts: { toId } }) => [typeof toId === 'string' ? toId : null],
    });
  }

  list(
    actor: Actor,
    query: ListQuery & { readonly state: 'on' | 'off' | 'all'; readonly takes?: WorkKindName },
  ): Promise<Paginated<Member>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listMembers(tx, actor, query);
      return { items: rows.map((seat) => memberWire(actor, seat)), totalCount };
    });
  }

  read(actor: Actor, id: string): Promise<Member> {
    return this.db.read(actor.companyId, (tx) => this.one(tx, actor, id));
  }

  giveRole(actor: Actor, id: string, roleId: string, version: number): Promise<Member> {
    const { companyId } = actor;
    refuseOwnSeat(actor, id);
    return this.db.write(companyId, async (tx) => {
      const next = await lockRole(tx, companyId, roleId);
      const seat = await lockMember(tx, actor, id);
      await refuseStale(tx, companyId, seat.member, version);
      refuseUntouchable(actor, seat);
      if (seat.member.isOwner || next.preset === 'owner') {
        return refuse('OWNER_STAYS', 'The owner hands the company over in another way.');
      }
      refuseBeyond(actor, next.rights);
      if (next.id === seat.role.id) return memberWire(actor, seat);
      await changeMember(tx, companyId, id, { roleId, ...nextVersion(seat.member, actor) });
      await this.accounts.endOpenings([seat.member.personId], ownIdOf(actor));
      await recordEvent(tx, actor, {
        type: 'team.roleGiven',
        subject: { id, label: seat.member.name },
        changes: { role: { from: roleLabel(seat.role), to: roleLabel(next) } },
        facts: { role: roleLabel(next) },
      });
      return this.one(tx, actor, id);
    });
  }

  /** What stands open on a person's name, for the question who takes it over. */
  work(actor: Actor, id: string): Promise<{ kind: string; count: number }[]> {
    const { companyId } = actor;
    return this.db.read(companyId, async (tx) => {
      await this.one(tx, actor, id);
      const counted: { kind: string; count: number }[] = [];
      for (const kind of this.openWork.all()) {
        const count = await kind.count(tx, companyId, id);
        if (count > 0) counted.push({ kind: kind.name, count });
      }
      return counted;
    });
  }

  async switchOff(actor: Actor, id: string, handOverToId: string | undefined): Promise<Member> {
    const { companyId } = actor;
    const { personId, member } = await this.db.write(companyId, async (tx) => {
      const seat = await lockMember(tx, actor, id);
      refuseUntouchable(actor, seat);
      if (seat.member.isOwner || id === actor.memberId) {
        return refuse('OWNER_STAYS', 'Nobody switches the owner or themselves off.');
      }
      const heir = handOverToId === undefined ? null : await this.heir(tx, actor, id, handOverToId);
      if (heir !== null) {
        await this.handWorkOver(tx, actor, seat.member, heir);
      }
      if (seat.member.offAt === null) await this.close(tx, actor, seat.member, heir);
      return { personId: seat.member.personId, member: await this.one(tx, actor, id) };
    });
    // The guard refuses them already; this ends the sessions themselves.
    await this.sessions.endIn(personId, companyId);
    return member;
  }

  switchOn(actor: Actor, id: string): Promise<Member> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const seat = await lockMember(tx, actor, id);
      refuseUntouchable(actor, seat);
      if (seat.member.offAt === null) return memberWire(actor, seat);
      const person = await this.accounts.byId(seat.member.personId);
      if (person === null) return refuse('NOT_ACTIVE', 'This person deleted their account.');
      // What changed while the company had nothing to do with the person, it learns only now.
      const details = detailsOf(person);
      await changeMember(tx, companyId, id, {
        ...details,
        offAt: null,
        ...nextVersion(seat.member, actor),
      });
      await recordEvent(tx, actor, {
        type: 'team.switchedOn',
        subject: { id, label: person.name },
        changes: changesBetween(detailsOf(seat.member), details),
      });
      return this.one(tx, actor, id);
    });
  }

  async handOver(signedIn: SignedIn, actor: Actor, toId: string, password: string): Promise<void> {
    await this.passwords.confirm(signedIn, password);
    const { companyId, memberId } = actor;
    await this.db.write(companyId, async (tx) => {
      const [ownerRole, adminRole] = [
        await readyRole(tx, companyId, 'owner'),
        await readyRole(tx, companyId, 'admin'),
      ];
      const old = await lockMember(tx, actor, memberId);
      const next = await lockMember(tx, actor, toId);
      if (next.member.offAt !== null || toId === memberId) {
        return refuse('NOT_ACTIVE', 'This person cannot take the company over.');
      }
      // The old one first: there is never more than one owner, not even inside the change.
      await changeMember(tx, companyId, memberId, {
        isOwner: false,
        roleId: adminRole.id,
        ...nextVersion(old.member, actor),
      });
      await changeMember(tx, companyId, toId, {
        isOwner: true,
        roleId: ownerRole.id,
        ...nextVersion(next.member, actor),
      });
      await this.accounts.endOpenings([old.member.personId, next.member.personId], memberId);
      await recordEvent(tx, actor, {
        type: 'team.ownerChanged',
        subject: { id: toId, label: next.member.name },
        facts: { role: 'owner', before: old.member.name },
      });
    });
  }

  /** Each piece of work has its own line in its history, and who takes it all hears of it once. */
  private async handWorkOver(
    tx: CompanyTx,
    actor: Actor,
    from: Seat['member'],
    heir: Seat['member'],
  ): Promise<void> {
    const { companyId } = actor;
    let count = 0;
    for (const kind of this.openWork.all()) {
      if ((await kind.count(tx, companyId, from.id)) === 0) continue;
      await refuseNoTaker(tx, companyId, heir.id, kind.name);
      count += await kind.handOver(tx, actor, from.id, heir.id);
    }
    if (count === 0) return;
    await recordEvent(tx, actor, {
      type: 'team.workHandedOver',
      subject: { id: from.id, label: from.name },
      facts: { toId: heir.id, to: heir.name, count },
    });
  }

  /** The seat, and with it the invites that stand on the person's word. */
  private async close(
    tx: CompanyTx,
    actor: Actor,
    member: Seat['member'],
    heir: Seat['member'] | null,
  ): Promise<void> {
    const { companyId } = actor;
    await changeMember(tx, companyId, member.id, {
      offAt: new Date(),
      ...nextVersion(member, actor),
    });
    await recordEvent(tx, actor, {
      type: 'team.switchedOff',
      subject: { id: member.id, label: member.name },
      facts: { handedTo: heir?.name ?? null },
    });
    for (const { id, name } of await revokeInvitationsOf(tx, companyId, member.id)) {
      await recordEvent(tx, actor, { type: 'team.inviteRevoked', subject: { id, label: name } });
    }
  }

  private async one(tx: CompanyTx, actor: Actor, id: string): Promise<Member> {
    return memberWire(actor, foundOne(await readMembers(tx, actor, [id])));
  }

  private async heir(
    tx: CompanyTx,
    actor: Actor,
    fromId: string,
    toId: string,
  ): Promise<Seat['member']> {
    const { member } = await lockMember(tx, actor, toId);
    if (member.offAt !== null || toId === fromId) {
      return refuse('NOT_ACTIVE', 'This person cannot take the work over.');
    }
    return member;
  }
}
